import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMenuPlacement,
  findTypeaheadMatch,
  getNextEnabledIndex,
  type SelectOptionItem,
} from './select-menu';

const SAMPLE_OPTIONS: SelectOptionItem[] = [
  { value: 'saas', label: 'SaaS' },
  { value: 'ecommerce', label: 'E-commerce', disabled: true },
  { value: 'web', label: 'Web' },
  { value: 'other', label: 'Other' },
];

test('computeMenuPlacement opens downward with sufficient space and clamps horizontally', () => {
  const placement = computeMenuPlacement({
    triggerRect: { top: 120, bottom: 160, left: 1300, right: 1430, width: 130, height: 40 },
    viewportWidth: 1440,
    viewportHeight: 900,
    minWidth: 220,
  });

  assert.equal(placement.side, 'bottom');
  assert.equal(placement.top, 166);
  assert.ok(placement.left + placement.width <= 1430);
});

test('computeMenuPlacement flips upward when near bottom of viewport', () => {
  const placement = computeMenuPlacement({
    triggerRect: { top: 790, bottom: 830, left: 40, right: 260, width: 220, height: 40 },
    viewportWidth: 1280,
    viewportHeight: 860,
    estimatedHeight: 200,
  });

  assert.equal(placement.side, 'top');
  assert.ok(placement.top >= 10);
  assert.ok(placement.top < 790);
});

test('getNextEnabledIndex skips disabled options and wraps smoothly', () => {
  assert.equal(getNextEnabledIndex(SAMPLE_OPTIONS, 0, 1), 2);
  assert.equal(getNextEnabledIndex(SAMPLE_OPTIONS, 3, 1), 0);
  assert.equal(getNextEnabledIndex(SAMPLE_OPTIONS, 0, -1), 3);
  assert.equal(getNextEnabledIndex(SAMPLE_OPTIONS, 2, 'first'), 0);
  assert.equal(getNextEnabledIndex(SAMPLE_OPTIONS, 0, 'last'), 3);
});

test('findTypeaheadMatch matches enabled options by prefix', () => {
  assert.equal(findTypeaheadMatch(SAMPLE_OPTIONS, 'w', -1), 2);
  assert.equal(findTypeaheadMatch(SAMPLE_OPTIONS, 'e', -1), -1); // disabled
  assert.equal(findTypeaheadMatch(SAMPLE_OPTIONS, 'oth', 0), 3);
});
