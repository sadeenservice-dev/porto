import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createRateLimiter,
  findMediaReferences,
  formatFileSize,
  getValidContactLinks,
  groupVisibleSkills,
  hasUnpublishedDraftChanges,
  isSafeUrl,
  slugify,
  validateImageMagicBytes,
} from './admin-helpers';
import {
  createDefaultPortfolioDocument,
  createDefaultProjects,
} from './portfolio-defaults';

test('slugify normalizes names into safe lowercase URL slugs', () => {
  assert.equal(slugify('Luma — Goal Planner!'), 'luma-goal-planner');
  assert.equal(slugify('  SaaS / Management System  '), 'saas-management-system');
  assert.equal(slugify('!!!'), 'project');
});

test('isSafeUrl blocks javascript/data schemes and traversal while allowing https and safe relative paths', () => {
  assert.equal(isSafeUrl('https://github.com/eslam'), true);
  assert.equal(isSafeUrl('http://localhost:3000'), true);
  assert.equal(isSafeUrl(''), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeUrl('/api/media/abc123.png', { allowRelative: true }), true);
  assert.equal(isSafeUrl('/api/media/../secret', { allowRelative: true }), false);
  assert.equal(isSafeUrl('//evil.com/x.png', { allowRelative: true }), false);
});

test('validateImageMagicBytes validates real PNG/JPEG signatures and blocks spoofed files', () => {
  const validPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
  assert.equal(validateImageMagicBytes(validPng, 'image/png').valid, true);
  assert.equal(validateImageMagicBytes(validPng, 'image/jpeg').valid, false);

  const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
  assert.equal(validateImageMagicBytes(validJpeg, 'image/jpeg').valid, true);

  const htmlSpoof = new TextEncoder().encode('<script>alert(1)</script>');
  assert.equal(validateImageMagicBytes(htmlSpoof, 'image/png').valid, false);
  assert.equal(validateImageMagicBytes(validPng, 'image/svg+xml').valid, false);
});

test('findMediaReferences detects published portfolio and project references while ignoring unpublished drafts', () => {
  const pubDoc = createDefaultPortfolioDocument('published');
  pubDoc.hero.portraitImage = '/api/media/hero-1.png';
  const projects = createDefaultProjects();
  projects[0].coverImage = '/api/media/luma-cover.png';
  projects[0].published = true;
  projects[1].coverImage = '/api/media/draft-only.png';
  projects[1].published = false;

  assert.deepEqual(
    findMediaReferences('/api/media/hero-1.png', pubDoc, projects),
    ['Published Hero Portrait']
  );
  assert.deepEqual(
    findMediaReferences('/api/media/luma-cover.png', pubDoc, projects),
    ['Published Project "Luma" Cover']
  );
  assert.deepEqual(
    findMediaReferences('/api/media/draft-only.png', pubDoc, projects),
    []
  );
});

test('hasUnpublishedDraftChanges detects content edits and project changes accurately', () => {
  const pubDoc = createDefaultPortfolioDocument('published');
  const draftDoc = createDefaultPortfolioDocument('draft');
  const projects = createDefaultProjects();

  assert.equal(
    hasUnpublishedDraftChanges(draftDoc, pubDoc, projects, projects),
    false
  );

  draftDoc.hero.greeting = 'Hello, I am';
  assert.equal(
    hasUnpublishedDraftChanges(draftDoc, pubDoc, projects, projects),
    true
  );
});

test('groupVisibleSkills respects visibility and category grouping', () => {
  const doc = createDefaultPortfolioDocument('published');
  const firstSkillId = doc.skills[0].id;
  doc.skills[0].visible = false;

  const grouped = groupVisibleSkills(doc.skills);
  const allNames = grouped.flatMap((g) => g.skills.map((s) => s.name));
  assert.equal(grouped.length, 4);
  assert.equal(allNames.length, doc.skills.length - 1);
  assert.equal(
    grouped.some((g) => g.skills.some((s) => s.id === firstSkillId)),
    false
  );
});

test('getValidContactLinks omits empty or invalid entries', () => {
  assert.deepEqual(
    getValidContactLinks({
      email: '',
      githubUrl: '',
      linkedinUrl: '',
      otherLinks: [{ id: '1', label: 'Bad', url: 'javascript:alert(1)' }],
    }),
    []
  );

  const links = getValidContactLinks({
    email: 'hello@example.com',
    githubUrl: 'https://github.com/eslam',
    linkedinUrl: '',
    otherLinks: [{ id: '2', label: 'X', url: 'https://x.com/eslam' }],
  });
  assert.equal(links.length, 3);
  assert.equal(links[0].href, 'mailto:hello@example.com');
});

test('createRateLimiter enforces sliding-window limits and resets after window', () => {
  const limiter = createRateLimiter(2, 1000);
  assert.equal(limiter.check('ip-1', 100).allowed, true);
  assert.equal(limiter.check('ip-1', 200).allowed, true);
  assert.equal(limiter.check('ip-1', 300).allowed, false);
  assert.equal(limiter.check('ip-2', 300).allowed, true);
  assert.equal(limiter.check('ip-1', 1200).allowed, true);
});

test('formatFileSize formats bytes cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(1024 * 1024 * 2.5), '2.50 MB');
});
