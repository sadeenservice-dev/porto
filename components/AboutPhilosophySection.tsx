'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import type {
  AboutSectionData,
  PersonalInfoData,
  WorkingApproachData,
} from '@/lib/portfolio-types';
import Reveal from './Reveal';

interface AboutPhilosophySectionProps {
  personalInfo: PersonalInfoData;
  about: AboutSectionData;
  workingApproach: WorkingApproachData;
  showAbout: boolean;
  showWorkingApproach: boolean;
  freelanceAvailable: boolean;
  onOpenCollaboration: () => void;
}

export default function AboutPhilosophySection({
  personalInfo,
  about,
  workingApproach,
  showAbout,
  showWorkingApproach,
  freelanceAvailable,
  onOpenCollaboration,
}: AboutPhilosophySectionProps) {
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const visibleSteps = [...workingApproach.steps]
    .filter((step) => step.visible)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const safeActiveIndex =
    activeStepIndex < visibleSteps.length ? activeStepIndex : 0;

  return (
    <section
      id="about"
      className="bg-[#F6F7F9] py-20 lg:py-24 border-y border-[#ECEEF2]"
    >
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {showWorkingApproach && visibleSteps.length > 0 && (
            <Reveal
              distance="md"
              className={`${showAbout ? 'lg:col-span-6' : 'lg:col-span-8 lg:col-start-3'} group relative`}
            >
              <div
                aria-hidden="true"
                className="hidden sm:block absolute -bottom-3.5 -right-3.5 top-8 left-10 rounded-[26px] bg-[#E11D2E] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:translate-y-0.5"
              />

              <div className="relative rounded-[24px] bg-white border border-[#EAEDF2] p-6 sm:p-7 shadow-[0_16px_40px_-24px_rgba(17,19,24,0.12)]">
                <div className="pb-4 border-b border-[#EEF0F4]">
                  <h3 className="font-display text-xl font-bold text-[#111318]">
                    {workingApproach.heading}
                  </h3>
                </div>

                <div
                  role="tablist"
                  aria-label="How I work stages"
                  className="mt-4 space-y-2"
                >
                  {visibleSteps.map((step, idx) => {
                    const isSelected = idx === safeActiveIndex;
                    return (
                      <button
                        key={step.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveStepIndex(idx)}
                        className={`w-full text-left rounded-xl px-4 py-3 transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-start gap-3 cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] ${
                          isSelected
                            ? 'bg-[#111318] text-white'
                            : 'bg-[#F8F9FB] hover:bg-[#F0F2F6] hover:translate-x-0.5 text-[#111318]'
                        }`}
                      >
                        <span
                          className={`font-display text-sm font-bold tabular-nums shrink-0 mt-0.5 transition-colors duration-200 ${
                            isSelected ? 'text-[#FF4D5D]' : 'text-[#E11D2E]'
                          }`}
                        >
                          {step.number || String(idx + 1).padStart(2, '0')} —
                        </span>
                        <span className="min-w-0">
                          <span className="block font-display text-sm font-semibold">
                            {step.title}
                          </span>
                          <span
                            className={`block text-[13px] mt-0.5 leading-relaxed transition-colors duration-200 ${
                              isSelected ? 'text-white/80' : 'text-[#5A6070]'
                            }`}
                          >
                            {step.description}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </Reveal>
          )}

          {showAbout && (
            <Reveal
              staggerIndex={1}
              staggerStepMs={80}
              className={`${
                showWorkingApproach && visibleSteps.length > 0
                  ? 'lg:col-span-6'
                  : 'lg:col-span-8 lg:col-start-3'
              } space-y-6`}
            >
              <div className="space-y-2">
                <p className="text-sm font-semibold text-[#E11D2E]">
                  {about.label}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] leading-[1.12] text-balance">
                  {about.heading}
                </h2>
                <p className="font-display text-base sm:text-lg font-semibold text-[#2A2E38]">
                  {personalInfo.fullName} · {personalInfo.title}
                </p>
              </div>

              <div className="space-y-4 text-[15px] sm:text-base text-[#4B5160] leading-[1.72]">
                {about.paragraphs
                  .filter((p) => p.trim().length > 0)
                  .map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                {about.supportingContent.trim() && (
                  <p>{about.supportingContent}</p>
                )}
              </div>

              {about.philosophy.trim() && (
                <div className="pt-5 border-t border-[#E4E7EC]">
                  <p className="text-[15px] font-medium text-[#111318] leading-[1.7]">
                    {about.philosophy}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-5 border-t border-[#E4E7EC]">
                <div>
                  <p className="text-xs font-medium text-[#646A76]">
                    Availability
                  </p>
                  <p className="font-display text-base font-bold text-[#111318] mt-0.5">
                    {freelanceAvailable ? 'Freelance' : 'Booked'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#646A76]">Location</p>
                  <p className="font-display text-base font-bold text-[#111318] mt-0.5">
                    {personalInfo.location}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#646A76]">
                    Working With
                  </p>
                  <p className="font-display text-base font-bold text-[#111318] mt-0.5">
                    {personalInfo.targetAudience}
                  </p>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenCollaboration}
                  className="group inline-flex items-center gap-2 rounded-full bg-[#E11D2E] hover:bg-[#C41625] active:scale-[0.98] text-white px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2 cursor-pointer"
                >
                  <span>Work With Me</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </button>
              </div>
            </Reveal>
          )}
        </div>
      </div>
    </section>
  );
}
