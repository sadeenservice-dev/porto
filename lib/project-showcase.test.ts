import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyProjectStory,
  createEmptyTechnicalDetails,
  getProjectCoverUrl,
  getProjectThumbnailUrl,
  getVisibleTechnicalSections,
  isPortfolioSelfAdminUrl,
  isSafePublicProjectLink,
  normalizeProjectScreenshots,
  toPublicProject,
} from './project-showcase';
import type { CmsProjectItem } from './portfolio-types';

function makeProject(overrides: Partial<CmsProjectItem> = {}): CmsProjectItem {
  return {
    id: 'proj-1',
    slug: 'luma',
    name: 'Luma',
    category: 'SaaS / Full-Stack Development',
    filterKey: 'saas',
    shortDescription: 'Personal planning platform.',
    fullDescription: 'Full description.',
    technologies: ['Next.js', 'TypeScript', 'Supabase'],
    focusAreas: ['Goals and daily plans'],
    thumbnailImage: '',
    coverImage: '',
    galleryImages: [],
    screenshots: [],
    liveUrl: 'https://demo.luma.example',
    liveDemoPublic: true,
    adminDemoUrl: 'https://admin-demo.luma.example',
    adminDemoPublic: false,
    adminDemoNote: 'Private notes should not leak when disabled',
    githubUrl: 'https://github.com/example/luma',
    technicalDetails: createEmptyTechnicalDetails(),
    features: [],
    story: createEmptyProjectStory(),
    status: 'In Development',
    featured: true,
    displayOrder: 0,
    visible: true,
    published: true,
    updatedBy: 'secret-admin-uid',
    ...overrides,
  };
}

test('toPublicProject strips private/unflagged demo URLs, notes, and internal updatedBy', () => {
  const pub = toPublicProject(
    makeProject({
      liveDemoPublic: false,
      adminDemoPublic: false,
    })
  );

  assert.equal(pub.liveUrl, '');
  assert.equal(pub.liveDemoPublic, false);
  assert.equal(pub.adminDemoUrl, '');
  assert.equal(pub.adminDemoPublic, false);
  assert.equal(pub.adminDemoNote, '');
  assert.equal(pub.githubUrl, 'https://github.com/example/luma');
  assert.equal('updatedBy' in pub, false);
});

test('toPublicProject exposes public admin demo only when explicitly marked public and safe', () => {
  const safePublic = toPublicProject(
    makeProject({
      adminDemoPublic: true,
      adminDemoUrl: 'https://sandbox.luma.example/admin',
      adminDemoNote: 'Isolated sandbox with sample records',
    })
  );
  assert.equal(safePublic.adminDemoUrl, 'https://sandbox.luma.example/admin');
  assert.equal(safePublic.adminDemoPublic, true);
  assert.equal(
    safePublic.adminDemoNote,
    'Isolated sandbox with sample records'
  );

  const selfAdminBlocked = toPublicProject(
    makeProject({
      adminDemoPublic: true,
      adminDemoUrl: '/admin',
    })
  );
  assert.equal(selfAdminBlocked.adminDemoUrl, '');
  assert.equal(selfAdminBlocked.adminDemoPublic, false);

  const jsSchemeBlocked = toPublicProject(
    makeProject({
      liveDemoPublic: true,
      liveUrl: 'javascript:alert(1)',
      githubUrl: 'data:text/html,boom',
    })
  );
  assert.equal(jsSchemeBlocked.liveUrl, '');
  assert.equal(jsSchemeBlocked.githubUrl, '');
});

test('isPortfolioSelfAdminUrl blocks local and relative portfolio admin URLs', () => {
  assert.equal(isPortfolioSelfAdminUrl('/admin'), true);
  assert.equal(isPortfolioSelfAdminUrl('/admin?tab=projects'), true);
  assert.equal(isPortfolioSelfAdminUrl('http://localhost:3000/admin'), true);
  assert.equal(
    isSafePublicProjectLink('https://demo.example.com/app'),
    true
  );
  assert.equal(isSafePublicProjectLink('/admin'), false);
});

test('getVisibleTechnicalSections omits empty categories and keeps populated ones', () => {
  const tech = createEmptyTechnicalDetails();
  tech.frontend = {
    technologies: ['Next.js', 'TypeScript'],
    details: 'App Router with responsive Tailwind components.',
  };
  tech.database = {
    technologies: ['PostgreSQL'],
    details: '',
  };

  const visible = getVisibleTechnicalSections(tech);
  assert.deepEqual(
    visible.map((s) => s.key),
    ['frontend', 'database']
  );
});

test('normalizeProjectScreenshots merges structured screenshots and legacy gallery images safely', () => {
  const shots = normalizeProjectScreenshots(
    [
      {
        id: 's1',
        url: '/api/media/screen1.png',
        caption: 'Dashboard view',
        alt: 'Dashboard screenshot',
      },
      {
        id: 's2',
        url: 'javascript:alert(1)',
        caption: 'Bad URL',
        alt: 'Bad',
      },
    ],
    ['/api/media/screen1.png', 'https://cdn.example.com/screen2.webp'],
    'Luma'
  );

  assert.equal(shots.length, 2);
  assert.equal(shots[0].caption, 'Dashboard view');
  assert.equal(shots[1].url, 'https://cdn.example.com/screen2.webp');
  assert.equal(shots[1].alt, 'Luma screenshot 2');
});

test('thumbnail and cover URL helpers fall back cleanly to each other', () => {
  const withThumbOnly = makeProject({
    thumbnailImage: '/api/media/thumb.png',
    coverImage: '',
  });
  assert.equal(getProjectThumbnailUrl(withThumbOnly), '/api/media/thumb.png');
  assert.equal(getProjectCoverUrl(withThumbOnly), '/api/media/thumb.png');

  const withCoverOnly = makeProject({
    thumbnailImage: '',
    coverImage: '/api/media/cover.png',
  });
  assert.equal(getProjectThumbnailUrl(withCoverOnly), '/api/media/cover.png');
  assert.equal(getProjectCoverUrl(withCoverOnly), '/api/media/cover.png');
});
