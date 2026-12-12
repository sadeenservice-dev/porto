'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase-client';
import {
  createDefaultPortfolioDocument,
  createDefaultProjects,
} from './portfolio-defaults';
import { sanitizeText, slugify } from './admin-helpers';
import {
  isSafePublicProjectLink,
  normalizeProjectFeatures,
  normalizeProjectScreenshots,
  normalizeProjectStory,
  normalizeTechnicalDetails,
  toPublicProject,
} from './project-showcase';
import type {
  ActivityLogRecord,
  CmsProjectItem,
  ContactMessageRecord,
  MediaAssetRecord,
  MessageStatus,
  PortfolioDocumentData,
  PortfolioPayload,
} from './portfolio-types';

const BOOTSTRAPPED_ADMIN_EMAIL = 'sadeenservice@gmail.com';

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function makeDocId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

function normalizePortfolioDoc(
  raw: Record<string, unknown>,
  fallbackState: 'published' | 'draft'
): PortfolioDocumentData {
  const fallback = createDefaultPortfolioDocument(fallbackState);
  return {
    stateKey: fallbackState,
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
      ...((raw.settings as Record<string, unknown>) ?? {}),
      sectionVisibility: {
        ...fallback.settings.sectionVisibility,
        ...(((raw.settings as Record<string, unknown>)
          ?.sectionVisibility as Record<string, boolean>) ?? {}),
      },
    },
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    updatedAt: raw.updatedAt ? tsToIso(raw.updatedAt) : undefined,
  };
}

function normalizeProjectDoc(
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

  return {
    id,
    slug: rawSlug,
    name,
    category: typeof raw.category === 'string' ? raw.category : 'Web Development',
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
    createdAt: raw.createdAt ? tsToIso(raw.createdAt) : undefined,
    updatedAt: raw.updatedAt ? tsToIso(raw.updatedAt) : undefined,
  };
}

function buildPortfolioPayloadForWrite(
  data: PortfolioDocumentData,
  stateKey: 'published' | 'draft',
  actorUid: string
) {
  return {
    stateKey,
    personalInfo: data.personalInfo,
    hero: data.hero,
    about: data.about,
    workingApproach: {
      heading: sanitizeText(data.workingApproach.heading, 120),
      steps: data.workingApproach.steps.slice(0, 15),
    },
    skills: data.skills.slice(0, 80),
    services: data.services.slice(0, 20),
    contactInfo: {
      email: sanitizeText(data.contactInfo.email, 200),
      githubUrl: sanitizeText(data.contactInfo.githubUrl, 500),
      linkedinUrl: sanitizeText(data.contactInfo.linkedinUrl, 500),
      otherLinks: data.contactInfo.otherLinks.slice(0, 10),
    },
    settings: data.settings,
    updatedBy: actorUid,
    updatedAt: serverTimestamp(),
  };
}

