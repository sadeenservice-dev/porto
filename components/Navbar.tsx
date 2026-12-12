'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { MOTION_EASE } from '@/lib/motion';
import { OWNER_SESSION_HINT_KEY } from '@/lib/admin-navigation';
import type {
  PersonalInfoData,
  SectionVisibilityMap,
} from '@/lib/portfolio-types';

const OwnerAdminMenu = dynamic(() => import('./OwnerAdminMenu'), {
  ssr: false,
});

interface NavbarProps {
  personalInfo: PersonalInfoData;
  sectionVisibility: SectionVisibilityMap;
  onOpenCollaboration: () => void;
}

export default function Navbar({
  personalInfo,
  sectionVisibility,
  onOpenCollaboration,
}: NavbarProps) {
  const [activeSection, setActiveSection] = useState<string>('home');
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasOwnerHint, setHasOwnerHint] = useState(false);

  // Only load the owner-only admin check bundle when a prior owner session hint exists.
  // The OwnerAdminMenu component itself verifies Firebase Auth + server /api/admin/session
  // before rendering anything, so regular visitors download zero auth code and see zero admin UI.
  useEffect(() => {
    const syncHint = () => {
      try {
        setHasOwnerHint(
          window.localStorage.getItem(OWNER_SESSION_HINT_KEY) === '1'
        );
      } catch {
        setHasOwnerHint(false);
      }
    };
    syncHint();
    window.addEventListener('storage', syncHint);
    return () => window.removeEventListener('storage', syncHint);
  }, []);

  const navLinks = useMemo(() => {
    const items: { id: string; label: string; href: string }[] = [];
    if (sectionVisibility.hero) {
      items.push({ id: 'home', label: 'Home', href: '#home' });
    }
    if (sectionVisibility.skills) {
      items.push({ id: 'skills', label: 'Skills', href: '#skills' });
    }
    if (sectionVisibility.about || sectionVisibility.workingApproach) {
      items.push({ id: 'about', label: 'About', href: '#about' });
    }
    if (sectionVisibility.projects) {
      items.push({ id: 'projects', label: 'Projects', href: '#projects' });
    }
    if (sectionVisibility.services) {
      items.push({ id: 'services', label: 'Services', href: '#services' });
    }
    return items;
  }, [
    sectionVisibility.hero,
    sectionVisibility.skills,
    sectionVisibility.about,
    sectionVisibility.workingApproach,
    sectionVisibility.projects,
    sectionVisibility.services,
  ]);

  const linkIdsKey = navLinks.map((l) => l.id).join(',');

  // Track active section with IntersectionObserver (zero scroll layout reflows)
  useEffect(() => {
    const sectionIds = linkIdsKey ? linkIdsKey.split(',') : [];
    if (sectionIds.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top
          );
        if (visible.length > 0 && visible[0].target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      {
        rootMargin: '-22% 0px -58% 0px',
        threshold: 0,
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [linkIdsKey]);

  // Subtle scrolled elevation cue on header (passive listener, boolean flip only)
  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 10;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const initials = [
    personalInfo.firstName.trim()[0] ?? 'E',
    personalInfo.lastName.trim()[0] ?? 'E',
  ];

  return (
    <header
      className={`sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#ECEEF2] transition-shadow duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        scrolled ? 'shadow-[0_4px_20px_-14px_rgba(17,19,24,0.16)]' : 'shadow-none'
      }`}
    >
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#home"
          className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 rounded-md"
        >
          <span
            aria-hidden="true"
            className="font-display text-2xl font-extrabold tracking-tighter leading-none select-none transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          >
            <span className="text-[#111318]">{initials[0]}</span>
            <span className="text-[#E11D2E]">{initials[1]}</span>
          </span>
          <span className="font-display text-base font-bold tracking-tight text-[#111318] group-hover:text-[#E11D2E] transition-colors duration-200">
            {personalInfo.fullName}
          </span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {navLinks.map((link) => {
            const isActive = activeSection === link.id;
            return (
              <a
                key={link.id}
                href={link.href}
                aria-current={isActive ? 'location' : undefined}
                className={`group relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-4 rounded-sm ${
                  isActive
                    ? 'text-[#111318]'
                    : 'text-[#5A6070] hover:text-[#111318]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#E11D2E] origin-left transition-[transform,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'scale-x-100 opacity-100'
                      : 'scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-35'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          {hasOwnerHint && <OwnerAdminMenu mode="desktop" />}
          {sectionVisibility.contact && (
            <button
              type="button"
              onClick={onOpenCollaboration}
              className="group hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#E11D2E] hover:bg-[#C41625] active:scale-[0.97] text-white px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 cursor-pointer"
            >
              <span>Work With Me</span>
              <ArrowUpRight
                className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={
              mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl border border-[#E4E7EC] text-[#111318] hover:bg-[#F6F7F9] active:scale-[0.96] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-navigation-drawer"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: MOTION_EASE }}
            className="md:hidden border-t border-[#ECEEF2] bg-white px-6 py-4"
          >
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col space-y-1"
            >
              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <a
                    key={link.id}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`py-2.5 text-sm font-medium transition-[color,transform] duration-180 ${
                      isActive
                        ? 'text-[#E11D2E] font-semibold'
                        : 'text-[#3F4552] hover:text-[#111318] hover:translate-x-0.5'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              {sectionVisibility.contact && (
                <div className="pt-3 mt-2 border-t border-[#ECEEF2]">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenCollaboration();
                    }}
                    className="group w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#E11D2E] hover:bg-[#C41625] active:scale-[0.98] text-white px-5 py-3 text-sm font-semibold transition-[background-color,transform] duration-200 cursor-pointer"
                  >
                    <span>Work With Me</span>
                    <ArrowUpRight
                      className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </button>
                </div>
              )}
              {hasOwnerHint && (
                <OwnerAdminMenu
                  mode="mobile"
                  onNavigateComplete={() => setMobileMenuOpen(false)}
                />
              )}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
