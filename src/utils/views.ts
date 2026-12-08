import { Place, Review } from '../types';
import { getSimpleDishMacrosForPlace } from './directory';

export interface LiveViewsState {
  totalViews: number;
  activeViewers: number;
  placeViews: Record<string, number>;
  updatedAt: string;
}

export interface LiveSyncSummary {
  placesCount: number;
  pricedPlacesCount: number;
  commentsCount: number;
  totalViews: number;
  activeViewers: number;
  macroPlacesCount: number;
}

/**
 * Computes a deterministic baseline view count for a place based on its
 * community activity so live counters start grounded rather than at zero.
 */
export function getBasePlaceViews(
  place: Pick<Place, 'id' | 'pinNumber' | 'reviewsCount' | 'isPlaceholder'>
): number {
  if (place.isPlaceholder) return 0;
  const reviewsBase = Math.max(0, Number(place.reviewsCount || 0));
  const seeded = Math.round(140 + Math.min(4800, reviewsBase * 0.45) + (place.pinNumber || 1) * 17);
  return Math.max(120, seeded);
}

/**
 * Resolves the live view count for a specific place, preferring tracked server/client
 * hits when present or falling back to its grounded baseline.
 */
export function resolvePlaceViews(
  place: Pick<Place, 'id' | 'pinNumber' | 'reviewsCount' | 'isPlaceholder'>,
  placeViewsMap: Record<string, number>
): number {
  if (place.isPlaceholder) return 0;
  const tracked = placeViewsMap[place.id];
  if (typeof tracked === 'number' && Number.isFinite(tracked) && tracked > 0) {
    return tracked;
  }
  return getBasePlaceViews(place);
}

/**
 * Pure state transition for recording a real-time guide or place view hit.
 */
export function applyViewHit(
  state: LiveViewsState,
  placeId?: string,
  fallbackBaseViews: number = 140
): LiveViewsState {
  const cleanPlaceId =
    typeof placeId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(placeId.trim())
      ? placeId.trim()
      : undefined;

  const nextPlaceViews = { ...state.placeViews };
  if (cleanPlaceId) {
    const current = nextPlaceViews[cleanPlaceId];
    const base =
      typeof current === 'number' && Number.isFinite(current) && current > 0
        ? current
        : Math.max(1, fallbackBaseViews);
    nextPlaceViews[cleanPlaceId] = base + 1;
  }

  return {
    totalViews: Math.max(1, (state.totalViews || 0) + 1),
    activeViewers: Math.max(1, state.activeViewers || 1),
    placeViews: nextPlaceViews,
    updatedAt: new Date().toISOString()
  };
}

/**
 * Formats integer view counts into compact, legible tabular readouts.
 */
export function formatViewCount(count: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(count) ? count : 0));
  if (safe >= 10000) {
    return `${(safe / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  if (safe >= 1000) {
    return `${(safe / 1000).toFixed(1)}k`;
  }
  return String(safe);
}

/**
 * Produces a concise one-line macro summary for a place card without clutter.
 */
export function formatMacroInline(place: Place): string | null {
  const list = getSimpleDishMacrosForPlace(place);
  const first = list[0];
  if (!first || first.calories <= 0) return null;
  const p = Math.round(first.protein);
  const c = Math.round(first.carbs);
  const f = Math.round(first.fat);
  return `${Math.round(first.calories)} kcal · P ${p}g · C ${c}g · F ${f}g`;
}

/**
 * Computes real-time summary counts across all 5 live data streams:
 * places, prices, comments, views, and food macros.
 */
export function computeLiveSyncCounts(
  places: Place[],
  reviews: Review[],
  viewState: LiveViewsState
): LiveSyncSummary {
  const activePlaces = places.filter((p) => !p.isPlaceholder);
  const pricedPlacesCount = activePlaces.filter(
    (p) => Boolean(p.priceRange?.trim()) || p.priceLevel >= 1
  ).length;
  const macroPlacesCount = activePlaces.filter(
    (p) => getSimpleDishMacrosForPlace(p).length > 0
  ).length;
  const baseViewsSum = activePlaces.reduce(
    (sum, p) => sum + resolvePlaceViews(p, viewState.placeViews),
    0
  );

  return {
    placesCount: activePlaces.length,
    pricedPlacesCount,
    commentsCount: reviews.length,
    totalViews: Math.max(viewState.totalViews || 0, baseViewsSum),
    activeViewers: Math.max(1, viewState.activeViewers || 1),
    macroPlacesCount
  };
}
