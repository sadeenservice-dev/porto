'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Check,
  ExternalLink,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Menu,
  Moon,
  RotateCcw,
  Save,
  Send,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { auth, googleAuthProvider } from '@/lib/firebase-client';
import {
  createMediaAssetRecord,
  deleteContactMessageRecord,
  deleteDraftProject,
  deleteMediaAssetRecord,
  discardAllDraftChanges,
  loadOrSeedAdminWorkspace,
  persistDraftProjectsOrder,
  publishAllChanges,
  renameMediaAssetRecord,
  saveDraftPortfolio,
  saveDraftProject,
  updateContactMessageStatus,
  verifyIsAdminUser,
  type AdminWorkspaceData,
} from '@/lib/portfolio-firestore';
import { hasUnpublishedDraftChanges } from '@/lib/admin-helpers';
import {
  ADMIN_QUICK_LINKS,
  LAST_ADMIN_DEST_KEY,
  OWNER_SESSION_HINT_KEY,
  buildAdminUrl,
  deserializeAdminDestination,
  parseAdminDestination,
  serializeAdminDestination,
  type AdminDestination,
  type ContentSubTabKey,
  type SkillsSubTabKey,
} from '@/lib/admin-navigation';
import type {
  CmsProjectItem,
  ContactMessageRecord,
  MediaAssetRecord,
  MessageStatus,
  PortfolioDocumentData,
} from '@/lib/portfolio-types';
import SelectMenu from '@/components/SelectMenu';
import AdminAuthGate from './AdminAuthGate';
import ConfirmDialog from './ConfirmDialog';
import OverviewTab, { type AdminSectionKey } from './OverviewTab';
import ContentEditorTab from './ContentEditorTab';
import ProjectsManagerTab from './ProjectsManagerTab';
import SkillsServicesTab from './SkillsServicesTab';
import MessagesInboxTab from './MessagesInboxTab';
import MediaLibraryTab from './MediaLibraryTab';
import SettingsTab from './SettingsTab';

const QUICK_JUMP_OPTIONS = ADMIN_QUICK_LINKS.map((item) => ({
  value: item.id,
  label: item.label,
}));

