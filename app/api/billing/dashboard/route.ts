import { NextRequest, NextResponse } from 'next/server';
import { getEffectiveUserId } from '@/lib/context';
import { getBillingDashboardData } from '@/lib/billing';

export const runtime = 'edge';

export async function GET(req: NextRequest) {
  try {
    const effectiveUserId = await getEffectiveUserId(req);
    const dashboardData = await getBillingDashboardData(effectiveUserId);
    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error('Error fetching billing dashboard data:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
