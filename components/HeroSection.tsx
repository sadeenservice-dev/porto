'use client';

import Image from 'next/image';
import { ArrowRight, ArrowDown, Briefcase, FileText } from 'lucide-react';
import { isSafeUrl } from '@/lib/admin-helpers';
import type { HeroSectionData, PersonalInfoData } from '@/lib/portfolio-types';

interface HeroSectionProps {
  personalInfo: PersonalInfoData;
  hero: HeroSectionData;
  freelanceAvailable: boolean;
  onOpenCollaboration: () => void;
}

export default function HeroSection({
  personalInfo,
  hero,
  freelanceAvailable,
  onOpenCollaboration,
}: HeroSectionProps) {
  const portraitSrc =
    hero.portraitImage ||
    personalInfo.profileImage ||
    '/assets/aistudio/WhatsApp_Image_2026-09-02_at_10.01.21_PM__2__b1c2a243.jpeg';

  const isApiUploadedImage = portraitSrc.startsWith('/api/media/');
  const headingParts = hero.heading.trim().split(/\s+/);
  const firstWord = headingParts[0] || personalInfo.firstName;
  const restWords = headingParts.slice(1).join(' ');

  const availabilityText = freelanceAvailable
    ? hero.availabilityLabel || personalInfo.availability
    : 'Currently Booked';

  const hasValidResume =
    personalInfo.resumeUrl.trim().length > 0 &&
    isSafeUrl(personalInfo.resumeUrl, { allowRelative: true });

  return (
    <section
      id="home"
      className="relative bg-[#F6F7F9] overflow-hidden border-b border-[#ECEEF2]"
    >
      <div className="max-w-6xl mx-auto px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              {hero.greeting && (
                <p className="hero-enter text-sm font-semibold text-[#5A6070]">
                  {hero.greeting}
                </p>
              )}

              <h1 className="hero-enter-d1 font-display text-5xl sm:text-6xl lg:text-[3.85rem] font-extrabold tracking-tight leading-[1.05] text-[#111318] text-balance">
                {firstWord}{' '}
                {restWords && <span className="text-[#E11D2E]">{restWords}</span>}
              </h1>

              <p className="hero-enter-d2 font-display text-xl sm:text-2xl font-semibold text-[#2A2E38] tracking-tight">
                {hero.subheading || personalInfo.title}
              </p>
            </div>

            <p className="hero-enter-d3 text-[15px] sm:text-base text-[#525866] leading-[1.7] max-w-[50ch]">
              {hero.supportingText || personalInfo.introduction}
            </p>

            {hero.editorialNote && (
              <p className="hero-enter-d3 text-sm text-[#5A6070] leading-relaxed max-w-[48ch]">
                {hero.editorialNote}
              </p>
            )}

            <div className="hero-enter-d4 flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href="#projects"
                className="group inline-flex items-center gap-2 rounded-full bg-[#E11D2E] hover:bg-[#C41625] active:scale-[0.98] text-white px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
              >
                <span>{hero.primaryCtaLabel || 'See My Projects'}</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>

              <button
                type="button"
                onClick={onOpenCollaboration}
                className="group inline-flex items-center gap-2 rounded-full bg-white hover:bg-[#FAFBFD] active:scale-[0.98] text-[#111318] border border-[#D8DCE4] hover:border-[#111318]/40 px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,border-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111318] focus-visible:ring-offset-2 cursor-pointer"
              >
                <span>{hero.secondaryCtaLabel || 'Work Together'}</span>
                <Briefcase
                  className="w-4 h-4 text-[#5A6070] transition-colors duration-200 group-hover:text-[#111318]"
                  aria-hidden="true"
                />
              </button>

              {hasValidResume && (
                <a
                  href={personalInfo.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2 rounded-full bg-transparent hover:bg-white active:scale-[0.98] text-[#3F4552] hover:text-[#111318] border border-[#DCE0E8] hover:border-[#111318]/30 px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>Resume</span>
                </a>
              )}
            </div>

            <div className="hero-enter-d5 pt-6 border-t border-[#E4E7EC] flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px] font-medium text-[#525866]">
              <span className="text-[#111318] font-semibold">
                {availabilityText}
              </span>
              <span aria-hidden="true" className="text-[#B8BECB]">
                ·
              </span>
              <span>{personalInfo.location}</span>
              {personalInfo.targetAudience && (
                <>
                  <span
                    aria-hidden="true"
                    className="hidden sm:inline text-[#B8BECB]"
                  >
                    ·
                  </span>
                  <span className="basis-full sm:basis-auto">
                    {personalInfo.targetAudience}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 relative flex items-center justify-center lg:justify-end">
            <div className="group relative w-full max-w-[310px] sm:max-w-[390px] lg:mr-6">
              <div
                aria-hidden="true"
                className="hero-backdrop-enter absolute -inset-y-2.5 sm:-inset-y-3 -right-2.5 sm:-right-5 left-8 sm:left-10 rounded-[26px] sm:rounded-[30px] bg-[#E11D2E] -rotate-2 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:-rotate-[1.25deg]"
              />

              <div className="hero-portrait-enter relative aspect-[4/5] w-full rounded-[24px] sm:rounded-[28px] overflow-hidden bg-[#181A20] shadow-[0_20px_48px_-24px_rgba(17,19,24,0.28)] ring-1 ring-black/10">
                {isApiUploadedImage ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={portraitSrc}
                    alt={`${personalInfo.fullName} — ${personalInfo.title}`}
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Image
                    src={portraitSrc}
                    alt={`${personalInfo.fullName} — ${personalInfo.title}`}
                    fill
                    priority
                    sizes="(max-width: 640px) 310px, (max-width: 1024px) 390px, 390px"
                    className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
            </div>

            <div className="hero-enter-d5 hidden xl:flex flex-col items-end justify-end self-stretch py-4 pl-4 shrink-0">
              <a
                href="#skills"
                aria-label="Scroll down to skills"
                className="group inline-flex flex-col items-center gap-2 text-xs font-medium text-[#5A6070] hover:text-[#E11D2E] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] rounded-md p-1"
              >
                <span className="leading-tight text-center">
                  Scroll
                  <br />
                  Down
                </span>
                <ArrowDown
                  className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-1"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
