'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import type { ProjectScreenshotItem } from '@/lib/portfolio-types';
import { MOTION_EASE } from '@/lib/motion';

interface ProjectImageLightboxModalProps {
  images: ProjectScreenshotItem[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export function ProjectImageLightboxModal({
  images,
  activeIndex,
  onClose,
  onChangeIndex,
}: ProjectImageLightboxModalProps) {
  const isOpen =
    activeIndex !== null && activeIndex >= 0 && activeIndex < images.length;
  const current = isOpen ? images[activeIndex] : null;
  const total = images.length;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowRight' && total > 1) {
        event.preventDefault();
        onChangeIndex((activeIndex + 1) % total);
      } else if (event.key === 'ArrowLeft' && total > 1) {
        event.preventDefault();
        onChangeIndex((activeIndex - 1 + total) % total);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeIndex, isOpen, onChangeIndex, onClose, total]);

  return (
    <AnimatePresence>
      {isOpen && current && activeIndex !== null && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: MOTION_EASE }}
          role="dialog"
          aria-modal="true"
          aria-label={current.caption || current.alt || 'Screenshot preview'}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111318]/88 backdrop-blur-xs p-4 sm:p-8"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 6 }}
            transition={{ duration: 0.22, ease: MOTION_EASE }}
            className="relative w-full max-w-5xl flex flex-col gap-3"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 text-white/80 text-xs sm:text-sm">
              <span className="font-medium tabular-nums">
                {total > 1 ? `${activeIndex + 1} / ${total}` : 'Full Preview'}
              </span>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close image preview"
                className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="relative rounded-2xl overflow-hidden bg-[#0C0E12] border border-white/10 flex items-center justify-center max-h-[76vh]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={current.url}
                alt={current.alt}
                className="max-h-[76vh] w-auto max-w-full object-contain"
                referrerPolicy="no-referrer"
              />

              {total > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onChangeIndex((activeIndex - 1 + total) % total)}
                    aria-label="Previous screenshot"
                    className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#111318]/80 hover:bg-[#111318] border border-white/15 text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeIndex((activeIndex + 1) % total)}
                    aria-label="Next screenshot"
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#111318]/80 hover:bg-[#111318] border border-white/15 text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {current.caption && (
              <p className="text-sm text-white/85 leading-relaxed text-center max-w-3xl mx-auto">
                {current.caption}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ProjectGalleryLightboxProps {
  screenshots: ProjectScreenshotItem[];
  projectName: string;
}

export default function ProjectGalleryLightbox({
  screenshots,
  projectName,
}: ProjectGalleryLightboxProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (screenshots.length === 0) {
    return null;
  }

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {screenshots.map((shot, idx) => (
          <figure
            key={shot.id}
            className="group rounded-2xl border border-[#EAEDF2] bg-white overflow-hidden flex flex-col transition-[border-color,transform] duration-200 hover:border-[#D3D8E2] hover:-translate-y-0.5"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`Open full preview of ${shot.caption || shot.alt || `${projectName} screenshot ${idx + 1}`}`}
              className="relative aspect-[16/10] w-full overflow-hidden bg-[#F4F5F8] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E11D2E]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={shot.url}
                alt={shot.alt || `${projectName} screenshot ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                referrerPolicy="no-referrer"
              />
              <span
                aria-hidden="true"
                className="absolute bottom-3 right-3 inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#111318]/75 text-white opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </span>
            </button>

            {shot.caption && (
              <figcaption className="px-4 py-3 text-xs text-[#525866] leading-relaxed border-t border-[#F1F3F6]">
                {shot.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      <ProjectImageLightboxModal
        images={screenshots}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onChangeIndex={(nextIndex) => setActiveIndex(nextIndex)}
      />
    </>
  );
}
