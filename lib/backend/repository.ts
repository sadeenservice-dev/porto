import { cache } from 'react';
import { randomUUID } from 'node:crypto';
import {
  createDefaultPortfolioDocument,
  createDefaultProjects,
} from '@/lib/portfolio-defaults';
import { sanitizeText, slugify } from '@/lib/admin-helpers';
import {
  normalizePublishedPortfolioDoc,
  normalizePublishedProjectDoc,
} from '@/lib/portfolio-public-server';
import {
  isSafePublicProjectLink,
  toPublicProject,
} from '@/lib/project-showcase';
import type {
  CmsProjectItem,
  ContactMessageRecord,
  MessageStatus,
  PersonalInfoData,
  PortfolioDocumentData,
  PortfolioPayload,
  ServiceItemData,
  SiteSettingsData,
  SkillItem,
  WorkingApproachData,
} from '@/lib/portfolio-types';
import {
  PORTFOLIO_CACHE_TAGS,
  PUBLIC_PORTFOLIO_REVALIDATE_SEC,
  revalidatePortfolioCache,
} from './cache';
import { BackendError, logBackendError } from './errors';
import {
  decodeFirestoreFields,
  firestoreCommitDocument,
  firestoreDeleteDocument,
  firestoreGetDocument,
  firestoreRunQuery,
} from './firestore-rest';
import {
  contactMessageInputSchema,
  messageStatusSchema,
  paginateItems,
  profileUpdateSchema,
  projectInputSchema,
  siteSettingsSchema,
  skillsListSchema,
  slugSchema,
  workingApproachSchema,
} from './validation';

export interface AdminActorContext {
  uid: string;
  email: string;
  idToken: string;
}

function makeRecordId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

function buildPublishedProjectsStructuredQuery() {
  return {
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
  };
}

/**
 * Per-request deduplicated, tag-cached public portfolio loader.
 * Called by both generateMetadata() and HomePage() with zero duplicate DB reads.
 * Never returns draft or unpublished content, and gracefully falls back if the database is unreachable.
 */
export const getPublishedPortfolio = cache(
  async (): Promise<PortfolioPayload> => {
    const defaultDoc = createDefaultPortfolioDocument('published');
    const defaultProjects = createDefaultProjects();

    try {
      const [portfolioDoc, projectDocs] = await Promise.all([
        firestoreGetDocument('portfolio/published', {
          revalidate: PUBLIC_PORTFOLIO_REVALIDATE_SEC,
          tags: [
            PORTFOLIO_CACHE_TAGS.all,
            PORTFOLIO_CACHE_TAGS.profile,
            PORTFOLIO_CACHE_TAGS.settings,
          ],
          timeoutMs: 1800,
        }),
        firestoreRunQuery(buildPublishedProjectsStructuredQuery(), {
          revalidate: PUBLIC_PORTFOLIO_REVALIDATE_SEC,
          tags: [PORTFOLIO_CACHE_TAGS.all, PORTFOLIO_CACHE_TAGS.projects],
          timeoutMs: 1800,
        }),
      ]);

      const hasPublishedDoc = Boolean(portfolioDoc?.fields);
      const content = hasPublishedDoc
        ? normalizePublishedPortfolioDoc(
            decodeFirestoreFields(portfolioDoc?.fields)
          )
        : defaultDoc;

      const fetchedProjects = projectDocs
        .map((docItem) => {
          const id = docItem.name?.split('/').pop() ?? '';
          return normalizePublishedProjectDoc(
            id,
            decodeFirestoreFields(docItem.fields)
          );
        })
        .filter((p) => p.published && p.visible && p.status !== 'Archived')
        .sort((a, b) => a.displayOrder - b.displayOrder);

      if (!hasPublishedDoc && fetchedProjects.length === 0) {
        return {
          content: defaultDoc,
          projects: defaultProjects.map(toPublicProject),
        };
      }

      return {
        content,
        projects: (fetchedProjects.length > 0 || hasPublishedDoc
          ? fetchedProjects
          : defaultProjects
        ).map(toPublicProject),
      };
    } catch (error) {
      logBackendError('getPublishedPortfolio', error);
      return {
        content: defaultDoc,
        projects: defaultProjects.map(toPublicProject),
      };
    }
  }
);

// ── Profile ──────────────────────────────────────────────────────────────────

export async function getProfile(): Promise<PersonalInfoData> {
  const { content } = await getPublishedPortfolio();
  return content.personalInfo;
}

