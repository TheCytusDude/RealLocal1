import { useEffect, useRef, useState } from 'react';

export const MOTION_EASING = {
  /** Fast settling curve for micro-interactions & modals (<= 240ms) */
  outExpo: 'cubic-bezier(0.16, 1, 0.3, 1)',
  /** Smooth decelerating curve for scroll reveals & drawer openings */
  outQuint: 'cubic-bezier(0.22, 1, 0.36, 1)',
  /** Crisp settling curve for toggles and segmented selections */
  spring: 'cubic-bezier(0.16, 1, 0.3, 1)'
} as const;

export const MOTION_CURVE_OUT_EXPO = [0.16, 1, 0.3, 1] as const;

export const SPRING_SNAPPY = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.75
};

export const SPRING_GENTLE = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 28,
  mass: 0.9
};

/** Apple WWDC default UI spring: critically damped, zero overshoot */
export const SPRING_CRITICALLY_DAMPED = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.36
};

/** Apple WWDC fast UI spring for popovers, dropdowns, hovercards, and mobile menu */
export const SPRING_CRITICALLY_DAMPED_FAST = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.26
};

/** Apple WWDC momentum spring: slight bounce reserved for drag/flick releases */
export const SPRING_SHEET_MOMENTUM = {
  type: 'spring' as const,
  bounce: 0.16,
  duration: 0.34
};

/**
 * Projects resting displacement from release velocity using Apple's exponential-decay
 * formula from Designing Fluid Interfaces (WWDC 2018).
 */
export function projectMomentum(velocityPxPerSec: number, decelerationRate = 0.998): number {
  if (
    !Number.isFinite(velocityPxPerSec) ||
    !Number.isFinite(decelerationRate) ||
    decelerationRate <= 0 ||
    decelerationRate >= 1
  ) {
    return 0;
  }
  return ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Applies progressive rubber-band resistance beyond a scroll or drag boundary.
 * Preserves the sign of `overshoot`.
 */
export function rubberband(overshoot: number, dimension: number, constant = 0.55): number {
  if (
    !Number.isFinite(overshoot) ||
    !Number.isFinite(dimension) ||
    dimension <= 0 ||
    !Number.isFinite(constant) ||
    constant <= 0
  ) {
    return 0;
  }
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/**
 * Determines whether a drag/flick gesture should dismiss a sheet or drawer
 * using projected momentum against the panel dimension threshold.
 */
export function shouldDismissFromGesture(
  offsetPx: number,
  velocityPxPerSec: number,
  dimensionPx: number,
  thresholdRatio = 0.38,
  decelerationRate = 0.998
): boolean {
  if (
    !Number.isFinite(offsetPx) ||
    !Number.isFinite(velocityPxPerSec) ||
    !Number.isFinite(dimensionPx) ||
    dimensionPx <= 0 ||
    !Number.isFinite(thresholdRatio) ||
    thresholdRatio <= 0
  ) {
    return false;
  }
  if (offsetPx <= 0 || velocityPxPerSec < -450) {
    return false;
  }
  const projected = offsetPx + projectMomentum(velocityPxPerSec, decelerationRate);
  return projected > dimensionPx * thresholdRatio;
}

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
 * Computes bounded scroll-triggered depth translation (px) and subtle optical zoom
 * for the hero backdrop photo, keeping the top edge sealed and respecting max bounds.
 */
export function computeHeroScrollTransform(
  scrollY: number,
  options?: { factor?: number; maxTranslatePx?: number; baseScale?: number; maxScale?: number }
): { translateY: number; scale: number } {
  const factor = options?.factor ?? 0.12;
  const maxTranslatePx = options?.maxTranslatePx ?? 46;
  const baseScale = options?.baseScale ?? 1.03;
  const maxScale = options?.maxScale ?? 1.08;

  if (!Number.isFinite(scrollY) || scrollY <= 0) {
    return { translateY: 0, scale: baseScale };
  }

  const translateY = computeParallaxOffset(scrollY, factor, maxTranslatePx);
  const progress = maxTranslatePx > 0 ? translateY / maxTranslatePx : 0;
  const scale = Number((baseScale + (maxScale - baseScale) * progress).toFixed(4));
  return { translateY, scale };
}

/**
 * Computes normalized card pointer coordinates in [0, 100]% for pointer-tracked
 * radial spotlight sheens, clamping safely against edge or zero-size bounds.
 */
export function computeCardSpotlight(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number }
): { xPct: number; yPct: number } {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return { xPct: 50, yPct: 50 };
  }
  const rawX = ((clientX - rect.left) / rect.width) * 100;
  const rawY = ((clientY - rect.top) / rect.height) * 100;
  return {
    xPct: Math.max(0, Math.min(100, Number(rawX.toFixed(1)))),
    yPct: Math.max(0, Math.min(100, Number(rawY.toFixed(1))))
  };
}