function setOwnerSessionHint(enabled: boolean) {
  try {
    if (enabled) {
      window.localStorage.setItem(OWNER_SESSION_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(OWNER_SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function getQuickLinkIdForState(
  tab: AdminSectionKey,
  contentSub: ContentSubTabKey,
  skillsSub: SkillsSubTabKey
): string {
  if (tab === 'content') {
    const match = ADMIN_QUICK_LINKS.find(
      (item) => item.tab === 'content' && item.sub === contentSub
    );
    return match?.id ?? 'profile';
  }
  if (tab === 'skills') {
    const match = ADMIN_QUICK_LINKS.find(
      (item) => item.tab === 'skills' && item.sub === skillsSub
    );
    return match?.id ?? 'skills';
  }
  return tab;
}

function getDestinationLabel(dest: AdminDestination | null): string | null {
  if (!dest) return null;
  const exact = ADMIN_QUICK_LINKS.find(
    (item) =>
      item.tab === dest.tab && (item.sub ?? undefined) === (dest.sub ?? undefined)
  );
  if (exact) return exact.label;
  const fallback = ADMIN_QUICK_LINKS.find((item) => item.tab === dest.tab);
  return fallback?.label ?? null;
}

class AdminErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[#FAF9F7] text-[#141518] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white border border-[#E6E5E1] p-6 space-y-4">
            <h1 className="font-display text-lg font-bold">
              Something went wrong in the Admin Panel
            </h1>
            <p className="text-sm text-[#61656E]">
              Please reload the page or verify your session permissions.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#141518] text-white cursor-pointer"
            >
              Reload Admin
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function readImageDimensions(
  file: File
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  });
}

function AdminDashboardInner() {
  const [authStatus, setAuthStatus] = useState<
    'loading' | 'signed-out' | 'unauthorized' | 'authorized'
  >('loading');
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  const [workspace, setWorkspace] = useState<AdminWorkspaceData | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminSectionKey>('overview');
  const [contentSubTab, setContentSubTab] =
    useState<ContentSubTabKey>('personal');
  const [skillsSubTab, setSkillsSubTab] = useState<SkillsSubTabKey>('skills');
  const [requestedDestination, setRequestedDestination] =
    useState<AdminDestination | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [themeOverride, setThemeOverride] = useState<boolean | null>(null);
  const storedDark = React.useSyncExternalStore(
    (onStoreChange) => {
      window.addEventListener('storage', onStoreChange);
      return () => window.removeEventListener('storage', onStoreChange);
    },
    () => {
      try {
        return window.localStorage.getItem('portfolio_admin_theme') === 'dark';
      } catch {
        return false;
      }
    },
    () => false
  );
  const darkMode = themeOverride ?? storedDark;
  const [localDirty, setLocalDirty] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [openProjectCreateCount, setOpenProjectCreateCount] = useState(0);
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ message, type });
      window.setTimeout(() => {
        setToast((curr) => (curr?.message === message ? null : curr));
      }, 3200);
    },
    []
  );

  const toggleDarkMode = () => {
    const next = !darkMode;
    setThemeOverride(next);
    try {
      window.localStorage.setItem(
        'portfolio_admin_theme',
        next ? 'dark' : 'light'
      );
    } catch {
      // Ignore storage errors
    }
  };

  const navigateToDestination = useCallback(
    (
      tab: AdminSectionKey,
      sub?: ContentSubTabKey | SkillsSubTabKey,
      options?: { persistUrl?: boolean }
    ) => {
      setActiveTab(tab);
      let resolvedSub: ContentSubTabKey | SkillsSubTabKey | undefined;
      if (tab === 'content') {
        const nextSub = (sub as ContentSubTabKey | undefined) ?? contentSubTab;
        setContentSubTab(nextSub);
        resolvedSub = nextSub;
      } else if (tab === 'skills') {
        const nextSub = (sub as SkillsSubTabKey | undefined) ?? skillsSubTab;
        setSkillsSubTab(nextSub);
        resolvedSub = nextSub;
      }

      if (options?.persistUrl !== false) {
        const dest: AdminDestination = resolvedSub
          ? { tab, sub: resolvedSub }
          : { tab };
        try {
          window.localStorage.setItem(
            LAST_ADMIN_DEST_KEY,
            serializeAdminDestination(dest)
          );
        } catch {
          // Ignore storage errors
        }
        try {
          const nextUrl = buildAdminUrl(tab, resolvedSub);
          if (
            `${window.location.pathname}${window.location.search}` !== nextUrl
          ) {
            window.history.replaceState(null, '', nextUrl);
          }
        } catch {
          // Ignore history errors
        }
      }
    },
    [contentSubTab, skillsSubTab]
  );

  // Restore requested deep-link destination (preserving it across sign-in) or last visited section
  useEffect(() => {
    const syncFromLocation = () => {
      const urlDest = parseAdminDestination(window.location.search);
      if (urlDest) {
        setRequestedDestination(urlDest);
        setActiveTab(urlDest.tab);
        if (urlDest.tab === 'content' && urlDest.sub) {
          setContentSubTab(urlDest.sub as ContentSubTabKey);
        } else if (urlDest.tab === 'skills' && urlDest.sub) {
          setSkillsSubTab(urlDest.sub as SkillsSubTabKey);
        }
        return;
      }

      try {
        const savedDest = deserializeAdminDestination(
          window.localStorage.getItem(LAST_ADMIN_DEST_KEY)
        );
        if (savedDest) {
          setActiveTab(savedDest.tab);
          if (savedDest.tab === 'content' && savedDest.sub) {
            setContentSubTab(savedDest.sub as ContentSubTabKey);
          } else if (savedDest.tab === 'skills' && savedDest.sub) {
            setSkillsSubTab(savedDest.sub as SkillsSubTabKey);
          }
        }
      } catch {
        // Ignore storage errors
      }
    };

    syncFromLocation();
    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, []);

  // Monitor Firebase Auth session and verify admin privileges server-side + Firestore rules
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      setUser(currentUser);

      if (!currentUser) {
        setOwnerSessionHint(false);
        setWorkspace(null);
        setAuthStatus('signed-out');
        return;
      }

      // Server-verified session check against Firebase Admin SDK
      let serverStatus = 401;
      let serverAuthorized = false;
      try {
        const token = await currentUser.getIdToken();
        let res = await fetch('/api/admin/session', {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        // Retry once with a forced token refresh if the cached ID token expired
        if (res.status === 401) {
          const freshToken = await currentUser.getIdToken(true);
          res = await fetch('/api/admin/session', {
            method: 'GET',
            headers: { Authorization: `Bearer ${freshToken}` },
            cache: 'no-store',
          });
        }

        serverStatus = res.status;
        if (res.ok) {
          const data = (await res.json()) as { authorized?: boolean };
          serverAuthorized = Boolean(data.authorized);
        }
      } catch {
        serverStatus = 0;
      }

      if (!active) return;

      if (serverStatus === 401) {
        setOwnerSessionHint(false);
        setWorkspace(null);
        setAuthError(
          'Your admin session expired. Please sign in again to continue.'
        );
        try {
          await signOut(auth);
        } catch {
          // Ignore sign-out cleanup errors
        }
        if (active) setAuthStatus('signed-out');
        return;
      }

      const isAdmin = serverAuthorized && (await verifyIsAdminUser(currentUser));
      if (!active) return;

      if (!isAdmin) {
        setOwnerSessionHint(false);
        setWorkspace(null);
        setAuthStatus('unauthorized');
        return;
      }

      setAuthError(null);
      setOwnerSessionHint(true);
      setAuthStatus('authorized');
      setLoadingWorkspace(true);
      setWorkspaceError(null);
      try {
        const data = await loadOrSeedAdminWorkspace(currentUser);
        if (!active) return;
        setWorkspace(data);
        setLocalDirty(false);
      } catch (err) {
        if (!active) return;
        setWorkspaceError(
          err instanceof Error
            ? err.message
            : 'Unable to load portfolio data from Firestore.'
        );
      } finally {
        if (active) setLoadingWorkspace(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setAuthError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setOwnerSessionHint(false);
    await signOut(auth);
    setWorkspace(null);
    setAuthError(null);
    setAuthStatus('signed-out');
  };

  const handleChangeDraft = useCallback(
    (updater: (prev: PortfolioDocumentData) => PortfolioDocumentData) => {
      setWorkspace((prev) => {
        if (!prev) return prev;
        return { ...prev, draftDoc: updater(prev.draftDoc) };
      });
      setLocalDirty(true);
    },
    []
  );

  const hasDraftDiff = useMemo(() => {
    if (!workspace) return false;
    return (
      localDirty ||
      hasUnpublishedDraftChanges(
        workspace.draftDoc,
        workspace.publishedDoc,
        workspace.draftProjects,
        workspace.publishedProjects
      )
    );
  }, [workspace, localDirty]);

  const handleSaveDraft = async () => {
    if (!user || !workspace) return;
    setSavingDraft(true);
    try {
      await saveDraftPortfolio(workspace.draftDoc, user, 'Saved draft edits');
      setLocalDirty(false);
      showToast('Draft saved.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to save draft.',
        'error'
      );
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    if (!user || !workspace) return;
    setPublishing(true);
    try {
      await publishAllChanges(
        workspace.draftDoc,
        workspace.draftProjects,
        workspace.publishedProjects,
        user
      );

      // Immediately invalidate public tagged caches so published changes appear live right away
      try {
        const idToken = await user.getIdToken();
        await fetch('/api/revalidate', {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
        });
      } catch {
        // Non-fatal: cache will still refresh on its revalidation window
      }

      const refreshed = await loadOrSeedAdminWorkspace(user);
      setWorkspace(refreshed);
      setLocalDirty(false);
      showToast('Changes published to your live portfolio.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to publish changes.',
        'error'
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleDiscardDraft = async () => {
    if (!user || !workspace) return;
    setDiscarding(true);
    try {
      await discardAllDraftChanges(
        workspace.publishedDoc,
        workspace.publishedProjects,
        workspace.draftProjects,
        user
      );
      const refreshed = await loadOrSeedAdminWorkspace(user);
      setWorkspace(refreshed);
      setLocalDirty(false);
      setConfirmDiscardOpen(false);
      showToast('Draft reset to match the live published site.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to discard draft.',
        'error'
      );
    } finally {
      setDiscarding(false);
    }
  };

  const handleUploadFile = async (file: File): Promise<MediaAssetRecord> => {
    if (!user) throw new Error('Not authenticated.');
    const dims = await readImageDimensions(file);
    const idToken = await user.getIdToken();

    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/media/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}` },
      body: formData,
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || 'Image upload failed.');
    }

    const uploaded = (await res.json()) as {
      storageKey: string;
      url: string;
      mimeType: MediaAssetRecord['mimeType'];
      sizeBytes: number;
    };

    const record = await createMediaAssetRecord(
      {
        name: file.name,
        storageKey: uploaded.storageKey,
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        width: dims.width,
        height: dims.height,
        uploadedBy: user.uid,
      },
      user
    );

    setWorkspace((prev) =>
      prev ? { ...prev, mediaAssets: [record, ...prev.mediaAssets] } : prev
    );
    showToast(`Uploaded "${record.name}".`);
    return record;
  };

  const handleSaveProject = async (
    project: CmsProjectItem,
    isNew: boolean
  ) => {
    if (!user) return;
    const saved = await saveDraftProject(project, isNew, user);
    setWorkspace((prev) => {
      if (!prev) return prev;
      const nextList = isNew
        ? [...prev.draftProjects, saved]
        : prev.draftProjects.map((p) => (p.id === saved.id ? saved : p));
      return { ...prev, draftProjects: nextList };
    });
    showToast(isNew ? `Created "${saved.name}" in draft.` : `Saved "${saved.name}".`);
  };

  const handleDeleteProject = async (project: CmsProjectItem) => {
    if (!user) return;
    await deleteDraftProject(project, user);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            draftProjects: prev.draftProjects.filter(
              (p) => p.id !== project.id
            ),
          }
        : prev
    );
    showToast(`Removed "${project.name}" from draft.`);
  };

  const handleReorderProjects = async (reordered: CmsProjectItem[]) => {
    if (!user) return;
    setWorkspace((prev) =>
      prev ? { ...prev, draftProjects: reordered } : prev
    );
    await persistDraftProjectsOrder(reordered, user);
    showToast('Project order updated.');
  };

  const handleUpdateMessageStatus = async (
    messageId: string,
    status: MessageStatus
  ) => {
    if (!user) return;
    await updateContactMessageStatus(messageId, status, user);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            messages: prev.messages.map((m) =>
              m.id === messageId ? { ...m, status } : m
            ),
          }
        : prev
    );
  };

  const handleDeleteMessage = async (message: ContactMessageRecord) => {
    if (!user) return;
    await deleteContactMessageRecord(message, user);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            messages: prev.messages.filter((m) => m.id !== message.id),
          }
        : prev
    );
    showToast('Message deleted.');
  };

  const handleRenameAsset = async (assetId: string, newName: string) => {
    if (!user) return;
    await renameMediaAssetRecord(assetId, newName, user);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            mediaAssets: prev.mediaAssets.map((a) =>
              a.id === assetId ? { ...a, name: newName } : a
            ),
          }
        : prev
    );
    showToast('Media item renamed.');
  };

  const handleDeleteAsset = async (asset: MediaAssetRecord) => {
    if (!user) return;
    await deleteMediaAssetRecord(asset, user);
    setWorkspace((prev) =>
      prev
        ? {
            ...prev,
            mediaAssets: prev.mediaAssets.filter((a) => a.id !== asset.id),
          }
        : prev
    );
    showToast(`Deleted "${asset.name}".`);
  };

  // Unauthenticated / Unauthorized Gate
  if (authStatus !== 'authorized') {
    return (
      <div className={darkMode ? 'dark' : ''}>
        <AdminAuthGate
          status={authStatus}
          user={user}
          authError={authError}
          signingIn={signingIn}
          requestedSectionLabel={getDestinationLabel(requestedDestination)}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />
      </div>
    );
  }

  const unreadCount =
    workspace?.messages.filter((m) => m.status === 'unread').length ?? 0;

  const navItems: {
    key: AdminSectionKey;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'content', label: 'Content', icon: FileText },
    { key: 'projects', label: 'Projects', icon: FolderKanban },
    { key: 'skills', label: 'Skills & Services', icon: Layers },
    { key: 'messages', label: 'Messages', icon: Mail, badge: unreadCount },
    { key: 'media', label: 'Media Library', icon: ImageIcon },
    { key: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen flex bg-[#FAF9F7] dark:bg-[#111214] text-[#141518] dark:text-[#F4F4F5]">
        {/* Desktop Sidebar (strictly inside /admin) */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 shrink-0 border-r border-[#E6E5E1] dark:border-[#24272D] bg-white dark:bg-[#16181C]">
          <div className="h-16 px-5 flex items-center justify-between border-b border-[#ECEBE7] dark:border-[#24272D]">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 font-display text-base font-bold tracking-tight"
            >
              <span>
                E<span className="text-[#E11D2E]">E</span>
              </span>
              <span>Portfolio Admin</span>
            </Link>
          </div>

          <nav aria-label="Admin navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <div key={item.key} className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => navigateToDestination(item.key)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518]'
                        : 'text-[#555963] dark:text-[#A0A5AE] hover:text-[#141518] dark:hover:text-white hover:bg-[#F4F3EF] dark:hover:bg-[#202329]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-md ${
                          isActive
                            ? 'bg-white/20 text-white dark:bg-black/15 dark:text-[#141518]'
                            : 'bg-[#E11D2E]/10 text-[#E11D2E] dark:text-[#FF5A68]'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>

                  {item.key === 'content' && isActive && (
                    <div className="pl-9 pr-2 py-1 space-y-0.5">
                      {(
                        [
                          { sub: 'personal', label: 'Profile' },
                          { sub: 'about', label: 'About' },
                          { sub: 'approach', label: 'Working Approach' },
                        ] as const
                      ).map((entry) => (
                        <button
                          key={entry.sub}
                          type="button"
                          onClick={() =>
                            navigateToDestination('content', entry.sub)
                          }
                          className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            contentSubTab === entry.sub
                              ? 'text-[#141518] dark:text-white bg-[#F3F2EE] dark:bg-[#23262D]'
                              : 'text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white'
                          }`}
                        >
                          {entry.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {item.key === 'skills' && isActive && (
                    <div className="pl-9 pr-2 py-1 space-y-0.5">
                      {(
                        [
                          { sub: 'skills', label: 'Skills' },
                          { sub: 'services', label: 'Services' },
                        ] as const
                      ).map((entry) => (
                        <button
                          key={entry.sub}
                          type="button"
                          onClick={() =>
                            navigateToDestination('skills', entry.sub)
                          }
                          className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            skillsSubTab === entry.sub
                              ? 'text-[#141518] dark:text-white bg-[#F3F2EE] dark:bg-[#23262D]'
                              : 'text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white'
                          }`}
                        >
                          {entry.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="p-4 border-t border-[#ECEBE7] dark:border-[#24272D] space-y-3">
            <Link
              href="/"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-[#555963] dark:text-[#A0A5AE] hover:text-[#141518] dark:hover:text-white hover:bg-[#F4F3EF] dark:hover:bg-[#202329] transition-colors"
            >
              <span>View Live Portfolio</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>

            <div className="flex items-center justify-between gap-2 px-2">
              <div className="min-w-0">
                <p className="text-xs font-medium truncate">
                  {user?.displayName || 'Admin'}
                </p>
                <p className="text-[11px] text-[#7A7E87] dark:text-[#8E939D] truncate">
                  {user?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="p-2 rounded-lg text-[#61656E] hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="w-72 max-w-[82vw] h-full bg-white dark:bg-[#16181C] border-r border-[#E6E5E1] dark:border-[#24272D] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-16 px-5 flex items-center justify-between border-b border-[#ECEBE7] dark:border-[#24272D]">
                <span className="font-display text-base font-bold">
                  Portfolio Admin
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close sidebar"
                  className="p-2 rounded-lg text-[#61656E]"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        navigateToDestination(item.key);
                        setMobileNavOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                        isActive
                          ? 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518]'
                          : 'text-[#555963] dark:text-[#A0A5AE]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        <span>{item.label}</span>
                      </span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="text-xs font-semibold tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-[#ECEBE7] dark:border-[#24272D] flex items-center justify-between">
                <Link
                  href="/"
                  className="text-xs font-medium text-[#61656E] dark:text-[#9CA0A8]"
                >
                  View Live Site
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Workspace Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Action Toolbar (Draft / Preview / Discard / Publish + Theme Toggle) */}
          <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/90 dark:bg-[#16181C]/90 backdrop-blur-md border-b border-[#E6E5E1] dark:border-[#24272D] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open admin menu"
                className="lg:hidden p-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-[#141518] dark:text-[#F4F4F5]"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>

              <div className="hidden sm:block w-44">
                <SelectMenu
                  ariaLabel="Jump to admin section"
                  value={getQuickLinkIdForState(
                    activeTab,
                    contentSubTab,
                    skillsSubTab
                  )}
                  options={QUICK_JUMP_OPTIONS}
                  onChange={(selectedId) => {
                    const target = ADMIN_QUICK_LINKS.find(
                      (item) => item.id === selectedId
                    );
                    if (target) {
                      navigateToDestination(target.tab, target.sub);
                    }
                  }}
                  variant="admin"
                  buttonClassName="py-1.5 text-xs font-medium"
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-medium min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    hasDraftDiff ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                />
                <span className="truncate text-[#4A4E57] dark:text-[#B4B8C0]">
                  {hasDraftDiff ? 'Unpublished draft changes' : 'All changes published'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleDarkMode}
                aria-label={
                  darkMode ? 'Switch to light theme' : 'Switch to dark theme'
                }
                title={darkMode ? 'Light mode' : 'Dark mode'}
                className="p-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-[#555963] dark:text-[#A0A5AE] hover:text-[#141518] dark:hover:text-white cursor-pointer"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <Link
                href="/?preview=draft"
                target="_blank"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F5F4F0] dark:hover:bg-[#202329] transition-colors"
              >
                <span>Preview Draft</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>

              {hasDraftDiff && (
                <button
                  type="button"
                  onClick={() => setConfirmDiscardOpen(true)}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-medium text-[#61656E] dark:text-[#9CA0A8] hover:text-red-600 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Discard</span>
                </button>
              )}

              <button
                type="button"
                disabled={savingDraft || !workspace}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E0DB] dark:border-[#2E323A] text-xs font-semibold text-[#141518] dark:text-[#F4F4F5] hover:bg-[#F5F4F0] dark:hover:bg-[#202329] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{savingDraft ? 'Saving...' : 'Save Draft'}</span>
              </button>

              <button
                type="button"
                disabled={publishing || !workspace}
                onClick={handlePublish}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#141518] hover:bg-[#2A2C32] dark:bg-[#F4F4F5] dark:text-[#141518] dark:hover:bg-white text-white disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{publishing ? 'Publishing...' : 'Publish'}</span>
              </button>
            </div>
          </header>

          {/* Toast Feedback */}
          {toast && (
            <div className="fixed bottom-5 right-5 z-50">
              <div
                role="status"
                className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-medium shadow-lg border ${
                  toast.type === 'error'
                    ? 'bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800'
                    : 'bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] border-transparent'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{toast.message}</span>
              </div>
            </div>
          )}

          {/* Main Content Body */}
          <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
            {loadingWorkspace ? (
              <div className="py-20 text-center space-y-3">
                <div className="w-8 h-8 rounded-full border-2 border-[#E6E5E1] dark:border-[#2E323A] border-t-[#141518] dark:border-t-white animate-spin mx-auto" />
                <p className="text-sm text-[#61656E] dark:text-[#9CA0A8]">
                  Loading portfolio workspace...
                </p>
              </div>
            ) : workspaceError ? (
              <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-red-200 dark:border-red-900 p-6 space-y-3">
                <h2 className="font-display text-base font-semibold text-red-700 dark:text-red-300">
                  Unable to load admin workspace
                </h2>
                <p className="text-xs text-[#61656E] dark:text-[#9CA0A8] break-words">
                  {workspaceError}
                </p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] cursor-pointer"
                >
                  Retry
                </button>
              </div>
            ) : workspace ? (
              <>
                {activeTab === 'overview' && (
                  <OverviewTab
                    draftDoc={workspace.draftDoc}
                    draftProjects={workspace.draftProjects}
                    publishedProjects={workspace.publishedProjects}
                    messages={workspace.messages}
                    activityLogs={workspace.activityLogs}
                    onNavigate={(nextTab) => navigateToDestination(nextTab)}
                    onCreateProjectQuick={() => {
                      navigateToDestination('projects');
                      setOpenProjectCreateCount((c) => c + 1);
                    }}
                  />
                )}

                {activeTab === 'content' && (
                  <ContentEditorTab
                    draftDoc={workspace.draftDoc}
                    mediaAssets={workspace.mediaAssets}
                    activeSubTab={contentSubTab}
                    onChangeSubTab={(nextSub) =>
                      navigateToDestination('content', nextSub)
                    }
                    onChangeDraft={handleChangeDraft}
                    onUploadFile={handleUploadFile}
                  />
                )}

                {activeTab === 'projects' && (
                  <ProjectsManagerTab
                    key={`projects-${openProjectCreateCount}`}
                    projects={workspace.draftProjects}
                    mediaAssets={workspace.mediaAssets}
                    startWithCreateModal={openProjectCreateCount > 0}
                    onSaveProject={handleSaveProject}
                    onDeleteProject={handleDeleteProject}
                    onReorderProjects={handleReorderProjects}
                    onUploadFile={handleUploadFile}
                  />
                )}

                {activeTab === 'skills' && (
                  <SkillsServicesTab
                    draftDoc={workspace.draftDoc}
                    activeSection={skillsSubTab}
                    onChangeSection={(nextSub) =>
                      navigateToDestination('skills', nextSub)
                    }
                    onChangeDraft={handleChangeDraft}
                  />
                )}

                {activeTab === 'messages' && (
                  <MessagesInboxTab
                    messages={workspace.messages}
                    onUpdateStatus={handleUpdateMessageStatus}
                    onDeleteMessage={handleDeleteMessage}
                  />
                )}

                {activeTab === 'media' && (
                  <MediaLibraryTab
                    assets={workspace.mediaAssets}
                    publishedDoc={workspace.publishedDoc}
                    publishedProjects={workspace.publishedProjects}
                    onUploadFile={handleUploadFile}
                    onRenameAsset={handleRenameAsset}
                    onDeleteAsset={handleDeleteAsset}
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsTab
                    draftDoc={workspace.draftDoc}
                    mediaAssets={workspace.mediaAssets}
                    onChangeDraft={handleChangeDraft}
                    onUploadFile={handleUploadFile}
                  />
                )}
              </>
            ) : null}
          </main>
        </div>

        <ConfirmDialog
          open={confirmDiscardOpen}
          title="Discard unpublished draft changes?"
          description="This will revert your draft content and draft projects back to the currently published version. Unsaved edits will be lost."
          confirmLabel="Discard Draft"
          destructive
          busy={discarding}
          onCancel={() => setConfirmDiscardOpen(false)}
          onConfirm={handleDiscardDraft}
        />
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <AdminErrorBoundary>
      <AdminDashboardInner />
    </AdminErrorBoundary>
  );
}