function buildProjectFields(
  project: CmsProjectItem,
  actorUid: string,
  options?: { forPublicPublish?: boolean }
) {
  const cleanName = sanitizeText(project.name, 120) || 'Untitled Project';
  const normalizedScreenshots = normalizeProjectScreenshots(
    project.screenshots,
    project.galleryImages,
    cleanName
  );
  const rawLiveUrl = sanitizeText(project.liveUrl, 500);
  const rawAdminDemoUrl = sanitizeText(project.adminDemoUrl, 500);
  const rawAdminDemoNote = sanitizeText(project.adminDemoNote, 300);
  const rawGithubUrl = sanitizeText(project.githubUrl, 500);

  // Enforce database-level public/private separation when publishing to the public collection:
  // non-public or unsafe demo URLs never leave draftProjects.
  const exposeLive =
    !options?.forPublicPublish ||
    (Boolean(project.liveDemoPublic) && isSafePublicProjectLink(rawLiveUrl));
  const exposeAdminDemo =
    !options?.forPublicPublish ||
    (Boolean(project.adminDemoPublic) &&
      isSafePublicProjectLink(rawAdminDemoUrl));

  return {
    slug: slugify(project.slug || project.name),
    name: cleanName,
    category: sanitizeText(project.category, 80) || 'SaaS',
    filterKey: project.filterKey,
    shortDescription:
      sanitizeText(project.shortDescription, 400) || 'Project overview.',
    fullDescription: sanitizeText(project.fullDescription, 4000),
    technologies: project.technologies
      .map((t) => sanitizeText(t, 60))
      .filter(Boolean)
      .slice(0, 20),
    focusAreas: project.focusAreas
      .map((f) => sanitizeText(f, 200))
      .filter(Boolean)
      .slice(0, 10),
    thumbnailImage: sanitizeText(project.thumbnailImage ?? '', 500),
    coverImage: sanitizeText(project.coverImage, 500),
    galleryImages: normalizedScreenshots.map((s) => s.url).slice(0, 12),
    screenshots: normalizedScreenshots,
    liveUrl: exposeLive ? rawLiveUrl : '',
    liveDemoPublic: Boolean(project.liveDemoPublic) && Boolean(rawLiveUrl),
    adminDemoUrl: exposeAdminDemo ? rawAdminDemoUrl : '',
    adminDemoPublic:
      Boolean(project.adminDemoPublic) &&
      isSafePublicProjectLink(rawAdminDemoUrl),
    adminDemoNote: exposeAdminDemo ? rawAdminDemoNote : '',
    githubUrl: options?.forPublicPublish
      ? isSafePublicProjectLink(rawGithubUrl)
        ? rawGithubUrl
        : ''
      : rawGithubUrl,
    technicalDetails: normalizeTechnicalDetails(project.technicalDetails),
    features: normalizeProjectFeatures(project.features),
    story: normalizeProjectStory(project.story),
    status: project.status,
    featured: Boolean(project.featured),
    displayOrder: Math.max(0, Math.min(1000, Math.round(project.displayOrder))),
    visible: Boolean(project.visible),
    published: Boolean(project.published),
    updatedBy: actorUid,
    updatedAt: serverTimestamp(),
  };
}

// ── Admin Identity Verification ──────────────────────────────────────────────

export async function verifyIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

// ── Public Portfolio Reads ───────────────────────────────────────────────────

export async function fetchPublishedPortfolio(): Promise<PortfolioPayload> {
  const defaultDoc = createDefaultPortfolioDocument('published');
  const defaultProjects = createDefaultProjects();

  try {
    const [docSnap, projectsSnap] = await Promise.all([
      getDoc(doc(db, 'portfolio', 'published')),
      getDocs(
        query(
          collection(db, 'projects'),
          where('published', '==', true),
          where('visible', '==', true)
        )
      ),
    ]);

    const content = docSnap.exists()
      ? normalizePortfolioDoc(docSnap.data(), 'published')
      : defaultDoc;

    // If database has never been seeded yet (no published doc and no live projects), return defaults.
    if (!docSnap.exists() && projectsSnap.empty) {
      return { content: defaultDoc, projects: defaultProjects };
    }

    const projects = projectsSnap.docs
      .map((snap) => toPublicProject(normalizeProjectDoc(snap.id, snap.data())))
      .sort((a, b) => a.displayOrder - b.displayOrder);

    return { content, projects };
  } catch {
    // Graceful fallback so public visitors never see a broken screen if Firestore is still initializing.
    return { content: defaultDoc, projects: defaultProjects };
  }
}

export async function fetchDraftPreviewPortfolio(): Promise<PortfolioPayload> {
  try {
    const [draftSnap, draftProjectsSnap] = await Promise.all([
      getDoc(doc(db, 'portfolio', 'draft')),
      getDocs(collection(db, 'draftProjects')),
    ]);

    const content = draftSnap.exists()
      ? normalizePortfolioDoc(draftSnap.data(), 'draft')
      : createDefaultPortfolioDocument('draft');

    const projects = draftProjectsSnap.docs
      .map((snap) => normalizeProjectDoc(snap.id, snap.data()))
      .filter((p) => p.visible)
      .sort((a, b) => a.displayOrder - b.displayOrder);

    return { content, projects, isDraftPreview: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'portfolio/draft');
  }
}

// ── Admin Initial Seeding & State Load ───────────────────────────────────────

