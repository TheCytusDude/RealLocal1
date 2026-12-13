import { Place } from '../types';

export const STICKY_STACK_BASE_TOP_PX = 14;
export const STICKY_STACK_STEP_PX = 12;
export const STICKY_STACK_CARD_HEIGHT_PX = 330;
export const STICKY_STACK_MAX_CARDS = 4;

export interface StickyCardTransform {
  depth: number;
  scale: number;
  shadeOpacity: number;
}

export function getStickyCardTopPx(index: number): number {
  return STICKY_STACK_BASE_TOP_PX + Math.max(0, index) * STICKY_STACK_STEP_PX;
}

/**
 * Pure port of Lucian #223 scroll-depth math:
 * As cards j > i slide upward toward their sticky offsets, card i underneath
 * accumulates normalized overlap depth in [0, 1] per subsequent card,
 * scaling down by 0.06 per depth unit and darkening by 0.18 per depth unit.
 */
export function computeStickyCardTransforms(
  cardTopOffsetsPx: number[],
  reducedMotion = false
): StickyCardTransform[] {
  if (reducedMotion) {
    return cardTopOffsetsPx.map(() => ({
      depth: 0,
      scale: 1,
      shadeOpacity: 0
    }));
  }

  return cardTopOffsetsPx.map((_, i) => {
    let depth = 0;
    for (let j = i + 1; j < cardTopOffsetsPx.length; j++) {
      const stickTop = getStickyCardTopPx(j);
      const distanceRatio = (cardTopOffsetsPx[j] - stickTop) / STICKY_STACK_CARD_HEIGHT_PX;
      depth += Math.max(0, Math.min(1, 1 - distanceRatio));
    }

    const scale = Number((1 - depth * 0.06).toFixed(3));
    const shadeOpacity = Number((depth * 0.18).toFixed(3));

    return {
      depth,
      scale,
      shadeOpacity
    };
  });
}

/**
 * Picks up to 4 active (non-placeholder) top spots for the sticky stack,
 * prioritizing highest rating and review count without mutating input.
 */
export function selectStickyStackPlaces(
  places: Place[],
  limit = STICKY_STACK_MAX_CARDS
): Place[] {
  const active = places.filter((p) => !p.isPlaceholder && Boolean(p.name.trim()));
  return [...active]
    .sort((a, b) => {
      if (b.rating !== a.rating) return b.rating - a.rating;
      return b.reviewsCount - a.reviewsCount;
    })
    .slice(0, Math.max(0, limit));
}