/**
 * Progressively enhances discrete UI mode switches (Swipe/Grid, EN/VN) using the
 * native View Transitions API when supported and motion is allowed.
 */
export function runViewTransition(update: () => void, reducedMotion = false): void {
  if (
    reducedMotion ||
    typeof document === 'undefined' ||
    typeof (document as Document & { startViewTransition?: (cb: () => void) => unknown })
      .startViewTransition !== 'function'
  ) {
    update();
    return;
  }

  try {
    (
      document as Document & { startViewTransition: (cb: () => void) => unknown }
    ).startViewTransition(() => {
      update();
    });
  } catch {
    update();
  }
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

/**
 * Splits a headline into words while preserving whitespace boundaries for
 * staggered masked word-reveal animations without breaking screen-reader text.
 */
export function splitWordsForReveal(text: string): string[] {
  const normalized = text.trim().replace(/\s+/g, ' ');
  if (!normalized) return [];
  return normalized.split(' ');
}

export interface FlashlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FlashlightSample {
  x: number;
  y: number;
  lit: boolean;
}

/**
 * Computes unclamped local pointer coordinates and proximity illumination for
 * a card rect so neighboring cards across gutters catch the exact same rim light.
 */
export function computeFlashlightSample(
  pointerX: number,
  pointerY: number,
  rect: FlashlightRect,
  radius = 255
): FlashlightSample {
  if (
    !Number.isFinite(pointerX) ||
    !Number.isFinite(pointerY) ||
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.top) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0 ||
    !Number.isFinite(radius) ||
    radius <= 0
  ) {
    return { x: 0, y: 0, lit: false };
  }

  const x = Math.round(pointerX - rect.left);
  const y = Math.round(pointerY - rect.top);
  const dx = Math.max(0, -x, x - rect.width);
  const dy = Math.max(0, -y, y - rect.height);
  const lit = Math.hypot(dx, dy) < radius;
  return { x, y, lit };
}

/**
 * Computes bounded 3D card tilt angles (degrees) from local pointer coordinates.
 * Used on fine-pointer desktop cards to create subtle tactile perspective without distorting text.
 */
export function computeCardTilt(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  maxDeg = 3.2
): { rotateX: number; rotateY: number } {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0 ||
    !Number.isFinite(maxDeg) ||
    maxDeg <= 0
  ) {
    return { rotateX: 0, rotateY: 0 };
  }

  const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width - 0.5) * 2));
  const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height - 0.5) * 2));
  const rotateX = Number((-ny * maxDeg).toFixed(2));
  const rotateY = Number((nx * maxDeg).toFixed(2));
  return { rotateX: Object.is(rotateX, -0) ? 0 : rotateX, rotateY: Object.is(rotateY, -0) ? 0 : rotateY };
}

/**
 * Wraps any continuous or negative index into `[0, total)`.
 */
export function wrapRingIndex(index: number, total: number): number {
  if (!Number.isFinite(index) || !Number.isFinite(total) || total <= 0) return 0;
  const mod = ((index % total) + total) % total;
  return mod >= total ? 0 : mod;
}

