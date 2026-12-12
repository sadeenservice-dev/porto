import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { verifyAdminRequest } from '@/lib/firebase-admin-auth';
import {
  createRateLimiter,
  MAX_IMAGE_SIZE_BYTES,
  validateImageMagicBytes,
} from '@/lib/admin-helpers';

const uploadRateLimiter = createRateLimiter(30, 10 * 60 * 1000);
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

export async function POST(request: Request) {
  const authResult = await verifyAdminRequest(request);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const rateCheck = uploadRateLimiter.check(authResult.user.uid);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: 'Upload rate limit exceeded. Please wait before uploading more files.' },
      { status: 429, headers: { 'Retry-After': String(rateCheck.retryAfterSec) } }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: 'Expected multipart form data.' },
      { status: 400 }
    );
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: 'Missing image file.' },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    return NextResponse.json(
      { error: 'Image must be between 1 byte and 5 MB.' },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);

  const signature = validateImageMagicBytes(bytes, file.type);
  if (!signature.valid || !signature.detectedExt) {
    return NextResponse.json(
      { error: signature.reason || 'Invalid image file.' },
      { status: 400 }
    );
  }

  const storageKey = `${randomUUID().replace(/-/g, '')}.${signature.detectedExt}`;
  const targetPath = path.resolve(UPLOADS_DIR, storageKey);

  // Strict directory confinement check
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    return NextResponse.json({ error: 'Invalid upload path.' }, { status: 400 });
  }

  await mkdir(UPLOADS_DIR, { recursive: true });
  await writeFile(targetPath, Buffer.from(bytes));

  return NextResponse.json({
    storageKey,
    url: `/api/media/${storageKey}`,
    mimeType: file.type,
    sizeBytes: bytes.length,
  });
}
