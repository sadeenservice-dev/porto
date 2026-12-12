import { NextResponse } from 'next/server';
import { createRateLimiter } from '@/lib/admin-helpers';
import { BackendError, toSafeErrorResponse } from '@/lib/backend/errors';
import { submitContactMessage } from '@/lib/backend/repository';

// Allow up to 5 contact submissions per 15 minutes per client IP
const contactRateLimiter = createRateLimiter(5, 15 * 60 * 1000);

function extractClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  return 'local-client';
}

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new BackendError('VALIDATION_ERROR', 'Invalid request payload.', 400);
    }

    const clientKey = extractClientKey(request);
    const rateCheck = contactRateLimiter.check(clientKey);
    if (!rateCheck.allowed) {
      throw new BackendError(
        'RATE_LIMITED',
        `Too many messages sent recently. Please try again in ${Math.ceil(
          rateCheck.retryAfterSec / 60
        )} minute(s).`,
        429,
        { retryAfterSec: rateCheck.retryAfterSec }
      );
    }

    const result = await submitContactMessage(body);
    return NextResponse.json(
      { ok: true, id: result.id },
      { status: 201, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    return toSafeErrorResponse('api/contact', error);
  }
}
