import { useEffect, RefObject } from 'react';
import { computeFlashlightSample } from './motion';

/**
 * Group-level pointer-driven border + surface flashlight tracker
 * (`mengto/skills/gradient-border-flashlight`).
 * Reads all `.flashlight-card` rects together before writing `--fl-x`, `--fl-y`,
 * and `data-lit` in a single requestAnimationFrame. Skips touch devices and
 * `prefers-reduced-motion: reduce`.
 */
export function useFlashlightGroup(
  containerRef: RefObject<HTMLElement | null>,
  enabled = true,
  radius = 255
): void {
  useEffect(() => {
    const root = containerRef.current;
    if (!enabled || !root || typeof window === 'undefined') return;

    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)')?.matches ?? true;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
    if (!finePointer || reduceMotion) return;

    let pointerX = -9999;
    let pointerY = -9999;
    let active = false;
    let rafId = 0;

    const flush = () => {
      rafId = 0;
      const cards = root.querySelectorAll<HTMLElement>('.flashlight-card');
      if (!active) {
        cards.forEach((card) => {
          if (card.dataset.lit === 'true') {
            card.dataset.lit = 'false';
          }
        });
        return;
      }

      const measurements: Array<{ el: HTMLElement; rect: DOMRect }> = [];
      cards.forEach((el) => {
        measurements.push({ el, rect: el.getBoundingClientRect() });
      });

      for (const { el, rect } of measurements) {
        const sample = computeFlashlightSample(pointerX, pointerY, rect, radius);
        el.dataset.lit = sample.lit ? 'true' : 'false';
        if (sample.lit) {
          el.style.setProperty('--fl-x', `${sample.x}px`);
          el.style.setProperty('--fl-y', `${sample.y}px`);
        }
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      active = true;
      schedule();
    };

    const clear = () => {
      active = false;
      schedule();
    };

    root.addEventListener('pointermove', onPointerMove, { passive: true });
    root.addEventListener('pointerleave', clear, { passive: true });
    root.addEventListener('pointercancel', clear, { passive: true });
    window.addEventListener('blur', clear);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerleave', clear);
      root.removeEventListener('pointercancel', clear);
      window.removeEventListener('blur', clear);
    };
  }, [containerRef, enabled, radius]);
}