/**
 * Computes the shortest signed angular step distance between `itemIndex` and the
 * continuous `currentFloatIndex` around a carousel ring. For small filtered sets
 * (`total <= 4`), keeps a linear open arc so items do not wrap behind the front card.
 */
export function computeShortestRingDelta(
  itemIndex: number,
  currentFloatIndex: number,
  total: number
): number {
  if (
    !Number.isFinite(itemIndex) ||
    !Number.isFinite(currentFloatIndex) ||
    !Number.isFinite(total) ||
    total <= 0
  ) {
    return 0;
  }
  if (total <= 4) {
    return itemIndex - currentFloatIndex;
  }
  let delta = (((itemIndex - currentFloatIndex) % total) + total) % total;
  if (delta > total / 2) {
    delta -= total;
  }
  return delta;
}

export interface CurvedRingCardStyle {
  xPx: number;
  zPx: number;
  rotateYDeg: number;
  scale: number;
  opacity: number;
  zIndex: number;
  isVisible: boolean;
  isCenter: boolean;
}

/**
 * Computes 3D cylindrical ring placement (X/Z arc offset, Y rotation, depth opacity,
 * and z-order) for a card at continuous step distance `delta` from the front center.
 */
export function computeCurvedRingCardStyle(
  delta: number,
  options?: {
    radiusPx?: number;
    angleStepDeg?: number;
    maxVisibleArc?: number;
  }
): CurvedRingCardStyle {
  if (!Number.isFinite(delta)) {
    return {
      xPx: 0,
      zPx: 0,
      rotateYDeg: 0,
      scale: 1,
      opacity: 1,
      zIndex: 100,
      isVisible: true,
      isCenter: true
    };
  }

  const radiusPx = options?.radiusPx && options.radiusPx > 0 ? options.radiusPx : 820;
  const angleStepDeg =
    options?.angleStepDeg && options.angleStepDeg > 0 ? options.angleStepDeg : 23.5;
  const maxVisibleArc =
    options?.maxVisibleArc && options.maxVisibleArc > 0 ? options.maxVisibleArc : 3.35;

  const absDelta = Math.abs(delta);
  const isVisible = absDelta <= maxVisibleArc;
  const isCenter = absDelta < 0.35;

  const clampedDelta = Math.max(-maxVisibleArc - 0.5, Math.min(maxVisibleArc + 0.5, delta));
  const thetaDeg = clampedDelta * angleStepDeg;
  const thetaRad = (thetaDeg * Math.PI) / 180;

  const xPx = Number((Math.sin(thetaRad) * radiusPx).toFixed(2));
  const zPx = Number(((Math.cos(thetaRad) - 1) * radiusPx).toFixed(2));
  const rotateYDeg = Number(thetaDeg.toFixed(2));
  const scale = Number(Math.max(0.76, 1 - absDelta * 0.038).toFixed(4));

  let opacity = 0;
  if (isVisible) {
    if (absDelta <= 1) {
      opacity = 1 - absDelta * 0.06;
    } else if (absDelta <= 2) {
      opacity = 0.94 - (absDelta - 1) * 0.22;
    } else {
      const fadeSpan = Math.max(0.35, maxVisibleArc - 2);
      opacity = Math.max(0, 0.72 * (1 - (absDelta - 2) / fadeSpan));
    }
  }
  opacity = Number(Math.max(0, Math.min(1, opacity)).toFixed(3));

  const zIndex = Math.max(1, Math.round(100 - absDelta * 22));

  return {
    xPx: Object.is(xPx, -0) ? 0 : xPx,
    zPx: Object.is(zPx, -0) ? 0 : zPx,
    rotateYDeg: Object.is(rotateYDeg, -0) ? 0 : rotateYDeg,
    scale,
    opacity,
    zIndex,
    isVisible,
    isCenter
  };
}



