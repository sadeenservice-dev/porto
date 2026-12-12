'use client';

import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import type {
  MediaAssetRecord,
  PortfolioDocumentData,
  SectionVisibilityMap,
} from '@/lib/portfolio-types';
import MediaPickerModal from './MediaPickerModal';

interface SettingsTabProps {
  draftDoc: PortfolioDocumentData;
  mediaAssets: MediaAssetRecord[];
  onChangeDraft: (updater: (prev: PortfolioDocumentData) => PortfolioDocumentData) => void;
  onUploadFile: (file: File) => Promise<MediaAssetRecord>;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] bg-white dark:bg-[#14161A] px-3.5 py-2 text-sm text-[#141518] dark:text-[#F4F4F5] placeholder:text-[#9A9FA8] focus:outline-none focus:ring-2 focus:ring-[#141518]/20 dark:focus:ring-white/25';

const LABEL_CLASS =
  'block text-xs font-medium text-[#4A4E57] dark:text-[#B4B8C0] mb-1.5';

const SECTION_LABELS: { key: keyof SectionVisibilityMap; label: string; desc: string }[] = [
  { key: 'hero', label: 'Hero Section', desc: 'Top introduction and portrait' },
  { key: 'skills', label: 'Skills Section', desc: 'Categorized technical stack' },
  { key: 'about', label: 'About Section', desc: 'Bio, philosophy, and details' },
  { key: 'workingApproach', label: 'Working Approach', desc: 'How I work stages panel' },
  { key: 'projects', label: 'Projects Section', desc: 'Selected portfolio projects grid' },
  { key: 'services', label: 'Services Section', desc: 'Service offerings cards' },
  { key: 'availability', label: 'Availability Banner', desc: 'Freelance availability CTA section' },
  { key: 'contact', label: 'Contact Form', desc: 'Public inquiry dialog and CTA buttons' },
];

export default function SettingsTab({
  draftDoc,
  mediaAssets,
  onChangeDraft,
  onUploadFile,
}: SettingsTabProps) {
  const [pickerTarget, setPickerTarget] = useState<null | 'favicon' | 'og'>(
    null
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#141518] dark:text-[#F4F4F5]">
          Website Settings
        </h2>
        <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] mt-1">
          Configure site metadata, SEO tags, freelance availability, footer text, and section visibility.
        </p>
      </div>

      {/* Site & SEO Metadata */}
      <section className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-5">
        <h3 className="font-display text-base font-semibold text-[#141518] dark:text-[#F4F4F5]">
          Site &amp; SEO Metadata
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-site-title" className={LABEL_CLASS}>
              Website Title
            </label>
            <input
              id="set-site-title"
              type="text"
              value={draftDoc.settings.siteTitle}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, siteTitle: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="set-seo-title" className={LABEL_CLASS}>
              SEO Title
            </label>
            <input
              id="set-seo-title"
              type="text"
              value={draftDoc.settings.seoTitle}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, seoTitle: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-site-desc" className={LABEL_CLASS}>
              Website Description
            </label>
            <textarea
              id="set-site-desc"
              rows={2}
              value={draftDoc.settings.siteDescription}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    siteDescription: e.target.value,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="set-seo-desc" className={LABEL_CLASS}>
              SEO Meta Description
            </label>
            <textarea
              id="set-seo-desc"
              rows={2}
              value={draftDoc.settings.seoDescription}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    seoDescription: e.target.value,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-favicon" className={LABEL_CLASS}>
              Favicon URL
            </label>
            <div className="flex items-center gap-2">
              <input
                id="set-favicon"
                type="text"
                placeholder="/api/media/..."
                value={draftDoc.settings.faviconUrl}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, faviconUrl: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => setPickerTarget('favicon')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium cursor-pointer shrink-0"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pick</span>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="set-og" className={LABEL_CLASS}>
              Social Sharing Image (OG Image)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="set-og"
                type="text"
                placeholder="/api/media/..."
                value={draftDoc.settings.ogImageUrl}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, ogImageUrl: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => setPickerTarget('og')}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium cursor-pointer shrink-0"
              >
                <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pick</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Availability & Footer */}
      <section className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-5">
        <h3 className="font-display text-base font-semibold text-[#141518] dark:text-[#F4F4F5]">
          Availability &amp; Footer
        </h3>

        <label className="flex items-center justify-between gap-4 rounded-xl border border-[#ECEBE7] dark:border-[#25282E] p-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5]">
              Available for Freelance Work
            </p>
            <p className="text-xs text-[#61656E] dark:text-[#9CA0A8] mt-0.5">
              Controls the availability status shown across the hero, about, banner, and footer.
            </p>
          </div>
          <input
            type="checkbox"
            checked={draftDoc.settings.freelanceAvailable}
            onChange={(e) =>
              onChangeDraft((prev) => ({
                ...prev,
                settings: {
                  ...prev.settings,
                  freelanceAvailable: e.target.checked,
                },
              }))
            }
            className="w-4 h-4 rounded"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-footer-text" className={LABEL_CLASS}>
              Footer Tagline
            </label>
            <input
              id="set-footer-text"
              type="text"
              value={draftDoc.settings.footerText}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, footerText: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="set-copyright" className={LABEL_CLASS}>
              Copyright Text
            </label>
            <input
              id="set-copyright"
              type="text"
              value={draftDoc.settings.copyrightText}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  settings: {
                    ...prev.settings,
                    copyrightText: e.target.value,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </section>

      {/* Section Visibility Toggles */}
      <section className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-semibold text-[#141518] dark:text-[#F4F4F5]">
            Public Section Visibility
          </h3>
          <p className="text-xs text-[#61656E] dark:text-[#9CA0A8] mt-0.5">
            Toggle individual portfolio sections on or off without deleting their content.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SECTION_LABELS.map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#ECEBE7] dark:border-[#25282E] px-4 py-3 cursor-pointer hover:bg-[#FAF9F7] dark:hover:bg-[#1D2026] transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5]">
                  {item.label}
                </p>
                <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
                  {item.desc}
                </p>
              </div>
              <input
                type="checkbox"
                checked={draftDoc.settings.sectionVisibility[item.key]}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      sectionVisibility: {
                        ...prev.settings.sectionVisibility,
                        [item.key]: e.target.checked,
                      },
                    },
                  }))
                }
                className="w-4 h-4 rounded"
              />
            </label>
          ))}
        </div>
      </section>

      <MediaPickerModal
        open={pickerTarget !== null}
        assets={mediaAssets}
        selectedUrl={
          pickerTarget === 'favicon'
            ? draftDoc.settings.faviconUrl
            : draftDoc.settings.ogImageUrl
        }
        onUploadFile={onUploadFile}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (pickerTarget === 'favicon') {
            onChangeDraft((prev) => ({
              ...prev,
              settings: { ...prev.settings, faviconUrl: url },
            }));
          } else if (pickerTarget === 'og') {
            onChangeDraft((prev) => ({
              ...prev,
              settings: { ...prev.settings, ogImageUrl: url },
            }));
          }
        }}
      />
    </div>
  );
}
