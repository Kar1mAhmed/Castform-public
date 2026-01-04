import type { TeamInvitation, PendingInvitation, AccessibleAccount } from './types';
import { getDatabase } from './utils/database';
import { getUserByEmail } from './user';

// Web Crypto API compatible UUID generation
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

// Get all accounts a user can access (their own + teams they're active members of)
export async function getAccessibleAccounts(userId: string): Promise<AccessibleAccount[]> {
  const db = getDatabase();
  
  try {
    // Get user's own account
    const userAccount = await db
      .prepare('SELECT id, name, email, image FROM Users WHERE id = ?')
      .bind(userId)
      .first<{ id: string; name: string; email: string; image?: string }>();

    if (!userAccount) {
      return [];
    }

    const accounts: AccessibleAccount[] = [
      {
        ...userAccount,
        isOwner: true
      }
    ];

    // Get accounts where user is an active team member
    const teamAccountsResult = await db
      .prepare(`
        SELECT u.id, u.name, u.email, u.image 
        FROM Team t 
        JOIN Users u ON t.owner_id = u.id 
        WHERE t.member_id = ? AND t.status = 'active'
      `)
      .bind(userId)
      .all<{ id: string; name: string; email: string; image?: string }>();

    const teamAccounts = teamAccountsResult.results || [];
    for (const account of teamAccounts) {
      accounts.push({
        ...account,
        isOwner: false
      });
    }

    return accounts;
  } catch (error) {
    console.error('Failed to get accessible accounts:', error);
    throw error;
  }
}

// Send team invitation
export async function sendTeamInvitation(ownerId: string, memberEmail: string): Promise<TeamInvitation | PendingInvitation> {
  const db = getDatabase();
  
  try {
    // Check if user exists
    const memberUser = await getUserByEmail(memberEmail);
    
    if (memberUser) {
      // User exists, create regular team invitation
      const existingInvitation = await db
        .prepare('SELECT * FROM Team WHERE owner_id = ? AND member_id = ?')
        .bind(ownerId, memberUser.id)
        .first<TeamInvitation>();

      if (existingInvitation) {
        if (existingInvitation.status === 'active') {
          throw new Error('User is already a team member');
        }
        if (existingInvitation.status === 'pending') {
          throw new Error('Invitation already sent to this user');
        }
      }

      // Create regular team invitation
      const invitationId = generateUUID();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

      const result = await db
        .prepare(`
          INSERT INTO Team (id, owner_id, member_id, member_email, status, expires_at)
          VALUES (?, ?, ?, ?, 'pending', ?)
        `)
        .bind(invitationId, ownerId, memberUser.id, memberEmail, expiresAt.toISOString())
        .run();

      if (!result.success) {
        throw new Error('Failed to create team invitation');
      }

      // Return the created invitation
      const invitation = await db
        .prepare('SELECT * FROM Team WHERE id = ?')
        .bind(invitationId)
        .first<TeamInvitation>();

      if (!invitation) {
        throw new Error('Failed to retrieve created invitation');
      }

      return invitation;
    } else {
      // User doesn't exist, create pending invitation
      const existingPendingInvitation = await db
        .prepare('SELECT * FROM PendingInvitations WHERE owner_id = ? AND member_email = ?')
        .bind(ownerId, memberEmail)
        .first<PendingInvitation>();

      if (existingPendingInvitation) {
        if (existingPendingInvitation.status === 'accepted') {
          throw new Error('Invitation already accepted');
        }
        if (existingPendingInvitation.status === 'pending') {
          throw new Error('Invitation already sent to this email');
        }
      }

      // Create pending invitation
      const invitationId = generateUUID();
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now

      const result = await db
        .prepare(`
          INSERT INTO PendingInvitations (id, owner_id, member_email, status, expires_at)
          VALUES (?, ?, ?, 'pending', ?)
        `)
        .bind(invitationId, ownerId, memberEmail, expiresAt.toISOString())
        .run();

      if (!result.success) {
        throw new Error('Failed to create pending invitation');
      }

      // Return the created pending invitation
      const invitation = await db
        .prepare('SELECT * FROM PendingInvitations WHERE id = ?')
        .bind(invitationId)
        .first<PendingInvitation>();

      if (!invitation) {
        throw new Error('Failed to retrieve created pending invitation');
      }

      return invitation;
    }
  } catch (error) {
    console.error('Failed to send team invitation:', error);
    throw error;
  }
}

