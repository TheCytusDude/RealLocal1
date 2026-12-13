import { Language, Place, Review } from '../types';
import { extractCleanFoodName, formatRating } from './directory';
import { classifyReviewLanguage } from './scraplingGmaps';

export interface SpotlightDispatchItem {
  place: Place;
  zoneTag: string;
  title: string;
  authorMeta: string;
  authorInitial: string;
  imageUrl?: string;
}

/**
 * Motion timing from Lucian UX/UI Prompt #439, with reduced-motion shortening.
 */
export function getSkeletonLoadDelayMs(reducedMotion: boolean): number {
  return reducedMotion ? 500 : 1500;
}

/**
 * Advances cyclically through spotlight cards so refreshing always loads a new spot when possible.
 */
export function pickNextSpotlightIndex(currentIndex: number, total: number): number {
  if (total <= 1) return 0;
  const safeCurrent = ((currentIndex % total) + total) % total;
  return (safeCurrent + 1) % total;
}

/**
 * Builds real spot dispatch items for the #439 card from live Hoàn Kiếm places & reviews.
 */
export function buildSpotlightDispatches(
  places: Place[],
  reviews: Review[],
  lang: Language,
  fallbackAuthor: string
): SpotlightDispatchItem[] {
  const activePlaces = places.filter(
    (p) => !p.isPlaceholder && p.name.trim().length > 0
  );

  return activePlaces.map((place) => {
    const placeReviews = reviews.filter((r) => r.placeId === place.id);
    const langMatch =
      placeReviews.find((r) => classifyReviewLanguage(r.comment) === lang) ||
      placeReviews[0];

    const author =
      (langMatch?.authorName || langMatch?.author || '').trim() || fallbackAuthor;
    const score = formatRating(langMatch?.rating ?? place.rating);
    const dish = extractCleanFoodName(place.featuredDish || place.vietnameseDish);
    const title = dish ? `${place.name} · ${dish}` : place.name;

    return {
      place,
      zoneTag: place.zone,
      title,
      authorMeta: `${author} · ${score} ★`,
      authorInitial: author.charAt(0).toUpperCase() || 'R',
      imageUrl: place.imageUrl?.trim() || undefined
    };
  });
}