export async function updateProfile(
  input: unknown,
  actor: AdminActorContext,
  options: { publish?: boolean } = {}
): Promise<PersonalInfoData> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    throw new BackendError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid profile payload.',
      400
    );
  }

  const stateKey = options.publish ? 'published' : 'draft';
  const existingDoc = await firestoreGetDocument(`portfolio/${stateKey}`, {
    idToken: actor.idToken,
  });

  const baseDoc: PortfolioDocumentData = existingDoc?.fields
    ? normalizePublishedPortfolioDoc(decodeFirestoreFields(existingDoc.fields))
    : createDefaultPortfolioDocument(stateKey);

  const updatedDoc: PortfolioDocumentData = {
    ...baseDoc,
    stateKey,
    personalInfo: parsed.data,
  };

  await firestoreCommitDocument({
    documentPath: `portfolio/${stateKey}`,
    fields: {
      stateKey,
      personalInfo: updatedDoc.personalInfo,
      hero: updatedDoc.hero,
      about: updatedDoc.about,
      workingApproach: updatedDoc.workingApproach,
      skills: updatedDoc.skills,
      services: updatedDoc.services,
      contactInfo: updatedDoc.contactInfo,
      settings: updatedDoc.settings,
      updatedBy: actor.uid,
    },
    serverTimestampFields: ['updatedAt'],
    idToken: actor.idToken,
  });

  if (options.publish) {
    revalidatePortfolioCache([
      PORTFOLIO_CACHE_TAGS.all,
      PORTFOLIO_CACHE_TAGS.profile,
    ]);
  }

  return parsed.data;
}

// ── Projects ─────────────────────────────────────────────────────────────────

export async function getProjects(options?: {
  category?: string;
  featuredOnly?: boolean;
}): Promise<CmsProjectItem[]> {
  const { projects } = await getPublishedPortfolio();
  let filtered = projects;
  if (options?.category && options.category !== 'all') {
    filtered = filtered.filter((p) => p.filterKey === options.category);
  }
  if (options?.featuredOnly) {
    filtered = filtered.filter((p) => p.featured);
  }
  return filtered;
}

export async function getProjectBySlug(
  rawSlug: string
): Promise<CmsProjectItem | null> {
  const parsed = slugSchema.safeParse(rawSlug.toLowerCase());
  if (!parsed.success) {
    throw new BackendError('VALIDATION_ERROR', 'Invalid project slug.', 400);
  }

  const projects = await getProjects();
  return projects.find((p) => p.slug === parsed.data) ?? null;
}