// Get team members for an owner (including pending invitations for non-existing users)
export async function getTeamMembers(ownerId: string): Promise<(TeamInvitation | PendingInvitation)[]> {
  const db = getDatabase();
  
  try {
    // Get regular team members and invitations
    const teamResult = await db
      .prepare('SELECT * FROM Team WHERE owner_id = ? ORDER BY invited_at DESC')
      .bind(ownerId)
      .all<TeamInvitation>();

    // Get pending invitations for non-existing users
    const pendingResult = await db
      .prepare('SELECT * FROM PendingInvitations WHERE owner_id = ? AND status = ? ORDER BY invited_at DESC')
      .bind(ownerId, 'pending')
      .all<PendingInvitation>();

    const teamMembers = teamResult.results || [];
    const pendingInvitations = pendingResult.results || [];

    // Combine both results, avoiding duplicates by email
    const combined: (TeamInvitation | PendingInvitation)[] = [];
    const seenEmails = new Set<string>();

    // Add team members first (they take priority)
    for (const member of teamMembers) {
      combined.push(member);
      seenEmails.add(member.member_email);
    }

    // Add pending invitations only if email not already seen
    for (const invitation of pendingInvitations) {
      if (!seenEmails.has(invitation.member_email)) {
        combined.push(invitation);
        seenEmails.add(invitation.member_email);
      }
    }

    return combined;
  } catch (error) {
    console.error('Failed to get team members:', error);
    throw error;
  }
}

// Get invitations for a user
export async function getUserInvitations(userId: string): Promise<TeamInvitation[]> {
  const db = getDatabase();
  
  try {
    const result = await db
      .prepare(`
        SELECT t.*, u.name as owner_name, u.email as owner_email 
        FROM Team t 
        JOIN Users u ON t.owner_id = u.id 
        WHERE t.member_id = ? AND t.status = 'pending' AND t.expires_at > datetime('now')
        ORDER BY t.invited_at DESC
      `)
      .bind(userId)
      .all<TeamInvitation & { owner_name: string; owner_email: string }>();

    return result.results || [];
  } catch (error) {
    console.error('Failed to get user invitations:', error);
    throw error;
  }
}

// Accept team invitation
export async function acceptTeamInvitation(invitationId: string, userId: string): Promise<boolean> {
  const db = getDatabase();
  
  try {
    const result = await db
      .prepare(`
        UPDATE Team 
        SET status = 'active', joined_at = CURRENT_TIMESTAMP 
        WHERE id = ? AND member_id = ? AND status = 'pending' AND expires_at > datetime('now')
      `)
      .bind(invitationId, userId)
      .run();

    return result.success && (result.meta?.changes || 0) > 0;
  } catch (error) {
    console.error('Failed to accept team invitation:', error);
    throw error;
  }
}

// Refuse team invitation (delete the record)
export async function refuseTeamInvitation(invitationId: string, userId: string): Promise<boolean> {
  const db = getDatabase();
  
  try {
    const result = await db
      .prepare('DELETE FROM Team WHERE id = ? AND member_id = ? AND status = ?')
      .bind(invitationId, userId, 'pending')
      .run();

    return result.success && (result.meta?.changes || 0) > 0;
  } catch (error) {
    console.error('Failed to refuse team invitation:', error);
    throw error;
  }
}

// Remove team member or pending invitation (owner only)
export async function removeTeamMember(ownerId: string, memberId: string): Promise<boolean> {
  const db = getDatabase();
  
  try {
    // First try to remove from Team table (existing members)
    let result = await db
      .prepare('DELETE FROM Team WHERE owner_id = ? AND member_id = ?')
      .bind(ownerId, memberId)
      .run();

    if (result.success && (result.meta?.changes || 0) > 0) {
      return true;
    }

    // If not found in Team table, try to remove from PendingInvitations table
    result = await db
      .prepare('DELETE FROM PendingInvitations WHERE owner_id = ? AND member_email = ?')
      .bind(ownerId, memberId)
      .run();

    return result.success && (result.meta?.changes || 0) > 0;
  } catch (error) {
    console.error('Failed to remove team member:', error);
    throw error;
  }
}

// Check if user has access to an account
export async function hasAccountAccess(userId: string, accountId: string): Promise<boolean> {
  // User always has access to their own account
  if (userId === accountId) {
    return true;
  }

  const db = getDatabase();
  
  try {
    const access = await db
      .prepare('SELECT 1 FROM Team WHERE owner_id = ? AND member_id = ? AND status = ?')
      .bind(accountId, userId, 'active')
      .first();

    return !!access;
  } catch (error) {
    console.error('Failed to check account access:', error);
    return false;
  }
}

// Cleanup expired invitations (can be run as a cron job)
export async function cleanupExpiredInvitations(): Promise<number> {
  const db = getDatabase();
  
  try {
    const result = await db
      .prepare('DELETE FROM Team WHERE status = ? AND expires_at <= datetime(?)')
      .bind('pending', 'now')
      .run();

    return result.meta?.changes || 0;
  } catch (error) {
    console.error('Failed to cleanup expired invitations:', error);
    throw error;
  }
}