export interface AdminWorkspaceData {
  draftDoc: PortfolioDocumentData;
  publishedDoc: PortfolioDocumentData;
  draftProjects: CmsProjectItem[];
  publishedProjects: CmsProjectItem[];
  messages: ContactMessageRecord[];
  mediaAssets: MediaAssetRecord[];
  activityLogs: ActivityLogRecord[];
}

export async function loadOrSeedAdminWorkspace(
  actor: User
): Promise<AdminWorkspaceData> {
  try {
    const [
      pubSnap,
      draftSnap,
      pubProjectsSnap,
      draftProjectsSnap,
      messagesSnap,
      mediaSnap,
      logsSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'portfolio', 'published')),
      getDoc(doc(db, 'portfolio', 'draft')),
      getDocs(collection(db, 'projects')),
      getDocs(collection(db, 'draftProjects')),
      getDocs(
        query(collection(db, 'contactMessages'), orderBy('createdAt', 'desc'), limit(200))
      ),
      getDocs(
        query(collection(db, 'mediaAssets'), orderBy('createdAt', 'desc'), limit(200))
      ),
      getDocs(
        query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(50))
      ),
    ]);

    let publishedDoc: PortfolioDocumentData;
    let draftDoc: PortfolioDocumentData;

    if (!pubSnap.exists() && !draftSnap.exists()) {
      publishedDoc = createDefaultPortfolioDocument('published');
      draftDoc = createDefaultPortfolioDocument('draft');
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'portfolio', 'published'),
        buildPortfolioPayloadForWrite(publishedDoc, 'published', actor.uid)
      );
      batch.set(
        doc(db, 'portfolio', 'draft'),
        buildPortfolioPayloadForWrite(draftDoc, 'draft', actor.uid)
      );

      const seededProjects = createDefaultProjects();
      for (const proj of seededProjects) {
        const draftFields = {
          ...buildProjectFields(proj, actor.uid),
          createdAt: serverTimestamp(),
        };
        const publicFields = {
          ...buildProjectFields(proj, actor.uid, { forPublicPublish: true }),
          createdAt: serverTimestamp(),
        };
        batch.set(doc(db, 'projects', proj.id), publicFields);
        batch.set(doc(db, 'draftProjects', proj.id), draftFields);
      }

      batch.set(doc(db, 'activityLogs', makeDocId('log')), {
        actorUid: actor.uid,
        actorEmail: actor.email ?? BOOTSTRAPPED_ADMIN_EMAIL,
        action: 'initialized',
        entityType: 'portfolio',
        entityLabel: 'Initial portfolio content seeded to database',
        createdAt: serverTimestamp(),
      });

      await batch.commit();

      return {
        draftDoc,
        publishedDoc,
        draftProjects: seededProjects,
        publishedProjects: seededProjects,
        messages: [],
        mediaAssets: [],
        activityLogs: [
          {
            id: 'seed-log',
            actorUid: actor.uid,
            actorEmail: actor.email ?? BOOTSTRAPPED_ADMIN_EMAIL,
            action: 'initialized',
            entityType: 'portfolio',
            entityLabel: 'Initial portfolio content seeded to database',
            createdAt: new Date().toISOString(),
          },
        ],
      };
    }

    publishedDoc = pubSnap.exists()
      ? normalizePortfolioDoc(pubSnap.data(), 'published')
      : createDefaultPortfolioDocument('published');

    draftDoc = draftSnap.exists()
      ? normalizePortfolioDoc(draftSnap.data(), 'draft')
      : { ...publishedDoc, stateKey: 'draft' };

    const publishedProjects = pubProjectsSnap.docs
      .map((s) => normalizeProjectDoc(s.id, s.data()))
      .sort((a, b) => a.displayOrder - b.displayOrder);

    const draftProjects = draftProjectsSnap.docs
      .map((s) => normalizeProjectDoc(s.id, s.data()))
      .sort((a, b) => a.displayOrder - b.displayOrder);

    const messages: ContactMessageRecord[] = messagesSnap.docs.map((s) => {
      const d = s.data();
      return {
        id: s.id,
        senderName: String(d.senderName ?? ''),
        senderEmail: String(d.senderEmail ?? ''),
        subject: String(d.subject ?? ''),
        serviceInterest: String(d.serviceInterest ?? ''),
        stage: String(d.stage ?? ''),
        message: String(d.message ?? ''),
        status:
          d.status === 'read' || d.status === 'archived' ? d.status : 'unread',
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });

    const mediaAssets: MediaAssetRecord[] = mediaSnap.docs.map((s) => {
      const d = s.data();
      return {
        id: s.id,
        name: String(d.name ?? ''),
        storageKey: String(d.storageKey ?? ''),
        url: String(d.url ?? ''),
        mimeType: (d.mimeType ?? 'image/png') as MediaAssetRecord['mimeType'],
        sizeBytes: Number(d.sizeBytes ?? 0),
        width: Number(d.width ?? 0),
        height: Number(d.height ?? 0),
        uploadedBy: String(d.uploadedBy ?? ''),
        createdAt: tsToIso(d.createdAt),
        updatedAt: tsToIso(d.updatedAt),
      };
    });

    const activityLogs: ActivityLogRecord[] = logsSnap.docs.map((s) => {
      const d = s.data();
      return {
        id: s.id,
        actorUid: String(d.actorUid ?? ''),
        actorEmail: String(d.actorEmail ?? ''),
        action: String(d.action ?? ''),
        entityType: String(d.entityType ?? ''),
        entityLabel: String(d.entityLabel ?? ''),
        createdAt: tsToIso(d.createdAt),
      };
    });

    return {
      draftDoc,
      publishedDoc,
      draftProjects,
      publishedProjects,
      messages,
      mediaAssets,
      activityLogs,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'admin/workspace');
  }
}

