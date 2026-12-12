'use client';

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useId,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { MOTION_EASE } from '@/lib/motion';
import {
  computeMenuPlacement,
  findTypeaheadMatch,
  getNextEnabledIndex,
  type MenuPlacement,
  type SelectOptionItem,
} from '@/lib/select-menu';

export type SelectMenuVariant = 'portfolio' | 'admin' | 'dark';

export interface SelectMenuProps<T extends string = string> {
  id?: string;
  value: T;
  options: SelectOptionItem<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  placeholder?: string;
  variant?: SelectMenuVariant;
  align?: 'left' | 'right';
  className?: string;
  buttonClassName?: string;
  minMenuWidth?: number;
  disabled?: boolean;
}

const VARIANT_STYLES: Record<
  SelectMenuVariant,
  {
    trigger: string;
    triggerOpen: string;
    menu: string;
    itemBase: string;
    itemActive: string;
    itemSelected: string;
    check: string;
    chevron: string;
  }
> = {
  portfolio: {
    trigger:
      'rounded-xl border border-[#DCE0E8] bg-white px-3.5 py-2.5 text-sm text-[#111318] hover:border-[#BFC6D4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]',
    triggerOpen: 'border-[#111318]/40 ring-2 ring-[#E11D2E]/15',
    menu:
      'rounded-xl border border-[#E2E6EE] bg-white text-[#111318] shadow-[0_14px_34px_-14px_rgba(17,19,24,0.22)]',
    itemBase: 'text-[#3F4552]',
    itemActive: 'bg-[#F6F7F9] text-[#111318]',
    itemSelected: 'bg-[#FDF2F3] text-[#111318] font-semibold',
    check: 'text-[#E11D2E]',
    chevron: 'text-[#646A76]',
  },
  admin: {
    trigger:
      'rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] bg-white dark:bg-[#14161A] px-3 py-2 text-sm text-[#141518] dark:text-[#F4F4F5] hover:border-[#C9C6BE] dark:hover:border-[#414652] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141518]/20 dark:focus-visible:ring-white/25',
    triggerOpen:
      'border-[#141518]/40 dark:border-white/35 ring-2 ring-[#141518]/10 dark:ring-white/10',
    menu:
      'rounded-xl border border-[#E2E0DB] dark:border-[#2E323A] bg-white dark:bg-[#181A1E] text-[#141518] dark:text-[#F4F4F5] shadow-[0_14px_34px_-14px_rgba(17,19,24,0.22)] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.65)]',
    itemBase: 'text-[#4A4E57] dark:text-[#B4B8C0]',
    itemActive:
      'bg-[#F5F4F0] dark:bg-[#23262D] text-[#141518] dark:text-[#F4F4F5]',
    itemSelected:
      'bg-[#F3F2EE] dark:bg-[#252932] text-[#141518] dark:text-white font-semibold',
    check: 'text-[#E11D2E] dark:text-[#FF5A68]',
    chevron: 'text-[#7A7E87] dark:text-[#8E939D]',
  },
  dark: {
    trigger:
      'border border-[#292929] bg-[#080808] px-3.5 py-2.5 text-sm text-[#F5F5F5] hover:border-[#3F3F3F] focus-visible:outline-none focus-visible:border-[#C8102E] focus-visible:ring-1 focus-visible:ring-[#C8102E]',
    triggerOpen: 'border-[#C8102E] ring-1 ring-[#C8102E]',
    menu:
      'border border-[#292929] bg-[#121214] text-[#F5F5F5] shadow-[0_16px_38px_-14px_rgba(0,0,0,0.75)]',
    itemBase: 'text-[#BDBDBD]',
    itemActive: 'bg-[#1D1E22] text-[#F5F5F5]',
    itemSelected: 'bg-[#261217] text-white font-semibold',
    check: 'text-[#E11D2E]',
    chevron: 'text-[#8C8C8C]',
  },
};