export async function createProject(
  input: unknown,
  actor: AdminActorContext,
  options: { collection?: 'draftProjects' | 'projects' } = {}
): Promise<CmsProjectItem> {
  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new BackendError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid project payload.',
      400
    );
  }

  const targetCollection = options.collection ?? 'draftProjects';
  const isPublicWrite = targetCollection === 'projects';
  const id = parsed.data.id || makeRecordId('proj');
  const slug = slugify(parsed.data.slug || parsed.data.name);

  const rawLive = sanitizeText(parsed.data.liveUrl, 500);
  const rawAdminDemo = sanitizeText(parsed.data.adminDemoUrl, 500);
  const rawAdminNote = sanitizeText(parsed.data.adminDemoNote, 300);
  const exposeLive =
    !isPublicWrite ||
    (parsed.data.liveDemoPublic && isSafePublicProjectLink(rawLive));
  const exposeAdmin =
    !isPublicWrite ||
    (parsed.data.adminDemoPublic && isSafePublicProjectLink(rawAdminDemo));

  await firestoreCommitDocument({
    documentPath: `${targetCollection}/${id}`,
    fields: {
      slug,
      name: sanitizeText(parsed.data.name, 120),
      category: sanitizeText(parsed.data.category, 80),
      filterKey: parsed.data.filterKey,
      shortDescription: sanitizeText(parsed.data.shortDescription, 400),
      fullDescription: sanitizeText(parsed.data.fullDescription, 4000),
      technologies: parsed.data.technologies.slice(0, 20),
      focusAreas: parsed.data.focusAreas.slice(0, 10),
      thumbnailImage: sanitizeText(parsed.data.thumbnailImage, 500),
      coverImage: sanitizeText(parsed.data.coverImage, 500),
      galleryImages: parsed.data.screenshots.length
        ? parsed.data.screenshots.map((s) => s.url).slice(0, 12)
        : parsed.data.galleryImages.slice(0, 12),
      screenshots: parsed.data.screenshots.slice(0, 12),
      liveUrl: exposeLive ? rawLive : '',
      liveDemoPublic: parsed.data.liveDemoPublic && Boolean(rawLive),
      adminDemoUrl: exposeAdmin ? rawAdminDemo : '',
      adminDemoPublic:
        parsed.data.adminDemoPublic && isSafePublicProjectLink(rawAdminDemo),
      adminDemoNote: exposeAdmin ? rawAdminNote : '',
      githubUrl: sanitizeText(parsed.data.githubUrl, 500),
      technicalDetails: parsed.data.technicalDetails,
      features: parsed.data.features.slice(0, 12),
      story: parsed.data.story,
      status: parsed.data.status,
      featured: parsed.data.featured,
      displayOrder: parsed.data.displayOrder,
      visible: parsed.data.visible,
      published: parsed.data.published,
      updatedBy: actor.uid,
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    exists: false,
    idToken: actor.idToken,
  });

  if (targetCollection === 'projects') {
    revalidatePortfolioCache([
      PORTFOLIO_CACHE_TAGS.all,
      PORTFOLIO_CACHE_TAGS.projects,
    ]);
  }

  const now = new Date().toISOString();
  return {
    ...parsed.data,
    id,
    slug,
    updatedBy: actor.uid,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateProject(
  projectId: string,
  input: unknown,
  actor: AdminActorContext,
  options: { collection?: 'draftProjects' | 'projects' } = {}
): Promise<CmsProjectItem> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(projectId)) {
    throw new BackendError('VALIDATION_ERROR', 'Invalid project ID.', 400);
  }

  const parsed = projectInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new BackendError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid project payload.',
      400
    );
  }

  const targetCollection = options.collection ?? 'draftProjects';
  const isPublicWrite = targetCollection === 'projects';
  const slug = slugify(parsed.data.slug || parsed.data.name);

  const rawLive = sanitizeText(parsed.data.liveUrl, 500);
  const rawAdminDemo = sanitizeText(parsed.data.adminDemoUrl, 500);
  const rawAdminNote = sanitizeText(parsed.data.adminDemoNote, 300);
  const exposeLive =
    !isPublicWrite ||
    (parsed.data.liveDemoPublic && isSafePublicProjectLink(rawLive));
  const exposeAdmin =
    !isPublicWrite ||
    (parsed.data.adminDemoPublic && isSafePublicProjectLink(rawAdminDemo));

  const fields = {
    slug,
    name: sanitizeText(parsed.data.name, 120),
    category: sanitizeText(parsed.data.category, 80),
    filterKey: parsed.data.filterKey,
    shortDescription: sanitizeText(parsed.data.shortDescription, 400),
    fullDescription: sanitizeText(parsed.data.fullDescription, 4000),
    technologies: parsed.data.technologies.slice(0, 20),
    focusAreas: parsed.data.focusAreas.slice(0, 10),
    thumbnailImage: sanitizeText(parsed.data.thumbnailImage, 500),
    coverImage: sanitizeText(parsed.data.coverImage, 500),
    galleryImages: parsed.data.screenshots.length
      ? parsed.data.screenshots.map((s) => s.url).slice(0, 12)
      : parsed.data.galleryImages.slice(0, 12),
    screenshots: parsed.data.screenshots.slice(0, 12),
    liveUrl: exposeLive ? rawLive : '',
    liveDemoPublic: parsed.data.liveDemoPublic && Boolean(rawLive),
    adminDemoUrl: exposeAdmin ? rawAdminDemo : '',
    adminDemoPublic:
      parsed.data.adminDemoPublic && isSafePublicProjectLink(rawAdminDemo),
    adminDemoNote: exposeAdmin ? rawAdminNote : '',
    githubUrl: sanitizeText(parsed.data.githubUrl, 500),
    technicalDetails: parsed.data.technicalDetails,
    features: parsed.data.features.slice(0, 12),
    story: parsed.data.story,
    status: parsed.data.status,
    featured: parsed.data.featured,
    displayOrder: parsed.data.displayOrder,
    visible: parsed.data.visible,
    published: parsed.data.published,
    updatedBy: actor.uid,
  };

  await firestoreCommitDocument({
    documentPath: `${targetCollection}/${projectId}`,
    fields,
    updateMask: Object.keys(fields),
    serverTimestampFields: ['updatedAt'],
    exists: true,
    idToken: actor.idToken,
  });

  if (targetCollection === 'projects') {
    revalidatePortfolioCache([
      PORTFOLIO_CACHE_TAGS.all,
      PORTFOLIO_CACHE_TAGS.projects,
    ]);
  }

  return {
    ...parsed.data,
    id: projectId,
    slug,
    updatedBy: actor.uid,
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteProject(
  projectId: string,
  actor: AdminActorContext,
  options: { collection?: 'draftProjects' | 'projects' } = {}
): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(projectId)) {
    throw new BackendError('VALIDATION_ERROR', 'Invalid project ID.', 400);
  }

  const targetCollection = options.collection ?? 'draftProjects';
  await firestoreDeleteDocument(`${targetCollection}/${projectId}`, actor.idToken);

  if (targetCollection === 'projects') {
    revalidatePortfolioCache([
      PORTFOLIO_CACHE_TAGS.all,
      PORTFOLIO_CACHE_TAGS.projects,
    ]);
  }
}

