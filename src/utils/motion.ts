import { useEffect, useRef, useState } from 'react';

export const MOTION_EASING = {
  /** Fast settling curve for micro-interactions & modals (<= 240ms) */
  outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** Smooth decelerating curve for scroll reveals & drawer openings */
  outQuint: 'cubic-bezier(0.22, 1, 0.36, 1)',
  /** Subtle spring overshoot for toggles and pill selections */
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)'
} as const;

/**
 * Computes normalized vertical page scroll progress in [0, 1].
 * Handles iOS rubber-band negative scroll and zero-scrollable-height pages safely.
 */
export function computeScrollProgress(scrollY: number, scrollHeight: number, clientHeight: number): number {
  const maxScroll = scrollHeight - clientHeight;
  if (!Number.isFinite(scrollY) || !Number.isFinite(maxScroll) || maxScroll <= 0) {
    return 0;
  }
  const ratio = scrollY / maxScroll;
  return Math.max(0, Math.min(1, Number(ratio.toFixed(4))));
}

/**
 * Computes normalized horizontal carousel scroll progress in [0, 1].
 * Used for real-time 1:1 progress tracking during mouse wheel, drag, and touch swipe.
 */
export function computeCarouselProgress(
  scrollLeft: number,
  scrollWidth: number,
  clientWidth: number
): number {
  const maxScrollLeft = scrollWidth - clientWidth;
  if (!Number.isFinite(scrollLeft) || !Number.isFinite(maxScrollLeft) || maxScrollLeft <= 0) {
    return 0;
  }
  const ratio = scrollLeft / maxScrollLeft;
  return Math.max(0, Math.min(1, Number(ratio.toFixed(4))));
}

/**
 * Computes clamped parallax vertical translation (px) for hero decorative layers.
 * Strictly bounded so decorative background depth never drifts over lower sections.
 */
export function computeParallaxOffset(scrollY: number, factor = 0.14, maxPx = 48): number {
  if (!Number.isFinite(scrollY) || scrollY <= 0) return 0;
  return Math.min(maxPx, Number((scrollY * factor).toFixed(2)));
}

/**
 * Lightweight IntersectionObserver hook for triggered non-real-time scroll reveals.
 * Falls back immediately to visible if IntersectionObserver is unavailable or
 * user prefers reduced motion.
 */
export function useScrollReveal(threshold = 0.08): {
  ref: React.RefObject<HTMLDivElement | null>;
  isVisible: boolean;
} {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
    return typeof IntersectionObserver === 'undefined';
  });

  useEffect(() => {
    if (isVisible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible, threshold]);

  return { ref, isVisible };
}