export default function SelectMenu<T extends string = string>({
  id,
  value,
  options,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  placeholder = 'Select an option',
  variant = 'portfolio',
  align = 'left',
  className = '',
  buttonClassName = '',
  minMenuWidth,
  disabled = false,
}: SelectMenuProps<T>) {
  const generatedId = useId();
  const controlId = id || generatedId;
  const listboxId = `${controlId}-listbox`;

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const typeaheadRef = useRef<{ buffer: string; timer: number | null }>({
    buffer: '',
    timer: null,
  });

  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<MenuPlacement | null>(null);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [portalDark, setPortalDark] = useState(false);

  const selectedIndex = options.findIndex((opt) => opt.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const styles = VARIANT_STYLES[variant];

  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = Math.min(options.length * 40 + 12, 248);
    setPlacement(
      computeMenuPlacement({
        triggerRect: rect,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        estimatedHeight,
        minWidth: minMenuWidth ?? Math.min(rect.width, 200),
        align,
      })
    );
  }, [align, minMenuWidth, options.length]);

  const openMenu = useCallback(
    (initialFocus?: 'selected' | 'first' | 'last') => {
      if (disabled) return;
      if (triggerRef.current) {
        setPortalDark(Boolean(triggerRef.current.closest('.dark')));
      }
      updatePlacement();
      let nextIdx = selectedIndex;
      if (initialFocus === 'first') {
        nextIdx = getNextEnabledIndex(options, -1, 'first');
      } else if (initialFocus === 'last') {
        nextIdx = getNextEnabledIndex(options, -1, 'last');
      } else if (nextIdx < 0 || options[nextIdx]?.disabled) {
        nextIdx = getNextEnabledIndex(options, -1, 'first');
      }
      setActiveIndex(nextIdx);
      setOpen(true);
    },
    [disabled, options, selectedIndex, updatePlacement]
  );

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const commitIndex = useCallback(
    (index: number) => {
      const option = options[index];
      if (!option || option.disabled) return;
      onChange(option.value);
      closeMenu(true);
    },
    [closeMenu, onChange, options]
  );

  // Reposition on viewport scroll/resize & dismiss on outside click
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleReposition = () => updatePlacement();

    const handleKeyDownGlobal = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeMenu(true);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);
    window.addEventListener('keydown', handleKeyDownGlobal, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      window.removeEventListener('keydown', handleKeyDownGlobal, true);
    };
  }, [closeMenu, open, updatePlacement]);

  // Keep active option visible inside scrollable menu
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const activeEl = document.getElementById(`${controlId}-opt-${activeIndex}`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, controlId, open]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    if (!open) {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openMenu('selected');
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        openMenu('last');
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        openMenu('first');
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        openMenu('last');
        return;
      }
    } else {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((idx) => getNextEnabledIndex(options, idx, 1));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((idx) => getNextEnabledIndex(options, idx, -1));
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        setActiveIndex(getNextEnabledIndex(options, -1, 'first'));
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        setActiveIndex(getNextEnabledIndex(options, -1, 'last'));
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (activeIndex >= 0) commitIndex(activeIndex);
        return;
      }
      if (event.key === 'Tab') {
        closeMenu(false);
        return;
      }
    }

    // Printable character typeahead
    if (
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      const state = typeaheadRef.current;
      if (state.timer !== null) window.clearTimeout(state.timer);
      state.buffer += event.key;
      state.timer = window.setTimeout(() => {
        state.buffer = '';
        state.timer = null;
      }, 450);

      const matchIdx = findTypeaheadMatch(
        options,
        state.buffer,
        open ? activeIndex : selectedIndex
      );
      if (matchIdx >= 0) {
        event.preventDefault();
        if (open) {
          setActiveIndex(matchIdx);
        } else {
          onChange(options[matchIdx].value);
        }
      }
    }
  };

  const canPortal = typeof document !== 'undefined';

  return (
    <div className={`relative w-full ${className}`.trim()}>
      <button
        ref={triggerRef}
        id={controlId}
        type="button"
        role="combobox"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && activeIndex >= 0 ? `${controlId}-opt-${activeIndex}` : undefined
        }
        onClick={() => (open ? closeMenu(false) : openMenu('selected'))}
        onKeyDown={handleKeyDown}
        className={`w-full inline-flex items-center justify-between gap-2 text-left transition-[border-color,box-shadow,background-color] duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${styles.trigger} ${
          open ? styles.triggerOpen : ''
        } ${buttonClassName}`.trim()}
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] ${styles.chevron} ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {canPortal &&
        createPortal(
          <AnimatePresence>
            {open && placement && (
              <div className={portalDark ? 'dark' : ''}>
                <motion.div
                  ref={menuRef}
                  id={listboxId}
                  role="listbox"
                  aria-label={ariaLabel || placeholder}
                  initial={{
                    opacity: 0,
                    scale: 0.98,
                    y: placement.side === 'top' ? 4 : -4,
                  }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    scale: 0.985,
                    y: placement.side === 'top' ? 3 : -3,
                  }}
                  transition={{ duration: 0.15, ease: MOTION_EASE }}
                  style={{
                    position: 'fixed',
                    top: placement.top,
                    left: placement.left,
                    width: placement.width,
                    maxHeight: placement.maxHeight,
                    zIndex: 80,
                    transformOrigin:
                      placement.side === 'top' ? 'bottom center' : 'top center',
                  }}
                  className={`overflow-y-auto overscroll-contain p-1.5 ${styles.menu}`}
                >
                  {options.map((option, idx) => {
                    const isSelected = option.value === value;
                    const isActive = idx === activeIndex;
                    return (
                      <div
                        key={option.value}
                        id={`${controlId}-opt-${idx}`}
                        role="option"
                        aria-selected={isSelected}
                        aria-disabled={option.disabled || undefined}
                        onMouseEnter={() => {
                          if (!option.disabled) setActiveIndex(idx);
                        }}
                        onMouseDown={(event) => {
                          // Prevent focus loss before selection commits
                          event.preventDefault();
                        }}
                        onClick={() => commitIndex(idx)}
                        className={`flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-sm select-none transition-colors duration-120 ${
                          option.disabled
                            ? 'opacity-40 cursor-not-allowed'
                            : 'cursor-pointer'
                        } ${
                          isSelected
                            ? styles.itemSelected
                            : isActive
                              ? styles.itemActive
                              : styles.itemBase
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="block truncate">{option.label}</span>
                          {option.description && (
                            <span className="block text-xs opacity-70 truncate mt-0.5">
                              {option.description}
                            </span>
                          )}
                        </div>
                        {isSelected && (
                          <Check
                            className={`w-4 h-4 shrink-0 ${styles.check}`}
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    );
                  })}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
