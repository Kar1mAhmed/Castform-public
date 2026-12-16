/** @deprecated use '@/server/services/team.service' */
export {
  getAccessibleAccounts,
  sendTeamInvitation,
  getTeamMembers,
  getUserInvitations,
  acceptTeamInvitation,
  refuseTeamInvitation,
  removeTeamMember,
  hasAccountAccess,
  cleanupExpiredInvitations,
  convertPendingInvitationsToTeamMembership,
  getPendingInvitationsByEmail,
  isActiveTeamMember,
  acceptPendingInvitation,
} from '@/server/services/team.service';
