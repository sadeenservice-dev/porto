'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  ApproachStepItem,
  MediaAssetRecord,
  PortfolioDocumentData,
} from '@/lib/portfolio-types';
import MediaPickerModal from './MediaPickerModal';
import type { ContentSubTabKey } from '@/lib/admin-navigation';

type ContentSubTab = ContentSubTabKey;

interface ContentEditorTabProps {
  draftDoc: PortfolioDocumentData;
  mediaAssets: MediaAssetRecord[];
  activeSubTab?: ContentSubTab;
  onChangeSubTab?: (sub: ContentSubTab) => void;
  onChangeDraft: (updater: (prev: PortfolioDocumentData) => PortfolioDocumentData) => void;
  onUploadFile: (file: File) => Promise<MediaAssetRecord>;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] bg-white dark:bg-[#14161A] px-3.5 py-2 text-sm text-[#141518] dark:text-[#F4F4F5] placeholder:text-[#9A9FA8] focus:outline-none focus:ring-2 focus:ring-[#141518]/20 dark:focus:ring-white/25';

const LABEL_CLASS =
  'block text-xs font-medium text-[#4A4E57] dark:text-[#B4B8C0] mb-1.5';

export default function ContentEditorTab({
  draftDoc,
  mediaAssets,
  activeSubTab,
  onChangeSubTab,
  onChangeDraft,
  onUploadFile,
}: ContentEditorTabProps) {
  const [internalSubTab, setInternalSubTab] = useState<ContentSubTab>('personal');
  const subTab = activeSubTab ?? internalSubTab;
  const setSubTab = (next: ContentSubTab) => {
    setInternalSubTab(next);
    onChangeSubTab?.(next);
  };
  const [pickerTarget, setPickerTarget] = useState<
    null | 'profileImage' | 'heroPortrait'
  >(null);

  const subTabs: { key: ContentSubTab; label: string }[] = [
    { key: 'personal', label: 'Personal Info' },
    { key: 'hero', label: 'Hero Section' },
    { key: 'about', label: 'About Section' },
    { key: 'approach', label: 'Working Approach' },
    { key: 'contact', label: 'Contact Info' },
  ];

  const moveApproachStep = (index: number, direction: -1 | 1) => {
    onChangeDraft((prev) => {
      const sorted = [...prev.workingApproach.steps].sort(
        (a, b) => a.displayOrder - b.displayOrder
      );
      const target = index + direction;
      if (target < 0 || target >= sorted.length) return prev;
      const swapped = [...sorted];
      [swapped[index], swapped[target]] = [swapped[target], swapped[index]];
      const reindexed = swapped.map((step, i) => ({
        ...step,
        displayOrder: i,
        number: String(i + 1).padStart(2, '0'),
      }));
      return {
        ...prev,
        workingApproach: { ...prev.workingApproach, steps: reindexed },
      };
    });
  };

  const addApproachStep = () => {
    onChangeDraft((prev) => {
      const nextIndex = prev.workingApproach.steps.length;
      const newStep: ApproachStepItem = {
        id: `step-${Date.now()}`,
        number: String(nextIndex + 1).padStart(2, '0'),
        title: 'New Step',
        description: '',
        displayOrder: nextIndex,
        visible: true,
      };
      return {
        ...prev,
        workingApproach: {
          ...prev.workingApproach,
          steps: [...prev.workingApproach.steps, newStep],
        },
      };
    });
  };

  const removeApproachStep = (stepId: string) => {
    onChangeDraft((prev) => {
      const filtered = prev.workingApproach.steps
        .filter((s) => s.id !== stepId)
        .map((s, i) => ({
          ...s,
          displayOrder: i,
          number: String(i + 1).padStart(2, '0'),
        }));
      return {
        ...prev,
        workingApproach: { ...prev.workingApproach, steps: filtered },
      };
    });
  };

  const orderedSteps = [...draftDoc.workingApproach.steps].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#141518] dark:text-[#F4F4F5]">
          Portfolio Content
        </h2>
        <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] mt-1">
          Edits are saved to your draft state first. Publish when ready to update the live site.
        </p>
      </div>

      {/* Sub-section Tabs */}
      <div
        role="tablist"
        aria-label="Content sections"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#E6E5E1] dark:border-[#272A30] pb-3"
      >
        {subTabs.map((tab) => {
          const active = subTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.key)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518]'
                  : 'text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white hover:bg-[#F1F0EC] dark:hover:bg-[#202329]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* PERSONAL INFO */}
      {subTab === 'personal' && (
        <section className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pi-fullName" className={LABEL_CLASS}>
                Full Name
              </label>
              <input
                id="pi-fullName"
                type="text"
                value={draftDoc.personalInfo.fullName}
                onChange={(e) => {
                  const fullName = e.target.value;
                  const parts = fullName.trim().split(/\s+/);
                  onChangeDraft((prev) => ({
                    ...prev,
                    personalInfo: {
                      ...prev.personalInfo,
                      fullName,
                      firstName: parts[0] || prev.personalInfo.firstName,
                      lastName:
                        parts.slice(1).join(' ') || prev.personalInfo.lastName,
                    },
                  }));
                }}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="pi-title" className={LABEL_CLASS}>
                Professional Title
              </label>
              <input
                id="pi-title"
                type="text"
                value={draftDoc.personalInfo.title}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    personalInfo: {
                      ...prev.personalInfo,
                      title: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="pi-location" className={LABEL_CLASS}>
                Location
              </label>
              <input
                id="pi-location"
                type="text"
                value={draftDoc.personalInfo.location}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    personalInfo: {
                      ...prev.personalInfo,
                      location: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pi-availability" className={LABEL_CLASS}>
                Freelance Availability Label
              </label>
              <input
                id="pi-availability"
                type="text"
                value={draftDoc.personalInfo.availability}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    personalInfo: {
                      ...prev.personalInfo,
                      availability: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="pi-audience" className={LABEL_CLASS}>
                Target Audience
              </label>
              <input
                id="pi-audience"
                type="text"
                value={draftDoc.personalInfo.targetAudience}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    personalInfo: {
                      ...prev.personalInfo,
                      targetAudience: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="pi-intro" className={LABEL_CLASS}>
              Short Introduction
            </label>
            <textarea
              id="pi-intro"
              rows={3}
              value={draftDoc.personalInfo.introduction}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  personalInfo: {
                    ...prev.personalInfo,
                    introduction: e.target.value,
                  },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pi-image" className={LABEL_CLASS}>
                Profile Image URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="pi-image"
                  type="text"
                  value={draftDoc.personalInfo.profileImage}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      personalInfo: {
                        ...prev.personalInfo,
                        profileImage: e.target.value,
                      },
                    }))
                  }
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('profileImage')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F5F4F0] dark:hover:bg-[#23262C] whitespace-nowrap cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Choose</span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="pi-resume" className={LABEL_CLASS}>
                Resume URL (Optional)
              </label>
              <input
                id="pi-resume"
                type="url"
                placeholder="https://example.com/resume.pdf"
                value={draftDoc.personalInfo.resumeUrl}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    personalInfo: {
                      ...prev.personalInfo,
                      resumeUrl: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>
        </section>
      )}

      {/* HERO SECTION */}
      {subTab === 'hero' && (
        <section className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hero-greeting" className={LABEL_CLASS}>
                Greeting Line
              </label>
              <input
                id="hero-greeting"
                type="text"
                value={draftDoc.hero.greeting}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, greeting: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="hero-heading" className={LABEL_CLASS}>
                Main Heading
              </label>
              <input
                id="hero-heading"
                type="text"
                value={draftDoc.hero.heading}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, heading: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hero-subheading" className={LABEL_CLASS}>
                Subheading / Role
              </label>
              <input
                id="hero-subheading"
                type="text"
                value={draftDoc.hero.subheading}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, subheading: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="hero-avail" className={LABEL_CLASS}>
                Availability Status
              </label>
              <input
                id="hero-avail"
                type="text"
                value={draftDoc.hero.availabilityLabel}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, availabilityLabel: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="hero-supporting" className={LABEL_CLASS}>
              Supporting Description
            </label>
            <textarea
              id="hero-supporting"
              rows={3}
              value={draftDoc.hero.supportingText}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, supportingText: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="hero-editorial" className={LABEL_CLASS}>
              Small Editorial Note (Optional)
            </label>
            <input
              id="hero-editorial"
              type="text"
              placeholder="Optional short note displayed below intro"
              value={draftDoc.hero.editorialNote}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  hero: { ...prev.hero, editorialNote: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="hero-cta1" className={LABEL_CLASS}>
                Primary Button Label
              </label>
              <input
                id="hero-cta1"
                type="text"
                value={draftDoc.hero.primaryCtaLabel}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, primaryCtaLabel: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="hero-cta2" className={LABEL_CLASS}>
                Secondary Button Label
              </label>
              <input
                id="hero-cta2"
                type="text"
                value={draftDoc.hero.secondaryCtaLabel}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    hero: { ...prev.hero, secondaryCtaLabel: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label htmlFor="hero-portrait" className={LABEL_CLASS}>
              Portrait Image
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {draftDoc.hero.portraitImage && (
                <div className="w-16 h-20 rounded-lg overflow-hidden border border-[#E6E5E1] dark:border-[#272A30] shrink-0 bg-[#141518]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={draftDoc.hero.portraitImage}
                    alt="Hero portrait preview"
                    className="w-full h-full object-cover object-top"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
              <div className="flex-1 flex items-center gap-2">
                <input
                  id="hero-portrait"
                  type="text"
                  value={draftDoc.hero.portraitImage}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      hero: { ...prev.hero, portraitImage: e.target.value },
                    }))
                  }
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('heroPortrait')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F5F4F0] dark:hover:bg-[#23262C] whitespace-nowrap cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Choose</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ABOUT SECTION */}
      {subTab === 'about' && (
        <section className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="about-label" className={LABEL_CLASS}>
                Section Label
              </label>
              <input
                id="about-label"
                type="text"
                value={draftDoc.about.label}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    about: { ...prev.about, label: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="about-heading" className={LABEL_CLASS}>
                Section Heading
              </label>
              <input
                id="about-heading"
                type="text"
                value={draftDoc.about.heading}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    about: { ...prev.about, heading: e.target.value },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className={LABEL_CLASS}>About Paragraphs</span>
              <button
                type="button"
                onClick={() =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    about: {
                      ...prev.about,
                      paragraphs: [...prev.about.paragraphs, ''],
                    },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Paragraph</span>
              </button>
            </div>
            {draftDoc.about.paragraphs.map((para, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <textarea
                  rows={3}
                  aria-label={`About paragraph ${idx + 1}`}
                  value={para}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    onChangeDraft((prev) => {
                      const next = [...prev.about.paragraphs];
                      next[idx] = nextVal;
                      return {
                        ...prev,
                        about: { ...prev.about, paragraphs: next },
                      };
                    });
                  }}
                  className={INPUT_CLASS}
                />
                {draftDoc.about.paragraphs.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove paragraph ${idx + 1}`}
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        about: {
                          ...prev.about,
                          paragraphs: prev.about.paragraphs.filter(
                            (_, i) => i !== idx
                          ),
                        },
                      }))
                    }
                    className="p-2 rounded-lg text-[#61656E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="about-philosophy" className={LABEL_CLASS}>
              Personal Philosophy
            </label>
            <textarea
              id="about-philosophy"
              rows={2}
              value={draftDoc.about.philosophy}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  about: { ...prev.about, philosophy: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>

          <div>
            <label htmlFor="about-supporting" className={LABEL_CLASS}>
              Additional Supporting Text (Optional)
            </label>
            <textarea
              id="about-supporting"
              rows={2}
              value={draftDoc.about.supportingContent}
              onChange={(e) =>
                onChangeDraft((prev) => ({
                  ...prev,
                  about: { ...prev.about, supportingContent: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </section>
      )}

      {/* WORKING APPROACH */}
      {subTab === 'approach' && (
        <section className="space-y-4">
          <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex-1 max-w-md">
              <label htmlFor="approach-heading" className={LABEL_CLASS}>
                Working Approach Heading
              </label>
              <input
                id="approach-heading"
                type="text"
                value={draftDoc.workingApproach.heading}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    workingApproach: {
                      ...prev.workingApproach,
                      heading: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <button
              type="button"
              onClick={addApproachStep}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Step</span>
            </button>
          </div>

          <div className="space-y-3">
            {orderedSteps.map((step, idx) => (
              <div
                key={step.id}
                className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-display text-xs font-bold text-[#61656E] dark:text-[#9CA0A8] tabular-nums">
                    Step {step.number}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveApproachStep(idx, -1)}
                      aria-label={`Move step ${step.title} up`}
                      className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedSteps.length - 1}
                      onClick={() => moveApproachStep(idx, 1)}
                      aria-label={`Move step ${step.title} down`}
                      className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          workingApproach: {
                            ...prev.workingApproach,
                            steps: prev.workingApproach.steps.map((s) =>
                              s.id === step.id
                                ? { ...s, visible: !s.visible }
                                : s
                            ),
                          },
                        }))
                      }
                      aria-label={
                        step.visible
                          ? `Hide step ${step.title}`
                          : `Show step ${step.title}`
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#61656E] dark:text-[#9CA0A8] hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                    >
                      {step.visible ? (
                        <>
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Visible</span>
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Hidden</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeApproachStep(step.id)}
                      aria-label={`Delete step ${step.title}`}
                      className="p-1.5 rounded-lg text-[#61656E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-1">
                    <label
                      htmlFor={`step-title-${step.id}`}
                      className={LABEL_CLASS}
                    >
                      Title
                    </label>
                    <input
                      id={`step-title-${step.id}`}
                      type="text"
                      value={step.title}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          workingApproach: {
                            ...prev.workingApproach,
                            steps: prev.workingApproach.steps.map((s) =>
                              s.id === step.id
                                ? { ...s, title: e.target.value }
                                : s
                            ),
                          },
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor={`step-desc-${step.id}`}
                      className={LABEL_CLASS}
                    >
                      Description
                    </label>
                    <input
                      id={`step-desc-${step.id}`}
                      type="text"
                      value={step.description}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          workingApproach: {
                            ...prev.workingApproach,
                            steps: prev.workingApproach.steps.map((s) =>
                              s.id === step.id
                                ? { ...s, description: e.target.value }
                                : s
                            ),
                          },
                        }))
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CONTACT INFO */}
      {subTab === 'contact' && (
        <section className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-5">
          <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
            Only valid, non-empty contact methods are displayed on the public portfolio. Leave any field blank to keep it hidden.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="contact-email-cfg" className={LABEL_CLASS}>
                Public Contact Email
              </label>
              <input
                id="contact-email-cfg"
                type="email"
                placeholder="you@domain.com"
                value={draftDoc.contactInfo.email}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    contactInfo: {
                      ...prev.contactInfo,
                      email: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="contact-github-cfg" className={LABEL_CLASS}>
                GitHub URL
              </label>
              <input
                id="contact-github-cfg"
                type="url"
                placeholder="https://github.com/username"
                value={draftDoc.contactInfo.githubUrl}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    contactInfo: {
                      ...prev.contactInfo,
                      githubUrl: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="contact-linkedin-cfg" className={LABEL_CLASS}>
                LinkedIn URL
              </label>
              <input
                id="contact-linkedin-cfg"
                type="url"
                placeholder="https://linkedin.com/in/username"
                value={draftDoc.contactInfo.linkedinUrl}
                onChange={(e) =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    contactInfo: {
                      ...prev.contactInfo,
                      linkedinUrl: e.target.value,
                    },
                  }))
                }
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-[#ECEBE7] dark:border-[#25282E] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#141518] dark:text-[#F4F4F5]">
                Additional Links
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeDraft((prev) => ({
                    ...prev,
                    contactInfo: {
                      ...prev.contactInfo,
                      otherLinks: [
                        ...prev.contactInfo.otherLinks,
                        { id: `link-${Date.now()}`, label: '', url: '' },
                      ],
                    },
                  }))
                }
                className="inline-flex items-center gap-1 text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Link</span>
              </button>
            </div>

            {draftDoc.contactInfo.otherLinks.length === 0 ? (
              <p className="text-xs text-[#7A7E87] dark:text-[#8E939D]">
                No additional social or external links added.
              </p>
            ) : (
              <div className="space-y-2.5">
                {draftDoc.contactInfo.otherLinks.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                  >
                    <input
                      type="text"
                      placeholder="Label (e.g. X / Twitter)"
                      value={item.label}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          contactInfo: {
                            ...prev.contactInfo,
                            otherLinks: prev.contactInfo.otherLinks.map((l) =>
                              l.id === item.id
                                ? { ...l, label: e.target.value }
                                : l
                            ),
                          },
                        }))
                      }
                      className={`${INPUT_CLASS} sm:col-span-4`}
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={item.url}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          contactInfo: {
                            ...prev.contactInfo,
                            otherLinks: prev.contactInfo.otherLinks.map((l) =>
                              l.id === item.id
                                ? { ...l, url: e.target.value }
                                : l
                            ),
                          },
                        }))
                      }
                      className={`${INPUT_CLASS} sm:col-span-7`}
                    />
                    <button
                      type="button"
                      aria-label={`Remove link ${item.label || item.id}`}
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          contactInfo: {
                            ...prev.contactInfo,
                            otherLinks: prev.contactInfo.otherLinks.filter(
                              (l) => l.id !== item.id
                            ),
                          },
                        }))
                      }
                      className="sm:col-span-1 p-2 rounded-lg text-[#61656E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer justify-self-end"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <MediaPickerModal
        open={pickerTarget !== null}
        assets={mediaAssets}
        selectedUrl={
          pickerTarget === 'profileImage'
            ? draftDoc.personalInfo.profileImage
            : draftDoc.hero.portraitImage
        }
        onUploadFile={onUploadFile}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (pickerTarget === 'profileImage') {
            onChangeDraft((prev) => ({
              ...prev,
              personalInfo: { ...prev.personalInfo, profileImage: url },
            }));
          } else if (pickerTarget === 'heroPortrait') {
            onChangeDraft((prev) => ({
              ...prev,
              hero: { ...prev.hero, portraitImage: url },
            }));
          }
        }}
      />
    </div>
  );
}
