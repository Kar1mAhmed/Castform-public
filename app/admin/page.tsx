'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  PageHeader,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/api-client';
import type { AdminUser } from '@/features/admin/api';
import { useAdminSession } from '@/features/admin/hooks/useAdminSession';
import { AdminLogin } from '@/features/admin/components/AdminLogin';
import { AdminStatsGrid } from '@/features/admin/components/AdminStatsGrid';
import { AdminUsersTable } from '@/features/admin/components/AdminUsersTable';
import { LoadingBlock } from '@/features/shared/ui';

function matchesSearch(user: AdminUser, term: string) {
  const search = term.toLowerCase();
  return [user.name, user.email, user.id].some((value) => value?.toLowerCase().includes(search));
}

export default function AdminPage() {
  const session = useAdminSession();
  const [searchTerm, setSearchTerm] = useState('');
  const [userToCancel, setUserToCancel] = useState<AdminUser | null>(null);
  const [cancellingUserId, setCancellingUserId] = useState<string | null>(null);

  const users = session.overview?.users;
  const filteredUsers = useMemo(
    () => (users ?? []).filter((user) => !searchTerm || matchesSearch(user, searchTerm)),
    [users, searchTerm],
  );

  const confirmCancel = async () => {
    if (!userToCancel) return;
    const user = userToCancel;
    setCancellingUserId(user.id);
    try {
      await session.cancelSubscription(user.id);
      toast.success(`Successfully cancelled subscription for ${user.name}`);
      setUserToCancel(null);
    } catch (error) {
      toast.error(`Failed to cancel subscription: ${getErrorMessage(error, 'Unknown error')}`);
    } finally {
      setCancellingUserId(null);
    }
  };

  let content: React.ReactNode;
  if (session.isRestoring) {
    content = <LoadingBlock className="min-h-screen" />;
  } else if (!session.isAuthenticated || !session.overview) {
    content = <AdminLogin onLogin={session.login} />;
  } else {
    content = (
      <div className="min-h-screen bg-background px-4 py-6 sm:px-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <PageHeader
            title="Admin Dashboard"
            description="Manage users and monitor platform statistics"
            actions={
              <Button onClick={session.logout} variant="outline">
                Logout
              </Button>
            }
          />

          <AdminStatsGrid stats={session.overview.stats} />

          <div className="relative">
            <label htmlFor="admin-user-search" className="sr-only">
              Search users
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="admin-user-search"
              type="search"
              placeholder="Search users by name, email, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle className="text-xl">Users ({filteredUsers.length})</CardTitle>
              <CardDescription>All registered users and their platform statistics</CardDescription>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <AdminUsersTable
                users={filteredUsers}
                cancellingUserId={cancellingUserId}
                onCancelSubscription={setUserToCancel}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <>
      {content}
      <ConfirmDialog
        open={!!userToCancel}
        onOpenChange={(open) => !open && setUserToCancel(null)}
        title="Cancel subscription?"
        description={
          userToCancel
            ? `Are you sure you want to cancel the subscription for ${userToCancel.name} (${userToCancel.email})? This action cannot be undone.`
            : undefined
        }
        confirmText="Cancel Subscription"
        cancelText="Keep"
        loading={!!cancellingUserId}
        onConfirm={confirmCancel}
      />
    </>
  );
}
