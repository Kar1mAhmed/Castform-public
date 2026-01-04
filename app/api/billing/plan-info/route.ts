import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getUserPlanInfo } from '@/lib/billing';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const planInfo = await getUserPlanInfo(session.user.id);
    return NextResponse.json(planInfo);
  } catch (error) {
    console.error('Error fetching user plan info:', error);
    return NextResponse.json({ error: 'Failed to fetch plan information' }, { status: 500 });
  }
}
