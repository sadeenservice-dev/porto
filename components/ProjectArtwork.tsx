'use client';

import type { CmsProjectItem } from '@/lib/portfolio-types';
import {
  getProjectCoverUrl,
  getProjectThumbnailUrl,
} from '@/lib/project-showcase';

interface ProjectArtworkProps {
  project: CmsProjectItem;
  indexLabel: string;
  mode?: 'thumbnail' | 'cover';
  priority?: boolean;
  interactive?: boolean;
}

export default function ProjectArtwork({
  project,
  indexLabel,
  mode = 'thumbnail',
  priority = false,
  interactive = true,
}: ProjectArtworkProps) {
  const imageUrl =
    mode === 'cover'
      ? getProjectCoverUrl(project)
      : getProjectThumbnailUrl(project);

  if (imageUrl) {
    return (
      <div className="relative w-full h-full bg-[#111318] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={
            mode === 'cover'
              ? `${project.name} cover preview`
              : `${project.name} project thumbnail`
          }
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className={`w-full h-full object-cover ${
            interactive
              ? 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]'
              : ''
          }`}
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  const isLight = project.filterKey === 'ecommerce';
  const isCover = mode === 'cover';

  return (
    <div
      aria-hidden="true"
      className={`w-full h-full ${
        isCover ? 'p-8 sm:p-10' : 'p-6'
      } flex flex-col justify-between select-none ${
        interactive
          ? 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]'
          : ''
      } ${
        isLight
          ? 'bg-[#F4F5F8] text-[#111318]'
          : 'bg-[#111318] text-white'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`font-display ${
            isCover ? 'text-base' : 'text-sm'
          } font-bold tabular-nums ${
            isLight ? 'text-[#E11D2E]' : 'text-[#FF5A68]'
          }`}
        >
          {indexLabel}
        </span>
        <span
          className={`text-xs font-medium ${
            isLight ? 'text-[#5A6070]' : 'text-white/60'
          }`}
        >
          {project.status === 'In Development'
            ? project.status
            : project.category}
        </span>
      </div>

      <div
        className={`space-y-2 ${
          interactive
            ? 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5'
            : ''
        }`}
      >
        <p
          className={`font-display ${
            isCover ? 'text-3xl sm:text-4xl' : 'text-2xl'
          } font-bold tracking-tight leading-tight`}
        >
          {project.name}
        </p>
        <div
          className={`h-[2px] ${
            isCover ? 'w-14' : 'w-10'
          } bg-[#E11D2E] rounded-full origin-left ${
            interactive
              ? 'transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-125'
              : ''
          }`}
        />
      </div>

      <p
        className={`text-xs font-medium ${
          isLight ? 'text-[#5A6070]' : 'text-white/55'
        }`}
      >
        {project.technologies.length > 0
          ? project.technologies.join(' · ')
          : project.category}
      </p>
    </div>
  );
}