// Convert pending invitations to active team memberships when user signs up
export async function convertPendingInvitationsToTeamMembership(
  email: string, 
  userId: string
): Promise<boolean> {
  const db = getDatabase();
  
  try {
    // Find pending invitations for this email
    const pendingInvitations = await db
      .prepare(`
        SELECT * FROM PendingInvitations 
        WHERE member_email = ? AND status = 'pending' 
        AND expires_at > datetime('now')
      `)
      .bind(email)
      .all<PendingInvitation>();

    if (!pendingInvitations.results || pendingInvitations.results.length === 0) {
      return false; // No pending invitations found
    }

    // Convert each pending invitation to a team membership
    for (const invitation of pendingInvitations.results) {
      // Create team membership
      const teamId = generateUUID();
      const now = new Date().toISOString();
      
      await db
        .prepare(`
          INSERT INTO Team (id, owner_id, member_id, member_email, status, invited_at, expires_at, joined_at)
          VALUES (?, ?, ?, ?, 'active', ?, ?, ?)
        `)
        .bind(teamId, invitation.owner_id, userId, email, invitation.invited_at, invitation.expires_at, now)
        .run();

      // Mark pending invitation as accepted
      await db
        .prepare(`
          UPDATE PendingInvitations 
          SET status = 'accepted', accepted_at = CURRENT_TIMESTAMP 
          WHERE id = ?
        `)
        .bind(invitation.id)
        .run();
    }

    console.log(`✅ Converted ${pendingInvitations.results.length} pending invitation(s) for ${email} to active team memberships`);
    return true;
  } catch (error) {
    console.error('Failed to convert pending invitations to team membership:', error);
    throw error;
  }
}

// Get pending invitations for an email (useful for showing invitation status during signup)
export async function getPendingInvitationsByEmail(email: string): Promise<PendingInvitation[]> {
  const db = getDatabase();
  
  try {
    const result = await db
      .prepare(`
        SELECT p.*, u.name as owner_name, u.email as owner_email 
        FROM PendingInvitations p 
        JOIN Users u ON p.owner_id = u.id 
        WHERE p.member_email = ? AND p.status = 'pending' 
        AND p.expires_at > datetime('now')
        ORDER BY p.invited_at DESC
      `)
      .bind(email)
      .all<PendingInvitation & { owner_name: string; owner_email: string }>();

    return result.results || [];
  } catch (error) {
    console.error('Failed to get pending invitations by email:', error);
    throw error;
  }
}

// Check if user is an active team member (has billing coverage from team owner)
export async function isActiveTeamMember(userId: string): Promise<boolean> {
  const db = getDatabase();
  
  try {
    const result = await db
      .prepare(`
        SELECT COUNT(*) as count
        FROM Team t
        JOIN Users u ON t.owner_id = u.id
        WHERE t.member_id = ? 
        AND t.status = 'active'
        AND u.subscription_status = 'active'
        AND u.can_make_calls = TRUE
      `)
      .bind(userId)
      .first<{ count: number }>();

    const isTeamMember = (result?.count || 0) > 0;
    console.log('🔍 Team membership check for user:', userId, 'Is team member:', isTeamMember);
    return isTeamMember;
  } catch (error) {
    console.error('❌ Error checking team membership:', error);
    return false; // Default to false if check fails
  }
}

// Accept pending invitation (for users who signed up after being invited)
export async function acceptPendingInvitation(invitationId: string, userId: string, userEmail: string): Promise<boolean> {
  const db = getDatabase();
  
  try {
    // Find the pending invitation
    const pendingInvitation = await db
      .prepare(`
        SELECT * FROM PendingInvitations 
        WHERE id = ? AND member_email = ? AND status = 'pending' AND expires_at > datetime('now')
      `)
      .bind(invitationId, userEmail)
      .first<PendingInvitation>();

    if (!pendingInvitation) {
      console.log('❌ Pending invitation not found or expired:', invitationId, userEmail);
      return false;
    }

    console.log('✅ Found pending invitation:', pendingInvitation.id, 'from owner:', pendingInvitation.owner_id);

    // Create active team membership
    const teamId = generateUUID();
    const now = new Date().toISOString();
    
    const teamResult = await db
      .prepare(`
        INSERT INTO Team (id, owner_id, member_id, member_email, status, invited_at, expires_at, joined_at)
        VALUES (?, ?, ?, ?, 'active', ?, ?, ?)
      `)
      .bind(teamId, pendingInvitation.owner_id, userId, userEmail, pendingInvitation.invited_at, pendingInvitation.expires_at, now)
      .run();

    if (!teamResult.success) {
      console.error('❌ Failed to create team membership');
      return false;
    }

    // Mark pending invitation as accepted
    const updateResult = await db
      .prepare(`
        UPDATE PendingInvitations 
        SET status = 'accepted', accepted_at = CURRENT_TIMESTAMP 
        WHERE id = ?
      `)
      .bind(invitationId)
      .run();

    console.log('✅ Pending invitation accepted and converted to team membership:', teamId);
    return updateResult.success;
  } catch (error) {
    console.error('Failed to accept pending invitation:', error);
    throw error;
  }
}
