import { NextResponse } from 'next/server';
import { BackendError, toSafeErrorResponse } from '@/lib/backend/errors';
import { getProjectBySlug } from '@/lib/backend/repository';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const project = await getProjectBySlug(slug);
    if (!project) {
      throw new BackendError('NOT_FOUND', 'Project not found.', 404);
    }

    return NextResponse.json(
      { project },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (error) {
    return toSafeErrorResponse('api/projects/[slug]', error);
  }
}
