'use client';

import {
  ArrowRight,
  Clock,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  Mail,
  Plus,
  Settings,
} from 'lucide-react';
import type {
  ActivityLogRecord,
  CmsProjectItem,
  ContactMessageRecord,
  PortfolioDocumentData,
} from '@/lib/portfolio-types';

export type AdminSectionKey =
  | 'overview'
  | 'content'
  | 'projects'
  | 'skills'
  | 'messages'
  | 'media'
  | 'settings';

interface OverviewTabProps {
  draftDoc: PortfolioDocumentData;
  draftProjects: CmsProjectItem[];
  publishedProjects: CmsProjectItem[];
  messages: ContactMessageRecord[];
  activityLogs: ActivityLogRecord[];
  onNavigate: (section: AdminSectionKey) => void;
  onCreateProjectQuick: () => void;
}

function formatRelativeDate(iso: string): string {
  try {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  } catch {
    return iso;
  }
}

export default function OverviewTab({
  draftDoc,
  draftProjects,
  publishedProjects,
  messages,
  activityLogs,
  onNavigate,
  onCreateProjectQuick,
}: OverviewTabProps) {
  const totalProjects = draftProjects.length;
  const publishedCount = publishedProjects.filter((p) => p.published).length;
  const inDevCount = draftProjects.filter(
    (p) => p.status === 'In Development'
  ).length;
  const totalSkills = draftDoc.skills.length;
  const totalMessages = messages.length;
  const unreadMessages = messages.filter((m) => m.status === 'unread').length;

  const stats = [
    {
      label: 'Total Projects',
      value: totalProjects,
      sub: `${publishedCount} published live`,
      onClick: () => onNavigate('projects'),
    },
    {
      label: 'Published Projects',
      value: publishedCount,
      sub: 'Visible to visitors',
      onClick: () => onNavigate('projects'),
    },
    {
      label: 'In Development',
      value: inDevCount,
      sub: 'Active builds',
      onClick: () => onNavigate('projects'),
    },
    {
      label: 'Total Skills',
      value: totalSkills,
      sub: `${draftDoc.skills.filter((s) => s.visible).length} visible`,
      onClick: () => onNavigate('skills'),
    },
    {
      label: 'Contact Messages',
      value: totalMessages,
      sub: `${messages.filter((m) => m.status === 'archived').length} archived`,
      onClick: () => onNavigate('messages'),
    },
    {
      label: 'Unread Messages',
      value: unreadMessages,
      sub: unreadMessages > 0 ? 'Needs attention' : 'Inbox caught up',
      highlight: unreadMessages > 0,
      onClick: () => onNavigate('messages'),
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#141518] dark:text-[#F4F4F5]">
          Overview
        </h2>
        <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] mt-1">
          Live counts and recent updates from your portfolio database.
        </p>
      </div>

      {/* Live Database Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {stats.map((stat) => (
          <button
            key={stat.label}
            type="button"
            onClick={stat.onClick}
            className="text-left rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] hover:border-[#C9C7C0] dark:hover:border-[#3D424D] p-5 transition-colors cursor-pointer"
          >
            <p className="text-xs font-medium text-[#61656E] dark:text-[#9CA0A8]">
              {stat.label}
            </p>
            <p
              className={`font-display text-3xl font-bold mt-2 tabular-nums ${
                stat.highlight
                  ? 'text-[#E11D2E] dark:text-[#FF5A68]'
                  : 'text-[#141518] dark:text-[#F4F4F5]'
              }`}
            >
              {stat.value}
            </p>
            <p className="text-xs text-[#7A7E87] dark:text-[#8E939D] mt-1.5">
              {stat.sub}
            </p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quick Actions */}
        <section className="lg:col-span-5 rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#141518] dark:text-[#F4F4F5]">
            Quick Actions
          </h3>

          <div className="space-y-2">
            <button
              type="button"
              onClick={onCreateProjectQuick}
              className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#E6E5E1] dark:border-[#272A30] hover:bg-[#FAF9F7] dark:hover:bg-[#202329] px-4 py-3 text-sm font-medium text-[#141518] dark:text-[#F4F4F5] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Plus className="w-4 h-4 text-[#61656E]" aria-hidden="true" />
                <span>Add a New Project</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8E939D]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#E6E5E1] dark:border-[#272A30] hover:bg-[#FAF9F7] dark:hover:bg-[#202329] px-4 py-3 text-sm font-medium text-[#141518] dark:text-[#F4F4F5] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#61656E]" aria-hidden="true" />
                <span>Review Messages ({unreadMessages} unread)</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8E939D]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('content')}
              className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#E6E5E1] dark:border-[#272A30] hover:bg-[#FAF9F7] dark:hover:bg-[#202329] px-4 py-3 text-sm font-medium text-[#141518] dark:text-[#F4F4F5] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-[#61656E]" aria-hidden="true" />
                <span>Edit Personal Info, Hero &amp; About</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8E939D]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('media')}
              className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#E6E5E1] dark:border-[#272A30] hover:bg-[#FAF9F7] dark:hover:bg-[#202329] px-4 py-3 text-sm font-medium text-[#141518] dark:text-[#F4F4F5] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <ImageIcon className="w-4 h-4 text-[#61656E]" aria-hidden="true" />
                <span>Manage Media Library</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8E939D]" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="w-full flex items-center justify-between gap-3 rounded-lg border border-[#E6E5E1] dark:border-[#272A30] hover:bg-[#FAF9F7] dark:hover:bg-[#202329] px-4 py-3 text-sm font-medium text-[#141518] dark:text-[#F4F4F5] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Settings className="w-4 h-4 text-[#61656E]" aria-hidden="true" />
                <span>Website &amp; SEO Settings</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[#8E939D]" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Recent Activity Log */}
        <section className="lg:col-span-7 rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#141518] dark:text-[#F4F4F5]">
              Recent Activity
            </h3>
            <span className="text-xs text-[#7A7E87] dark:text-[#8E939D] tabular-nums">
              {activityLogs.length} entries
            </span>
          </div>

          {activityLogs.length === 0 ? (
            <div className="py-10 text-center space-y-1.5">
              <FolderKanban
                className="w-7 h-7 text-[#9A9FA8] mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5]">
                No activity recorded yet
              </p>
              <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
                Changes you save or publish will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECEBE7] dark:divide-[#25282E]">
              {activityLogs.slice(0, 8).map((log) => (
                <li
                  key={log.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-[#141518] dark:text-[#F4F4F5]">
                      <span className="font-medium capitalize">
                        {log.action}
                      </span>{' '}
                      <span className="text-[#61656E] dark:text-[#9CA0A8]">
                        — {log.entityLabel}
                      </span>
                    </p>
                    <p className="text-xs text-[#7A7E87] dark:text-[#8E939D] mt-0.5">
                      {log.actorEmail} · {log.entityType}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-[#7A7E87] dark:text-[#8E939D] whitespace-nowrap shrink-0 tabular-nums">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {formatRelativeDate(log.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
