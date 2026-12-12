export interface SelectOptionItem<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RectLike {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
  height: number;
}

export interface MenuPlacement {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  side: 'bottom' | 'top';
}

const VIEWPORT_PADDING = 10;
const MENU_GAP = 6;
const DEFAULT_MAX_HEIGHT = 248;

/**
 * Computes fixed viewport coordinates for a dropdown menu so it flips above the
 * trigger when space below is tight and never overflows viewport bounds.
 */
export function computeMenuPlacement(params: {
  triggerRect: RectLike;
  viewportWidth: number;
  viewportHeight: number;
  estimatedHeight?: number;
  minWidth?: number;
  align?: 'left' | 'right';
}): MenuPlacement {
  const {
    triggerRect,
    viewportWidth,
    viewportHeight,
    estimatedHeight = DEFAULT_MAX_HEIGHT,
    minWidth = 180,
    align = 'left',
  } = params;

  const maxAllowedWidth = Math.max(140, viewportWidth - VIEWPORT_PADDING * 2);
  const width = Math.min(Math.max(triggerRect.width, minWidth), maxAllowedWidth);

  const rawLeft =
    align === 'right' ? triggerRect.right - width : triggerRect.left;
  const left = Math.max(
    VIEWPORT_PADDING,
    Math.min(rawLeft, viewportWidth - width - VIEWPORT_PADDING)
  );

  const spaceBelow = Math.max(
    0,
    viewportHeight - triggerRect.bottom - VIEWPORT_PADDING - MENU_GAP
  );
  const spaceAbove = Math.max(
    0,
    triggerRect.top - VIEWPORT_PADDING - MENU_GAP
  );

  const desiredHeight = Math.min(estimatedHeight, DEFAULT_MAX_HEIGHT);
  const shouldOpenTop =
    spaceBelow < Math.min(desiredHeight, 160) && spaceAbove > spaceBelow;

  if (shouldOpenTop) {
    const maxHeight = Math.max(96, Math.min(DEFAULT_MAX_HEIGHT, spaceAbove));
    const renderedHeight = Math.min(estimatedHeight, maxHeight);
    const top = Math.max(
      VIEWPORT_PADDING,
      triggerRect.top - MENU_GAP - renderedHeight
    );
    return { top, left, width, maxHeight, side: 'top' };
  }

  const maxHeight = Math.max(96, Math.min(DEFAULT_MAX_HEIGHT, spaceBelow));
  const top = Math.min(
    triggerRect.bottom + MENU_GAP,
    Math.max(VIEWPORT_PADDING, viewportHeight - VIEWPORT_PADDING - 96)
  );

  return { top, left, width, maxHeight, side: 'bottom' };
}

/**
 * Finds the next non-disabled option index when navigating with keyboard arrows.
 */
export function getNextEnabledIndex<T extends string>(
  options: SelectOptionItem<T>[],
  currentIndex: number,
  direction: 1 | -1 | 'first' | 'last'
): number {
  if (options.length === 0) return -1;

  if (direction === 'first') {
    return options.findIndex((opt) => !opt.disabled);
  }
  if (direction === 'last') {
    for (let i = options.length - 1; i >= 0; i -= 1) {
      if (!options[i].disabled) return i;
    }
    return -1;
  }

  const step = direction;
  let index =
    currentIndex < 0 || currentIndex >= options.length
      ? step === 1
        ? -1
        : options.length
      : currentIndex;

  for (let i = 0; i < options.length; i += 1) {
    index = (index + step + options.length) % options.length;
    if (!options[index].disabled) return index;
  }

  return -1;
}

/**
 * Supports single-character or prefix keyboard typeahead inside a listbox.
 */
export function findTypeaheadMatch<T extends string>(
  options: SelectOptionItem<T>[],
  query: string,
  startIndex = -1
): number {
  const normalized = query.trim().toLowerCase();
  if (!normalized || options.length === 0) return -1;

  for (let offset = 1; offset <= options.length; offset += 1) {
    const idx = (startIndex + offset + options.length) % options.length;
    const item = options[idx];
    if (!item.disabled && item.label.toLowerCase().startsWith(normalized)) {
      return idx;
    }
  }
  return -1;
}
