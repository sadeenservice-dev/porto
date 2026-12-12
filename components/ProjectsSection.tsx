'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { CmsProjectItem, ProjectFilterType } from '@/lib/portfolio-types';
import ProjectArtwork from './ProjectArtwork';
import Reveal from './Reveal';

type FilterSelection = 'all' | ProjectFilterType;

const FILTER_LABELS: Record<FilterSelection, string> = {
  all: 'All',
  saas: 'SaaS',
  ecommerce: 'E-commerce',
  web: 'Web',
  other: 'Other',
};

interface ProjectsSectionProps {
  projects: CmsProjectItem[];
}

export default function ProjectsSection({ projects }: ProjectsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<FilterSelection>('all');

  const orderedProjects = useMemo(
    () =>
      [...projects]
        .filter((p) => p.visible && p.status !== 'Archived')
        .sort((a, b) => a.displayOrder - b.displayOrder),
    [projects]
  );

  const availableFilters = useMemo(() => {
    const keys: FilterSelection[] = ['all'];
    const present = new Set(orderedProjects.map((p) => p.filterKey));
    (['saas', 'ecommerce', 'web', 'other'] as ProjectFilterType[]).forEach(
      (key) => {
        if (present.has(key)) keys.push(key);
      }
    );
    return keys;
  }, [orderedProjects]);

  const effectiveFilter = availableFilters.includes(activeFilter)
    ? activeFilter
    : 'all';

  const visibleProjects =
    effectiveFilter === 'all'
      ? orderedProjects
      : orderedProjects.filter((p) => p.filterKey === effectiveFilter);

  if (orderedProjects.length === 0) return null;

  return (
    <section id="projects" className="bg-white py-20 lg:py-24">
      <div className="max-w-6xl mx-auto px-6">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2.5 max-w-xl">
              <p className="text-sm font-semibold text-[#E11D2E]">Projects</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#111318] leading-tight text-balance">
                Selected Projects
              </h2>
              <p className="text-[15px] text-[#525866] leading-relaxed">
                A few software projects I&apos;m building across SaaS and web
                development.
              </p>
            </div>

            {availableFilters.length > 2 && (
              <div
                role="group"
                aria-label="Filter projects by category"
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#F4F5F8] border border-[#E6E9EF] self-start md:self-auto"
              >
                {availableFilters.map((key) => {
                  const isSelected = effectiveFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveFilter(key)}
                      aria-pressed={isSelected}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-[background-color,color,box-shadow,transform] duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] ${
                        isSelected
                          ? 'bg-white text-[#111318] shadow-xs'
                          : 'text-[#5A6070] hover:text-[#111318]'
                      }`}
                    >
                      {FILTER_LABELS[key]}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <p
            data-testid="project-count"
            className="text-xs font-medium text-[#646A76] mb-6 tabular-nums"
          >
            Showing {visibleProjects.length} of {orderedProjects.length} projects
          </p>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {visibleProjects.map((project, index) => {
            const indexLabel = String(index + 1).padStart(2, '0');
            const detailHref = `/projects/${project.slug}`;

            return (
              <Reveal
                key={project.id}
                as="article"
                staggerIndex={index}
                staggerStepMs={65}
                className="group bg-white rounded-2xl border border-[#EAEDF2] overflow-hidden flex flex-col transition-[transform,border-color] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#D3D8E2] hover:-translate-y-1"
              >
                <Link
                  href={detailHref}
                  aria-label={`View ${project.name} project details`}
                  className="block aspect-[16/10] w-full overflow-hidden border-b border-[#ECEEF2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E11D2E]"
                >
                  <ProjectArtwork
                    project={project}
                    indexLabel={indexLabel}
                    mode="thumbnail"
                  />
                </Link>

                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#646A76]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="tabular-nums text-[#E11D2E] font-semibold shrink-0">
                          {indexLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{project.category}</span>
                      </div>
                      <span
                        className={`shrink-0 font-semibold ${
                          project.status === 'Completed'
                            ? 'text-[#111318]'
                            : 'text-[#E11D2E]'
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-bold text-[#111318] mt-2.5 group-hover:text-[#E11D2E] transition-colors duration-200">
                      <Link
                        href={detailHref}
                        className="focus-visible:outline-none focus-visible:underline"
                      >
                        {project.name}
                      </Link>
                    </h3>

                    <p className="text-sm text-[#525866] leading-relaxed mt-2.5">
                      {project.shortDescription}
                    </p>

                    {project.technologies.length > 0 && (
                      <p className="mt-4 text-xs font-semibold text-[#3F4552]">
                        {project.technologies.join(' · ')}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#F1F3F6] flex items-center justify-between">
                    <Link
                      href={detailHref}
                      aria-label={`View details for ${project.name}`}
                      className="group/btn inline-flex items-center gap-2 text-sm font-semibold text-[#111318] hover:text-[#E11D2E] active:scale-[0.98] transition-[color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] rounded-md py-1"
                    >
                      <span>View Project</span>
                      <ArrowRight
                        className="w-4 h-4 text-[#E11D2E] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover/btn:translate-x-1"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
