import { NextResponse } from 'next/server';
import { readFile, unlink } from 'node:fs/promises';
import path from 'node:path';
import { verifyAdminRequest } from '@/lib/firebase-admin-auth';
import { findMediaReferences } from '@/lib/admin-helpers';
import { getPublishedPortfolio } from '@/lib/backend/repository';

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|gif|ico)$/;

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  ico: 'image/x-icon',
};

function resolveSafeUploadPath(filename: string): string | null {
  if (!SAFE_FILENAME_REGEX.test(filename)) return null;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
  return resolved;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  const targetPath = resolveSafeUploadPath(filename);
  if (!targetPath) {
    return NextResponse.json({ error: 'Invalid media identifier.' }, { status: 400 });
  }

  const ext = filename.split('.').pop()?.toLowerCase() ?? 'png';
  const contentType = EXT_TO_MIME[ext] ?? 'application/octet-stream';

  try {
    const fileBuffer = await readFile(targetPath);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Media asset not found.' }, { status: 404 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const authResult = await verifyAdminRequest(request);
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status }
    );
  }

  const { filename } = await context.params;
  const targetPath = resolveSafeUploadPath(filename);
  if (!targetPath) {
    return NextResponse.json({ error: 'Invalid media identifier.' }, { status: 400 });
  }

  // Server-side safeguard: never delete an asset still referenced by published content
  const assetUrl = `/api/media/${filename}`;
  const published = await getPublishedPortfolio();
  const activeRefs = findMediaReferences(
    assetUrl,
    published.content,
    published.projects
  );
  if (activeRefs.length > 0) {
    return NextResponse.json(
      {
        error: `Cannot delete this image because it is currently used in: ${activeRefs.join(', ')}.`,
        references: activeRefs,
      },
      { status: 409 }
    );
  }

  try {
    await unlink(targetPath);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      return NextResponse.json({ deleted: true });
    }
    return NextResponse.json(
      { error: 'Unable to delete media file.' },
      { status: 500 }
    );
  }
}
