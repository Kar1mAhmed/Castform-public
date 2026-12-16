import Image from 'next/image';
import { auth } from '@/lib/auth';
import { Card, CardContent, EmptyState, PageHeader } from '@/components/ui';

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
    <div className="space-y-6">
      <PageHeader title="Profile" description="Your account details." />
      <Card className="max-w-md">
        <CardContent className="space-y-6 pt-6">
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
              <h2 className="truncate text-2xl font-bold tracking-tight text-foreground">
                {user.name}
              </h2>
              <p className="truncate text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <section>
            <h3 className="text-lg font-semibold text-foreground">User Details</h3>
            <dl className="mt-2 divide-y rounded-md border text-sm">
              {details.map((detail) => (
                <div key={detail.label} className="flex justify-between gap-4 px-4 py-3">
                  <dt className="text-muted-foreground">{detail.label}</dt>
                  <dd className="truncate font-medium text-foreground">{detail.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
