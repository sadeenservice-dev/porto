'use client';

import {
  ArrowRight,
  Layout,
  Server,
  Database,
  ShieldCheck,
} from 'lucide-react';
import { groupVisibleSkills } from '@/lib/admin-helpers';
import type { SkillItem } from '@/lib/portfolio-types';
import Reveal from './Reveal';

const SKILL_ICONS: Record<string, typeof Layout> = {
  frontend: Layout,
  backend: Server,
  database: Database,
  'auth-tools': ShieldCheck,
};

interface SkillsSectionProps {
  skills: SkillItem[];
}

export default function SkillsSection({ skills }: SkillsSectionProps) {
  const groups = groupVisibleSkills(skills);
  if (groups.length === 0) return null;

  return (
    <section id="skills" className="bg-white py-20 lg:py-24">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          <Reveal className="lg:col-span-4 space-y-4">
            <p className="text-sm font-semibold text-[#E11D2E]">Skills</p>
            <h2 className="font-display text-3xl sm:text-[2.15rem] font-bold tracking-tight text-[#111318] leading-[1.15] text-balance">
              Tools I Work With
            </h2>
            <p className="text-[15px] text-[#525866] leading-relaxed">
              Here&apos;s the stack I use to build interfaces, APIs, databases,
              and everything in between.
            </p>
            <div className="pt-2">
              <a
                href="#services"
                className="group inline-flex items-center gap-2 rounded-full border border-[#E11D2E] text-[#E11D2E] hover:bg-[#E11D2E] hover:text-white active:scale-[0.98] px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
              >
                <span>What I Do</span>
                <ArrowRight
                  className="w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            </div>
          </Reveal>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {groups.map((group, index) => {
              const Icon = SKILL_ICONS[group.id] ?? Layout;
              return (
                <Reveal
                  key={group.id}
                  as="article"
                  staggerIndex={index}
                  staggerStepMs={55}
                  className="group bg-white rounded-2xl border border-[#EAEDF2] p-5 flex flex-col transition-[transform,border-color] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#D5DAE3] hover:-translate-y-0.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F6F7F9] text-[#111318] group-hover:bg-[#E11D2E]/10 group-hover:text-[#E11D2E] flex items-center justify-center mb-4 transition-colors duration-220">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>

                  <h3 className="font-display text-[15px] font-bold text-[#111318] leading-snug">
                    {group.title}
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-1">
                    {group.subtitle}
                  </p>

                  <div
                    aria-hidden="true"
                    className="h-[2px] w-8 bg-[#E11D2E] rounded-full my-4 origin-left transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-125"
                  />

                  <ul className="space-y-1.5">
                    {group.skills.map((skill) => (
                      <li
                        key={skill.id}
                        className="text-sm font-medium text-[#374151] transition-colors duration-180 group-hover:text-[#111318]"
                      >
                        {skill.name}
                      </li>
                    ))}
                  </ul>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
