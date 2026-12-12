import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getStaggerDelayMs,
  shouldDeferRevealForFold,
  MAX_STAGGER_DELAY_MS,
  MOTION_DURATION,
} from './motion';

test('getStaggerDelayMs produces subtle bounded delays', () => {
  assert.equal(getStaggerDelayMs(0), 0);
  assert.equal(getStaggerDelayMs(-2), 0);
  assert.equal(getStaggerDelayMs(1, 55), 55);
  assert.equal(getStaggerDelayMs(3, 55), 165);
  assert.equal(getStaggerDelayMs(20, 55), MAX_STAGGER_DELAY_MS);
});

test('shouldDeferRevealForFold never hides above-the-fold elements', () => {
  assert.equal(shouldDeferRevealForFold(120, 900), false);
  assert.equal(shouldDeferRevealForFold(885, 900), false);
  assert.equal(shouldDeferRevealForFold(920, 900), true);
  assert.equal(shouldDeferRevealForFold(1200, 0), false);
});

test('motion durations stay within responsive luxury timing budgets', () => {
  assert.ok(MOTION_DURATION.micro >= 0.12 && MOTION_DURATION.micro <= 0.2);
  assert.ok(MOTION_DURATION.hover >= 0.18 && MOTION_DURATION.hover <= 0.25);
  assert.ok(MOTION_DURATION.reveal >= 0.35 && MOTION_DURATION.reveal <= 0.55);
  assert.ok(MOTION_DURATION.section >= 0.4 && MOTION_DURATION.section <= 0.65);
});
