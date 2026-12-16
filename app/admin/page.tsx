'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { getErrorMessage } from '@/lib/api-client';
import type { AdminUser } from '@/features/admin/api';
import { useAdminSession } from '@/features/admin/hooks/useAdminSession';
import { AdminLogin } from '@/features/admin/components/AdminLogin';
import { AdminStatsGrid } from '@/features/admin/components/AdminStatsGrid';
import { AdminUsersTable } from '@/features/admin/components/AdminUsersTable';
import { ConfirmDialog, LoadingBlock, PageHeader } from '@/features/shared/ui';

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
      <div className="min-h-screen bg-gray-100 p-4 sm:p-6 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl space-y-8">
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
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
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

          <Card className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
            <CardHeader>
              <CardTitle className="text-xl text-gray-900 dark:text-white">
                Users ({filteredUsers.length})
              </CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                All registered users and their platform statistics
              </CardDescription>
            </CardHeader>
            <CardContent>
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
      <Toaster position="top-right" richColors />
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
