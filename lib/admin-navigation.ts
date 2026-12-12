import type { AdminSectionKey } from '@/components/admin/OverviewTab';

export type ContentSubTabKey =
  | 'personal'
  | 'hero'
  | 'about'
  | 'approach'
  | 'contact';

export type SkillsSubTabKey = 'skills' | 'services';

export interface AdminDestination {
  tab: AdminSectionKey;
  sub?: ContentSubTabKey | SkillsSubTabKey;
}

export interface AdminQuickLinkItem {
  id: string;
  label: string;
  tab: AdminSectionKey;
  sub?: ContentSubTabKey | SkillsSubTabKey;
  href: string;
}

export const OWNER_SESSION_HINT_KEY = 'portfolio_owner_session_hint';
export const LAST_ADMIN_DEST_KEY = 'portfolio_admin_last_dest';

const VALID_TABS = new Set<AdminSectionKey>([
  'overview',
  'content',
  'projects',
  'skills',
  'messages',
  'media',
  'settings',
]);

const VALID_CONTENT_SUBS = new Set<ContentSubTabKey>([
  'personal',
  'hero',
  'about',
  'approach',
  'contact',
]);

const VALID_SKILLS_SUBS = new Set<SkillsSubTabKey>(['skills', 'services']);

export function buildAdminUrl(
  tab: AdminSectionKey,
  sub?: ContentSubTabKey | SkillsSubTabKey
): string {
  const params = new URLSearchParams();
  params.set('tab', tab);
  if (sub) {
    params.set('sub', sub);
  }
  return `/admin?${params.toString()}`;
}

/**
 * Canonical owner quick-navigation items covering every existing admin page/section.
 */
export const ADMIN_QUICK_LINKS: AdminQuickLinkItem[] = [
  { id: 'overview', label: 'Overview', tab: 'overview', href: buildAdminUrl('overview') },
  { id: 'projects', label: 'Projects', tab: 'projects', href: buildAdminUrl('projects') },
  { id: 'profile', label: 'Profile', tab: 'content', sub: 'personal', href: buildAdminUrl('content', 'personal') },
  { id: 'about', label: 'About', tab: 'content', sub: 'about', href: buildAdminUrl('content', 'about') },
  { id: 'approach', label: 'Working Approach', tab: 'content', sub: 'approach', href: buildAdminUrl('content', 'approach') },
  { id: 'skills', label: 'Skills', tab: 'skills', sub: 'skills', href: buildAdminUrl('skills', 'skills') },
  { id: 'services', label: 'Services', tab: 'skills', sub: 'services', href: buildAdminUrl('skills', 'services') },
  { id: 'media', label: 'Media Library', tab: 'media', href: buildAdminUrl('media') },
  { id: 'messages', label: 'Messages', tab: 'messages', href: buildAdminUrl('messages') },
  { id: 'settings', label: 'Website Settings', tab: 'settings', href: buildAdminUrl('settings') },
];

export function parseAdminDestination(
  search: string | URLSearchParams
): AdminDestination | null {
  const params =
    typeof search === 'string' ? new URLSearchParams(search) : search;
  const rawTab = params.get('tab') as AdminSectionKey | null;
  if (!rawTab || !VALID_TABS.has(rawTab)) {
    return null;
  }

  const rawSub = params.get('sub');
  if (
    rawTab === 'content' &&
    rawSub &&
    VALID_CONTENT_SUBS.has(rawSub as ContentSubTabKey)
  ) {
    return { tab: rawTab, sub: rawSub as ContentSubTabKey };
  }

  if (
    rawTab === 'skills' &&
    rawSub &&
    VALID_SKILLS_SUBS.has(rawSub as SkillsSubTabKey)
  ) {
    return { tab: rawTab, sub: rawSub as SkillsSubTabKey };
  }

  return { tab: rawTab };
}

export function serializeAdminDestination(dest: AdminDestination): string {
  return JSON.stringify(dest);
}

export function deserializeAdminDestination(
  raw: string | null | undefined
): AdminDestination | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AdminDestination>;
    if (!parsed.tab || !VALID_TABS.has(parsed.tab)) return null;
    if (
      parsed.tab === 'content' &&
      parsed.sub &&
      VALID_CONTENT_SUBS.has(parsed.sub as ContentSubTabKey)
    ) {
      return { tab: parsed.tab, sub: parsed.sub as ContentSubTabKey };
    }
    if (
      parsed.tab === 'skills' &&
      parsed.sub &&
      VALID_SKILLS_SUBS.has(parsed.sub as SkillsSubTabKey)
    ) {
      return { tab: parsed.tab, sub: parsed.sub as SkillsSubTabKey };
    }
    return { tab: parsed.tab };
  } catch {
    return null;
  }
}
