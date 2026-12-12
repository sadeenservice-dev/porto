/**
 * Unified Motion Design System tokens.
 * Timing ranges follow restrained, Apple-like deceleration curves:
 * - Micro-interactions: 120–200ms
 * - Hover transitions: 180–250ms
 * - Element reveals: 350–550ms
 * - Section transitions: 400–650ms
 */

export const MOTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const MOTION_EASE_CSS = 'cubic-bezier(0.22, 1, 0.36, 1)';

export const MOTION_DURATION = {
  micro: 0.16,
  hover: 0.22,
  modal: 0.24,
  reveal: 0.46,
  section: 0.54,
} as const;

export const MAX_STAGGER_DELAY_MS = 280;

/**
 * Computes a bounded, subtle stagger delay (in ms) so longer grids never feel sluggish.
 */
export function getStaggerDelayMs(index: number, stepMs = 55): number {
  if (!Number.isFinite(index) || index <= 0) return 0;
  const safeStep = Number.isFinite(stepMs) && stepMs > 0 ? stepMs : 55;
  return Math.min(Math.round(index * safeStep), MAX_STAGGER_DELAY_MS);
}

/**
 * Determines whether an element is currently below the initial viewport fold
 * and should smoothly reveal on scroll rather than hiding already-visible content.
 */
export function shouldDeferRevealForFold(
  elementTopPx: number,
  viewportHeightPx: number,
  thresholdRatio = 0.99
): boolean {
  if (!Number.isFinite(elementTopPx) || !Number.isFinite(viewportHeightPx)) {
    return false;
  }
  if (viewportHeightPx <= 0) return false;
  return elementTopPx > viewportHeightPx * thresholdRatio;
}
