import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contactMessageInputSchema,
  paginateItems,
  profileUpdateSchema,
  projectInputSchema,
  slugSchema,
} from './validation';
import {
  decodeFirestoreFields,
  encodeFirestoreFields,
} from './firestore-rest';

test('contactMessageInputSchema validates valid messages and rejects invalid emails or short bodies', () => {
  const valid = contactMessageInputSchema.safeParse({
    senderName: 'Alex Rivera',
    senderEmail: 'alex@startup.io',
    subject: 'SaaS MVP',
    serviceInterest: 'SaaS Development',
    stage: 'Early Idea',
    message: 'Looking to build an initial SaaS platform over the next quarter.',
    website: '',
  });
  assert.equal(valid.success, true);

  const badEmail = contactMessageInputSchema.safeParse({
    senderName: 'Alex',
    senderEmail: 'not-an-email',
    subject: 'Hi',
    message: 'Valid length message body.',
  });
  assert.equal(badEmail.success, false);

  const shortMsg = contactMessageInputSchema.safeParse({
    senderName: 'Alex',
    senderEmail: 'alex@startup.io',
    subject: 'Hi',
    message: 'Hey',
  });
  assert.equal(shortMsg.success, false);
});

test('projectInputSchema rejects unsafe URLs and invalid slugs', () => {
  const safe = projectInputSchema.safeParse({
    slug: 'luma-saas',
    name: 'Luma',
    category: 'SaaS / Full-Stack Development',
    filterKey: 'saas',
    shortDescription: 'Organize goals and daily routines.',
    liveUrl: 'https://luma.example.com',
    status: 'In Development',
  });
  assert.equal(safe.success, true);

  const unsafeUrl = projectInputSchema.safeParse({
    slug: 'luma-saas',
    name: 'Luma',
    category: 'SaaS',
    filterKey: 'saas',
    shortDescription: 'Organize goals and daily routines.',
    liveUrl: 'javascript:alert(1)',
    status: 'In Development',
  });
  assert.equal(unsafeUrl.success, false);

  const selfAdminDemo = projectInputSchema.safeParse({
    slug: 'luma-saas',
    name: 'Luma',
    category: 'SaaS',
    filterKey: 'saas',
    shortDescription: 'Organize goals and daily routines.',
    adminDemoUrl: '/admin',
    adminDemoPublic: true,
    status: 'In Development',
  });
  assert.equal(selfAdminDemo.success, false);

  const validAdminDemo = projectInputSchema.safeParse({
    slug: 'luma-saas',
    name: 'Luma',
    category: 'SaaS',
    filterKey: 'saas',
    shortDescription: 'Organize goals and daily routines.',
    adminDemoUrl: 'https://demo-admin.luma.example',
    adminDemoPublic: true,
    status: 'In Development',
  });
  assert.equal(validAdminDemo.success, true);

  assert.equal(slugSchema.safeParse('valid-slug-1').success, true);
  assert.equal(slugSchema.safeParse('../etc/passwd').success, false);
});

test('profileUpdateSchema validates profile fields and safe resume URLs', () => {
  const valid = profileUpdateSchema.safeParse({
    fullName: 'Eslam Eldeep',
    firstName: 'Eslam',
    lastName: 'Eldeep',
    title: 'Full-Stack Developer & SaaS Builder',
    introduction: 'I build SaaS products and web apps.',
    location: 'Worldwide / Remote',
    availability: 'Available for Freelance',
    resumeUrl: 'https://example.com/resume.pdf',
  });
  assert.equal(valid.success, true);

  const badResume = profileUpdateSchema.safeParse({
    fullName: 'Eslam Eldeep',
    firstName: 'Eslam',
    title: 'Developer',
    introduction: 'Intro',
    location: 'Remote',
    availability: 'Available',
    resumeUrl: 'data:text/html,<script>alert(1)</script>',
  });
  assert.equal(badResume.success, false);
});

test('Firestore REST encoder and decoder round-trip nested maps, arrays, booleans, and numbers', () => {
  const source = {
    name: 'Luma',
    displayOrder: 2,
    published: true,
    technologies: ['Next.js', 'TypeScript', 'Supabase'],
    nested: { visible: true, count: 5 },
    empty: null,
  };

  const encoded = encodeFirestoreFields(source);
  const decoded = decodeFirestoreFields(encoded);
  assert.deepEqual(decoded, source);
});

test('paginateItems clamps page bounds and slices accurately', () => {
  const data = Array.from({ length: 25 }, (_, i) => i + 1);
  const page1 = paginateItems(data, 1, 10);
  assert.equal(page1.total, 25);
  assert.equal(page1.totalPages, 3);
  assert.deepEqual(page1.items, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

  const clamped = paginateItems(data, 99, 10);
  assert.equal(clamped.page, 3);
  assert.deepEqual(clamped.items, [21, 22, 23, 24, 25]);
});