// ── Skills, Working Steps, Services, Site Settings ──────────────────────────

export async function getSkills(): Promise<SkillItem[]> {
  const { content } = await getPublishedPortfolio();
  return content.skills
    .filter((s) => s.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function manageSkills(
  input: unknown,
  actor: AdminActorContext,
  options: { publish?: boolean } = {}
): Promise<SkillItem[]> {
  const parsed = skillsListSchema.safeParse(input);
  if (!parsed.success) {
    throw new BackendError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid skills list.',
      400
    );
  }

  const stateKey = options.publish ? 'published' : 'draft';
  const existingDoc = await firestoreGetDocument(`portfolio/${stateKey}`, {
    idToken: actor.idToken,
  });
  const baseDoc: PortfolioDocumentData = existingDoc?.fields
    ? normalizePublishedPortfolioDoc(decodeFirestoreFields(existingDoc.fields))
    : createDefaultPortfolioDocument(stateKey);

  await firestoreCommitDocument({
    documentPath: `portfolio/${stateKey}`,
    fields: {
      ...baseDoc,
      stateKey,
      skills: parsed.data,
      updatedBy: actor.uid,
    },
    serverTimestampFields: ['updatedAt'],
    idToken: actor.idToken,
  });

  if (options.publish) {
    revalidatePortfolioCache([PORTFOLIO_CACHE_TAGS.all]);
  }

  return parsed.data;
}

export async function getWorkingSteps(): Promise<WorkingApproachData> {
  const { content } = await getPublishedPortfolio();
  return {
    heading: content.workingApproach.heading,
    steps: content.workingApproach.steps
      .filter((s) => s.visible)
      .sort((a, b) => a.displayOrder - b.displayOrder),
  };
}

export async function updateWorkingSteps(
  input: unknown,
  actor: AdminActorContext,
  options: { publish?: boolean } = {}
): Promise<WorkingApproachData> {
  const parsed = workingApproachSchema.safeParse(input);
  if (!parsed.success) {
    throw new BackendError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid working steps payload.',
      400
    );
  }

  const stateKey = options.publish ? 'published' : 'draft';
  const existingDoc = await firestoreGetDocument(`portfolio/${stateKey}`, {
    idToken: actor.idToken,
  });
  const baseDoc: PortfolioDocumentData = existingDoc?.fields
    ? normalizePublishedPortfolioDoc(decodeFirestoreFields(existingDoc.fields))
    : createDefaultPortfolioDocument(stateKey);

  await firestoreCommitDocument({
    documentPath: `portfolio/${stateKey}`,
    fields: {
      ...baseDoc,
      stateKey,
      workingApproach: parsed.data,
      updatedBy: actor.uid,
    },
    serverTimestampFields: ['updatedAt'],
    idToken: actor.idToken,
  });

  if (options.publish) {
    revalidatePortfolioCache([PORTFOLIO_CACHE_TAGS.all]);
  }

  return parsed.data;
}

