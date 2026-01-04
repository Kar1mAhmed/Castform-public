import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { getAllPlans } from '@/lib/plans';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  try {
    const plans = getAllPlans();
    return NextResponse.json({ plans });
  } catch (error) {
    console.error('Error fetching plans:', error);
    return NextResponse.json({ error: 'Failed to fetch plans' }, { status: 500 });
  }
}