// ── Activity Log Helper ──────────────────────────────────────────────────────

export async function logAdminActivity(
  actor: User,
  action: string,
  entityType: string,
  entityLabel: string
): Promise<ActivityLogRecord> {
  const id = makeDocId('log');
  const payload = {
    actorUid: actor.uid,
    actorEmail: sanitizeText(actor.email ?? BOOTSTRAPPED_ADMIN_EMAIL, 200),
    action: sanitizeText(action, 80),
    entityType: sanitizeText(entityType, 60),
    entityLabel: sanitizeText(entityLabel, 180),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'activityLogs', id), payload);
    return {
      id,
      actorUid: payload.actorUid,
      actorEmail: payload.actorEmail,
      action: payload.action,
      entityType: payload.entityType,
      entityLabel: payload.entityLabel,
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `activityLogs/${id}`);
  }
}

// ── Draft / Publish / Discard Operations ─────────────────────────────────────

export async function saveDraftPortfolio(
  draftDoc: PortfolioDocumentData,
  actor: User,
  summaryLabel = 'Portfolio draft updated'
): Promise<void> {
  const ref = doc(db, 'portfolio', 'draft');
  try {
    const payload = buildPortfolioPayloadForWrite(draftDoc, 'draft', actor.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        personalInfo: payload.personalInfo,
        hero: payload.hero,
        about: payload.about,
        workingApproach: payload.workingApproach,
        skills: payload.skills,
        services: payload.services,
        contactInfo: payload.contactInfo,
        settings: payload.settings,
        updatedBy: payload.updatedBy,
        updatedAt: payload.updatedAt,
      });
    } else {
      await setDoc(ref, payload);
    }
    await logAdminActivity(actor, 'saved draft', 'portfolio', summaryLabel);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portfolio/draft');
  }
}

