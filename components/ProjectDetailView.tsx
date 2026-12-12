'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Github,
  Maximize2,
  ShieldCheck,
} from 'lucide-react';
import type {
  CmsProjectItem,
  PortfolioDocumentData,
  ProjectScreenshotItem,
} from '@/lib/portfolio-types';
import {
  getVisibleTechnicalSections,
  isSafePublicProjectLink,
} from '@/lib/project-showcase';
import ProjectArtwork from './ProjectArtwork';
import ProjectDetailHeader from './ProjectDetailHeader';
import ProjectGalleryLightbox, {
  ProjectImageLightboxModal,
} from './ProjectGalleryLightbox';
import Footer from './Footer';
import Reveal from './Reveal';

interface ProjectDetailViewProps {
  project: CmsProjectItem;
  indexLabel: string;
  otherProjects: CmsProjectItem[];
  content: PortfolioDocumentData;
}

export default function ProjectDetailView({
  project,
  indexLabel,
  otherProjects,
  content,
}: ProjectDetailViewProps) {
  const [featureLightboxImage, setFeatureLightboxImage] =
    useState<ProjectScreenshotItem | null>(null);

  const hasLiveDemo =
    project.liveDemoPublic && isSafePublicProjectLink(project.liveUrl);
  const hasAdminDemo =
    project.adminDemoPublic && isSafePublicProjectLink(project.adminDemoUrl);
  const hasGithub = isSafePublicProjectLink(project.githubUrl);

  const storySummaryBlocks = [
    { label: 'What it is', value: project.story.whatItIs },
    { label: 'Why I built it', value: project.story.whyBuilt },
    { label: 'Problem it solves', value: project.story.problemStatement },
    { label: 'Who it is for', value: project.story.targetUsers },
    { label: 'How it works', value: project.story.howItWorks },
  ].filter((item) => item.value.trim().length > 0);

  const engineeringNotes = [
    { label: 'Objectives', value: project.story.objectives },
    { label: 'Development process', value: project.story.developmentProcess },
    { label: 'Technical decisions', value: project.story.technicalDecisions },
    {
      label: 'Challenges & solutions',
      value: project.story.challengesAndSolutions,
    },
  ].filter((item) => item.value.trim().length > 0);

  const technicalSections = getVisibleTechnicalSections(
    project.technicalDetails
  );

  const hasStructuredFeatures = project.features.length > 0;
  const hasFallbackHighlights =
    !hasStructuredFeatures && project.focusAreas.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#111318]">
      <ProjectDetailHeader personalInfo={content.personalInfo} />

      <main className="flex-1">
        {/* A. Project Overview */}
        <section className="bg-white pt-10 pb-14 lg:pt-14 lg:pb-18 border-b border-[#ECEEF2]">
          <div className="max-w-6xl mx-auto px-6">
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-xs font-medium text-[#646A76] mb-6"
            >
              <Link
                href="/#projects"
                className="hover:text-[#111318] transition-colors"
              >
                Projects
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-[#111318] font-semibold truncate">
                {project.name}
              </span>
            </nav>

            <div className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm font-medium text-[#5A6070]">
                <span className="font-display font-bold text-[#E11D2E] tabular-nums">
                  {indexLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{project.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5 text-[#111318] font-semibold">
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full ${
                      project.status === 'Completed'
                        ? 'bg-emerald-600'
                        : 'bg-[#E11D2E]'
                    }`}
                  />
                  {project.status}
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#111318] leading-[1.08] text-balance">
                {project.name}
              </h1>

              <p className="text-base sm:text-lg text-[#525866] leading-relaxed">
                {project.shortDescription}
              </p>

              {project.technologies.length > 0 && (
                <p className="text-xs sm:text-sm font-semibold text-[#3F4552] pt-1">
                  {project.technologies.join(' · ')}
                </p>
              )}
            </div>

            {/* B & C. Live Demo, Public Admin Demo & Source Code Actions */}
            <div className="mt-7 space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                {hasLiveDemo && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 rounded-full bg-[#E11D2E] hover:bg-[#C41625] active:scale-[0.98] text-white px-5 py-2.5 text-sm font-semibold transition-[background-color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
                  >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    <span>Live Demo</span>
                  </a>
                )}

                {hasAdminDemo && (
                  <a
                    href={project.adminDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center gap-2 rounded-full bg-[#111318] hover:bg-[#232732] active:scale-[0.98] text-white px-5 py-2.5 text-sm font-semibold transition-[background-color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111318] focus-visible:ring-offset-2"
                  >
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Admin Demo</span>
                  </a>
                )}

                {hasGithub && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full border border-[#DCE0E8] hover:border-[#111318] active:scale-[0.98] bg-white text-[#111318] px-5 py-2.5 text-sm font-semibold transition-[border-color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E] focus-visible:ring-offset-2"
                  >
                    <Github className="w-4 h-4" aria-hidden="true" />
                    <span>View on GitHub</span>
                  </a>
                )}
              </div>

              {hasAdminDemo && project.adminDemoNote && (
                <p className="text-xs text-[#646A76] leading-relaxed">
                  Admin demo note: {project.adminDemoNote}
                </p>
              )}

              {!hasLiveDemo && !hasAdminDemo && !hasGithub && (
                <p className="text-xs sm:text-sm text-[#646A76]">
                  {project.status === 'In Development'
                    ? 'Live demo and public repository links are not published yet — this project is currently in active development.'
                    : 'Public demo and repository links are not available for this project.'}
                </p>
              )}
            </div>

            {/* Main Cover Image */}
            <div className="mt-9 aspect-[16/9] sm:aspect-[16/8.5] w-full rounded-2xl overflow-hidden border border-[#EAEDF2] bg-[#111318]">
              <ProjectArtwork
                project={project}
                indexLabel={indexLabel}
                mode="cover"
                priority
                interactive={false}
              />
            </div>
          </div>
        </section>

        {/* D. Project Description & Story */}
        {(project.fullDescription.trim().length > 0 ||
          storySummaryBlocks.length > 0) && (
          <section className="bg-white py-14 lg:py-18 border-b border-[#ECEEF2]">
            <div className="max-w-6xl mx-auto px-6">
              <Reveal>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                  <div className="lg:col-span-4 space-y-2.5">
                    <p className="text-sm font-semibold text-[#E11D2E]">
                      Overview
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318] leading-tight">
                      About the Project
                    </h2>
                  </div>

                  <div className="lg:col-span-8 space-y-8">
                    {project.fullDescription.trim().length > 0 && (
                      <p className="text-base text-[#3F4552] leading-relaxed whitespace-pre-line">
                        {project.fullDescription}
                      </p>
                    )}

                    {storySummaryBlocks.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                        {storySummaryBlocks.map((block) => (
                          <div
                            key={block.label}
                            className="rounded-xl border border-[#EAEDF2] bg-[#FAFBFD] p-5 space-y-2"
                          >
                            <h3 className="font-display text-sm font-bold text-[#111318]">
                              {block.label}
                            </h3>
                            <p className="text-sm text-[#525866] leading-relaxed whitespace-pre-line">
                              {block.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </Reveal>
            </div>
          </section>
        )}

        {/* F. Key Features */}
        {(hasStructuredFeatures || hasFallbackHighlights) && (
          <section className="bg-[#F6F7F9] py-14 lg:py-18 border-b border-[#ECEEF2]">
            <div className="max-w-6xl mx-auto px-6">
              <Reveal>
                <div className="space-y-2.5 max-w-2xl mb-10">
                  <p className="text-sm font-semibold text-[#E11D2E]">
                    Capabilities
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318] leading-tight">
                    Key Features
                  </h2>
                </div>
              </Reveal>

              {hasStructuredFeatures ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {project.features.map((feature, idx) => (
                    <Reveal
                      key={feature.id}
                      staggerIndex={idx}
                      staggerStepMs={50}
                      className="rounded-2xl bg-white border border-[#EAEDF2] p-6 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-display text-xs font-bold text-[#E11D2E] tabular-nums">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <h3 className="font-display text-lg font-bold text-[#111318]">
                            {feature.title}
                          </h3>
                        </div>
                        {feature.description && (
                          <p className="text-sm text-[#525866] leading-relaxed">
                            {feature.description}
                          </p>
                        )}
                      </div>

                      {feature.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setFeatureLightboxImage({
                              id: feature.id,
                              url: feature.imageUrl,
                              caption: feature.title,
                              alt: `${project.name} — ${feature.title}`,
                            })
                          }
                          aria-label={`Preview screenshot for ${feature.title}`}
                          className="group relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-[#EAEDF2] bg-[#F4F5F8] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={feature.imageUrl}
                            alt={`${project.name} — ${feature.title}`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                            referrerPolicy="no-referrer"
                          />
                          <span
                            aria-hidden="true"
                            className="absolute bottom-2.5 right-2.5 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#111318]/75 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                          >
                            <Maximize2 className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      )}
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {project.focusAreas.map((area, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white border border-[#EAEDF2] p-5 flex items-start gap-3"
                    >
                      <span className="font-display text-xs font-bold text-[#E11D2E] tabular-nums pt-0.5">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <p className="text-sm text-[#3F4552] leading-relaxed">
                        {area}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* E. How It Was Built (Technical Breakdown) */}
        {(technicalSections.length > 0 || project.technologies.length > 0) && (
          <section className="bg-white py-14 lg:py-18 border-b border-[#ECEEF2]">
            <div className="max-w-6xl mx-auto px-6">
              <Reveal>
                <div className="space-y-2.5 max-w-2xl mb-10">
                  <p className="text-sm font-semibold text-[#E11D2E]">
                    Architecture
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318] leading-tight">
                    How It Was Built
                  </h2>
                </div>
              </Reveal>

              {technicalSections.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {technicalSections.map((section, idx) => (
                    <Reveal
                      key={section.key}
                      staggerIndex={idx}
                      staggerStepMs={50}
                      className="rounded-2xl border border-[#EAEDF2] bg-[#FAFBFD] p-6 space-y-3"
                    >
                      <h3 className="font-display text-base font-bold text-[#111318]">
                        {section.label}
                      </h3>

                      {section.technologies.length > 0 && (
                        <p className="text-xs font-semibold text-[#E11D2E]">
                          {section.technologies.join(' · ')}
                        </p>
                      )}

                      {section.details && (
                        <p className="text-sm text-[#525866] leading-relaxed whitespace-pre-line">
                          {section.details}
                        </p>
                      )}
                    </Reveal>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#EAEDF2] bg-[#FAFBFD] p-6">
                  <h3 className="font-display text-base font-bold text-[#111318] mb-2">
                    Technology Stack
                  </h3>
                  <p className="text-sm font-medium text-[#3F4552]">
                    {project.technologies.join(' · ')}
                  </p>
                </div>
              )}

              {engineeringNotes.length > 0 && (
                <div className="mt-10 pt-10 border-t border-[#ECEEF2] grid grid-cols-1 md:grid-cols-2 gap-6">
                  {engineeringNotes.map((note) => (
                    <div key={note.label} className="space-y-2">
                      <h3 className="font-display text-base font-bold text-[#111318]">
                        {note.label}
                      </h3>
                      <p className="text-sm text-[#525866] leading-relaxed whitespace-pre-line">
                        {note.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* G. Screenshots & Gallery (Only when real screenshots exist) */}
        {project.screenshots.length > 0 && (
          <section className="bg-[#F6F7F9] py-14 lg:py-18 border-b border-[#ECEEF2]">
            <div className="max-w-6xl mx-auto px-6">
              <Reveal>
                <div className="space-y-2.5 max-w-2xl mb-10">
                  <p className="text-sm font-semibold text-[#E11D2E]">
                    Gallery
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111318] leading-tight">
                    Screenshots
                  </h2>
                  <p className="text-sm text-[#525866]">
                    Click any screenshot to inspect it at full size.
                  </p>
                </div>

                <ProjectGalleryLightbox
                  screenshots={project.screenshots}
                  projectName={project.name}
                />
              </Reveal>
            </div>
          </section>
        )}

        {/* More Projects Navigation */}
        {otherProjects.length > 0 && (
          <section className="bg-white py-14 lg:py-18">
            <div className="max-w-6xl mx-auto px-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold text-[#E11D2E]">
                    Keep Exploring
                  </p>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#111318]">
                    More Projects
                  </h2>
                </div>

                <Link
                  href="/#projects"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111318] hover:text-[#E11D2E] transition-colors"
                >
                  <ArrowLeft className="w-4 h-4 text-[#E11D2E]" aria-hidden="true" />
                  <span>All Projects</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {otherProjects.slice(0, 3).map((item, idx) => (
                  <Link
                    key={item.id}
                    href={`/projects/${item.slug}`}
                    className="group bg-white rounded-2xl border border-[#EAEDF2] overflow-hidden flex flex-col transition-[transform,border-color] duration-220 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#D3D8E2] hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D2E]"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#ECEEF2]">
                      <ProjectArtwork
                        project={item}
                        indexLabel={String(idx + 1).padStart(2, '0')}
                        mode="thumbnail"
                      />
                    </div>
                    <div className="p-5 flex flex-col flex-1 justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-[#646A76]">
                          {item.category} · {item.status}
                        </p>
                        <h3 className="font-display text-lg font-bold text-[#111318] mt-1.5 group-hover:text-[#E11D2E] transition-colors">
                          {item.name}
                        </h3>
                        <p className="text-sm text-[#525866] leading-relaxed mt-1.5 line-clamp-2">
                          {item.shortDescription}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111318] group-hover:text-[#E11D2E] transition-colors">
                        <span>View Project</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-[#E11D2E] transition-transform duration-200 group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer
        personalInfo={content.personalInfo}
        contactInfo={content.contactInfo}
        settings={content.settings}
        sectionVisibility={content.settings.sectionVisibility}
        linkPrefix="/"
      />

      <ProjectImageLightboxModal
        images={featureLightboxImage ? [featureLightboxImage] : []}
        activeIndex={featureLightboxImage ? 0 : null}
        onClose={() => setFeatureLightboxImage(null)}
        onChangeIndex={() => {}}
      />
    </div>
  );
}
