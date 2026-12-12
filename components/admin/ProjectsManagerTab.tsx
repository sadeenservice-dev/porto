'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { isSafeUrl, slugify } from '@/lib/admin-helpers';
import {
  createEmptyProjectStory,
  createEmptyTechnicalDetails,
  getProjectThumbnailUrl,
  getVisibleTechnicalSections,
  isPortfolioSelfAdminUrl,
  isSafePublicProjectLink,
} from '@/lib/project-showcase';
import type {
  CmsProjectItem,
  MediaAssetRecord,
  ProjectFilterType,
  ProjectStatus,
  ProjectTechnicalDetails,
} from '@/lib/portfolio-types';
import ConfirmDialog from './ConfirmDialog';
import MediaPickerModal from './MediaPickerModal';
import SelectMenu from '@/components/SelectMenu';

const FILTER_GROUP_OPTIONS: { value: ProjectFilterType; label: string }[] = [
  { value: 'saas', label: 'SaaS' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'web', label: 'Web' },
  { value: 'other', label: 'Other' },
];

const PROJECT_STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'In Development', label: 'In Development' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Archived', label: 'Archived' },
];

type EditorTabId = 'basics' | 'media' | 'links' | 'tech' | 'story';

const EDITOR_TABS: { id: EditorTabId; label: string }[] = [
  { id: 'basics', label: 'Basics' },
  { id: 'media', label: 'Media & Gallery' },
  { id: 'links', label: 'Links & Demos' },
  { id: 'tech', label: 'Tech Stack' },
  { id: 'story', label: 'Story & Features' },
];

const TECH_SECTIONS: {
  key: keyof ProjectTechnicalDetails;
  label: string;
  placeholder: string;
}[] = [
  {
    key: 'frontend',
    label: 'Frontend',
    placeholder: 'Next.js, React, TypeScript, Tailwind CSS',
  },
  {
    key: 'backend',
    label: 'Backend',
    placeholder: 'Node.js, Next.js API Routes, REST APIs',
  },
  {
    key: 'database',
    label: 'Database',
    placeholder: 'PostgreSQL, Supabase, Firestore',
  },
  {
    key: 'authentication',
    label: 'Authentication',
    placeholder: 'Supabase Auth, Clerk, OAuth',
  },
  {
    key: 'additionalTools',
    label: 'Additional Tools',
    placeholder: 'Git, GitHub, Docker, Playwright',
  },
];

interface ProjectsManagerTabProps {
  projects: CmsProjectItem[];
  mediaAssets: MediaAssetRecord[];
  startWithCreateModal?: boolean;
  onSaveProject: (project: CmsProjectItem, isNew: boolean) => Promise<void>;
  onDeleteProject: (project: CmsProjectItem) => Promise<void>;
  onReorderProjects: (reordered: CmsProjectItem[]) => Promise<void>;
  onUploadFile: (file: File) => Promise<MediaAssetRecord>;
}

const INPUT_CLASS =
  'w-full rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] bg-white dark:bg-[#14161A] px-3.5 py-2 text-sm text-[#141518] dark:text-[#F4F4F5] placeholder:text-[#9A9FA8] focus:outline-none focus:ring-2 focus:ring-[#141518]/20 dark:focus:ring-white/25';

const LABEL_CLASS =
  'block text-xs font-medium text-[#4A4E57] dark:text-[#B4B8C0] mb-1.5';

function createEmptyProject(order: number): CmsProjectItem {
  return {
    id: '',
    slug: '',
    name: '',
    category: 'SaaS / Full-Stack Development',
    filterKey: 'saas',
    shortDescription: '',
    fullDescription: '',
    technologies: [],
    focusAreas: [],
    thumbnailImage: '',
    coverImage: '',
    galleryImages: [],
    screenshots: [],
    liveUrl: '',
    liveDemoPublic: false,
    adminDemoUrl: '',
    adminDemoPublic: false,
    adminDemoNote: '',
    githubUrl: '',
    technicalDetails: createEmptyTechnicalDetails(),
    features: [],
    story: createEmptyProjectStory(),
    status: 'In Development',
    featured: false,
    displayOrder: order,
    visible: true,
    published: false,
  };
}

type PickerTarget =
  | null
  | { kind: 'thumbnail' }
  | { kind: 'cover' }
  | { kind: 'screenshot' }
  | { kind: 'feature'; index: number };

