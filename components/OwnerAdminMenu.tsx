'use client';

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  useId,
  type KeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  ChevronDown,
  Eye,
  LayoutDashboard,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import { auth } from '@/lib/firebase-client';
import { MOTION_EASE } from '@/lib/motion';
import { computeMenuPlacement, type MenuPlacement } from '@/lib/select-menu';
import {
  ADMIN_QUICK_LINKS,
  LAST_ADMIN_DEST_KEY,
  OWNER_SESSION_HINT_KEY,
  buildAdminUrl,
  deserializeAdminDestination,
  type AdminDestination,
} from '@/lib/admin-navigation';

interface OwnerAdminMenuProps {
  mode: 'desktop' | 'mobile';
  onNavigateComplete?: () => void;
}

function clearOwnerHint() {
  try {
    window.localStorage.removeItem(OWNER_SESSION_HINT_KEY);
  } catch {
    // Ignore storage errors
  }
}

function findDestinationLabel(dest: AdminDestination | null): string | null {
  if (!dest) return null;
  const exact = ADMIN_QUICK_LINKS.find(
    (item) => item.tab === dest.tab && (item.sub ?? undefined) === (dest.sub ?? undefined)
  );
  if (exact) return exact.label;
  const fallback = ADMIN_QUICK_LINKS.find((item) => item.tab === dest.tab);
  return fallback?.label ?? null;
}

