import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPublishedProjectsQueryBody,
  decodeFirestoreFields,
  decodeFirestoreValue,
  normalizePublishedPortfolioDoc,
  normalizePublishedProjectDoc,
} from './portfolio-public-server';

test('buildPublishedProjectsQueryBody filters strictly by published and visible', () => {
  const body = buildPublishedProjectsQueryBody();
  assert.equal(body.structuredQuery.from[0].collectionId, 'projects');
  assert.equal(body.structuredQuery.where.compositeFilter.op, 'AND');
  assert.equal(body.structuredQuery.where.compositeFilter.filters.length, 2);
});

test('decodeFirestoreValue handles primitives, nested maps, arrays, and timestamps', () => {
  assert.equal(decodeFirestoreValue({ stringValue: 'Luma' }), 'Luma');
  assert.equal(decodeFirestoreValue({ integerValue: '42' }), 42);
  assert.equal(decodeFirestoreValue({ doubleValue: 3.5 }), 3.5);
  assert.equal(decodeFirestoreValue({ booleanValue: true }), true);
  assert.equal(decodeFirestoreValue({ nullValue: null }), null);
  assert.equal(
    decodeFirestoreValue({ timestampValue: '2026-12-01T00:00:00Z' }),
    '2026-12-01T00:00:00Z'
  );

  const decoded = decodeFirestoreFields({
    name: { stringValue: 'Luma' },
    technologies: {
      arrayValue: {
        values: [{ stringValue: 'Next.js' }, { stringValue: 'Supabase' }],
      },
    },
    meta: {
      mapValue: {
        fields: {
          featured: { booleanValue: true },
          order: { integerValue: '1' },
        },
      },
    },
  });

  assert.deepEqual(decoded, {
    name: 'Luma',
    technologies: ['Next.js', 'Supabase'],
    meta: { featured: true, order: 1 },
  });
});

test('normalizePublishedPortfolioDoc preserves defaults for omitted nested fields', () => {
  const normalized = normalizePublishedPortfolioDoc({
    hero: { heading: 'Eslam Eldeep' },
    settings: { freelanceAvailable: false },
  });

  assert.equal(normalized.stateKey, 'published');
  assert.equal(normalized.hero.heading, 'Eslam Eldeep');
  assert.equal(normalized.personalInfo.fullName, 'Eslam Eldeep');
  assert.equal(normalized.settings.freelanceAvailable, false);
  assert.equal(normalized.settings.sectionVisibility.projects, true);
});

test('normalizePublishedProjectDoc normalizes valid fields and filters bad types', () => {
  const project = normalizePublishedProjectDoc('luma', {
    name: 'Luma',
    filterKey: 'saas',
    technologies: ['Next.js', 123, 'TypeScript'],
    published: true,
    visible: true,
    displayOrder: 0,
  });

  assert.equal(project.id, 'luma');
  assert.equal(project.slug, 'luma');
  assert.deepEqual(project.technologies, ['Next.js', 'TypeScript']);
  assert.equal(project.published, true);
  assert.equal(project.visible, true);
});
