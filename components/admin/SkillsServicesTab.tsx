'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  PortfolioDocumentData,
  ServiceItemData,
  SkillCategory,
  SkillItem,
} from '@/lib/portfolio-types';
import type { SkillsSubTabKey } from '@/lib/admin-navigation';
import SelectMenu from '@/components/SelectMenu';

interface SkillsServicesTabProps {
  draftDoc: PortfolioDocumentData;
  activeSection?: SkillsSubTabKey;
  onChangeSection?: (section: SkillsSubTabKey) => void;
  onChangeDraft: (updater: (prev: PortfolioDocumentData) => PortfolioDocumentData) => void;
}

const CATEGORIES: SkillCategory[] = ['Frontend', 'Backend', 'Database', 'Tools'];
const CATEGORY_OPTIONS = CATEGORIES.map((cat) => ({ value: cat, label: cat }));

const INPUT_CLASS =
  'w-full rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] bg-white dark:bg-[#14161A] px-3 py-2 text-sm text-[#141518] dark:text-[#F4F4F5] placeholder:text-[#9A9FA8] focus:outline-none focus:ring-2 focus:ring-[#141518]/20 dark:focus:ring-white/25';

let idCounter = 0;
function createUniqueId(prefix: string): string {
  idCounter += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${idCounter}`;
}

export default function SkillsServicesTab({
  draftDoc,
  activeSection,
  onChangeSection,
  onChangeDraft,
}: SkillsServicesTabProps) {
  const [internalSection, setInternalSection] =
    useState<SkillsSubTabKey>('skills');
  const section = activeSection ?? internalSection;
  const setSection = (next: SkillsSubTabKey) => {
    setInternalSection(next);
    onChangeSection?.(next);
  };
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCat, setNewSkillCat] = useState<SkillCategory>('Frontend');
  const [categoryFilter, setCategoryFilter] = useState<'All' | SkillCategory>(
    'All'
  );

  const orderedSkills = [...draftDoc.skills].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  const orderedServices = [...draftDoc.services].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  const handleAddSkill = () => {
    const cleaned = newSkillName.trim();
    if (!cleaned) return;
    const item: SkillItem = {
      id: createUniqueId('skill'),
      name: cleaned,
      category: newSkillCat,
      displayOrder: orderedSkills.length,
      visible: true,
    };
    onChangeDraft((prev) => ({
      ...prev,
      skills: [...prev.skills, item],
    }));
    setNewSkillName('');
  };

  const moveSkill = (skillId: string, dir: -1 | 1) => {
    onChangeDraft((prev) => {
      const list = [...prev.skills].sort(
        (a, b) => a.displayOrder - b.displayOrder
      );
      const idx = list.findIndex((s) => s.id === skillId);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return {
        ...prev,
        skills: list.map((s, i) => ({ ...s, displayOrder: i })),
      };
    });
  };

  const addService = () => {
    const nextIdx = orderedServices.length;
    const item: ServiceItemData = {
      id: createUniqueId('service'),
      number: String(nextIdx + 1).padStart(2, '0'),
      title: 'New Service',
      description: '',
      relatedSkills: [],
      displayOrder: nextIdx,
      visible: true,
    };
    onChangeDraft((prev) => ({
      ...prev,
      services: [...prev.services, item],
    }));
  };

  const moveService = (index: number, dir: -1 | 1) => {
    onChangeDraft((prev) => {
      const list = [...prev.services].sort(
        (a, b) => a.displayOrder - b.displayOrder
      );
      const target = index + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      return {
        ...prev,
        services: list.map((s, i) => ({
          ...s,
          displayOrder: i,
          number: String(i + 1).padStart(2, '0'),
        })),
      };
    });
  };

  const visibleSkillsList =
    categoryFilter === 'All'
      ? orderedSkills
      : orderedSkills.filter((s) => s.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#141518] dark:text-[#F4F4F5]">
          Skills &amp; Services
        </h2>
        <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] mt-1">
          Organize your technical stack across categories and manage the services you offer.
        </p>
      </div>

      <div className="flex items-center gap-2 border-b border-[#E6E5E1] dark:border-[#272A30] pb-3">
        <button
          type="button"
          onClick={() => setSection('skills')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium cursor-pointer ${
            section === 'skills'
              ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518]'
              : 'text-[#61656E] dark:text-[#9CA0A8] hover:bg-[#F1F0EC] dark:hover:bg-[#202329]'
          }`}
        >
          Skills ({draftDoc.skills.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('services')}
          className={`px-3.5 py-2 rounded-lg text-sm font-medium cursor-pointer ${
            section === 'services'
              ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518]'
              : 'text-[#61656E] dark:text-[#9CA0A8] hover:bg-[#F1F0EC] dark:hover:bg-[#202329]'
          }`}
        >
          Services ({draftDoc.services.length})
        </button>
      </div>

      {section === 'skills' && (
        <div className="space-y-5">
          {/* Add Skill Bar */}
          <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="text"
              placeholder="Add skill or technology (e.g. Docker)"
              aria-label="New skill name"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              className={`${INPUT_CLASS} flex-1`}
            />
            <SelectMenu
              ariaLabel="New skill category"
              value={newSkillCat}
              options={CATEGORY_OPTIONS}
              onChange={(nextCat) => setNewSkillCat(nextCat)}
              variant="admin"
              className="sm:w-44"
            />
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Skill</span>
            </button>
          </div>

          {/* Category Filter */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] border-transparent'
                    : 'bg-white dark:bg-[#181A1E] text-[#61656E] dark:text-[#9CA0A8] border-[#E6E5E1] dark:border-[#272A30]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Skills Rows */}
          <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] divide-y divide-[#ECEBE7] dark:divide-[#25282E]">
            {visibleSkillsList.map((skill) => {
              const globalIdx = orderedSkills.findIndex(
                (s) => s.id === skill.id
              );
              return (
                <div
                  key={skill.id}
                  className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                    <input
                      type="text"
                      aria-label={`Skill name ${skill.name}`}
                      value={skill.name}
                      onChange={(e) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          skills: prev.skills.map((s) =>
                            s.id === skill.id
                              ? { ...s, name: e.target.value }
                              : s
                          ),
                        }))
                      }
                      className={`${INPUT_CLASS} sm:max-w-xs`}
                    />
                    <SelectMenu
                      ariaLabel={`Category for ${skill.name}`}
                      value={skill.category}
                      options={CATEGORY_OPTIONS}
                      onChange={(nextCat) =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          skills: prev.skills.map((s) =>
                            s.id === skill.id
                              ? {
                                  ...s,
                                  category: nextCat,
                                }
                              : s
                          ),
                        }))
                      }
                      variant="admin"
                      className="sm:w-36"
                    />
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={globalIdx <= 0}
                      onClick={() => moveSkill(skill.id, -1)}
                      aria-label={`Move ${skill.name} up`}
                      className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={globalIdx >= orderedSkills.length - 1}
                      onClick={() => moveSkill(skill.id, 1)}
                      aria-label={`Move ${skill.name} down`}
                      className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          skills: prev.skills.map((s) =>
                            s.id === skill.id
                              ? { ...s, visible: !s.visible }
                              : s
                          ),
                        }))
                      }
                      aria-label={
                        skill.visible
                          ? `Hide ${skill.name}`
                          : `Show ${skill.name}`
                      }
                      className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white cursor-pointer"
                    >
                      {skill.visible ? (
                        <Eye className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <EyeOff className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeDraft((prev) => ({
                          ...prev,
                          skills: prev.skills
                            .filter((s) => s.id !== skill.id)
                            .map((s, i) => ({ ...s, displayOrder: i })),
                        }))
                      }
                      aria-label={`Delete ${skill.name}`}
                      className="p-1.5 rounded-lg text-[#61656E] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {section === 'services' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addService}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add Service</span>
            </button>
          </div>

          {orderedServices.map((service, idx) => (
            <div
              key={service.id}
              className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-xs font-bold text-[#61656E] dark:text-[#9CA0A8] tabular-nums">
                  Service {service.number}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveService(idx, -1)}
                    aria-label={`Move ${service.title} up`}
                    className="p-1.5 rounded-lg text-[#61656E] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === orderedServices.length - 1}
                    onClick={() => moveService(idx, 1)}
                    aria-label={`Move ${service.title} down`}
                    className="p-1.5 rounded-lg text-[#61656E] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        services: prev.services.map((s) =>
                          s.id === service.id
                            ? { ...s, visible: !s.visible }
                            : s
                        ),
                      }))
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-[#61656E] dark:text-[#9CA0A8] hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    {service.visible ? (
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
                    onClick={() =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        services: prev.services
                          .filter((s) => s.id !== service.id)
                          .map((s, i) => ({
                            ...s,
                            displayOrder: i,
                            number: String(i + 1).padStart(2, '0'),
                          })),
                      }))
                    }
                    aria-label={`Delete ${service.title}`}
                    className="p-1.5 rounded-lg text-[#61656E] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-[#4A4E57] dark:text-[#B4B8C0] mb-1">
                    Service Title
                  </label>
                  <input
                    type="text"
                    value={service.title}
                    onChange={(e) =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        services: prev.services.map((s) =>
                          s.id === service.id
                            ? { ...s, title: e.target.value }
                            : s
                        ),
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A4E57] dark:text-[#B4B8C0] mb-1">
                    Related Technologies (comma separated)
                  </label>
                  <input
                    type="text"
                    value={service.relatedSkills.join(', ')}
                    onChange={(e) =>
                      onChangeDraft((prev) => ({
                        ...prev,
                        services: prev.services.map((s) =>
                          s.id === service.id
                            ? {
                                ...s,
                                relatedSkills: e.target.value
                                  .split(',')
                                  .map((item) => item.trim())
                                  .filter(Boolean),
                              }
                            : s
                        ),
                      }))
                    }
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A4E57] dark:text-[#B4B8C0] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={service.description}
                  onChange={(e) =>
                    onChangeDraft((prev) => ({
                      ...prev,
                      services: prev.services.map((s) =>
                        s.id === service.id
                          ? { ...s, description: e.target.value }
                          : s
                      ),
                    }))
                  }
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
