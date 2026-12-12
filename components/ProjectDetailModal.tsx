'use client';

import { useEffect } from 'react';
import { ExternalLink, Github, X } from 'lucide-react';
import type { CmsProjectItem } from '@/lib/portfolio-types';
import { isSafeUrl } from '@/lib/admin-helpers';
import ProjectArtwork from './ProjectArtwork';

interface ProjectDetailModalProps {
  project: CmsProjectItem;
  indexLabel: string;
  onClose: () => void;
}

export default function ProjectDetailModal({
  project,
  indexLabel,
  onClose,
}: ProjectDetailModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/85 p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        className="w-full max-w-2xl bg-[#111111] border border-[#292929] rounded-[2px] overflow-hidden my-auto"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#292929]">
          <div className="flex items-center gap-2 text-xs text-[#A0A0A0]">
            <span className="font-display text-sm font-bold text-[#E02441] tabular-nums">
              {indexLabel}
            </span>
            <span aria-hidden="true">/</span>
            <span>{project.category}</span>
            {project.status && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#F5F5F5] font-medium">
                  {project.status}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project details"
            className="inline-flex items-center justify-center w-9 h-9 border border-[#292929] text-[#A0A0A0] hover:text-[#F5F5F5] hover:border-[#F5F5F5]/40 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="aspect-[16/8] w-full border-b border-[#292929]">
          <ProjectArtwork project={project} indexLabel={indexLabel} />
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h3
              id="project-dialog-title"
              className="font-display text-3xl font-bold uppercase tracking-tight text-[#F5F5F5]"
            >
              {project.name}
            </h3>
            <p className="text-[15px] text-[#A0A0A0] leading-[1.7] mt-2 whitespace-pre-line">
              {project.fullDescription || project.shortDescription}
            </p>
          </div>

          {project.technologies.length > 0 && (
            <div className="pt-4 border-t border-[#292929]">
              <p className="text-xs font-medium text-[#A0A0A0]">Technologies</p>
              <p className="text-sm font-medium text-[#F5F5F5] mt-1">
                {project.technologies.join(' · ')}
              </p>
            </div>
          )}

          {project.focusAreas.length > 0 && (
            <div className="pt-4 border-t border-[#292929]">
              <p className="text-xs font-medium text-[#A0A0A0]">Key Focus</p>
              <ul className="mt-2 space-y-1.5 text-sm text-[#F5F5F5]/90">
                {project.focusAreas.map((area, i) => (
                  <li key={i} className="leading-relaxed flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 w-1.5 h-[1px] bg-[#C8102E] shrink-0"
                    />
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {project.galleryImages.length > 0 && (
            <div className="pt-4 border-t border-[#292929]">
              <p className="text-xs font-medium text-[#A0A0A0] mb-2.5">
                Gallery
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {project.galleryImages
                  .filter((url) => isSafeUrl(url, { allowRelative: true }))
                  .map((url, idx) => (
                    <div
                      key={idx}
                      className="aspect-[16/10] overflow-hidden border border-[#292929] bg-[#080808]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`${project.name} preview ${idx + 1}`}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#292929] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {project.liveUrl.trim() && isSafeUrl(project.liveUrl) && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#C8102E] hover:bg-[#8F071D] text-[#F5F5F5] px-4 py-2 text-xs font-medium transition-colors duration-150"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Live Site</span>
                </a>
              )}
              {project.githubUrl.trim() && isSafeUrl(project.githubUrl) && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[#292929] hover:border-[#F5F5F5] text-[#F5F5F5] px-4 py-2 text-xs font-medium transition-colors duration-150"
                >
                  <Github className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="border border-[#292929] hover:border-[#F5F5F5] text-[#F5F5F5] px-5 py-2 text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
