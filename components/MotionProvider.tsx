'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { MOTION_EASE } from '@/lib/motion';

export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.24, ease: MOTION_EASE }}
    >
      {children}
    </MotionConfig>
  );
}
