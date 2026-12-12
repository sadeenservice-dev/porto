import firebaseConfig from '../firebase-applet-config.json';
import {
  createDefaultPortfolioDocument,
  createDefaultProjects,
} from './portfolio-defaults';
import { slugify } from './admin-helpers';
import {
  normalizeProjectFeatures,
  normalizeProjectScreenshots,
  normalizeProjectStory,
  normalizeTechnicalDetails,
  toPublicProject,
} from './project-showcase';
import type {
  CmsProjectItem,
  PortfolioDocumentData,
  PortfolioPayload,
} from './portfolio-types';

type FirestoreRestValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreRestValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreRestValue> } };

interface FirestoreRestDocument {
  name?: string;
  fields?: Record<string, FirestoreRestValue>;
}

interface FirestoreRunQueryRow {
  document?: FirestoreRestDocument;
}

export function decodeFirestoreValue(
  value: FirestoreRestValue | undefined
): unknown {
  if (!value || typeof value !== 'object') return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('doubleValue' in value) return value.doubleValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) {
    return (value.arrayValue.values ?? []).map((item) =>
      decodeFirestoreValue(item)
    );
  }
  if ('mapValue' in value) {
    return decodeFirestoreFields(value.mapValue.fields);
  }
  return undefined;
}

export function decodeFirestoreFields(
  fields: Record<string, FirestoreRestValue> | undefined
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  if (!fields) return result;
  for (const [key, val] of Object.entries(fields)) {
    result[key] = decodeFirestoreValue(val);
  }
  return result;
}