export default function ProjectsManagerTab({
  projects,
  mediaAssets,
  startWithCreateModal = false,
  onSaveProject,
  onDeleteProject,
  onReorderProjects,
  onUploadFile,
}: ProjectsManagerTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [editing, setEditing] = useState<{
    project: CmsProjectItem;
    isNew: boolean;
  } | null>(() =>
    startWithCreateModal
      ? { project: createEmptyProject(projects.length), isNew: true }
      : null
  );
  const [editorTab, setEditorTab] = useState<EditorTabId>('basics');
  const [techInput, setTechInput] = useState('');
  const [highlightsInput, setHighlightsInput] = useState('');
  const [techCategoryInputs, setTechCategoryInputs] = useState<
    Record<keyof ProjectTechnicalDetails, string>
  >({
    frontend: '',
    backend: '',
    database: '',
    authentication: '',
    additionalTools: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [previewProject, setPreviewProject] = useState<CmsProjectItem | null>(
    null
  );
  const [confirmDelete, setConfirmDelete] = useState<CmsProjectItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null);

  const orderedProjects = [...projects].sort(
    (a, b) => a.displayOrder - b.displayOrder
  );

  const hydrateEditorInputs = (project: CmsProjectItem) => {
    setTechInput(project.technologies.join(', '));
    setHighlightsInput(project.focusAreas.join('\n'));
    setTechCategoryInputs({
      frontend: project.technicalDetails.frontend.technologies.join(', '),
      backend: project.technicalDetails.backend.technologies.join(', '),
      database: project.technicalDetails.database.technologies.join(', '),
      authentication:
        project.technicalDetails.authentication.technologies.join(', '),
      additionalTools:
        project.technicalDetails.additionalTools.technologies.join(', '),
    });
    setEditorTab('basics');
    setFormError(null);
  };

  const startCreate = () => {
    const empty = createEmptyProject(orderedProjects.length);
    setEditing({ project: empty, isNew: true });
    hydrateEditorInputs(empty);
  };

  const startEdit = (project: CmsProjectItem) => {
    const cloned: CmsProjectItem = {
      ...project,
      screenshots: [...project.screenshots],
      features: [...project.features],
      technicalDetails: {
        frontend: { ...project.technicalDetails.frontend },
        backend: { ...project.technicalDetails.backend },
        database: { ...project.technicalDetails.database },
        authentication: { ...project.technicalDetails.authentication },
        additionalTools: { ...project.technicalDetails.additionalTools },
      },
      story: { ...project.story },
    };
    setEditing({ project: cloned, isNew: false });
    hydrateEditorInputs(cloned);
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedProjects.length) return;
    const swapped = [...orderedProjects];
    [swapped[index], swapped[target]] = [swapped[target], swapped[index]];
    const reindexed = swapped.map((p, i) => ({ ...p, displayOrder: i }));
    await onReorderProjects(reindexed);
  };

  const handleTogglePublished = async (project: CmsProjectItem) => {
    await onSaveProject({ ...project, published: !project.published }, false);
  };

  const handleToggleVisible = async (project: CmsProjectItem) => {
    await onSaveProject({ ...project, visible: !project.visible }, false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError(null);

    const p = editing.project;
    const name = p.name.trim();
    if (!name) {
      setEditorTab('basics');
      setFormError('Project name is required.');
      return;
    }
    if (!p.shortDescription.trim()) {
      setEditorTab('basics');
      setFormError('Short description is required.');
      return;
    }

    if (p.thumbnailImage.trim() && !isSafeUrl(p.thumbnailImage, { allowRelative: true })) {
      setEditorTab('media');
      setFormError('Thumbnail image URL must be a valid image link or media path.');
      return;
    }
    if (p.coverImage.trim() && !isSafeUrl(p.coverImage, { allowRelative: true })) {
      setEditorTab('media');
      setFormError('Cover image URL must be a valid image link or media path.');
      return;
    }

    if (p.liveUrl.trim()) {
      if (isPortfolioSelfAdminUrl(p.liveUrl)) {
        setEditorTab('links');
        setFormError('Live Demo URL cannot point to the portfolio admin route.');
        return;
      }
      if (!isSafePublicProjectLink(p.liveUrl)) {
        setEditorTab('links');
        setFormError('Live Demo URL must be a valid http(s) web address.');
        return;
      }
    }

    if (p.adminDemoUrl.trim()) {
      if (isPortfolioSelfAdminUrl(p.adminDemoUrl)) {
        setEditorTab('links');
        setFormError(
          'Admin Demo URL must be a separate project demo, never your personal /admin dashboard.'
        );
        return;
      }
      if (!isSafePublicProjectLink(p.adminDemoUrl)) {
        setEditorTab('links');
        setFormError('Admin Demo URL must be a valid http(s) web address.');
        return;
      }
    }

    if (p.githubUrl.trim() && !isSafePublicProjectLink(p.githubUrl)) {
      setEditorTab('links');
      setFormError('GitHub URL must be a valid http(s) web address.');
      return;
    }

    const parseCommaList = (raw: string) =>
      raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

    const updatedTechnicalDetails: ProjectTechnicalDetails = {
      frontend: {
        technologies: parseCommaList(techCategoryInputs.frontend),
        details: p.technicalDetails.frontend.details.trim(),
      },
      backend: {
        technologies: parseCommaList(techCategoryInputs.backend),
        details: p.technicalDetails.backend.details.trim(),
      },
      database: {
        technologies: parseCommaList(techCategoryInputs.database),
        details: p.technicalDetails.database.details.trim(),
      },
      authentication: {
        technologies: parseCommaList(techCategoryInputs.authentication),
        details: p.technicalDetails.authentication.details.trim(),
      },
      additionalTools: {
        technologies: parseCommaList(techCategoryInputs.additionalTools),
        details: p.technicalDetails.additionalTools.details.trim(),
      },
    };

    const cleanedScreenshots = p.screenshots
      .filter((s) => s.url.trim() && isSafeUrl(s.url, { allowRelative: true }))
      .map((s, idx) => ({
        ...s,
        id: s.id || `shot-${idx + 1}`,
        url: s.url.trim(),
        caption: s.caption.trim(),
        alt: s.alt.trim() || `${name} screenshot ${idx + 1}`,
      }));

    const cleanedFeatures = p.features
      .filter((f) => f.title.trim() || f.description.trim())
      .map((f, idx) => ({
        ...f,
        id: f.id || `feat-${idx + 1}`,
        title: f.title.trim() || `Feature ${idx + 1}`,
        description: f.description.trim(),
        imageUrl: f.imageUrl.trim(),
      }));

    const finalProject: CmsProjectItem = {
      ...p,
      name,
      slug: slugify(p.slug || name),
      technologies: parseCommaList(techInput),
      focusAreas: highlightsInput
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      screenshots: cleanedScreenshots,
      galleryImages: cleanedScreenshots.map((s) => s.url),
      technicalDetails: updatedTechnicalDetails,
      features: cleanedFeatures,
      liveUrl: p.liveUrl.trim(),
      liveDemoPublic: Boolean(p.liveDemoPublic) && Boolean(p.liveUrl.trim()),
      adminDemoUrl: p.adminDemoUrl.trim(),
      adminDemoPublic:
        Boolean(p.adminDemoPublic) && Boolean(p.adminDemoUrl.trim()),
      adminDemoNote: p.adminDemoNote.trim(),
      githubUrl: p.githubUrl.trim(),
    };

    setSaving(true);
    try {
      await onSaveProject(finalProject, editing.isNew);
      setEditing(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const filtered = orderedProjects.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.technologies.some((t) => t.toLowerCase().includes(q));
    return matchesStatus && matchesQuery;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141518] dark:text-[#F4F4F5]">
            Projects
          </h2>
          <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] mt-1">
            Manage project details, screenshots, technical breakdowns, and demo links.
          </p>
        </div>

        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] hover:opacity-90 transition-opacity cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Project</span>
        </button>
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="w-4 h-4 text-[#8E939D] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or technologies..."
            aria-label="Search projects"
            className={`${INPUT_CLASS} pl-9`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'In Development', 'Completed', 'Archived'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] border-transparent'
                    : 'bg-white dark:bg-[#181A1E] text-[#61656E] dark:text-[#9CA0A8] border-[#E6E5E1] dark:border-[#272A30] hover:text-[#141518] dark:hover:text-white'
                }`}
              >
                {st === 'all' ? 'All' : st}
              </button>
            )
          )}
        </div>
      </div>

      {/* Projects List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] py-14 text-center space-y-2">
          <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5]">
            No projects match your filters
          </p>
          <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
            Create a new project or clear your search filter.
          </p>
        </div>
      ) : (
        <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] divide-y divide-[#ECEBE7] dark:divide-[#25282E]">
          {filtered.map((project) => {
            const globalIndex = orderedProjects.findIndex(
              (p) => p.id === project.id
            );
            const thumbUrl = getProjectThumbnailUrl(project);
            return (
              <div
                key={project.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-16 h-12 rounded-lg overflow-hidden border border-[#E6E5E1] dark:border-[#272A30] bg-[#141518] shrink-0 flex items-center justify-center text-white text-xs font-display font-bold">
                    {thumbUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumbUrl}
                        alt={project.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span>{String(globalIndex + 1).padStart(2, '0')}</span>
                    )}
                  </div>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-sm font-semibold text-[#141518] dark:text-[#F4F4F5]">
                        {project.name}
                      </h3>
                      {project.featured && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                          <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                          Featured
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-[#61656E] dark:text-[#9CA0A8]">
                        · {project.status}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          project.published
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#8E939D]'
                        }`}
                      >
                        · {project.published ? 'Published' : 'Unpublished Draft'}
                      </span>
                    </div>
                    <p className="text-xs text-[#61656E] dark:text-[#9CA0A8] line-clamp-1">
                      {project.shortDescription}
                    </p>
                    <p className="text-[11px] text-[#7A7E87] dark:text-[#8E939D]">
                      /projects/{project.slug}
                      {project.technologies.length > 0
                        ? ` · ${project.technologies.join(', ')}`
                        : ''}
                      {project.screenshots.length > 0
                        ? ` · ${project.screenshots.length} screenshot${
                            project.screenshots.length === 1 ? '' : 's'
                          }`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={globalIndex <= 0}
                    onClick={() => handleMove(globalIndex, -1)}
                    aria-label={`Move ${project.name} up`}
                    className="p-2 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={globalIndex >= orderedProjects.length - 1}
                    onClick={() => handleMove(globalIndex, 1)}
                    aria-label={`Move ${project.name} down`}
                    className="p-2 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {project.published && project.visible && project.status !== 'Archived' && (
                    <Link
                      href={`/projects/${project.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white hover:bg-[#F3F2EE] dark:hover:bg-[#23262C]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Page</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => handleTogglePublished(project)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F5F4F0] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{project.published ? 'Unpublish' : 'Mark Publish'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleVisible(project)}
                    aria-label={
                      project.visible
                        ? `Hide ${project.name}`
                        : `Show ${project.name}`
                    }
                    className="p-2 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    {project.visible ? (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setPreviewProject(project)}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    Preview
                  </button>

                  <button
                    type="button"
                    onClick={() => startEdit(project)}
                    aria-label={`Edit ${project.name}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(project)}
                    aria-label={`Delete ${project.name}`}
                    className="p-2 rounded-lg text-[#61656E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Project Editor Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 overflow-y-auto"
          onClick={() => !saving && setEditing(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-editor-title"
            className="w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] shadow-xl overflow-hidden my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#ECEBE7] dark:border-[#25282E]">
              <h3
                id="project-editor-title"
                className="font-display text-base font-semibold text-[#141518] dark:text-[#F4F4F5]"
              >
                {editing.isNew ? 'Create Project' : `Edit ${editing.project.name}`}
              </h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditing(null)}
                aria-label="Close project editor"
                className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Editor Sub-Tabs */}
            <div
              role="tablist"
              aria-label="Project editor sections"
              className="flex flex-wrap items-center gap-1 px-6 py-2.5 border-b border-[#ECEBE7] dark:border-[#25282E] bg-[#FAF9F7] dark:bg-[#14161A]"
            >
              {EDITOR_TABS.map((tab) => {
                const active = editorTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setEditorTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518]'
                        : 'text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-5 overflow-y-auto flex-1"
            >
              {/* TAB 1: BASICS */}
              {editorTab === 'basics' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="proj-name" className={LABEL_CLASS}>
                        Project Name *
                      </label>
                      <input
                        id="proj-name"
                        type="text"
                        required
                        value={editing.project.name}
                        onChange={(e) => {
                          const nextName = e.target.value;
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    name: nextName,
                                    slug: prev.isNew
                                      ? slugify(nextName)
                                      : prev.project.slug,
                                  },
                                }
                              : null
                          );
                        }}
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label htmlFor="proj-slug" className={LABEL_CLASS}>
                        URL Slug *
                      </label>
                      <input
                        id="proj-slug"
                        type="text"
                        required
                        value={editing.project.slug}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    slug: slugify(e.target.value),
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="proj-cat" className={LABEL_CLASS}>
                        Category Label
                      </label>
                      <input
                        id="proj-cat"
                        type="text"
                        value={editing.project.category}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    category: e.target.value,
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div>
                      <label
                        id="proj-filter-label"
                        htmlFor="proj-filter"
                        className={LABEL_CLASS}
                      >
                        Filter Group
                      </label>
                      <SelectMenu
                        id="proj-filter"
                        value={editing.project.filterKey}
                        options={FILTER_GROUP_OPTIONS}
                        onChange={(nextFilter) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    filterKey: nextFilter,
                                  },
                                }
                              : null
                          )
                        }
                        ariaLabelledBy="proj-filter-label"
                        variant="admin"
                      />
                    </div>

                    <div>
                      <label
                        id="proj-status-label"
                        htmlFor="proj-status"
                        className={LABEL_CLASS}
                      >
                        Status
                      </label>
                      <SelectMenu
                        id="proj-status"
                        value={editing.project.status}
                        options={PROJECT_STATUS_OPTIONS}
                        onChange={(nextStatus) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    status: nextStatus,
                                  },
                                }
                              : null
                          )
                        }
                        ariaLabelledBy="proj-status-label"
                        variant="admin"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="proj-short" className={LABEL_CLASS}>
                      Short Description (Cards & Intro) *
                    </label>
                    <textarea
                      id="proj-short"
                      rows={2}
                      required
                      value={editing.project.shortDescription}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                project: {
                                  ...prev.project,
                                  shortDescription: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div>
                    <label htmlFor="proj-full" className={LABEL_CLASS}>
                      Main Detailed Description
                    </label>
                    <textarea
                      id="proj-full"
                      rows={4}
                      value={editing.project.fullDescription}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                project: {
                                  ...prev.project,
                                  fullDescription: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <label htmlFor="proj-order" className={LABEL_CLASS}>
                        Display Order
                      </label>
                      <input
                        id="proj-order"
                        type="number"
                        min={0}
                        max={1000}
                        value={editing.project.displayOrder}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    displayOrder: Math.max(
                                      0,
                                      Math.min(1000, Number(e.target.value) || 0)
                                    ),
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-5 pb-2">
                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.project.published}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    project: {
                                      ...prev.project,
                                      published: e.target.checked,
                                    },
                                  }
                                : null
                            )
                          }
                          className="rounded"
                        />
                        <span>Published</span>
                      </label>

                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.project.visible}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    project: {
                                      ...prev.project,
                                      visible: e.target.checked,
                                    },
                                  }
                                : null
                            )
                          }
                          className="rounded"
                        />
                        <span>Visible</span>
                      </label>

                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.project.featured}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    project: {
                                      ...prev.project,
                                      featured: e.target.checked,
                                    },
                                  }
                                : null
                            )
                          }
                          className="rounded"
                        />
                        <span>Featured</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: MEDIA & GALLERY */}
              {editorTab === 'media' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="proj-thumb" className={LABEL_CLASS}>
                        Card Thumbnail Image (Optional — falls back to Cover)
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="proj-thumb"
                          type="text"
                          placeholder="/api/media/..."
                          value={editing.project.thumbnailImage}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    project: {
                                      ...prev.project,
                                      thumbnailImage: e.target.value,
                                    },
                                  }
                                : null
                            )
                          }
                          className={INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() => setPickerTarget({ kind: 'thumbnail' })}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium cursor-pointer shrink-0"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pick</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="proj-cover" className={LABEL_CLASS}>
                        Main Detail Cover Image
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="proj-cover"
                          type="text"
                          placeholder="/api/media/..."
                          value={editing.project.coverImage}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    project: {
                                      ...prev.project,
                                      coverImage: e.target.value,
                                    },
                                  }
                                : null
                            )
                          }
                          className={INPUT_CLASS}
                        />
                        <button
                          type="button"
                          onClick={() => setPickerTarget({ kind: 'cover' })}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium cursor-pointer shrink-0"
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Pick</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#ECEBE7] dark:border-[#25282E] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#141518] dark:text-[#F4F4F5]">
                          Screenshot Gallery
                        </p>
                        <p className="text-[11px] text-[#61656E] dark:text-[#9CA0A8]">
                          Add real project screenshots with optional captions and reorder them.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickerTarget({ kind: 'screenshot' })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium hover:bg-[#F5F4F0] dark:hover:bg-[#23262C] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Screenshot</span>
                      </button>
                    </div>

                    {editing.project.screenshots.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#DCDAD5] dark:border-[#2E323A] p-6 text-center text-xs text-[#61656E] dark:text-[#9CA0A8]">
                        No screenshots added yet. Empty galleries stay hidden on the public page.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {editing.project.screenshots.map((shot, idx) => (
                          <div
                            key={shot.id}
                            className="rounded-xl border border-[#E6E5E1] dark:border-[#272A30] p-3 flex flex-col sm:flex-row gap-3 items-start"
                          >
                            <div className="w-28 aspect-[16/10] rounded-lg overflow-hidden bg-[#141518] shrink-0 border border-[#E6E5E1] dark:border-[#272A30]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={shot.url}
                                alt={shot.alt || `Screenshot ${idx + 1}`}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>

                            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div>
                                <label className={LABEL_CLASS}>
                                  Caption (optional)
                                </label>
                                <input
                                  type="text"
                                  value={shot.caption}
                                  placeholder="What this screen shows..."
                                  onChange={(e) =>
                                    setEditing((prev) => {
                                      if (!prev) return null;
                                      const next = [...prev.project.screenshots];
                                      next[idx] = {
                                        ...next[idx],
                                        caption: e.target.value,
                                      };
                                      return {
                                        ...prev,
                                        project: {
                                          ...prev.project,
                                          screenshots: next,
                                        },
                                      };
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              </div>

                              <div>
                                <label className={LABEL_CLASS}>
                                  Alt text
                                </label>
                                <input
                                  type="text"
                                  value={shot.alt}
                                  placeholder={`${editing.project.name || 'Project'} screen ${idx + 1}`}
                                  onChange={(e) =>
                                    setEditing((prev) => {
                                      if (!prev) return null;
                                      const next = [...prev.project.screenshots];
                                      next[idx] = {
                                        ...next[idx],
                                        alt: e.target.value,
                                      };
                                      return {
                                        ...prev,
                                        project: {
                                          ...prev.project,
                                          screenshots: next,
                                        },
                                      };
                                    })
                                  }
                                  className={INPUT_CLASS}
                                />
                              </div>
                            </div>

                            <div className="flex sm:flex-col items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={idx === 0}
                                aria-label={`Move screenshot ${idx + 1} up`}
                                onClick={() =>
                                  setEditing((prev) => {
                                    if (!prev || idx === 0) return prev;
                                    const next = [...prev.project.screenshots];
                                    [next[idx - 1], next[idx]] = [
                                      next[idx],
                                      next[idx - 1],
                                    ];
                                    return {
                                      ...prev,
                                      project: {
                                        ...prev.project,
                                        screenshots: next,
                                      },
                                    };
                                  })
                                }
                                className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  idx === editing.project.screenshots.length - 1
                                }
                                aria-label={`Move screenshot ${idx + 1} down`}
                                onClick={() =>
                                  setEditing((prev) => {
                                    if (
                                      !prev ||
                                      idx >=
                                        prev.project.screenshots.length - 1
                                    ) {
                                      return prev;
                                    }
                                    const next = [...prev.project.screenshots];
                                    [next[idx], next[idx + 1]] = [
                                      next[idx + 1],
                                      next[idx],
                                    ];
                                    return {
                                      ...prev,
                                      project: {
                                        ...prev.project,
                                        screenshots: next,
                                      },
                                    };
                                  })
                                }
                                className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Remove screenshot ${idx + 1}`}
                                onClick={() =>
                                  setEditing((prev) =>
                                    prev
                                      ? {
                                          ...prev,
                                          project: {
                                            ...prev.project,
                                            screenshots:
                                              prev.project.screenshots.filter(
                                                (_, i) => i !== idx
                                              ),
                                          },
                                        }
                                      : null
                                  )
                                }
                                className="p-1.5 rounded-lg text-[#61656E] hover:text-red-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: LINKS & PUBLIC DEMO CONTROLS */}
              {editorTab === 'links' && (
                <div className="space-y-5">
                  <div className="rounded-xl border border-[#E6E5E1] dark:border-[#272A30] p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#141518] dark:text-[#F4F4F5]">
                          Live Demo
                        </p>
                        <p className="text-[11px] text-[#61656E] dark:text-[#9CA0A8]">
                          Public Live Demo button only renders when both URL and toggle are enabled.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={editing.project.liveDemoPublic}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    project: {
                                      ...prev.project,
                                      liveDemoPublic: e.target.checked,
                                    },
                                  }
                                : null
                            )
                          }
                          className="rounded"
                        />
                        <span>Mark Live Demo as Public</span>
                      </label>
                    </div>
                    <input
                      id="proj-live"
                      type="url"
                      placeholder="https://..."
                      aria-label="Live Demo URL"
                      value={editing.project.liveUrl}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                project: {
                                  ...prev.project,
                                  liveUrl: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="rounded-xl border border-[#E6E5E1] dark:border-[#272A30] p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#141518] dark:text-[#F4F4F5]">
                          Public Admin Demo (Isolated Sandbox Only)
                        </p>
                        <p className="text-[11px] text-[#61656E] dark:text-[#9CA0A8]">
                          Only enable if this project has a separate public demo sandbox. Never link your personal portfolio admin or private production systems.
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          checked={editing.project.adminDemoPublic}
                          onChange={(e) =>
                            setEditing((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    project: {
                                      ...prev.project,
                                      adminDemoPublic: e.target.checked,
                                    },
                                  }
                                : null
                            )
                          }
                          className="rounded"
                        />
                        <span>Mark Admin Demo as Public</span>
                      </label>
                    </div>

                    <input
                      id="proj-admin-demo"
                      type="url"
                      placeholder="https://sandbox.example.com/admin"
                      aria-label="Public Admin Demo URL"
                      value={editing.project.adminDemoUrl}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                project: {
                                  ...prev.project,
                                  adminDemoUrl: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className={INPUT_CLASS}
                    />

                    <div>
                      <label htmlFor="proj-admin-note" className={LABEL_CLASS}>
                        Public Admin Demo Note (optional — never put real passwords here)
                      </label>
                      <input
                        id="proj-admin-note"
                        type="text"
                        placeholder="e.g. Isolated demo sandbox pre-filled with sample data."
                        value={editing.project.adminDemoNote}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    adminDemoNote: e.target.value,
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#E6E5E1] dark:border-[#272A30] p-4 space-y-2">
                    <label htmlFor="proj-gh" className={LABEL_CLASS}>
                      GitHub Repository URL (Optional)
                    </label>
                    <input
                      id="proj-gh"
                      type="url"
                      placeholder="https://github.com/..."
                      value={editing.project.githubUrl}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                project: {
                                  ...prev.project,
                                  githubUrl: e.target.value,
                                },
                              }
                            : null
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              )}

              {/* TAB 4: TECHNICAL STACK BREAKDOWN */}
              {editorTab === 'tech' && (
                <div className="space-y-5">
                  <div>
                    <label htmlFor="proj-tech" className={LABEL_CLASS}>
                      Card & Summary Technologies (comma separated)
                    </label>
                    <input
                      id="proj-tech"
                      type="text"
                      placeholder="Next.js, TypeScript, Supabase"
                      value={techInput}
                      onChange={(e) => setTechInput(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>

                  <div className="space-y-3 pt-2 border-t border-[#ECEBE7] dark:border-[#25282E]">
                    <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
                      Fill out only the layers used in this project. Empty sections are omitted automatically on the public project page.
                    </p>

                    {TECH_SECTIONS.map((sec) => (
                      <div
                        key={sec.key}
                        className="rounded-xl border border-[#E6E5E1] dark:border-[#272A30] p-4 space-y-3"
                      >
                        <p className="text-xs font-semibold text-[#141518] dark:text-[#F4F4F5]">
                          {sec.label}
                        </p>
                        <div>
                          <label className={LABEL_CLASS}>
                            Technologies (comma separated)
                          </label>
                          <input
                            type="text"
                            placeholder={sec.placeholder}
                            value={techCategoryInputs[sec.key]}
                            onChange={(e) =>
                              setTechCategoryInputs((prev) => ({
                                ...prev,
                                [sec.key]: e.target.value,
                              }))
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                        <div>
                          <label className={LABEL_CLASS}>
                            Architecture / Implementation Notes
                          </label>
                          <textarea
                            rows={2}
                            placeholder={`How ${sec.label.toLowerCase()} was built...`}
                            value={editing.project.technicalDetails[sec.key].details}
                            onChange={(e) =>
                              setEditing((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      project: {
                                        ...prev.project,
                                        technicalDetails: {
                                          ...prev.project.technicalDetails,
                                          [sec.key]: {
                                            ...prev.project.technicalDetails[
                                              sec.key
                                            ],
                                            details: e.target.value,
                                          },
                                        },
                                      },
                                    }
                                  : null
                              )
                            }
                            className={INPUT_CLASS}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 5: STORY & KEY FEATURES */}
              {editorTab === 'story' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className={LABEL_CLASS}>What It Is</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.whatItIs}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      whatItIs: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Why I Built It</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.whyBuilt}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      whyBuilt: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Problem It Solves</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.problemStatement}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      problemStatement: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Target Users</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.targetUsers}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      targetUsers: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>How Users Interact / How It Works</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.howItWorks}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      howItWorks: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Objectives</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.objectives}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      objectives: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Development Process</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.developmentProcess}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      developmentProcess: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className={LABEL_CLASS}>Technical Decisions</label>
                      <textarea
                        rows={2}
                        value={editing.project.story.technicalDecisions}
                        onChange={(e) =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    story: {
                                      ...prev.project.story,
                                      technicalDecisions: e.target.value,
                                    },
                                  },
                                }
                              : null
                          )
                        }
                        className={INPUT_CLASS}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={LABEL_CLASS}>Challenges & Solutions</label>
                    <textarea
                      rows={2}
                      value={editing.project.story.challengesAndSolutions}
                      onChange={(e) =>
                        setEditing((prev) =>
                          prev
                            ? {
                                ...prev,
                                project: {
                                  ...prev.project,
                                  story: {
                                    ...prev.project.story,
                                    challengesAndSolutions: e.target.value,
                                  },
                                },
                              }
                            : null
                        )
                      }
                      className={INPUT_CLASS}
                    />
                  </div>

                  {/* Structured Key Features */}
                  <div className="pt-3 border-t border-[#ECEBE7] dark:border-[#25282E] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-[#141518] dark:text-[#F4F4F5]">
                          Key Features ({editing.project.features.length}/12)
                        </p>
                        <p className="text-[11px] text-[#61656E] dark:text-[#9CA0A8]">
                          Add clear feature titles, explanations, and optional screenshots.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={editing.project.features.length >= 12}
                        onClick={() =>
                          setEditing((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  project: {
                                    ...prev.project,
                                    features: [
                                      ...prev.project.features,
                                      {
                                        id: `feat-${Date.now().toString(36)}`,
                                        title: '',
                                        description: '',
                                        imageUrl: '',
                                      },
                                    ],
                                  },
                                }
                              : null
                          )
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add Feature</span>
                      </button>
                    </div>

                    {editing.project.features.map((feat, idx) => (
                      <div
                        key={feat.id}
                        className="rounded-xl border border-[#E6E5E1] dark:border-[#272A30] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#61656E] dark:text-[#9CA0A8]">
                            Feature {idx + 1}
                          </span>
                          <button
                            type="button"
                            aria-label={`Remove feature ${idx + 1}`}
                            onClick={() =>
                              setEditing((prev) =>
                                prev
                                  ? {
                                      ...prev,
                                      project: {
                                        ...prev.project,
                                        features: prev.project.features.filter(
                                          (_, i) => i !== idx
                                        ),
                                      },
                                    }
                                  : null
                              )
                            }
                            className="text-xs text-[#61656E] hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            type="text"
                            placeholder="Feature title"
                            value={feat.title}
                            onChange={(e) =>
                              setEditing((prev) => {
                                if (!prev) return null;
                                const next = [...prev.project.features];
                                next[idx] = { ...next[idx], title: e.target.value };
                                return {
                                  ...prev,
                                  project: { ...prev.project, features: next },
                                };
                              })
                            }
                            className={INPUT_CLASS}
                          />

                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="Optional screenshot URL"
                              value={feat.imageUrl}
                              onChange={(e) =>
                                setEditing((prev) => {
                                  if (!prev) return null;
                                  const next = [...prev.project.features];
                                  next[idx] = {
                                    ...next[idx],
                                    imageUrl: e.target.value,
                                  };
                                  return {
                                    ...prev,
                                    project: { ...prev.project, features: next },
                                  };
                                })
                              }
                              className={INPUT_CLASS}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setPickerTarget({ kind: 'feature', index: idx })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium cursor-pointer shrink-0"
                            >
                              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Pick</span>
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={2}
                          placeholder="Short explanation of what this feature does..."
                          value={feat.description}
                          onChange={(e) =>
                            setEditing((prev) => {
                              if (!prev) return null;
                              const next = [...prev.project.features];
                              next[idx] = {
                                ...next[idx],
                                description: e.target.value,
                              };
                              return {
                                ...prev,
                                project: { ...prev.project, features: next },
                              };
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label htmlFor="proj-highlights" className={LABEL_CLASS}>
                      Quick Highlights Fallback (one per line)
                    </label>
                    <textarea
                      id="proj-highlights"
                      rows={2}
                      value={highlightsInput}
                      onChange={(e) => setHighlightsInput(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </div>
                </div>
              )}

              {formError && (
                <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#ECEBE7] dark:border-[#25282E]">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-lg text-sm font-medium border border-[#E2E0DB] dark:border-[#2E323A] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save to Draft'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Preview Modal */}
      {previewProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setPreviewProject(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#ECEBE7] dark:border-[#25282E]">
              <span className="text-xs font-semibold text-[#61656E] dark:text-[#9CA0A8]">
                Project Summary ({previewProject.published ? 'Published' : 'Draft Only'})
              </span>
              <button
                type="button"
                onClick={() => setPreviewProject(null)}
                aria-label="Close project preview"
                className="p-1 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div>
                <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
                  {previewProject.category} · {previewProject.status}
                </p>
                <h4 className="font-display text-xl font-bold text-[#141518] dark:text-[#F4F4F5] mt-1">
                  {previewProject.name}
                </h4>
                <p className="text-sm text-[#4A4E57] dark:text-[#B4B8C0] leading-relaxed mt-2">
                  {previewProject.fullDescription || previewProject.shortDescription}
                </p>
              </div>

              {previewProject.technologies.length > 0 && (
                <p className="text-xs font-semibold text-[#141518] dark:text-[#F4F4F5]">
                  {previewProject.technologies.join(' · ')}
                </p>
              )}

              <div className="text-xs text-[#61656E] dark:text-[#9CA0A8] space-y-1 pt-2 border-t border-[#ECEBE7] dark:border-[#25282E]">
                <p>
                  Public Route: <span className="font-medium text-[#141518] dark:text-[#F4F4F5]">/projects/{previewProject.slug}</span>
                </p>
                <p>
                  Public Live Demo:{' '}
                  {previewProject.liveDemoPublic && previewProject.liveUrl
                    ? previewProject.liveUrl
                    : 'Hidden / not set'}
                </p>
                <p>
                  Public Admin Demo:{' '}
                  {previewProject.adminDemoPublic && previewProject.adminDemoUrl
                    ? previewProject.adminDemoUrl
                    : 'Hidden / not set'}
                </p>
                <p>
                  Populated Architecture Layers:{' '}
                  {getVisibleTechnicalSections(previewProject.technicalDetails)
                    .map((s) => s.label)
                    .join(', ') || 'None yet'}
                </p>
                <p>
                  Key Features: {previewProject.features.length} · Screenshots:{' '}
                  {previewProject.screenshots.length}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Delete "${confirmDelete?.name ?? ''}"?`}
        description="This removes the project from your draft workspace. Publish your changes afterward to remove it from the live site as well."
        confirmLabel="Delete Project"
        destructive
        busy={deleting}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setDeleting(true);
          try {
            await onDeleteProject(confirmDelete);
            setConfirmDelete(null);
          } finally {
            setDeleting(false);
          }
        }}
      />

      <MediaPickerModal
        open={pickerTarget !== null}
        assets={mediaAssets}
        selectedUrl={
          pickerTarget?.kind === 'cover'
            ? editing?.project.coverImage
            : pickerTarget?.kind === 'thumbnail'
            ? editing?.project.thumbnailImage
            : pickerTarget?.kind === 'feature'
            ? editing?.project.features[pickerTarget.index]?.imageUrl
            : undefined
        }
        onUploadFile={onUploadFile}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (!editing || !pickerTarget) return;
          if (pickerTarget.kind === 'thumbnail') {
            setEditing({
              ...editing,
              project: { ...editing.project, thumbnailImage: url },
            });
          } else if (pickerTarget.kind === 'cover') {
            setEditing({
              ...editing,
              project: { ...editing.project, coverImage: url },
            });
          } else if (pickerTarget.kind === 'screenshot') {
            const nextShots = [
              ...editing.project.screenshots,
              {
                id: `shot-${Date.now().toString(36)}`,
                url,
                caption: '',
                alt: `${editing.project.name || 'Project'} screenshot ${
                  editing.project.screenshots.length + 1
                }`,
              },
            ];
            setEditing({
              ...editing,
              project: {
                ...editing.project,
                screenshots: nextShots,
                galleryImages: nextShots.map((s) => s.url),
              },
            });
          } else if (pickerTarget.kind === 'feature') {
            const nextFeatures = [...editing.project.features];
            if (nextFeatures[pickerTarget.index]) {
              nextFeatures[pickerTarget.index] = {
                ...nextFeatures[pickerTarget.index],
                imageUrl: url,
              };
            }
            setEditing({
              ...editing,
              project: {
                ...editing.project,
                features: nextFeatures,
              },
            });
          }
        }}
      />
    </div>
  );
}
