'use client';

import { useState, type ChangeEvent } from 'react';
import { Check, Image as ImageIcon, Upload, X } from 'lucide-react';
import { formatFileSize } from '@/lib/admin-helpers';
import type { MediaAssetRecord } from '@/lib/portfolio-types';

interface MediaPickerModalProps {
  open: boolean;
  assets: MediaAssetRecord[];
  selectedUrl?: string;
  onSelect: (url: string) => void;
  onUploadFile: (file: File) => Promise<MediaAssetRecord>;
  onClose: () => void;
}

export default function MediaPickerModal({
  open,
  assets,
  selectedUrl,
  onSelect,
  onUploadFile,
  onClose,
}: MediaPickerModalProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const created = await onUploadFile(file);
      onSelect(created.url);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-picker-title"
        className="w-full max-w-3xl max-h-[82vh] flex flex-col rounded-xl bg-white dark:bg-[#181A1E] border border-[#E6E5E1] dark:border-[#272A30] shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#ECEBE7] dark:border-[#25282E]">
          <div>
            <h3
              id="media-picker-title"
              className="font-display text-base font-semibold text-[#141518] dark:text-[#F4F4F5]"
            >
              Choose Image from Media Library
            </h3>
            <p className="text-xs text-[#61656E] dark:text-[#9CA0A8] mt-0.5">
              Select an uploaded asset or upload a new image (JPG, PNG, WebP, GIF, ICO up to 5 MB).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#141518] dark:bg-[#F4F4F5] text-white dark:text-[#141518] hover:opacity-90 transition-opacity cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{uploading ? 'Uploading...' : 'Upload New'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon"
                disabled={uploading}
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close media picker"
              className="p-2 rounded-lg text-[#61656E] hover:text-[#141518] dark:text-[#9CA0A8] dark:hover:text-white hover:bg-[#F3F2EE] dark:hover:bg-[#23262C] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="p-6 overflow-y-auto flex-1">
          {assets.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-[#DCDAD5] dark:border-[#2E323A] rounded-xl space-y-2">
              <ImageIcon
                className="w-8 h-8 text-[#9A9FA8] mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-[#141518] dark:text-[#F4F4F5]">
                No uploaded images yet
              </p>
              <p className="text-xs text-[#61656E] dark:text-[#9CA0A8]">
                Click &ldquo;Upload New&rdquo; above to add an image to your library.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
              {assets.map((asset) => {
                const isSelected = selectedUrl === asset.url;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onSelect(asset.url);
                      onClose();
                    }}
                    className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#141518] dark:focus-visible:ring-white ${
                      isSelected
                        ? 'border-[#141518] dark:border-white ring-1 ring-[#141518] dark:ring-white'
                        : 'border-[#E6E5E1] dark:border-[#272A30] hover:border-[#B8B6B0] dark:hover:border-[#464B55]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-[#F5F4F0] dark:bg-[#111214] overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#141518] text-white flex items-center justify-center">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 bg-white dark:bg-[#181A1E]">
                      <p className="text-xs font-medium text-[#141518] dark:text-[#F4F4F5] truncate">
                        {asset.name}
                      </p>
                      <p className="text-[11px] text-[#7A7E87] dark:text-[#8E939D] mt-0.5 tabular-nums">
                        {asset.width && asset.height
                          ? `${asset.width}×${asset.height} · `
                          : ''}
                        {formatFileSize(asset.sizeBytes)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
