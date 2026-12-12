'use client';

import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Navbar from './Navbar';
import HeroSection from './HeroSection';
import ProjectsSection from './ProjectsSection';
import AboutPhilosophySection from './AboutPhilosophySection';
import SkillsSection from './SkillsSection';
import ServicesAndAvailability from './ServicesAndAvailability';
import Footer from './Footer';
import type {
  CmsProjectItem,
  PortfolioDocumentData,
} from '@/lib/portfolio-types';

const DraftPreviewLoader = dynamic(() => import('./DraftPreviewLoader'), {
  ssr: false,
});

function subscribeToLocation(callback: () => void) {
  window.addEventListener('popstate', callback);
  return () => window.removeEventListener('popstate', callback);
}

function getDraftPreviewSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('preview') === 'draft';
}

function getServerDraftPreviewSnapshot(): boolean {
  return false;
}

interface PortfolioShellProps {
  initialContent: PortfolioDocumentData;
  initialProjects: CmsProjectItem[];
}

export default function PortfolioShell({
  initialContent,
  initialProjects,
}: PortfolioShellProps) {
  const [content, setContent] = useState<PortfolioDocumentData>(initialContent);
  const [projects, setProjects] = useState<CmsProjectItem[]>(initialProjects);
  const wantsDraftPreview = useSyncExternalStore(
    subscribeToLocation,
    getDraftPreviewSnapshot,
    getServerDraftPreviewSnapshot
  );
  const [isDraftPreview, setIsDraftPreview] = useState(false);
  const [collaborationOpen, setCollaborationOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<string>(
    () =>
      initialContent.services.find((s) => s.visible)?.title ??
      'SaaS Development'
  );

  const handleDraftLoaded = useCallback(
    (draftContent: PortfolioDocumentData, draftProjects: CmsProjectItem[]) => {
      setContent(draftContent);
      setProjects(draftProjects);
      setIsDraftPreview(true);
      const firstService = draftContent.services.find((s) => s.visible);
      if (firstService) {
        setSelectedService(firstService.title);
      }
    },
    []
  );

  // Sync dynamic document title & favicon when draft preview or CMS settings differ from SSR defaults.
  useEffect(() => {
    const title = content.settings.seoTitle || content.settings.siteTitle;
    if (title) {
      document.title = isDraftPreview ? `[Draft Preview] ${title}` : title;
    }
    if (content.settings.faviconUrl) {
      let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = content.settings.faviconUrl;
    }
  }, [
    content.settings.seoTitle,
    content.settings.siteTitle,
    content.settings.faviconUrl,
    isDraftPreview,
  ]);

  const handleOpenCollaboration = useCallback((serviceTitle?: string) => {
    if (serviceTitle) {
      setSelectedService(serviceTitle);
    }
    setCollaborationOpen(true);
  }, []);

  const handleCloseCollaboration = useCallback(() => {
    setCollaborationOpen(false);
  }, []);

  const visibility = content.settings.sectionVisibility;

  return (
    <div className="min-h-screen flex flex-col bg-[#080808] text-[#F5F5F5]">
      {wantsDraftPreview && (
        <DraftPreviewLoader onDraftLoaded={handleDraftLoaded} />
      )}

      {isDraftPreview && (
        <div
          role="status"
          className="bg-[#C8102E] text-[#F5F5F5] px-4 py-2.5 text-xs sm:text-sm border-b border-[#8F071D]"
        >
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <p className="font-medium">
              Draft Preview Mode — Viewing unpublished draft changes (visible
              only to you).
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/admin"
                className="font-semibold text-[#F5F5F5] underline underline-offset-4 hover:opacity-80"
              >
                Back to Admin
              </Link>
              <Link
                href="/"
                className="font-medium text-[#F5F5F5]/85 hover:text-[#F5F5F5]"
              >
                View Live Site
              </Link>
            </div>
          </div>
        </div>
      )}

      <Navbar
        personalInfo={content.personalInfo}
        sectionVisibility={visibility}
        onOpenCollaboration={() => handleOpenCollaboration()}
      />

      <main id="main-content" className="flex-1">
        {visibility.hero && (
          <HeroSection
            personalInfo={content.personalInfo}
            hero={content.hero}
            freelanceAvailable={content.settings.freelanceAvailable}
            onOpenCollaboration={() => handleOpenCollaboration()}
          />
        )}

        {visibility.projects && <ProjectsSection projects={projects} />}

        {(visibility.about || visibility.workingApproach) && (
          <AboutPhilosophySection
            personalInfo={content.personalInfo}
            about={content.about}
            workingApproach={content.workingApproach}
            showAbout={visibility.about}
            showWorkingApproach={visibility.workingApproach}
            freelanceAvailable={content.settings.freelanceAvailable}
            onOpenCollaboration={() => handleOpenCollaboration()}
          />
        )}

        {visibility.skills && <SkillsSection skills={content.skills} />}

        <ServicesAndAvailability
          personalInfo={content.personalInfo}
          services={content.services}
          contactInfo={content.contactInfo}
          showServices={visibility.services}
          showAvailability={visibility.availability}
          showContactForm={visibility.contact}
          freelanceAvailable={content.settings.freelanceAvailable}
          collaborationOpen={collaborationOpen}
          selectedService={selectedService}
          onSelectService={setSelectedService}
          onOpenCollaboration={handleOpenCollaboration}
          onCloseCollaboration={handleCloseCollaboration}
        />
      </main>

      <Footer
        personalInfo={content.personalInfo}
        contactInfo={content.contactInfo}
        settings={content.settings}
        sectionVisibility={visibility}
      />
    </div>
  );
}
