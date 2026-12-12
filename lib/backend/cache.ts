import { revalidatePath, revalidateTag } from 'next/cache';

export const PORTFOLIO_CACHE_TAGS = {
  all: 'portfolio',
  profile: 'portfolio:profile',
  projects: 'portfolio:projects',
  settings: 'portfolio:settings',
} as const;

export const PUBLIC_PORTFOLIO_REVALIDATE_SEC = 300;

export function revalidatePortfolioCache(
  tags: Array<
    (typeof PORTFOLIO_CACHE_TAGS)[keyof typeof PORTFOLIO_CACHE_TAGS]
  > = [
    PORTFOLIO_CACHE_TAGS.all,
    PORTFOLIO_CACHE_TAGS.profile,
    PORTFOLIO_CACHE_TAGS.projects,
    PORTFOLIO_CACHE_TAGS.settings,
  ]
): void {
  const uniqueTags = new Set(tags);
  for (const tag of uniqueTags) {
    revalidateTag(tag);
  }
  revalidatePath('/');
}
