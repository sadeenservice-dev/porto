import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PERSONAL_INFO,
  WORKING_APPROACH,
  ABOUT_CONTENT,
  PROJECTS,
  SKILL_GROUPS,
  SERVICES,
  APPROACH_STEPS,
  filterProjectsByCategory,
  getTotalSkillCount,
  buildScopeSummary,
} from './portfolio-data';

test('personal information matches single source of truth exactly', () => {
  assert.equal(PERSONAL_INFO.fullName, 'Eslam Eldeep');
  assert.equal(PERSONAL_INFO.title, 'Full-Stack Developer & SaaS Builder');
  assert.equal(PERSONAL_INFO.location, 'Worldwide / Remote');
  assert.equal(PERSONAL_INFO.availability, 'Available for Freelance');
  assert.equal(PERSONAL_INFO.targetAudience, 'International Startups');
});

test('working approach and about content match natural human copy exactly', () => {
  assert.equal(WORKING_APPROACH.heading, 'How I Work');
  assert.deepEqual(
    APPROACH_STEPS.map((s) => s.title),
    [
      'Get the Idea',
      'Figure Things Out',
      'Make It Feel Right',
      'Bring It to Life',
      'Make It Better',
    ]
  );
  assert.equal(
    APPROACH_STEPS[0].description,
    "Every project starts with an idea. I take the time to understand what we're trying to build and why."
  );

  assert.equal(ABOUT_CONTENT.heading, 'A Little About Me');
  assert.equal(ABOUT_CONTENT.paragraphs.length, 2);
  assert.equal(
    ABOUT_CONTENT.philosophy,
    'I like building things that solve real problems. I care about how a product works, how it feels to use, and how everything fits together.'
  );
});

test('project filtering returns accurate subsets for all, saas, and ecommerce', () => {
  const all = filterProjectsByCategory(PROJECTS, 'all');
  assert.equal(all.length, 3);

  const saas = filterProjectsByCategory(PROJECTS, 'saas');
  assert.equal(saas.length, 2);
  assert.deepEqual(
    saas.map((p) => p.name),
    ['Luma', 'SaaS / Management System']
  );

  const ecommerce = filterProjectsByCategory(PROJECTS, 'ecommerce');
  assert.equal(ecommerce.length, 1);
  assert.equal(ecommerce[0].name, 'E-commerce Website');
  assert.equal(ecommerce[0].status, 'In Development');
});

test('in-development projects are clearly marked and never presented as completed', () => {
  const inDev = PROJECTS.filter((p) => p.status === 'In Development');
  assert.deepEqual(
    inDev.map((p) => p.name),
    ['E-commerce Website', 'SaaS / Management System']
  );

  const luma = PROJECTS.find((p) => p.id === 'luma');
  assert.ok(luma);
  assert.deepEqual(luma.technologies, ['Next.js', 'TypeScript', 'Supabase']);
});

test('technical skills contain only the 13 exact listed skills across 4 groups', () => {
  assert.equal(SKILL_GROUPS.length, 4);
  assert.equal(getTotalSkillCount(SKILL_GROUPS), 13);

  const flattened = SKILL_GROUPS.flatMap((g) => g.skills);
  assert.deepEqual(flattened, [
    'JavaScript',
    'TypeScript',
    'React',
    'Next.js',
    'Tailwind CSS',
    'Node.js',
    'Python',
    'REST APIs',
    'Supabase',
    'PostgreSQL',
    'Clerk',
    'Git',
    'GitHub',
  ]);
});

test('services and working approach match exact count and titles', () => {
  assert.deepEqual(
    SERVICES.map((s) => s.title),
    ['SaaS Development', 'Full-Stack Web Development', 'Backend Development']
  );
  assert.equal(APPROACH_STEPS.length, 5);
});

test('project note builder formats selected service, stage, and optional notes cleanly', () => {
  const summaryWithNotes = buildScopeSummary({
    service: 'SaaS Development',
    stage: 'Just an idea',
    projectNotes: 'Building a small internal ops tool.',
  });
  assert.match(summaryWithNotes, /Looking for: SaaS Development/);
  assert.match(summaryWithNotes, /Current stage: Just an idea/);
  assert.match(summaryWithNotes, /Building a small internal ops tool\./);

  const summaryEmpty = buildScopeSummary({
    service: 'Backend Development',
    stage: 'Already building',
    projectNotes: '   ',
  });
  assert.match(summaryEmpty, /Would like to chat about the idea/);
});
