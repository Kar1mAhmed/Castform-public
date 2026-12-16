import Image from 'next/image';
import { auth } from '@/lib/auth';
import { EmptyState } from '@/features/shared/ui';

export const runtime = 'edge';

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user) {
    return <EmptyState title="You need to be signed in to view this page." />;
  }

  const { user } = session;
  const details = [
    { label: 'Name', value: user.name },
    { label: 'Email', value: user.email },
  ].filter((detail) => detail.value);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-md overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="space-y-6 p-6">
          <div className="flex items-center gap-4">
            {user.image && (
              <Image
                src={user.image}
                alt={user.name || 'User avatar'}
                width={80}
                height={80}
                className="rounded-full"
              />
            )}
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-bold text-gray-900 dark:text-gray-100">
                {user.name}
              </h1>
              <p className="truncate text-gray-600 dark:text-gray-400">{user.email}</p>
            </div>
          </div>
          <section>
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">User Details</h2>
            <dl className="mt-2 divide-y divide-gray-200 rounded-md border border-gray-200 text-sm dark:divide-gray-700 dark:border-gray-700">
              {details.map((detail) => (
                <div key={detail.label} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-gray-500 dark:text-gray-400">{detail.label}</dt>
                  <dd className="truncate font-medium text-gray-900 dark:text-gray-100">
                    {detail.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
