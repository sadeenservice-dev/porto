import { NextResponse } from 'next/server';
import { BackendError, toSafeErrorResponse } from '@/lib/backend/errors';
import { getProjects } from '@/lib/backend/repository';

const ALLOWED_CATEGORIES = new Set(['all', 'saas', 'ecommerce', 'web', 'other']);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = (searchParams.get('category') ?? 'all').toLowerCase();
    const featuredOnly = searchParams.get('featured') === 'true';

    if (!ALLOWED_CATEGORIES.has(category)) {
      throw new BackendError(
        'VALIDATION_ERROR',
        'Invalid category filter.',
        400
      );
    }

    const projects = await getProjects({ category, featuredOnly });
    return NextResponse.json(
      { projects, total: projects.length },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (error) {
    return toSafeErrorResponse('api/projects', error);
  }
}
