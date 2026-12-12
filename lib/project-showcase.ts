import { isSafeUrl, sanitizeText } from './admin-helpers';
import type {
  CmsProjectItem,
  ProjectFeatureItem,
  ProjectScreenshotItem,
  ProjectStoryData,
  ProjectTechnicalDetails,
} from './portfolio-types';

export function createEmptyTechnicalDetails(): ProjectTechnicalDetails {
  return {
    frontend: { technologies: [], details: '' },
    backend: { technologies: [], details: '' },
    database: { technologies: [], details: '' },
    authentication: { technologies: [], details: '' },
    additionalTools: { technologies: [], details: '' },
  };
}

export function createEmptyProjectStory(): ProjectStoryData {
  return {
    whatItIs: '',
    whyBuilt: '',
    problemStatement: '',
    targetUsers: '',
    objectives: '',
    howItWorks: '',
    developmentProcess: '',
    technicalDecisions: '',
    challengesAndSolutions: '',
  };
}

/**
 * Checks whether a URL points to the portfolio's own personal admin dashboard,
 * preventing accidental exposure of /admin through project demo fields.
 */
export function isPortfolioSelfAdminUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (/^\/admin(?:[/?#]|$)/i.test(trimmed)) return true;

  try {
    const parsed = new URL(trimmed);
    const path = parsed.pathname.toLowerCase();
    // Block localhost/loopback or self-hosted /admin paths
    if (
      (parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname === '0.0.0.0') &&
      /^\/admin(?:\/|$)/i.test(path)
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Strictly validates public external project links (Live Demo, Admin Demo, GitHub).
 * Only allows http(s) URLs and explicitly blocks relative /admin routes or unsafe schemes.
 */
export function isSafePublicProjectLink(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (isPortfolioSelfAdminUrl(trimmed)) return false;
  return isSafeUrl(trimmed, { allowRelative: false });
}

export function normalizeTechnicalDetails(
  raw: unknown
): ProjectTechnicalDetails {
  const empty = createEmptyTechnicalDetails();
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;

  const parseSection = (value: unknown) => {
    if (!value || typeof value !== 'object') {
      return { technologies: [], details: '' };
    }
    const rec = value as Record<string, unknown>;
    const technologies = Array.isArray(rec.technologies)
      ? rec.technologies
          .filter((item): item is string => typeof item === 'string')
          .map((item) => sanitizeText(item, 60))
          .filter(Boolean)
          .slice(0, 15)
      : [];
    const details =
      typeof rec.details === 'string' ? sanitizeText(rec.details, 1000) : '';
    return { technologies, details };
  };

  return {
    frontend: parseSection(obj.frontend),
    backend: parseSection(obj.backend),
    database: parseSection(obj.database),
    authentication: parseSection(obj.authentication),
    additionalTools: parseSection(obj.additionalTools),
  };
}

export function normalizeProjectStory(raw: unknown): ProjectStoryData {
  const empty = createEmptyProjectStory();
  if (!raw || typeof raw !== 'object') return empty;
  const obj = raw as Record<string, unknown>;

  const pick = (key: keyof ProjectStoryData, maxLen: number) =>
    typeof obj[key] === 'string' ? sanitizeText(obj[key], maxLen) : '';

  return {
    whatItIs: pick('whatItIs', 1200),
    whyBuilt: pick('whyBuilt', 1200),
    problemStatement: pick('problemStatement', 1200),
    targetUsers: pick('targetUsers', 800),
    objectives: pick('objectives', 1200),
    howItWorks: pick('howItWorks', 1200),
    developmentProcess: pick('developmentProcess', 1500),
    technicalDecisions: pick('technicalDecisions', 1500),
    challengesAndSolutions: pick('challengesAndSolutions', 1500),
  };
}

export function normalizeProjectFeatures(raw: unknown): ProjectFeatureItem[] {
  if (!Array.isArray(raw)) return [];
  const items: ProjectFeatureItem[] = [];
  for (let i = 0; i < raw.length && items.length < 12; i += 1) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const title =
      typeof rec.title === 'string' ? sanitizeText(rec.title, 120) : '';
    const description =
      typeof rec.description === 'string'
        ? sanitizeText(rec.description, 600)
        : '';
    const rawImg =
      typeof rec.imageUrl === 'string' ? sanitizeText(rec.imageUrl, 500) : '';
    const imageUrl =
      rawImg && isSafeUrl(rawImg, { allowRelative: true }) ? rawImg : '';
    if (!title && !description) continue;
    items.push({
      id:
        typeof rec.id === 'string' && rec.id.trim()
          ? sanitizeText(rec.id, 80)
          : `feat-${i + 1}`,
      title: title || `Feature ${i + 1}`,
      description,
      imageUrl,
    });
  }
  return items;
}

export function normalizeProjectScreenshots(
  rawScreenshots: unknown,
  legacyGalleryImages: string[] = [],
  projectName = 'Project'
): ProjectScreenshotItem[] {
  const result: ProjectScreenshotItem[] = [];
  const seenUrls = new Set<string>();

  if (Array.isArray(rawScreenshots)) {
    for (let i = 0; i < rawScreenshots.length && result.length < 12; i += 1) {
      const entry = rawScreenshots[i];
      if (!entry || typeof entry !== 'object') continue;
      const rec = entry as Record<string, unknown>;
      const url = typeof rec.url === 'string' ? sanitizeText(rec.url, 500) : '';
      if (!url || !isSafeUrl(url, { allowRelative: true }) || seenUrls.has(url)) {
        continue;
      }
      seenUrls.add(url);
      result.push({
        id:
          typeof rec.id === 'string' && rec.id.trim()
            ? sanitizeText(rec.id, 80)
            : `shot-${i + 1}`,
        url,
        caption:
          typeof rec.caption === 'string' ? sanitizeText(rec.caption, 240) : '',
        alt:
          typeof rec.alt === 'string' && rec.alt.trim()
            ? sanitizeText(rec.alt, 180)
            : `${projectName} screenshot ${result.length + 1}`,
      });
    }
  }

  for (const legacyUrl of legacyGalleryImages) {
    if (result.length >= 12) break;
    const cleaned = sanitizeText(legacyUrl, 500);
    if (
      !cleaned ||
      !isSafeUrl(cleaned, { allowRelative: true }) ||
      seenUrls.has(cleaned)
    ) {
      continue;
    }
    seenUrls.add(cleaned);
    result.push({
      id: `shot-${result.length + 1}`,
      url: cleaned,
      caption: '',
      alt: `${projectName} screenshot ${result.length + 1}`,
    });
  }

  return result;
}

export interface TechnicalSectionView {
  key: keyof ProjectTechnicalDetails;
  label: string;
  technologies: string[];
  details: string;
}

const TECH_SECTION_LABELS: {
  key: keyof ProjectTechnicalDetails;
  label: string;
}[] = [
  { key: 'frontend', label: 'Frontend' },
  { key: 'backend', label: 'Backend' },
  { key: 'database', label: 'Database' },
  { key: 'authentication', label: 'Authentication' },
  { key: 'additionalTools', label: 'Additional Tools' },
];

/**
 * Returns only the technical breakdown categories that have actual content for this project.
 */
export function getVisibleTechnicalSections(
  technicalDetails: ProjectTechnicalDetails
): TechnicalSectionView[] {
  return TECH_SECTION_LABELS.map(({ key, label }) => ({
    key,
    label,
    technologies: technicalDetails[key].technologies,
    details: technicalDetails[key].details,
  })).filter(
    (section) =>
      section.technologies.length > 0 || section.details.trim().length > 0
  );
}

/**
 * Resolves the best safe preview image for card thumbnails or detail covers.
 */
export function getProjectThumbnailUrl(project: CmsProjectItem): string {
  if (
    project.thumbnailImage.trim() &&
    isSafeUrl(project.thumbnailImage, { allowRelative: true })
  ) {
    return project.thumbnailImage.trim();
  }
  if (
    project.coverImage.trim() &&
    isSafeUrl(project.coverImage, { allowRelative: true })
  ) {
    return project.coverImage.trim();
  }
  return '';
}

export function getProjectCoverUrl(project: CmsProjectItem): string {
  if (
    project.coverImage.trim() &&
    isSafeUrl(project.coverImage, { allowRelative: true })
  ) {
    return project.coverImage.trim();
  }
  if (
    project.thumbnailImage.trim() &&
    isSafeUrl(project.thumbnailImage, { allowRelative: true })
  ) {
    return project.thumbnailImage.trim();
  }
  return '';
}

/**
 * Returns a strict public-safe projection of a project item.
 * - Strips non-public Live Demo / Admin Demo URLs and notes
 * - Blocks unsafe schemes and self-referencing portfolio /admin links
 * - Removes internal audit fields like `updatedBy`
 */
export function toPublicProject(project: CmsProjectItem): CmsProjectItem {
  const safeThumbnail =
    project.thumbnailImage.trim() &&
    isSafeUrl(project.thumbnailImage, { allowRelative: true })
      ? project.thumbnailImage.trim()
      : '';
  const safeCover =
    project.coverImage.trim() &&
    isSafeUrl(project.coverImage, { allowRelative: true })
      ? project.coverImage.trim()
      : '';

  const safeLiveUrl =
    project.liveDemoPublic && isSafePublicProjectLink(project.liveUrl)
      ? project.liveUrl.trim()
      : '';
  const safeAdminDemoUrl =
    project.adminDemoPublic && isSafePublicProjectLink(project.adminDemoUrl)
      ? project.adminDemoUrl.trim()
      : '';
  const safeGithubUrl = isSafePublicProjectLink(project.githubUrl)
    ? project.githubUrl.trim()
    : '';

  const safeScreenshots = normalizeProjectScreenshots(
    project.screenshots,
    project.galleryImages,
    project.name
  );

  const safeFeatures = normalizeProjectFeatures(project.features);

  return {
    id: project.id,
    slug: project.slug,
    name: project.name,
    category: project.category,
    filterKey: project.filterKey,
    shortDescription: project.shortDescription,
    fullDescription: project.fullDescription,
    technologies: project.technologies,
    focusAreas: project.focusAreas,
    thumbnailImage: safeThumbnail,
    coverImage: safeCover,
    galleryImages: safeScreenshots.map((s) => s.url),
    screenshots: safeScreenshots,
    liveUrl: safeLiveUrl,
    liveDemoPublic: Boolean(safeLiveUrl),
    adminDemoUrl: safeAdminDemoUrl,
    adminDemoPublic: Boolean(safeAdminDemoUrl),
    adminDemoNote: safeAdminDemoUrl ? project.adminDemoNote.trim() : '',
    githubUrl: safeGithubUrl,
    technicalDetails: normalizeTechnicalDetails(project.technicalDetails),
    features: safeFeatures,
    story: normalizeProjectStory(project.story),
    status: project.status,
    featured: Boolean(project.featured),
    displayOrder: project.displayOrder,
    visible: Boolean(project.visible),
    published: Boolean(project.published),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}
