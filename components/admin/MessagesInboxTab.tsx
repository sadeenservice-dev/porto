'use client';

import { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Clock,
  Inbox,
  Mail,
  MailOpen,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  ContactMessageRecord,
  MessageStatus,
} from '@/lib/portfolio-types';
import ConfirmDialog from './ConfirmDialog';

interface MessagesInboxTabProps {
  messages: ContactMessageRecord[];
  onUpdateStatus: (messageId: string, status: MessageStatus) => Promise<void>;
  onDeleteMessage: (message: ContactMessageRecord) => Promise<void>;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const MESSAGES_PER_PAGE = 10;

export default function MessagesInboxTab({
  messages,
  onUpdateStatus,
  onDeleteMessage,
}: MessagesInboxTabProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | MessageStatus>('all');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    messages[0]?.id ?? null
  );
  const [confirmDelete, setConfirmDelete] =
    useState<ContactMessageRecord | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = messages.filter((msg) => {
    const matchesStatus = filter === 'all' || msg.status === filter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      msg.senderName.toLowerCase().includes(q) ||
      msg.senderEmail.toLowerCase().includes(q) ||
      msg.subject.toLowerCase().includes(q) ||
      msg.message.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / MESSAGES_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const pagedMessages = filtered.slice(
    (currentPage - 1) * MESSAGES_PER_PAGE,
    currentPage * MESSAGES_PER_PAGE
  );

  const activeMessage =
    filtered.find((m) => m.id === selectedId) ?? pagedMessages[0] ?? null;

  const handleSelectMessage = async (msg: ContactMessageRecord) => {
    setSelectedId(msg.id);
    if (msg.status === 'unread') {
      await onUpdateStatus(msg.id, 'read');
    }
  };

  const unreadCount = messages.filter((m) => m.status === 'unread').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#141518] dark:text-[#F4F4F5]">
          Messages
        </h2>
        <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] mt-1">
          Inquiries submitted through your public portfolio contact form.
        </p>
      </div>

      {/* Search & Status Filters */}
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
            placeholder="Search sender, email, or message..."
            aria-label="Search contact messages"
            className="w-full rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] bg-white dark:bg-[#14161A] pl-9 pr-3.5 py-2 text-sm text-[#141518] dark:text-[#F4F4F5] placeholder:text-[#9A9FA8] focus:outline-none focus:ring-2 focus:ring-[#141518]/20 dark:focus:ring-white/25"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'all', label: `All (${messages.length})` },
              { key: 'unread', label: `Unread (${unreadCount})` },
              { key: 'read', label: 'Read' },
              { key: 'archived', label: 'Archived' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                filter === item.key
                  ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] border-transparent'
                  : 'bg-white dark:bg-[#181A1E] text-[#61656E] dark:text-[#9CA0A8] border-[#E6E5E1] dark:border-[#272A30]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] py-16 text-center space-y-2">
          <Inbox className="w-8 h-8 text-[#9A9FA8] mx-auto" aria-hidden="true" />
          <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5]">
            No messages here
          </p>
          <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
            Messages submitted via your portfolio contact form will appear in this inbox.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Inbox List */}
          <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] divide-y divide-[#ECEBE7] dark:divide-[#25282E] overflow-hidden">
            {pagedMessages.map((msg) => {
              const isSelected = activeMessage?.id === msg.id;
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => void handleSelectMessage(msg)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#F5F4F0] dark:bg-[#22252C]'
                      : 'hover:bg-[#FAF9F7] dark:hover:bg-[#1D2026]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {msg.status === 'unread' && (
                        <span
                          aria-label="Unread"
                          className="w-2 h-2 rounded-full bg-[#E11D2E] shrink-0"
                        />
                      )}
                      <span
                        className={`text-sm truncate ${
                          msg.status === 'unread'
                            ? 'font-semibold text-[#141518] dark:text-white'
                            : 'font-medium text-[#3B3E45] dark:text-[#D4D6DC]'
                        }`}
                      >
                        {msg.senderName}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#7A7E87] dark:text-[#8E939D] whitespace-nowrap shrink-0 tabular-nums">
                      {formatDateTime(msg.createdAt)}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-[#141518] dark:text-[#E4E5E9] truncate mt-1">
                    {msg.subject}
                  </p>
                  <p className="text-xs text-[#61656E] dark:text-[#9CA0A8] line-clamp-2 mt-0.5 leading-relaxed">
                    {msg.message}
                  </p>
                </button>
              );
            })}

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 bg-[#FAF9F7] dark:bg-[#14161A] text-xs text-[#61656E] dark:text-[#9CA0A8]">
                <span className="tabular-nums">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded-md border border-[#E2E0DB] dark:border-[#2E323A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded-md border border-[#E2E0DB] dark:border-[#2E323A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Message Detail Reader */}
          {activeMessage && (
            <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-[#ECEBE7] dark:border-[#25282E]">
                <div className="space-y-1 min-w-0">
                  <h3 className="font-display text-lg font-bold text-[#141518] dark:text-[#F4F4F5]">
                    {activeMessage.subject}
                  </h3>
                  <p className="text-sm text-[#4A4E57] dark:text-[#B4B8C0]">
                    From{' '}
                    <span className="font-semibold text-[#141518] dark:text-white">
                      {activeMessage.senderName}
                    </span>{' '}
                    &lt;
                    <a
                      href={`mailto:${activeMessage.senderEmail}`}
                      className="underline underline-offset-2 hover:text-[#141518] dark:hover:text-white"
                    >
                      {activeMessage.senderEmail}
                    </a>
                    &gt;
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-xs text-[#7A7E87] dark:text-[#8E939D] tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{formatDateTime(activeMessage.createdAt)}</span>
                    <span>·</span>
                    <span className="capitalize">{activeMessage.status}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateStatus(
                        activeMessage.id,
                        activeMessage.status === 'unread' ? 'read' : 'unread'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F5F4F0] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    {activeMessage.status === 'unread' ? (
                      <>
                        <MailOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mark Read</span>
                      </>
                    ) : (
                      <>
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Mark Unread</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateStatus(
                        activeMessage.id,
                        activeMessage.status === 'archived'
                          ? 'read'
                          : 'archived'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F5F4F0] dark:hover:bg-[#23262C] cursor-pointer"
                  >
                    {activeMessage.status === 'archived' ? (
                      <>
                        <CheckCircle2
                          className="w-3.5 h-3.5"
                          aria-hidden="true"
                        />
                        <span>Unarchive</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Archive</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(activeMessage)}
                    aria-label="Delete message"
                    className="p-2 rounded-lg text-[#61656E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {(activeMessage.serviceInterest || activeMessage.stage) && (
                <div className="flex flex-wrap items-center gap-4 text-xs text-[#61656E] dark:text-[#9CA0A8]">
                  {activeMessage.serviceInterest && (
                    <span>
                      <strong className="text-[#141518] dark:text-[#E4E5E9]">
                        Service:
                      </strong>{' '}
                      {activeMessage.serviceInterest}
                    </span>
                  )}
                  {activeMessage.stage && (
                    <span>
                      <strong className="text-[#141518] dark:text-[#E4E5E9]">
                        Stage:
                      </strong>{' '}
                      {activeMessage.stage}
                    </span>
                  )}
                </div>
              )}

              <div className="rounded-xl bg-[#FAF9F7] dark:bg-[#14161A] border border-[#ECEBE7] dark:border-[#25282E] p-4 sm:p-5 text-sm text-[#2A2D34] dark:text-[#DCDEE4] leading-relaxed whitespace-pre-wrap">
                {activeMessage.message}
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete this message?"
        description={`This permanently deletes the message from ${confirmDelete?.senderName ?? 'this sender'}. This action cannot be undone.`}
        confirmLabel="Delete Message"
        destructive
        busy={busy}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setBusy(true);
          try {
            await onDeleteMessage(confirmDelete);
            setConfirmDelete(null);
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
