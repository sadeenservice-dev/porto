import { NextResponse } from 'next/server';
import { toSafeErrorResponse } from '@/lib/backend/errors';
import { getPublishedPortfolio } from '@/lib/backend/repository';

export async function GET() {
  try {
    const payload = await getPublishedPortfolio();
    return NextResponse.json(payload, {
      status: 200,
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (error) {
    return toSafeErrorResponse('api/portfolio', error);
  }
}
