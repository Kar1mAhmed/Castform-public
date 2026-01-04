'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { UserPlus, Trash2, Check, X, Users, Mail, Calendar, Clock, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import type { TeamInvitation, PendingInvitation, AccessibleAccount } from '@/lib/types';
import { useActiveContext } from '@/components/providers/ContextProvider';
import { apiClient } from '@/lib/api-client';

export default function TeamsPage() {
    const [teamMembers, setTeamMembers] = useState<(TeamInvitation | PendingInvitation)[]>([]);
    const [userInvitations, setUserInvitations] = useState<TeamInvitation[]>([]);
    const [accessibleAccounts, setAccessibleAccounts] = useState<AccessibleAccount[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isInviting, setIsInviting] = useState(false);
    const [inviteEmail, setInviteEmail] = useState('');
    const { activeContext, activeAccount, switchContext } = useActiveContext();

    // Fetch all team data
    const fetchTeamData = async () => {
        try {
            setIsLoading(true);

            const [membersRes, invitationsRes, accountsRes] = await Promise.all([
                apiClient('/api/team/members'),
                apiClient('/api/team/invitations'),
                apiClient('/api/team/accessible-accounts')
            ]);

            if (membersRes.ok) {
                const data = await membersRes.json() as { members: TeamInvitation[] };
                setTeamMembers(data.members);
            }

            if (invitationsRes.ok) {
                const data = await invitationsRes.json() as { invitations: TeamInvitation[] };
                setUserInvitations(data.invitations);
            }

            if (accountsRes.ok) {
                const data = await accountsRes.json() as { accounts: AccessibleAccount[] };
                setAccessibleAccounts(data.accounts);
            }
        } catch (error) {
            console.error('Failed to fetch team data:', error);
            toast.error('Failed to load team data');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchTeamData();
    }, []);

    const handleSwitchAccount = (account: AccessibleAccount) => {
        const contextValue = account.isOwner ? 'personal' : `team:${account.id}`;
        switchContext(contextValue);
    };

    const getContextValue = (account: AccessibleAccount) => {
        return account.isOwner ? 'personal' : `team:${account.id}`;
    };

    const isAccountActive = (account: AccessibleAccount) => {
        const contextValue = getContextValue(account);
        return activeContext === contextValue;
    };

    // Helper function to check if member is a PendingInvitation
    const isPendingInvitation = (member: TeamInvitation | PendingInvitation): member is PendingInvitation => {
        return !('member_id' in member);
    };

    // Helper function to get member ID (for PendingInvitation, use email as identifier)
    const getMemberId = (member: TeamInvitation | PendingInvitation): string => {
        return isPendingInvitation(member) ? member.member_email : member.member_id;
    };

    // Helper function to get joined date (PendingInvitation doesn't have joined_at)
    const getJoinedDate = (member: TeamInvitation | PendingInvitation): string | null => {
        return isPendingInvitation(member) ? null : member.joined_at || null;
    };

    // Send team invitation
    const handleSendInvitation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inviteEmail.trim()) return;

        try {
            setIsInviting(true);
            const response = await apiClient('/api/team/invite', {
                method: 'POST',
                body: JSON.stringify({ email: inviteEmail.trim() })
            });

            const data = await response.json() as { error?: string };

            if (response.ok) {
                toast.success('Invitation sent successfully!');
                setInviteEmail('');
                fetchTeamData(); // Refresh data
            } else {
                toast.error(data.error || 'Failed to send invitation');
            }
        } catch (error) {
            console.error('Failed to send invitation:', error);
            toast.error('Failed to send invitation');
        } finally {
            setIsInviting(false);
        }
    };

    // Accept invitation
    const handleAcceptInvitation = async (invitationId: string) => {
        try {
            const response = await apiClient('/api/team/accept', {
                method: 'POST',
                body: JSON.stringify({ invitationId })
            });

            const data = await response.json() as { error?: string };

            if (response.ok) {
                toast.success('Invitation accepted!');
                fetchTeamData(); // Refresh data
            } else {
                toast.error(data.error || 'Failed to accept invitation');
            }
        } catch (error) {
            console.error('Failed to accept invitation:', error);
            toast.error('Failed to accept invitation');
        }
    };

    // Refuse invitation
    const handleRefuseInvitation = async (invitationId: string) => {
        try {
            const response = await apiClient('/api/team/refuse', {
                method: 'DELETE',
                body: JSON.stringify({ invitationId })
            });

            const data = await response.json() as { error?: string };

            if (response.ok) {
                toast.success('Invitation refused');
                fetchTeamData(); // Refresh data
            } else {
                toast.error(data.error || 'Failed to refuse invitation');
            }
        } catch (error) {
            console.error('Failed to refuse invitation:', error);
            toast.error('Failed to refuse invitation');
        }
    };

    // Remove team member
    const handleRemoveMember = async (memberId: string) => {
        if (!confirm('Are you sure you want to remove this team member?')) return;

        try {
            const response = await apiClient('/api/team/remove', {
                method: 'DELETE',
                body: JSON.stringify({ memberId })
            });

            const data = await response.json() as { error?: string };

            if (response.ok) {
                toast.success('Team member removed');
                fetchTeamData(); // Refresh data
            } else {
                toast.error(data.error || 'Failed to remove team member');
            }
        } catch (error) {
            console.error('Failed to remove team member:', error);
            toast.error('Failed to remove team member');
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'active':
                return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">Active</span>;
            case 'pending':
                return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">Pending</span>;
            default:
                return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">{status}</span>;
        }
    };

    if (isLoading) {
        return (
            <div className="container mx-auto p-6">
                <div className="flex items-center justify-center h-64">
                    <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
                        <p className="text-gray-600">Loading team data...</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Teams</h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-1">
                        Manage your team members and invitations
                    </p>
                </div>
            </div>

            {/* Accessible Accounts */}
            {accessibleAccounts.length > 1 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Accessible Accounts
                        </CardTitle>
                        <CardDescription>
                            Click on an account to switch to it and access its resources
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-3">
                            {accessibleAccounts.map((account) => {
                                const isActive = isAccountActive(account);
                                return (
                                    <div
                                        key={account.id}
                                        className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer transition-all hover:bg-gray-50 dark:hover:bg-gray-800 ${
                                            isActive 
                                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                                                : 'hover:border-gray-300'
                                        }`}
                                        onClick={() => handleSwitchAccount(account)}
                                    >
                                        <div className="flex items-center gap-3">
                                            {account.image && (
                                                <img
                                                    src={account.image}
                                                    alt={account.name}
                                                    className="w-8 h-8 rounded-full"
                                                />
                                            )}
                                            <div>
                                                <p className="font-medium">{account.name}</p>
                                                <p className="text-sm text-gray-600">{account.email}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                account.isOwner
                                                    ? 'bg-blue-100 text-blue-800'
                                                    : 'bg-gray-100 text-gray-800'
                                            }`}>
                                                {account.isOwner ? "Owner" : "Member"}
                                            </span>
                                            {isActive && (
                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                    Active
                                                </span>
                                            )}
                                            {!isActive && (
                                                <LogIn className="h-4 w-4 text-gray-400" />
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Pending Invitations (for invited users) */}
            {userInvitations.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Mail className="h-5 w-5" />
                            Pending Invitations
                        </CardTitle>
                        <CardDescription>
                            Team invitations waiting for your response
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-3">
                            {userInvitations.map((invitation) => (
                                <div
                                    key={invitation.id}
                                    className="flex items-center justify-between p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20"
                                >
                                    <div>
                                        <p className="font-medium">
                                            {invitation.owner_name} invited you to join their team
                                        </p>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            {invitation.owner_email} • {formatDate(invitation.invited_at)}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Expires: {formatDate(invitation.expires_at)}
                                        </p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            size="sm"
                                            onClick={() => handleAcceptInvitation(invitation.id)}
                                            className="bg-green-600 hover:bg-green-700"
                                        >
                                            <Check className="h-4 w-4 mr-1" />
                                            Accept
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleRefuseInvitation(invitation.id)}
                                        >
                                            <X className="h-4 w-4 mr-1" />
                                            Refuse
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Team Management */}
            <div className="grid gap-6 md:grid-cols-2">
                {/* Invite New Member */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <UserPlus className="h-5 w-5" />
                            Invite Team Member
                        </CardTitle>
                        <CardDescription>
                            Invite someone to access your account
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSendInvitation} className="space-y-4">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Email Address
                                </label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="Enter email address"
                                    value={inviteEmail}
                                    onChange={(e) => setInviteEmail(e.target.value)}
                                    required
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                                />
                            </div>
                            <Button type="submit" disabled={isInviting} className="w-full">
                                {isInviting ? 'Sending...' : 'Send Invitation'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Team Members */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Team Members ({teamMembers.length})
                        </CardTitle>
                        <CardDescription>
                            People who have access to your account
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {teamMembers.length === 0 ? (
                            <p className="text-gray-500 text-center py-4">
                                No team members yet. Send an invitation to get started!
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {teamMembers.map((member) => (
                                    <div
                                        key={member.id}
                                        className="flex items-center justify-between p-3 border rounded-lg"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className="font-medium">{member.member_email}</p>
                                                {isPendingInvitation(member) && (
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                                        <Mail className="h-3 w-3 mr-1" />
                                                        Not signed up yet
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2 mt-1">
                                                {getStatusBadge(member.status)}
                                                <span className="text-xs text-gray-500">
                                                    <Calendar className="h-3 w-3 inline mr-1" />
                                                    {formatDate(member.invited_at)}
                                                </span>
                                                {getJoinedDate(member) && (
                                                    <span className="text-xs text-gray-500">
                                                        <Clock className="h-3 w-3 inline mr-1" />
                                                        Joined {formatDate(getJoinedDate(member)!)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleRemoveMember(getMemberId(member))}
                                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
