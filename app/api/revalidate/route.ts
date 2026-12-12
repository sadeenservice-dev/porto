import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/firebase-admin-auth';
import { revalidatePortfolioCache } from '@/lib/backend/cache';
import { toSafeErrorResponse } from '@/lib/backend/errors';

export async function POST(request: Request) {
  try {
    const authResult = await verifyAdminRequest(request);
    if (!authResult.ok) {
      return NextResponse.json(
        { error: authResult.error },
        { status: authResult.status }
      );
    }

    revalidatePortfolioCache();

    return NextResponse.json(
      { revalidated: true, timestamp: new Date().toISOString() },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return toSafeErrorResponse('api/revalidate', error);
  }
}