export async function publishAllChanges(
  draftDoc: PortfolioDocumentData,
  draftProjects: CmsProjectItem[],
  publishedProjects: CmsProjectItem[],
  actor: User
): Promise<void> {
  try {
    // 1. Ensure draft is up to date first
    await saveDraftPortfolio(draftDoc, actor, 'Saved draft prior to publish');

    // 2. Write portfolio/published
    const pubRef = doc(db, 'portfolio', 'published');
    const pubPayload = buildPortfolioPayloadForWrite(
      draftDoc,
      'published',
      actor.uid
    );
    const pubSnap = await getDoc(pubRef);
    if (pubSnap.exists()) {
      await updateDoc(pubRef, {
        personalInfo: pubPayload.personalInfo,
        hero: pubPayload.hero,
        about: pubPayload.about,
        workingApproach: pubPayload.workingApproach,
        skills: pubPayload.skills,
        services: pubPayload.services,
        contactInfo: pubPayload.contactInfo,
        settings: pubPayload.settings,
        updatedBy: pubPayload.updatedBy,
        updatedAt: pubPayload.updatedAt,
      });
    } else {
      await setDoc(pubRef, pubPayload);
    }

    // 3. Sync projects collection: only published projects live publicly
    const existingPubIds = new Set(publishedProjects.map((p) => p.id));
    const draftIds = new Set(draftProjects.map((p) => p.id));

    for (const proj of draftProjects) {
      const liveRef = doc(db, 'projects', proj.id);
      if (proj.published) {
        const fields = buildProjectFields(proj, actor.uid, {
          forPublicPublish: true,
        });
        if (existingPubIds.has(proj.id)) {
          await updateDoc(liveRef, fields);
        } else {
          await setDoc(liveRef, {
            ...fields,
            createdAt: serverTimestamp(),
          });
        }
      } else if (existingPubIds.has(proj.id)) {
        // Unpublished projects must never remain publicly readable
        await deleteDoc(liveRef);
      }
    }

    // Remove deleted projects from live collection
    for (const pubProj of publishedProjects) {
      if (!draftIds.has(pubProj.id)) {
        await deleteDoc(doc(db, 'projects', pubProj.id));
      }
    }

    await logAdminActivity(
      actor,
      'published',
      'portfolio',
      'Published portfolio and project changes live'
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portfolio/published');
  }
}

export async function discardAllDraftChanges(
  publishedDoc: PortfolioDocumentData,
  publishedProjects: CmsProjectItem[],
  draftProjects: CmsProjectItem[],
  actor: User
): Promise<{ restoredDoc: PortfolioDocumentData; restoredProjects: CmsProjectItem[] }> {
  try {
    const restoredDoc: PortfolioDocumentData = {
      ...publishedDoc,
      stateKey: 'draft',
    };

    await saveDraftPortfolio(restoredDoc, actor, 'Discarded draft changes');

    const pubMap = new Map(publishedProjects.map((p) => [p.id, p]));
    const draftMap = new Map(draftProjects.map((p) => [p.id, p]));

    for (const pubProj of publishedProjects) {
      const draftRef = doc(db, 'draftProjects', pubProj.id);
      const fields = buildProjectFields(pubProj, actor.uid);
      if (draftMap.has(pubProj.id)) {
        await updateDoc(draftRef, fields);
      } else {
        await setDoc(draftRef, { ...fields, createdAt: serverTimestamp() });
      }
    }

    for (const draftProj of draftProjects) {
      if (!pubMap.has(draftProj.id)) {
        await deleteDoc(doc(db, 'draftProjects', draftProj.id));
      }
    }

    await logAdminActivity(
      actor,
      'discarded draft',
      'portfolio',
      'Reverted draft state to published snapshot'
    );

    return {
      restoredDoc,
      restoredProjects: publishedProjects.map((p) => ({ ...p })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'portfolio/draft');
  }
}

// ── Projects CRUD (Draft Collection + Optional Instant Publish) ──────────────

export async function saveDraftProject(
  project: CmsProjectItem,
  isNew: boolean,
  actor: User
): Promise<CmsProjectItem> {
  const id = isNew ? makeDocId('proj') : project.id;
  const ref = doc(db, 'draftProjects', id);
  const fields = buildProjectFields({ ...project, id }, actor.uid);

  try {
    if (isNew) {
      await setDoc(ref, {
        ...fields,
        createdAt: serverTimestamp(),
      });
      await logAdminActivity(actor, 'created project', 'project', fields.name);
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, fields);
      } else {
        await setDoc(ref, { ...fields, createdAt: serverTimestamp() });
      }
      await logAdminActivity(actor, 'updated project', 'project', fields.name);
    }

    return {
      ...project,
      id,
      slug: fields.slug,
      name: fields.name,
      updatedBy: actor.uid,
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `draftProjects/${id}`
    );
  }
}

export async function deleteDraftProject(
  project: CmsProjectItem,
  actor: User
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'draftProjects', project.id));
    await logAdminActivity(actor, 'deleted draft project', 'project', project.name);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `draftProjects/${project.id}`
    );
  }
}