export function buildPublishedProjectsQueryBody() {
  return {
    structuredQuery: {
      from: [{ collectionId: 'projects' }],
      where: {
        compositeFilter: {
          op: 'AND',
          filters: [
            {
              fieldFilter: {
                field: { fieldPath: 'published' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
            {
              fieldFilter: {
                field: { fieldPath: 'visible' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
          ],
        },
      },
    },
  };
}

export function normalizePublishedPortfolioDoc(
  raw: Record<string, unknown>
): PortfolioDocumentData {
  const fallback = createDefaultPortfolioDocument('published');
  const rawSettings = (raw.settings as Record<string, unknown>) ?? {};
  const rawVisibility =
    (rawSettings.sectionVisibility as Record<string, boolean>) ?? {};

  return {
    stateKey: 'published',
    personalInfo: {
      ...fallback.personalInfo,
      ...((raw.personalInfo as Record<string, unknown>) ?? {}),
    },
    hero: {
      ...fallback.hero,
      ...((raw.hero as Record<string, unknown>) ?? {}),
    },
    about: {
      ...fallback.about,
      ...((raw.about as Record<string, unknown>) ?? {}),
    },
    workingApproach: {
      ...fallback.workingApproach,
      ...((raw.workingApproach as Record<string, unknown>) ?? {}),
    },
    skills: Array.isArray(raw.skills)
      ? (raw.skills as PortfolioDocumentData['skills'])
      : fallback.skills,
    services: Array.isArray(raw.services)
      ? (raw.services as PortfolioDocumentData['services'])
      : fallback.services,
    contactInfo: {
      ...fallback.contactInfo,
      ...((raw.contactInfo as Record<string, unknown>) ?? {}),
    },
    settings: {
      ...fallback.settings,
      ...rawSettings,
      sectionVisibility: {
        ...fallback.settings.sectionVisibility,
        ...rawVisibility,
      },
    },
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}

export function normalizePublishedProjectDoc(
  id: string,
  raw: Record<string, unknown>
): CmsProjectItem {
  const name = typeof raw.name === 'string' ? raw.name : 'Untitled Project';
  const galleryImages = Array.isArray(raw.galleryImages)
    ? raw.galleryImages.filter((g): g is string => typeof g === 'string')
    : [];
  const screenshots = normalizeProjectScreenshots(
    raw.screenshots,
    galleryImages,
    name
  );
  const liveUrl = typeof raw.liveUrl === 'string' ? raw.liveUrl : '';
  const liveDemoPublic =
    typeof raw.liveDemoPublic === 'boolean'
      ? raw.liveDemoPublic
      : Boolean(liveUrl.trim());
  const adminDemoUrl =
    typeof raw.adminDemoUrl === 'string' ? raw.adminDemoUrl : '';
  const adminDemoPublic =
    typeof raw.adminDemoPublic === 'boolean' ? raw.adminDemoPublic : false;
  const adminDemoNote =
    typeof raw.adminDemoNote === 'string' ? raw.adminDemoNote : '';

  const isLegacyUnmigrated =
    raw.story === undefined &&
    raw.technicalDetails === undefined &&
    raw.features === undefined;
  const rawSlug = typeof raw.slug === 'string' ? raw.slug : slugify(id);
  const legacyDefault = isLegacyUnmigrated
    ? createDefaultProjects().find(
        (d) => d.id === id || d.slug === rawSlug
      )
    : undefined;

  const fullDescription =
    typeof raw.fullDescription === 'string' && raw.fullDescription.trim()
      ? raw.fullDescription
      : legacyDefault?.fullDescription ?? '';

  return toPublicProject({
    id,
    slug: rawSlug,
    name,
    category:
      typeof raw.category === 'string' ? raw.category : 'Web Development',
    filterKey:
      raw.filterKey === 'saas' ||
      raw.filterKey === 'ecommerce' ||
      raw.filterKey === 'web' ||
      raw.filterKey === 'other'
        ? raw.filterKey
        : 'saas',
    shortDescription:
      typeof raw.shortDescription === 'string' ? raw.shortDescription : '',
    fullDescription,
    technologies: Array.isArray(raw.technologies)
      ? raw.technologies.filter((t): t is string => typeof t === 'string')
      : [],
    focusAreas: Array.isArray(raw.focusAreas)
      ? raw.focusAreas.filter((f): f is string => typeof f === 'string')
      : [],
    thumbnailImage:
      typeof raw.thumbnailImage === 'string' ? raw.thumbnailImage : '',
    coverImage: typeof raw.coverImage === 'string' ? raw.coverImage : '',
    galleryImages,
    screenshots,
    liveUrl,
    liveDemoPublic,
    adminDemoUrl,
    adminDemoPublic,
    adminDemoNote,
    githubUrl: typeof raw.githubUrl === 'string' ? raw.githubUrl : '',
    technicalDetails: isLegacyUnmigrated && legacyDefault
      ? legacyDefault.technicalDetails
      : normalizeTechnicalDetails(raw.technicalDetails),
    features: isLegacyUnmigrated && legacyDefault
      ? legacyDefault.features
      : normalizeProjectFeatures(raw.features),
    story: isLegacyUnmigrated && legacyDefault
      ? legacyDefault.story
      : normalizeProjectStory(raw.story),
    status:
      raw.status === 'In Development' ||
      raw.status === 'Completed' ||
      raw.status === 'Archived'
        ? raw.status
        : 'In Development',
    featured: Boolean(raw.featured),
    displayOrder: typeof raw.displayOrder === 'number' ? raw.displayOrder : 0,
    visible: raw.visible !== false,
    published: Boolean(raw.published),
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  });
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit & { next?: { revalidate: number } },
  timeoutMs: number
): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches public, published portfolio data on the server via Cloud Firestore REST API.
 * Uses a structured `:runQuery` with `published == true` and `visible == true` so it
 * complies strictly with deployed Firestore security rules without shipping Firebase SDK
 * to public visitors.
 */
export async function fetchPublishedPortfolioServer(): Promise<PortfolioPayload> {
  const defaultDoc = createDefaultPortfolioDocument('published');
  const defaultProjects = createDefaultProjects();

  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  if (!projectId || !firestoreDatabaseId) {
    return { content: defaultDoc, projects: defaultProjects };
  }

  const baseUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    projectId
  )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents`;
  const keyParam = apiKey ? `?key=${encodeURIComponent(apiKey)}` : '';

  const [docRes, projectsRes] = await Promise.all([
    fetchWithTimeout(
      `${baseUrl}/portfolio/published${keyParam}`,
      { method: 'GET', next: { revalidate: 30 } },
      1800
    ),
    fetchWithTimeout(
      `${baseUrl}:runQuery${keyParam}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPublishedProjectsQueryBody()),
        next: { revalidate: 30 },
      },
      1800
    ),
  ]);

  let hasPublishedDoc = false;
  let content = defaultDoc;

  if (docRes && docRes.ok) {
    try {
      const json = (await docRes.json()) as FirestoreRestDocument;
      if (json.fields) {
        hasPublishedDoc = true;
        content = normalizePublishedPortfolioDoc(
          decodeFirestoreFields(json.fields)
        );
      }
    } catch {
      // Keep default document on parse error
    }
  }

  let projectsQuerySucceeded = false;
  let fetchedProjects: CmsProjectItem[] = [];

  if (projectsRes && projectsRes.ok) {
    try {
      const rows = (await projectsRes.json()) as FirestoreRunQueryRow[];
      if (Array.isArray(rows)) {
        projectsQuerySucceeded = true;
        fetchedProjects = rows
          .filter((row): row is { document: FirestoreRestDocument } =>
            Boolean(row.document?.fields)
          )
          .map((row) => {
            const id = row.document.name?.split('/').pop() ?? '';
            return normalizePublishedProjectDoc(
              id,
              decodeFirestoreFields(row.document.fields)
            );
          })
          .filter((p) => p.published && p.visible && p.status !== 'Archived')
          .sort((a, b) => a.displayOrder - b.displayOrder);
      }
    } catch {
      projectsQuerySucceeded = false;
    }
  }

  if (!hasPublishedDoc && fetchedProjects.length === 0) {
    return { content: defaultDoc, projects: defaultProjects };
  }

  // If the projects query itself failed or returned empty before seeding, fall back safely.
  const finalProjects =
    projectsQuerySucceeded && (fetchedProjects.length > 0 || hasPublishedDoc)
      ? fetchedProjects
      : defaultProjects;

  return { content, projects: finalProjects };
}
