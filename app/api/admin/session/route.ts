import { NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/firebase-admin-auth';

export const dynamic = 'force-dynamic';

/**
 * Verifies the caller's Firebase ID token server-side against authorized admin rules.
 * Used by both the /admin workspace and the discreet owner-only navbar menu.
 */
export async function GET(request: Request) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { authorized: false, error: auth.error },
      {
        status: auth.status,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  }

  return NextResponse.json(
    {
      authorized: true,
      uid: auth.user.uid,
      email: auth.user.email ?? null,
    },
    {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
    }
  );
}
