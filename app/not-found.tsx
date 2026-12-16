import Link from 'next/link';
import { PhoneOff } from 'lucide-react';

import { AuthShell } from './components/auth/AuthShell';
import { Button } from './components/ui/button';

export const runtime = 'edge';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <AuthShell
      icon={PhoneOff}
      tone="neutral"
      title="This page doesn’t exist"
      description="The link may be broken, or the page was moved. Check the address or head back."
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild className="sm:flex-1">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
        <Button asChild variant="outline" className="sm:flex-1">
          <Link href="/">Castform home</Link>
        </Button>
      </div>
    </AuthShell>
  );
}
