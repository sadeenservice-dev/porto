import type {
  CmsProjectItem,
  ContactInfoData,
  PortfolioDocumentData,
  SkillCategory,
  SkillItem,
} from './portfolio-types';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/x-icon',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function slugify(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.slice(0, 120) || 'project';
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isSafeUrl(
  rawUrl: string,
  options: { allowRelative?: boolean; allowMailto?: boolean } = {}
): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true; // Empty optional URL is valid (treated as unset)

  if (options.allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !trimmed.includes('..');
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return true;
    }
    if (options.allowMailto && parsed.protocol === 'mailto:') {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isValidEmailAddress(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed.length < 5 || trimmed.length > 200) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function validateImageMagicBytes(
  bytes: Uint8Array,
  declaredMime: string
): { valid: boolean; detectedExt?: string; reason?: string } {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(declaredMime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return { valid: false, reason: 'Unsupported image MIME type.' };
  }

  if (bytes.length < 4) {
    return { valid: false, reason: 'Image file is empty or truncated.' };
  }

  if (bytes.length > MAX_IMAGE_SIZE_BYTES) {
    return { valid: false, reason: 'Image exceeds the 5 MB limit.' };
  }

  // JPEG: FF D8 FF
  if (declaredMime === 'image/jpeg') {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return { valid: true, detectedExt: 'jpg' };
    }
    return { valid: false, reason: 'File signature does not match JPEG.' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (declaredMime === 'image/png') {
    if (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      return { valid: true, detectedExt: 'png' };
    }
    return { valid: false, reason: 'File signature does not match PNG.' };
  }

  // GIF: 47 49 46 38
  if (declaredMime === 'image/gif') {
    if (
      bytes[0] === 0x47 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x38
    ) {
      return { valid: true, detectedExt: 'gif' };
    }
    return { valid: false, reason: 'File signature does not match GIF.' };
  }

  // WEBP: RIFF....WEBP
  if (declaredMime === 'image/webp') {
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      return { valid: true, detectedExt: 'webp' };
    }
    return { valid: false, reason: 'File signature does not match WebP.' };
  }

  // ICO: 00 00 01 00
  if (declaredMime === 'image/x-icon') {
    if (bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) {
      return { valid: true, detectedExt: 'ico' };
    }
    return { valid: false, reason: 'File signature does not match ICO.' };
  }

  return { valid: false, reason: 'Unsupported image format.' };
}

export function findMediaReferences(
  assetUrl: string,
  publishedDoc: PortfolioDocumentData | null,
  publishedProjects: CmsProjectItem[]
): string[] {
  const normalized = assetUrl.trim();
  if (!normalized) return [];

  const refs: string[] = [];

  if (publishedDoc) {
    if (publishedDoc.personalInfo.profileImage === normalized) {
      refs.push('Published Personal Profile Image');
    }
    if (publishedDoc.hero.portraitImage === normalized) {
      refs.push('Published Hero Portrait');
    }
    if (publishedDoc.settings.faviconUrl === normalized) {
      refs.push('Published Favicon');
    }
    if (publishedDoc.settings.ogImageUrl === normalized) {
      refs.push('Published Social Share Image');
    }
  }

  for (const project of publishedProjects) {
    if (!project.published) continue;
    if (project.thumbnailImage === normalized) {
      refs.push(`Published Project "${project.name}" Thumbnail`);
    }
    if (project.coverImage === normalized) {
      refs.push(`Published Project "${project.name}" Cover`);
    }
    if (
      project.galleryImages.includes(normalized) ||
      project.screenshots.some((shot) => shot.url === normalized)
    ) {
      refs.push(`Published Project "${project.name}" Gallery`);
    }
    if (project.features.some((feat) => feat.imageUrl === normalized)) {
      refs.push(`Published Project "${project.name}" Feature Image`);
    }
  }

  return refs;
}

function stripVolatilePortfolioMeta(doc: PortfolioDocumentData | null): string {
  if (!doc) return '';
  const { updatedAt, updatedBy, stateKey, ...rest } = doc;
  void updatedAt;
  void updatedBy;
  void stateKey;
  return JSON.stringify(rest);
}

function stripVolatileProjectsMeta(projects: CmsProjectItem[]): string {
  const sorted = [...projects]
    .sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id))
    .map(({ createdAt, updatedAt, updatedBy, ...rest }) => {
      void createdAt;
      void updatedAt;
      void updatedBy;
      return rest;
    });
  return JSON.stringify(sorted);
}

