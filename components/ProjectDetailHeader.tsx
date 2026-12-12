'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { OWNER_SESSION_HINT_KEY } from '@/lib/admin-navigation';
import type { PersonalInfoData } from '@/lib/portfolio-types';

const OwnerAdminMenu = dynamic(() => import('./OwnerAdminMenu'), {
  ssr: false,
});

interface ProjectDetailHeaderProps {
  personalInfo: PersonalInfoData;
}

export default function ProjectDetailHeader({
  personalInfo,
}: ProjectDetailHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [hasOwnerHint, setHasOwnerHint] = useState(false);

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
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href="/"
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
        </Link>

        <div className="flex items-center gap-3">
          {hasOwnerHint && <OwnerAdminMenu mode="desktop" />}

          <Link
            href="/#projects"
            className="group inline-flex items-center gap-1.5 rounded-full border border-[#DCE0E8] hover:border-[#111318] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#111318] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <ArrowLeft
              className="w-3.5 h-3.5 text-[#E11D2E] transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden="true"
            />
            <span>Back to Projects</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