export default function OwnerAdminMenu({
  mode,
  onNavigateComplete,
}: OwnerAdminMenuProps) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const [verified, setVerified] = useState(false);
  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);
  const [lastDest, setLastDest] = useState<AdminDestination | null>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<MenuPlacement | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      if (!currentUser) {
        clearOwnerHint();
        setVerified(false);
        setOwnerEmail(null);
        return;
      }

      try {
        const idToken = await currentUser.getIdToken();
        const res = await fetch('/api/admin/session', {
          method: 'GET',
          headers: { Authorization: `Bearer ${idToken}` },
          cache: 'no-store',
        });
        if (!active) return;
        if (!res.ok) {
          clearOwnerHint();
          setVerified(false);
          setOwnerEmail(null);
          return;
        }
        const payload = (await res.json()) as {
          authorized?: boolean;
          email?: string | null;
        };
        if (!active) return;
        if (payload.authorized) {
          setVerified(true);
          setOwnerEmail(payload.email ?? currentUser.email ?? null);
          try {
            const rawDest = window.localStorage.getItem(LAST_ADMIN_DEST_KEY);
            setLastDest(deserializeAdminDestination(rawDest));
          } catch {
            setLastDest(null);
          }
        } else {
          clearOwnerHint();
          setVerified(false);
          setOwnerEmail(null);
        }
      } catch {
        if (!active) return;
        setVerified(false);
        setOwnerEmail(null);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    setPlacement(
      computeMenuPlacement({
        triggerRect: rect,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        estimatedHeight: 420,
        minWidth: 244,
        align: 'right',
      })
    );
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (!open || mode !== 'desktop') return;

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

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown, { passive: true });
    window.addEventListener('resize', updatePlacement);
    window.addEventListener('scroll', updatePlacement, true);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('resize', updatePlacement);
      window.removeEventListener('scroll', updatePlacement, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [closeMenu, mode, open, updatePlacement]);

  const handleSignOut = async () => {
    closeMenu(false);
    clearOwnerHint();
    try {
      await signOut(auth);
    } finally {
      setVerified(false);
      setOwnerEmail(null);
      onNavigateComplete?.();
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const container = menuRef.current;
    if (!container) return;
    const items = Array.from(
      container.querySelectorAll<HTMLElement>('[role="menuitem"]')
    );
    if (items.length === 0) return;

    const currentIdx = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(currentIdx + 1) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(currentIdx - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  // Never render anything unless server-verified as the authorized owner
  if (!verified) {
    return null;
  }

  const lastLabel = findDestinationLabel(lastDest);
  const resumeHref = lastDest
    ? buildAdminUrl(lastDest.tab, lastDest.sub)
    : '/admin';

  if (mode === 'mobile') {
    return (
      <div className="pt-3 mt-2 border-t border-[#ECEEF2] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={resumeHref}
            onClick={() => onNavigateComplete?.()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111318] hover:text-[#E11D2E] transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-[#E11D2E]" aria-hidden="true" />
            <span>Admin Panel</span>
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#646A76] hover:text-[#E11D2E] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {ADMIN_QUICK_LINKS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => onNavigateComplete?.()}
              className="px-2.5 py-2 rounded-lg border border-[#ECEEF2] bg-[#FAFBFD] text-xs font-medium text-[#3F4552] hover:text-[#111318] hover:border-[#D5DBE6] transition-colors truncate"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <Link
          href="/?preview=draft"
          onClick={() => onNavigateComplete?.()}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A6070] hover:text-[#111318] transition-colors"
        >
          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Preview Draft</span>
        </Link>
      </div>
    );
  }

  const canPortal = typeof document !== 'undefined';

  return (
    <div className="hidden sm:block relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          if (open) {
            closeMenu(false);
          } else {
            updatePlacement();
            setOpen(true);
          }
        }}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-[border-color,background-color,color,box-shadow] duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 ${
          open
            ? 'border-[#111318]/40 bg-[#F6F7F9] text-[#111318]'
            : 'border-[#E2E6EE] bg-white text-[#3F4552] hover:border-[#C5CCD8] hover:text-[#111318]'
        }`}
      >
        <LayoutDashboard
          className="w-3.5 h-3.5 text-[#E11D2E]"
          aria-hidden="true"
        />
        <span>Admin</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#646A76] transition-transform duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {canPortal &&
        createPortal(
          <AnimatePresence>
            {open && placement && (
              <motion.div
                ref={menuRef}
                id={menuId}
                role="menu"
                aria-label="Owner admin navigation"
                onKeyDown={handleMenuKeyDown}
                initial={{ opacity: 0, scale: 0.98, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.985, y: -3 }}
                transition={{ duration: 0.15, ease: MOTION_EASE }}
                style={{
                  position: 'fixed',
                  top: placement.top,
                  left: placement.left,
                  width: placement.width,
                  maxHeight: placement.maxHeight,
                  zIndex: 80,
                  transformOrigin:
                    placement.side === 'top' ? 'bottom right' : 'top right',
                }}
                className="overflow-y-auto overscroll-contain rounded-xl border border-[#E2E6EE] bg-white text-[#111318] shadow-[0_14px_34px_-14px_rgba(17,19,24,0.22)] p-1.5"
              >
                <div className="px-3 py-2 border-b border-[#F1F3F6] mb-1">
                  <p className="text-xs font-semibold text-[#111318]">
                    Portfolio Admin
                  </p>
                  {ownerEmail && (
                    <p className="text-[11px] text-[#646A76] truncate mt-0.5">
                      {ownerEmail}
                    </p>
                  )}
                </div>

                {lastDest && lastLabel && (
                  <div className="pb-1 mb-1 border-b border-[#F1F3F6]">
                    <Link
                      href={resumeHref}
                      role="menuitem"
                      onClick={() => closeMenu(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#111318] bg-[#FDF2F3] hover:bg-[#FCE6E8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
                    >
                      <RotateCcw
                        className="w-3.5 h-3.5 text-[#E11D2E] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">Resume: {lastLabel}</span>
                    </Link>
                  </div>
                )}

                <div className="space-y-0.5">
                  {ADMIN_QUICK_LINKS.map((item) => (
                    <Link
                      key={item.id}
                      href={item.href}
                      role="menuitem"
                      onClick={() => closeMenu(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-[#3F4552] hover:bg-[#F6F7F9] hover:text-[#111318] transition-colors focus-visible:outline-none focus-visible:bg-[#F6F7F9] focus-visible:text-[#111318]"
                    >
                      <span className="truncate">{item.label}</span>
                    </Link>
                  ))}
                </div>

                <div className="mt-1 pt-1 border-t border-[#F1F3F6] space-y-0.5">
                  <Link
                    href="/?preview=draft"
                    role="menuitem"
                    onClick={() => closeMenu(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#5A6070] hover:bg-[#F6F7F9] hover:text-[#111318] transition-colors focus-visible:outline-none focus-visible:bg-[#F6F7F9]"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Preview Draft</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#646A76] hover:bg-red-50 hover:text-[#E11D2E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-red-50"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