export function hasUnpublishedDraftChanges(
  draftDoc: PortfolioDocumentData | null,
  publishedDoc: PortfolioDocumentData | null,
  draftProjects: CmsProjectItem[],
  publishedProjects: CmsProjectItem[]
): boolean {
  if (!draftDoc || !publishedDoc) return false;
  if (stripVolatilePortfolioMeta(draftDoc) !== stripVolatilePortfolioMeta(publishedDoc)) {
    return true;
  }

  const publishedDraftSubset = draftProjects.filter((p) => p.published);
  const livePublishedSubset = publishedProjects.filter((p) => p.published);

  return (
    stripVolatileProjectsMeta(publishedDraftSubset) !==
    stripVolatileProjectsMeta(livePublishedSubset)
  );
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface GroupedSkillsBlock {
  id: string;
  category: SkillCategory;
  title: string;
  subtitle: string;
  skills: SkillItem[];
}

const CATEGORY_META: Record<
  SkillCategory,
  { id: string; title: string; subtitle: string }
> = {
  Frontend: {
    id: 'frontend',
    title: 'Frontend Development',
    subtitle: 'UI & web apps',
  },
  Backend: {
    id: 'backend',
    title: 'Backend Development',
    subtitle: 'APIs & server logic',
  },
  Database: {
    id: 'database',
    title: 'Database',
    subtitle: 'Data & storage',
  },
  Tools: {
    id: 'auth-tools',
    title: 'Authentication & Tools',
    subtitle: 'Auth & workflow',
  },
};

export function groupVisibleSkills(skills: SkillItem[]): GroupedSkillsBlock[] {
  const categories: SkillCategory[] = ['Frontend', 'Backend', 'Database', 'Tools'];
  const visible = skills
    .filter((s) => s.visible && s.name.trim().length > 0)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return categories
    .map((category) => ({
      ...CATEGORY_META[category],
      category,
      skills: visible.filter((item) => item.category === category),
    }))
    .filter((group) => group.skills.length > 0);
}

export interface ValidContactMethod {
  id: string;
  label: string;
  href: string;
  external: boolean;
}

export function getValidContactLinks(
  contactInfo: ContactInfoData
): ValidContactMethod[] {
  const results: ValidContactMethod[] = [];

  if (contactInfo.email.trim() && isValidEmailAddress(contactInfo.email)) {
    results.push({
      id: 'email',
      label: contactInfo.email.trim(),
      href: `mailto:${contactInfo.email.trim()}`,
      external: false,
    });
  }

  if (contactInfo.githubUrl.trim() && isSafeUrl(contactInfo.githubUrl)) {
    results.push({
      id: 'github',
      label: 'GitHub',
      href: contactInfo.githubUrl.trim(),
      external: true,
    });
  }

  if (contactInfo.linkedinUrl.trim() && isSafeUrl(contactInfo.linkedinUrl)) {
    results.push({
      id: 'linkedin',
      label: 'LinkedIn',
      href: contactInfo.linkedinUrl.trim(),
      external: true,
    });
  }

  for (const link of contactInfo.otherLinks) {
    if (link.label.trim() && link.url.trim() && isSafeUrl(link.url)) {
      results.push({
        id: link.id,
        label: link.label.trim(),
        href: link.url.trim(),
        external: true,
      });
    }
  }

  return results;
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();

  return {
    check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
      const timestamps = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);

      if (timestamps.length >= maxRequests) {
        const oldest = timestamps[0] ?? now;
        const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
        hits.set(key, timestamps);
        return { allowed: false, retryAfterSec };
      }

      timestamps.push(now);
      hits.set(key, timestamps);

      // Keep memory bounded under bursty traffic
      if (hits.size > 5000) {
        for (const [k, list] of hits.entries()) {
          if (list.every((ts) => now - ts >= windowMs)) {
            hits.delete(k);
          }
        }
      }

      return { allowed: true, retryAfterSec: 0 };
    },
    reset() {
      hits.clear();
    },
  };
}