export async function getServices(): Promise<ServiceItemData[]> {
  const { content } = await getPublishedPortfolio();
  return content.services
    .filter((s) => s.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function getSiteSettings(): Promise<SiteSettingsData> {
  const { content } = await getPublishedPortfolio();
  return content.settings;
}

export async function updateSiteSettings(
  input: unknown,
  actor: AdminActorContext,
  options: { publish?: boolean } = {}
): Promise<SiteSettingsData> {
  const parsed = siteSettingsSchema.safeParse(input);
  if (!parsed.success) {
    throw new BackendError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid site settings payload.',
      400
    );
  }

  const stateKey = options.publish ? 'published' : 'draft';
  const existingDoc = await firestoreGetDocument(`portfolio/${stateKey}`, {
    idToken: actor.idToken,
  });
  const baseDoc: PortfolioDocumentData = existingDoc?.fields
    ? normalizePublishedPortfolioDoc(decodeFirestoreFields(existingDoc.fields))
    : createDefaultPortfolioDocument(stateKey);

  await firestoreCommitDocument({
    documentPath: `portfolio/${stateKey}`,
    fields: {
      ...baseDoc,
      stateKey,
      settings: parsed.data,
      updatedBy: actor.uid,
    },
    serverTimestampFields: ['updatedAt'],
    idToken: actor.idToken,
  });

  if (options.publish) {
    revalidatePortfolioCache([
      PORTFOLIO_CACHE_TAGS.all,
      PORTFOLIO_CACHE_TAGS.settings,
    ]);
  }

  return parsed.data;
}

// ── Contact Messages ─────────────────────────────────────────────────────────

export async function submitContactMessage(
  input: unknown
): Promise<{ id: string }> {
  const parsed = contactMessageInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new BackendError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid contact submission.',
      400
    );
  }

  // Honeypot spam protection: reject automated bots filling the hidden website field
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    throw new BackendError(
      'VALIDATION_ERROR',
      'Spam protection triggered. Please try again.',
      400
    );
  }

  const id = makeRecordId('msg');

  await firestoreCommitDocument({
    documentPath: `contactMessages/${id}`,
    fields: {
      senderName: sanitizeText(parsed.data.senderName, 120),
      senderEmail: sanitizeText(parsed.data.senderEmail, 200),
      subject: sanitizeText(parsed.data.subject, 180),
      serviceInterest: sanitizeText(parsed.data.serviceInterest ?? '', 120),
      stage: sanitizeText(parsed.data.stage ?? '', 120),
      message: sanitizeText(parsed.data.message, 4000),
      status: 'unread',
    },
    serverTimestampFields: ['createdAt', 'updatedAt'],
    exists: false,
  });

  return { id };
}

export async function getContactMessages(
  actor: AdminActorContext,
  options?: { page?: number; pageSize?: number; status?: 'all' | MessageStatus }
): Promise<{
  items: ContactMessageRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const docs = await firestoreRunQuery(
    {
      from: [{ collectionId: 'contactMessages' }],
      orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }],
      limit: 200,
    },
    { idToken: actor.idToken, timeoutMs: 4000 }
  );

  let records: ContactMessageRecord[] = docs.map((docItem) => {
    const id = docItem.name?.split('/').pop() ?? '';
    const d = decodeFirestoreFields(docItem.fields);
    return {
      id,
      senderName: String(d.senderName ?? ''),
      senderEmail: String(d.senderEmail ?? ''),
      subject: String(d.subject ?? ''),
      serviceInterest: String(d.serviceInterest ?? ''),
      stage: String(d.stage ?? ''),
      message: String(d.message ?? ''),
      status:
        d.status === 'read' || d.status === 'archived' ? d.status : 'unread',
      createdAt: String(d.createdAt ?? new Date().toISOString()),
      updatedAt: String(d.updatedAt ?? new Date().toISOString()),
    };
  });

  if (options?.status && options.status !== 'all') {
    records = records.filter((m) => m.status === options.status);
  }

  return paginateItems(records, options?.page ?? 1, options?.pageSize ?? 20);
}

export async function updateContactMessage(
  messageId: string,
  status: unknown,
  actor: AdminActorContext
): Promise<void> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(messageId)) {
    throw new BackendError('VALIDATION_ERROR', 'Invalid message ID.', 400);
  }

  const parsedStatus = messageStatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    throw new BackendError('VALIDATION_ERROR', 'Invalid message status.', 400);
  }

  await firestoreCommitDocument({
    documentPath: `contactMessages/${messageId}`,
    fields: { status: parsedStatus.data },
    updateMask: ['status'],
    serverTimestampFields: ['updatedAt'],
    exists: true,
    idToken: actor.idToken,
  });
}
