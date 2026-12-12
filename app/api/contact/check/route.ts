import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createRateLimiter } from '@/lib/admin-helpers';

// Allow up to 5 contact submissions per 15 minutes per client IP
const contactRateLimiter = createRateLimiter(5, 15 * 60 * 1000);

const contactSchema = z.object({
  senderName: z.string().trim().min(1, 'Please enter your name.').max(120),
  senderEmail: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .max(200),
  subject: z.string().trim().min(1, 'Please enter a subject.').max(180),
  serviceInterest: z.string().trim().max(120).optional().default(''),
  stage: z.string().trim().max(120).optional().default(''),
  message: z
    .string()
    .trim()
    .min(5, 'Please write a short message (at least 5 characters).')
    .max(4000, 'Message is too long (maximum 4000 characters).'),
  website: z.string().optional().default(''), // Honeypot field
});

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
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid request payload.' },
      { status: 400 }
    );
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Invalid input.';
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  // Honeypot spam protection: bots filling hidden "website" field are silently rejected
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { error: 'Spam protection triggered. Please try again.' },
      { status: 400 }
    );
  }

  const clientKey = extractClientKey(request);
  const rateCheck = contactRateLimiter.check(clientKey);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      {
        error: `Too many messages sent recently. Please try again in ${Math.ceil(
          rateCheck.retryAfterSec / 60
        )} minute(s).`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(rateCheck.retryAfterSec) },
      }
    );
  }

  return NextResponse.json({ ok: true });
}
