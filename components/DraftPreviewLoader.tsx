'use client';

import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase-client';
import {
  fetchDraftPreviewPortfolio,
  verifyIsAdminUser,
} from '@/lib/portfolio-firestore';
import type {
  CmsProjectItem,
  PortfolioDocumentData,
} from '@/lib/portfolio-types';

interface DraftPreviewLoaderProps {
  onDraftLoaded: (
    content: PortfolioDocumentData,
    projects: CmsProjectItem[]
  ) => void;
}

/**
 * Isolated client chunk dynamically loaded ONLY when `/?preview=draft` is requested.
 * Keeps `firebase/auth` and `firebase/firestore` completely out of the public homepage bundle.
 */
export default function DraftPreviewLoader({
  onDraftLoaded,
}: DraftPreviewLoaderProps) {
  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      const isAdmin = await verifyIsAdminUser(user);
      if (!isAdmin || !active) return;

      try {
        const draftPayload = await fetchDraftPreviewPortfolio();
        if (!active) return;
        onDraftLoaded(draftPayload.content, draftPayload.projects);
      } catch {
        // Ignore and keep showing published content
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [onDraftLoaded]);

  return null;
}
