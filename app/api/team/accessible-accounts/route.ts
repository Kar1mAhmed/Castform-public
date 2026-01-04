import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAccessibleAccounts } from '@/lib/team';

export const runtime = 'edge';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const accounts = await getAccessibleAccounts(session.user.id);
    
    return NextResponse.json({ accounts });
  } catch (error) {
    console.error('Failed to get accessible accounts:', error);
    return NextResponse.json(
      { error: 'Failed to get accessible accounts' },
      { status: 500 }
    );
  }
}
