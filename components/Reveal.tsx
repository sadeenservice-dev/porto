'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  getStaggerDelayMs,
  MOTION_EASE_CSS,
  shouldDeferRevealForFold,
} from '@/lib/motion';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Index for subtle staggered appearance */
  staggerIndex?: number;
  /** Step in milliseconds between staggered items (default 50ms) */
  staggerStepMs?: number;
  /** Subtle travel distance in pixels (default 10px) */
  distance?: 'sm' | 'md';
  /** Render wrapper tag */
  as?: 'div' | 'article';
}

type RevealPhase = 'settled' | 'pending' | 'revealing';

/**
 * Progressive-enhancement scroll reveal built on IntersectionObserver + GPU transitions.
 * - Content renders at full opacity in SSR HTML (never hidden if JS fails or is slow).
 * - Above-the-fold and peeking elements stay immediately visible with zero flicker.
 * - Below-the-fold elements reveal smoothly ONCE right as they enter the viewport.
 * - Inline reveal styles clear once settled so card hover transforms/transitions stay crisp.
 * - Honors prefers-reduced-motion automatically.
 */
export default function Reveal({
  children,
  className = '',
  staggerIndex = 0,
  staggerStepMs = 50,
  distance = 'sm',
  as = 'div',
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [phase, setPhase] = useState<RevealPhase>('settled');

  const delayMs = getStaggerDelayMs(staggerIndex, staggerStepMs);
  const durationMs = 420;

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;

    if (
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const rect = el.getBoundingClientRect();
    if (!shouldDeferRevealForFold(rect.top, window.innerHeight)) {
      return;
    }

    let frameId: number | null = null;
    let settleTimer: number | null = null;

    const triggerReveal = () => {
      setPhase('revealing');
      settleTimer = window.setTimeout(() => {
        setPhase('settled');
      }, durationMs + delayMs + 60);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            triggerReveal();
            observer.disconnect();
            break;
          }
        }
      },
      {
        rootMargin: '0px 0px 48px 0px',
        threshold: 0.01,
      }
    );

    frameId = window.requestAnimationFrame(() => {
      const currentRect = el.getBoundingClientRect();
      if (shouldDeferRevealForFold(currentRect.top, window.innerHeight)) {
        setPhase('pending');
        observer.observe(el);
      }
    });

    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
      if (settleTimer !== null) window.clearTimeout(settleTimer);
      observer.disconnect();
    };
  }, [delayMs]);

  const offsetPx = distance === 'md' ? 14 : 10;

  let style: CSSProperties | undefined;
  if (phase === 'pending') {
    style = {
      opacity: 0,
      transform: `translate3d(0, ${offsetPx}px, 0)`,
      willChange: 'transform, opacity',
    };
  } else if (phase === 'revealing') {
    style = {
      opacity: 1,
      transform: 'translate3d(0, 0, 0)',
      transitionProperty: 'transform, opacity',
      transitionDuration: `${durationMs}ms`,
      transitionTimingFunction: MOTION_EASE_CSS,
      transitionDelay: delayMs > 0 ? `${delayMs}ms` : '0ms',
      willChange: 'transform, opacity',
    };
  }

  const Tag = as;

  return (
    <Tag ref={ref} style={style} className={className}>
      {children}
    </Tag>
  );
}