export async function persistDraftProjectsOrder(
  projects: CmsProjectItem[],
  actor: User
): Promise<void> {
  try {
    for (let i = 0; i < projects.length; i += 1) {
      const proj = { ...projects[i], displayOrder: i };
      const ref = doc(db, 'draftProjects', proj.id);
      await updateDoc(ref, buildProjectFields(proj, actor.uid));
    }
    await logAdminActivity(actor, 'reordered projects', 'project', 'Project order updated');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'draftProjects');
  }
}

// ── Public Contact Submission & Admin Messages Management ────────────────────

export interface SubmitContactInput {
  senderName: string;
  senderEmail: string;
  subject: string;
  serviceInterest?: string;
  stage?: string;
  message: string;
  website?: string; // Honeypot field (must be empty)
}

export async function submitPublicContactMessage(
  input: SubmitContactInput
): Promise<{ id: string }> {
  // 1. Server-side validation, honeypot trap, and per-IP rate limiting
  const checkRes = await fetch('/api/contact/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!checkRes.ok) {
    const body = (await checkRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Could not submit your message right now.');
  }

  // 2. Persist validated unread message directly to Firestore (strict rules enforced)
  const id = makeDocId('msg');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      senderName: sanitizeText(input.senderName, 120),
      senderEmail: sanitizeText(input.senderEmail, 200),
      subject: sanitizeText(input.subject, 180),
      serviceInterest: sanitizeText(input.serviceInterest ?? '', 120),
      stage: sanitizeText(input.stage ?? '', 120),
      message: sanitizeText(input.message, 4000),
      status: 'unread',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function updateContactMessageStatus(
  messageId: string,
  status: MessageStatus,
  actor: User
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity(
      actor,
      `marked message ${status}`,
      'message',
      messageId
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `contactMessages/${messageId}`
    );
  }
}

export async function deleteContactMessageRecord(
  message: ContactMessageRecord,
  actor: User
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'contactMessages', message.id));
    await logAdminActivity(
      actor,
      'deleted message',
      'message',
      `${message.senderName} — ${message.subject}`
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `contactMessages/${message.id}`
    );
  }
}

// ── Media Library Records ────────────────────────────────────────────────────

export async function createMediaAssetRecord(
  input: Omit<MediaAssetRecord, 'id' | 'createdAt' | 'updatedAt'>,
  actor: User
): Promise<MediaAssetRecord> {
  const id = makeDocId('media');
  try {
    await setDoc(doc(db, 'mediaAssets', id), {
      name: sanitizeText(input.name, 160),
      storageKey: input.storageKey,
      url: input.url,
      mimeType: input.mimeType,
      sizeBytes: Math.round(input.sizeBytes),
      width: Math.max(0, Math.round(input.width)),
      height: Math.max(0, Math.round(input.height)),
      uploadedBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity(actor, 'uploaded media', 'media', input.name);

    const now = new Date().toISOString();
    return {
      id,
      ...input,
      uploadedBy: actor.uid,
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mediaAssets/${id}`);
  }
}

export async function renameMediaAssetRecord(
  assetId: string,
  newName: string,
  actor: User
): Promise<void> {
  const cleaned = sanitizeText(newName, 160);
  if (!cleaned) return;
  try {
    await updateDoc(doc(db, 'mediaAssets', assetId), {
      name: cleaned,
      updatedAt: serverTimestamp(),
    });
    await logAdminActivity(actor, 'renamed media', 'media', cleaned);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `mediaAssets/${assetId}`);
  }
}

export async function deleteMediaAssetRecord(
  asset: MediaAssetRecord,
  actor: User
): Promise<void> {
  // 1. Delete physical file via verified admin API route
  const idToken = await actor.getIdToken();
  const res = await fetch(`/api/media/${encodeURIComponent(asset.storageKey)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  if (!res.ok && res.status !== 404) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error || 'Failed to delete media file from storage.');
  }

  // 2. Delete Firestore metadata record
  try {
    await deleteDoc(doc(db, 'mediaAssets', asset.id));
    await logAdminActivity(actor, 'deleted media', 'media', asset.name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaAssets/${asset.id}`);
  }
}
