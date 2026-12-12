'use client';

import { useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Edit3,
  Image as ImageIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import { findMediaReferences, formatFileSize } from '@/lib/admin-helpers';
import type {
  CmsProjectItem,
  MediaAssetRecord,
  PortfolioDocumentData,
} from '@/lib/portfolio-types';
import ConfirmDialog from './ConfirmDialog';

interface MediaLibraryTabProps {
  assets: MediaAssetRecord[];
  publishedDoc: PortfolioDocumentData;
  publishedProjects: CmsProjectItem[];
  onUploadFile: (file: File) => Promise<MediaAssetRecord>;
  onRenameAsset: (assetId: string, newName: string) => Promise<void>;
  onDeleteAsset: (asset: MediaAssetRecord) => Promise<void>;
}

export default function MediaLibraryTab({
  assets,
  publishedDoc,
  publishedProjects,
  onUploadFile,
  onRenameAsset,
  onDeleteAsset,
}: MediaLibraryTabProps) {
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<MediaAssetRecord | null>(
    null
  );
  const [blockedInfo, setBlockedInfo] = useState<{
    assetName: string;
    refs: string[];
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        await onUploadFile(file);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = async (event: ChangeEvent<HTMLInputElement>) => {
    await handleFiles(event.target.files);
    event.target.value = '';
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    await handleFiles(event.dataTransfer.files);
  };

  const handleCopyUrl = async (asset: MediaAssetRecord) => {
    try {
      await navigator.clipboard.writeText(asset.url);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
    setCopiedId(asset.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleRequestDelete = (asset: MediaAssetRecord) => {
    const activeRefs = findMediaReferences(
      asset.url,
      publishedDoc,
      publishedProjects
    );
    if (activeRefs.length > 0) {
      setBlockedInfo({ assetName: asset.name, refs: activeRefs });
      return;
    }
    setConfirmDelete(asset);
  };

  const handleCommitRename = async (assetId: string) => {
    if (renameValue.trim()) {
      await onRenameAsset(assetId, renameValue.trim());
    }
    setRenamingId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#141518] dark:text-[#F4F4F5]">
          Media Library
        </h2>
        <p className="text-sm text-[#61656E] dark:text-[#9CA0A8] mt-1">
          Upload images once and reuse them across your hero portrait, projects, and SEO metadata.
        </p>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors ${
          dragActive
            ? 'border-[#141518] dark:border-white bg-[#F3F2EE] dark:bg-[#202329]'
            : 'border-[#DCDAD5] dark:border-[#2E323A] bg-white dark:bg-[#181A1E]'
        }`}
      >
        <Upload
          className="w-7 h-7 text-[#61656E] dark:text-[#9CA0A8] mx-auto"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5] mt-2.5">
          {uploading
            ? 'Validating and uploading image...'
            : 'Drag and drop images here, or browse files'}
        </p>
        <p className="text-xs text-[#61656E] dark:text-[#9CA0A8] mt-1">
          JPG, PNG, WebP, GIF, or ICO · Maximum 5 MB per file
        </p>
        <label className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] hover:opacity-90 cursor-pointer">
          <span>Choose Files</span>
          <input
            type="file"
            multiple
            disabled={uploading}
            accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon"
            onChange={handleInputChange}
            className="sr-only"
          />
        </label>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-4 py-3 text-xs text-red-700 dark:text-red-300"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {blockedInfo && (
        <div
          role="alert"
          className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 p-4 space-y-2 text-xs text-amber-900 dark:text-amber-200"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold">
              Cannot delete &ldquo;{blockedInfo.assetName}&rdquo; while in use
            </p>
            <button
              type="button"
              onClick={() => setBlockedInfo(null)}
              className="underline font-medium cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <p>
            Replace or clear this image in the published references below and publish your changes first:
          </p>
          <ul className="list-disc pl-4 space-y-0.5">
            {blockedInfo.refs.map((ref) => (
              <li key={ref}>{ref}</li>
            ))}
          </ul>
        </div>
      )}

      {assets.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] py-14 text-center space-y-2">
          <ImageIcon
            className="w-8 h-8 text-[#9A9FA8] mx-auto"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5]">
            Media library is empty
          </p>
          <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
            Upload images above to use them across your portfolio.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assets.map((asset) => {
            const activeRefs = findMediaReferences(
              asset.url,
              publishedDoc,
              publishedProjects
            );
            const isRenaming = renamingId === asset.id;

            return (
              <div
                key={asset.id}
                className="rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#F5F4F0] dark:bg-[#111214] overflow-hidden border-b border-[#ECEBE7] dark:border-[#25282E]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    {isRenaming ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={renameValue}
                          onChange={(e) => setRenameValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              void handleCommitRename(asset.id);
                            } else if (e.key === 'Escape') {
                              setRenamingId(null);
                            }
                          }}
                          className="flex-1 rounded-md border border-[#D8D6D0] dark:border-[#2E323A] bg-white dark:bg-[#14161A] px-2.5 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCommitRename(asset.id)}
                          className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm font-semibold text-[#141518] dark:text-[#F4F4F5] truncate">
                        {asset.name}
                      </p>
                    )}

                    <p className="text-xs text-[#7A7E87] dark:text-[#8E939D] tabular-nums">
                      {asset.width && asset.height
                        ? `${asset.width} × ${asset.height}px · `
                        : ''}
                      {formatFileSize(asset.sizeBytes)} ·{' '}
                      {asset.mimeType.replace('image/', '').toUpperCase()}
                    </p>

                    {activeRefs.length > 0 && (
                      <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        In use ({activeRefs.length} published reference
                        {activeRefs.length > 1 ? 's' : ''})
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#ECEBE7] dark:border-[#25282E]">
                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(asset)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#61656E] dark:text-[#9CA0A8] hover:text-[#141518] dark:hover:text-white cursor-pointer"
                    >
                      {copiedId === asset.id ? (
                        <>
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copied URL</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(asset.id);
                          setRenameValue(asset.name);
                        }}
                        aria-label={`Rename ${asset.name}`}
                        className="p-1.5 rounded-lg text-[#61656E] hover:text-[#141518] dark:hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRequestDelete(asset)}
                        aria-label={`Delete ${asset.name}`}
                        className="p-1.5 rounded-lg text-[#61656E] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Delete "${confirmDelete?.name ?? ''}"?`}
        description="This permanently removes the image file from storage and the media library."
        confirmLabel="Delete Image"
        destructive
        busy={deleting}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          setDeleting(true);
          try {
            await onDeleteAsset(confirmDelete);
            setConfirmDelete(null);
          } finally {
            setDeleting(false);
          }
        }}
      />
    </div>
  );
}
