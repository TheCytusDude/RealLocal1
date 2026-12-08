import { Place, PriceLevel, Review, ScrapedReviewItem, Zone } from '../types';
import {
  ALL_ZONES,
  VALID_ZONE_VALUES,
  clampRating,
  clampToHoanKiemBounds,
  extractCleanFoodName,
  latLngToSvgCoords
} from './directory';
import { needsAutoCoordinateImage } from './coordinateImage';

export interface ScrapedGmapsPlace {
  id?: string | null;
  pinNumber?: number | null;
  ownedName?: string | null;
  featuredDish?: string | null;
  forceReplaceFromLink?: boolean;
  scrapedName: string;
  address: string;
  zone: Zone;
  lat: number;
  lng: number;
  rawLat?: number;
  rawLng?: number;
  wasClamped?: boolean;
  rating?: number | null;
  reviewCount?: number | null;
  googleReviewsText?: string | null;
  googleCategory?: string | null;
  openHours?: string | null;
  phone?: string | null;
  website?: string | null;
  priceRange?: string | null;
  priceLevel?: PriceLevel | null;
  imageUrl?: string | null;
  images?: string[];
  recentReviews?: ScrapedReviewItem[];
  googleMapsUrl?: string | null;
  scrapedAt?: string;
  scraperEngine?: string;
}

export function inferZoneFromAddress(
  address: string,
  lat: number,
  lng: number,
  fallbackZone: Zone = 'Old Quarter'
): Zone {
  const lower = (address || '').toLowerCase();
  const rules: Array<[string, Zone]> = [
    ['tạ hiện', 'Tạ Hiện'],
    ['ta hien', 'Tạ Hiện'],
    ['lương ngọc quyến', 'Tạ Hiện'],
    ['đồng xuân', 'Đồng Xuân'],
    ['dong xuan', 'Đồng Xuân'],
    ['hàng khoai', 'Đồng Xuân'],
    ['hàng lược', 'Phùng Hưng'],
    ['phùng hưng', 'Phùng Hưng'],
    ['hàng buồm', 'Hàng Buồm'],
    ['mã mây', 'Hàng Buồm'],
    ['chương dương', 'Chương Dương'],
    ['hàm tử quan', 'Chương Dương'],
    ['lý nam đế', 'Cửa Đông'],
    ['cửa đông', 'Cửa Đông'],
    ['nhà thờ', 'Nhà Thờ'],
    ['lý quốc sư', 'Nhà Thờ'],
    ['hàng trống', 'Nhà Thờ'],
    ['tràng tiền', 'Tràng Tiền'],
    ['lê thạch', 'French Quarter'],
    ['french quarter', 'French Quarter'],
    ['lý thường kiệt', 'Lý Thường Kiệt'],
    ['trần hưng đạo', 'Lý Thường Kiệt'],
    ['lê duẩn', 'Cửa Nam'],
    ['cửa nam', 'Cửa Nam'],
    ['hàng bông', 'Cửa Nam'],
    ['hồ hoàn kiếm', 'Lake Area'],
    ['đinh tiên hoàng', 'Lake Area']
  ];
  for (const [kw, zone] of rules) {
    if (lower.includes(kw)) return zone;
  }
  if (VALID_ZONE_VALUES.includes(fallbackZone)) {
    return fallbackZone;
  }
  if (lat <= 21.0245 && lng >= 105.8535) {
    return 'French Quarter';
  }
  return 'Old Quarter';
}

export function isGenericZoneDefaultCoords(lat: number, lng: number): boolean {
  return ALL_ZONES.some(
    (z) =>
      Math.abs(z.defaultCoords.lat - lat) < 0.00025 &&
      Math.abs(z.defaultCoords.lng - lng) < 0.00025
  );
}

export function isSafeHttpUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https?:\/\/[^\s]+$/i.test(trimmed);
}

function sanitizeImageList(rawImages: unknown, primaryImageUrl: string | null): string[] {
  const list: string[] = [];
  const seen = new Set<string>();
  const push = (candidate: unknown) => {
    if (!isSafeHttpUrl(candidate)) return;
    const clean = candidate.trim().slice(0, 1200);
    if (!seen.has(clean)) {
      seen.add(clean);
      list.push(clean);
    }
  };
  if (primaryImageUrl) push(primaryImageUrl);
  if (Array.isArray(rawImages)) {
    for (const item of rawImages) {
      if (list.length >= 8) break;
      push(item);
    }
  }
  return list;
}

function sanitizeRecentReviews(rawReviews: unknown): ScrapedReviewItem[] {
  if (!Array.isArray(rawReviews)) return [];
  const out: ScrapedReviewItem[] = [];
  for (const item of rawReviews) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const authorName = typeof obj.authorName === 'string' ? obj.authorName.trim().slice(0, 80) : '';
    const comment = typeof obj.comment === 'string' ? obj.comment.trim().slice(0, 1000) : '';
    if (!authorName || !comment) continue;
    const ratingVal = Number(obj.rating);
    const rating = Number.isFinite(ratingVal) && ratingVal > 0 ? clampRating(ratingVal) : 5;
    out.push({
      id: typeof obj.id === 'string' ? obj.id.trim().slice(0, 80) : undefined,
      authorName,
      authorMeta:
        typeof obj.authorMeta === 'string' && obj.authorMeta.trim()
          ? obj.authorMeta.trim().slice(0, 120)
          : undefined,
      role: obj.role === 'Visitor' ? 'Visitor' : 'Local resident',
      rating,
      relativeTime:
        typeof obj.relativeTime === 'string' && obj.relativeTime.trim()
          ? obj.relativeTime.trim().slice(0, 80)
          : 'Google Maps',
      comment
    });
    if (out.length >= 10) break;
  }
  return out;
}

export function sanitizeScrapedGmapsPayload(
  raw: Record<string, unknown>,
  fallbackZone: Zone = 'Old Quarter'
): ScrapedGmapsPlace | null {
  if (!raw || typeof raw !== 'object') return null;

  const latNum = Number(raw.lat);
  const lngNum = Number(raw.lng);
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
    return null;
  }

  const safeCoords = clampToHoanKiemBounds(latNum, lngNum);
  const address = typeof raw.address === 'string' ? raw.address.trim().slice(0, 200) : '';
  const scrapedName =
    typeof raw.scrapedName === 'string'
      ? raw.scrapedName.trim().slice(0, 120)
      : typeof raw.name === 'string'
      ? raw.name.trim().slice(0, 120)
      : '';

  const candidateZone =
    typeof raw.zone === 'string' && VALID_ZONE_VALUES.includes(raw.zone as Zone)
      ? (raw.zone as Zone)
      : fallbackZone;
  const zone = inferZoneFromAddress(address, safeCoords.lat, safeCoords.lng, candidateZone);

  const ratingRaw =
    typeof raw.rating === 'number' && Number.isFinite(raw.rating)
      ? clampRating(raw.rating)
      : null;
  const reviewCountRaw =
    typeof raw.reviewCount === 'number' && Number.isFinite(raw.reviewCount) && raw.reviewCount >= 0
      ? Math.round(raw.reviewCount)
      : null;

  const rawPrice = Number(raw.priceLevel);
  const priceLevel: PriceLevel | null =
    rawPrice === 1 || rawPrice === 2 || rawPrice === 3 ? rawPrice : null;

  const imageUrl = isSafeHttpUrl(raw.imageUrl) ? raw.imageUrl.trim().slice(0, 1200) : null;
  const images = sanitizeImageList(raw.images, imageUrl);
  const recentReviews = sanitizeRecentReviews(raw.recentReviews);

  return {
    id: typeof raw.id === 'string' ? raw.id : null,
    pinNumber: typeof raw.pinNumber === 'number' ? raw.pinNumber : null,
    ownedName: typeof raw.ownedName === 'string' ? raw.ownedName.slice(0, 120) : null,
    featuredDish:
      typeof raw.featuredDish === 'string' && raw.featuredDish.trim()
        ? raw.featuredDish.trim().slice(0, 160)
        : null,
    forceReplaceFromLink: Boolean(raw.forceReplaceFromLink),
    scrapedName,
    address,
    zone,
    lat: safeCoords.lat,
    lng: safeCoords.lng,
    rawLat: typeof raw.rawLat === 'number' ? raw.rawLat : latNum,
    rawLng: typeof raw.rawLng === 'number' ? raw.rawLng : lngNum,
    wasClamped: Boolean(raw.wasClamped) || safeCoords.lat !== latNum || safeCoords.lng !== lngNum,
    rating: ratingRaw,
    reviewCount: reviewCountRaw,
    googleReviewsText:
      typeof raw.googleReviewsText === 'string'
        ? raw.googleReviewsText.trim().slice(0, 80)
        : reviewCountRaw != null
        ? `${reviewCountRaw.toLocaleString('vi-VN')} bài viết`
        : null,
    googleCategory:
      typeof raw.googleCategory === 'string' ? raw.googleCategory.trim().slice(0, 100) : null,
    openHours: typeof raw.openHours === 'string' ? raw.openHours.trim().slice(0, 140) : null,
    phone: typeof raw.phone === 'string' ? raw.phone.trim().slice(0, 60) : null,
    website: typeof raw.website === 'string' ? raw.website.trim().slice(0, 160) : null,
    priceRange: typeof raw.priceRange === 'string' ? raw.priceRange.trim().slice(0, 80) : null,
    priceLevel,
    imageUrl,
    images,
    recentReviews,
    googleMapsUrl: isSafeHttpUrl(raw.googleMapsUrl)
      ? raw.googleMapsUrl.trim().slice(0, 600)
      : null,
    scrapedAt: typeof raw.scrapedAt === 'string' ? raw.scrapedAt : undefined,
    scraperEngine:
      typeof raw.scraperEngine === 'string' ? raw.scraperEngine : 'Scrapling/StealthySession'
  };
}

export function findScrapedMatchForPlace(
  place: Pick<Place, 'id' | 'name'>,
  scrapedRecords: ScrapedGmapsPlace[]
): ScrapedGmapsPlace | undefined {
  if (!scrapedRecords || scrapedRecords.length === 0) return undefined;
  const byId = scrapedRecords.find((r) => r.id && r.id === place.id);
  if (byId) return byId;

  const normName = place.name.trim().toLowerCase();
  if (!normName) return undefined;
  return scrapedRecords.find(
    (r) =>
      (r.ownedName && r.ownedName.trim().toLowerCase() === normName) ||
      r.scrapedName.trim().toLowerCase() === normName
  );
}

function mergeGalleryImages(primaryUrl: string, scrapedImages?: string[]): string[] | undefined {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (url?: string | null) => {
    if (!url || typeof url !== 'string') return;
    const trimmed = url.trim();
    if (!trimmed) return;
    const isAllowed =
      trimmed.startsWith('data:image/') || trimmed.startsWith('/') || isSafeHttpUrl(trimmed);
    if (!isAllowed) {
      return;
    }
    if (!seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
    }
  };
  add(primaryUrl);
  if (Array.isArray(scrapedImages)) {
    for (const img of scrapedImages) {
      if (out.length >= 8) break;
      add(img);
    }
  }
  return out.length > 0 ? out : undefined;
}

/**
 * Merges Scrapling-scraped Google Maps metadata into an owned `Place` record.
 * - When `scraped.forceReplaceFromLink` is true (e.g. a spot replaced from a Google Maps link),
 *   replaces stale name, dish, address, zone, coordinates, photos, and metadata cleanly.
 * - For existing owned spots, updates real-time ratings, review counts, opening hours, price ranges,
 *   gallery photos, and live Google Maps reviews while preserving custom user-uploaded photos & macros.
 */
export function mergeScrapedDataIntoPlace(
  place: Place,
  scraped: ScrapedGmapsPlace | undefined,
  defaultFallbackUrl?: string
): Place {
  if (!scraped || place.isPlaceholder) return place;

  const isCustomDataUpload =
    typeof place.imageUrl === 'string' && place.imageUrl.startsWith('data:image/');
  const scrapedRecentReviews = sanitizeRecentReviews(scraped.recentReviews);

  if (scraped.forceReplaceFromLink) {
    const nextName = (scraped.ownedName || scraped.scrapedName || place.name).trim();
    const nextDish = (
      scraped.featuredDish ||
      scraped.googleCategory ||
      place.featuredDish
    ).trim();
    const cleanDish = extractCleanFoodName(nextDish) || nextDish;
    const nextAddress = (scraped.address || place.address).trim();
    const nextZone = scraped.zone || place.zone;
    const nextGeo = clampToHoanKiemBounds(scraped.lat, scraped.lng);
    const nextSvg = latLngToSvgCoords(nextGeo.lat, nextGeo.lng);

    const nextImageUrl = isCustomDataUpload
      ? place.imageUrl
      : scraped.imageUrl && isSafeHttpUrl(scraped.imageUrl)
      ? scraped.imageUrl
      : place.imageUrl;
    const nextImages = mergeGalleryImages(nextImageUrl, scraped.images);

    const nextRating =
      typeof scraped.rating === 'number' && scraped.rating > 0 ? scraped.rating : place.rating;
    const nextReviewCount =
      typeof scraped.reviewCount === 'number' && scraped.reviewCount > 0
        ? scraped.reviewCount
        : place.reviewCount;
    const nextGoogleReviewsText =
      scraped.googleReviewsText || `${nextReviewCount.toLocaleString('vi-VN')} bài viết`;

    const staleQuote =
      !place.topQuote ||
      place.topQuote.toLowerCase().includes('bún riêu') ||
      place.topQuote.toLowerCase().includes('ngô quyền') ||
      place.topQuote.startsWith('Verified ');
    const leadReview = scrapedRecentReviews[0];
    const nextTopQuote = staleQuote
      ? leadReview
        ? `${leadReview.comment.slice(0, 220)}`
        : `Google Maps (${nextRating.toFixed(1)}/5.0 • ${nextGoogleReviewsText}): ${cleanDish} tại ${nextAddress}.`
      : place.topQuote;

    const existingDishes = place.dishes || place.filters?.dishes || [];
    const hasOldDishOnly = existingDishes.some((d) => d.toLowerCase().includes('bún riêu'));
    const nextDishes = hasOldDishOnly || existingDishes.length === 0 ? [cleanDish] : existingDishes;

    const nextSimpleMacros =
      place.simpleMacros?.dishName &&
      place.simpleMacros.dishName.toLowerCase().includes('bún riêu')
        ? undefined
        : place.simpleMacros;

    const nextFilters = place.filters
      ? {
          ...place.filters,
          dishes: nextDishes
        }
      : undefined;

    return {
      ...place,
      name: nextName,
      featuredDish: cleanDish,
      vietnameseDish: cleanDish,
      dishes: nextDishes,
      filters: nextFilters,
      simpleMacros: nextSimpleMacros,
      address: nextAddress,
      zone: nextZone,
      geoCoordinates: nextGeo,
      coordinates: nextSvg,
      avgRating: nextRating,
      rating: nextRating,
      reviewCount: nextReviewCount,
      reviewsCount: nextReviewCount,
      imageUrl: nextImageUrl,
      images: nextImages,
      imagePrompt: `${nextName} - ${cleanDish}`,
      topQuote: nextTopQuote,
      openHours: scraped.openHours || place.openHours || undefined,
      phone: scraped.phone || undefined,
      website: scraped.website || undefined,
      googleCategory: scraped.googleCategory || place.googleCategory || undefined,
      priceRange: scraped.priceRange || place.priceRange || undefined,
      priceLevel: scraped.priceLevel ?? place.priceLevel,
      googleReviewsText: nextGoogleReviewsText,
      recentReviews: scrapedRecentReviews.length > 0 ? scrapedRecentReviews : place.recentReviews,
      embedMapUrl: undefined,
      googleMapsUrl: scraped.googleMapsUrl || place.googleMapsUrl
    };
  }

  const shouldUpgradeCoords = isGenericZoneDefaultCoords(
    place.geoCoordinates.lat,
    place.geoCoordinates.lng
  );
  const nextGeo = shouldUpgradeCoords
    ? clampToHoanKiemBounds(scraped.lat, scraped.lng)
    : place.geoCoordinates;
  const nextSvg = shouldUpgradeCoords
    ? latLngToSvgCoords(nextGeo.lat, nextGeo.lng)
    : place.coordinates;

  const isFallbackImg = needsAutoCoordinateImage(place.imageUrl, defaultFallbackUrl);
  const nextImageUrl =
    isFallbackImg && scraped.imageUrl && isSafeHttpUrl(scraped.imageUrl)
      ? scraped.imageUrl
      : place.imageUrl;
  const nextImages = mergeGalleryImages(nextImageUrl, scraped.images);

  const hasBaselineReviewsOnly = place.reviewCount <= 1;
  const hasFresherGoogleCount =
    typeof scraped.reviewCount === 'number' &&
    scraped.reviewCount > 0 &&
    (hasBaselineReviewsOnly || scraped.reviewCount >= place.reviewCount);

  const nextRating =
    hasFresherGoogleCount && typeof scraped.rating === 'number' && scraped.rating > 0
      ? scraped.rating
      : place.rating;
  const nextReviewCount =
    hasFresherGoogleCount && typeof scraped.reviewCount === 'number'
      ? scraped.reviewCount
      : place.reviewCount;

  const nextGoogleReviewsText =
    hasFresherGoogleCount && scraped.googleReviewsText
      ? scraped.googleReviewsText
      : place.googleReviewsText ||
        (scraped.googleReviewsText && (hasBaselineReviewsOnly || scraped.reviewCount === place.reviewCount)
          ? scraped.googleReviewsText
          : undefined);

  const nextAddress =
    scraped.address &&
    scraped.address.length > place.address.length &&
    (!place.address.includes(',') || !place.address.includes('Hà Nội'))
      ? scraped.address
      : place.address;

  return {
    ...place,
    address: nextAddress,
    geoCoordinates: nextGeo,
    coordinates: nextSvg,
    avgRating: nextRating,
    rating: nextRating,
    reviewCount: nextReviewCount,
    reviewsCount: nextReviewCount,
    imageUrl: nextImageUrl,
    images: nextImages,
    openHours: scraped.openHours || place.openHours || undefined,
    phone: scraped.phone || place.phone || undefined,
    website: scraped.website || place.website || undefined,
    googleCategory: scraped.googleCategory || place.googleCategory || undefined,
    priceRange: scraped.priceRange || place.priceRange || undefined,
    priceLevel: scraped.priceLevel ?? place.priceLevel,
    googleReviewsText: nextGoogleReviewsText,
    recentReviews: scrapedRecentReviews.length > 0 ? scrapedRecentReviews : place.recentReviews,
    googleMapsUrl: scraped.googleMapsUrl || place.googleMapsUrl
  };
}

function estimateRelativeTimeOrderScore(relativeTime: string): number {
  const lower = (relativeTime || '').toLowerCase();
  const numMatch = lower.match(/\d+/);
  const n = numMatch ? Number(numMatch[0]) : 1;
  if (lower.includes('giờ') || lower.includes('hour') || lower.includes('phút') || lower.includes('min') || lower.includes('just now')) {
    return n;
  }
  if (lower.includes('ngày') || lower.includes('day')) {
    return 100 + n * 10;
  }
  if (lower.includes('tuần') || lower.includes('week')) {
    return 1000 + n * 50;
  }
  if (lower.includes('tháng') || lower.includes('month')) {
    return 10000 + n * 200;
  }
  if (lower.includes('năm') || lower.includes('year')) {
    return 100000 + n * 1000;
  }
  return 50000;
}

/**
 * Converts live Scrapling-scraped Google Maps reviews attached to places into `Review` ledger entries,
 * sorted freshest-first (days -> weeks -> months -> years) so community reviews stay up to now.
 */
export function buildLiveScrapedReviews(places: Place[]): Review[] {
  const items: Array<{ review: Review; freshnessScore: number; placeOrder: number }> = [];

  places.forEach((place, placeIdx) => {
    if (place.isPlaceholder || !place.recentReviews || place.recentReviews.length === 0) return;
    place.recentReviews.forEach((rev, revIdx) => {
      items.push({
        review: {
          id: `gmaps-${place.id}-${revIdx}`,
          placeId: place.id,
          placeName: place.name,
          authorName: rev.authorName,
          author: rev.authorName,
          isAnonymous: false,
          role: rev.role,
          rating: clampRating(rev.rating),
          comment: rev.comment,
          time: `Google Maps • ${rev.relativeTime}`,
          isCurrentUser: false
        },
        freshnessScore: estimateRelativeTimeOrderScore(rev.relativeTime) + (place.id === 'place-20' ? -50 : 0),
        placeOrder: placeIdx * 10 + revIdx
      });
    });
  });

  items.sort((a, b) => a.freshnessScore - b.freshnessScore || a.placeOrder - b.placeOrder);
  return items.map((x) => x.review);
}

export type ReviewSortOrder = 'recent' | 'worst-to-best' | 'best-to-worst';
export type ReviewRatingFilter = 'all' | 'low' | 'mid' | 'high';

export function matchesReviewRatingTier(rating: number, tier: ReviewRatingFilter): boolean {
  const r = clampRating(rating);
  switch (tier) {
    case 'low':
      return r <= 2.5;
    case 'mid':
      return r > 2.5 && r < 4.0;
    case 'high':
      return r >= 4.0;
    case 'all':
    default:
      return true;
  }
}

export function sortAndFilterReviews(
  reviews: Review[],
  options: {
    sortBy?: ReviewSortOrder;
    ratingFilter?: ReviewRatingFilter;
  } = {}
): Review[] {
  const sortBy = options.sortBy ?? 'recent';
  const ratingFilter = options.ratingFilter ?? 'all';
  const filtered =
    ratingFilter === 'all'
      ? [...reviews]
      : reviews.filter((r) => matchesReviewRatingTier(r.rating, ratingFilter));

  if (sortBy === 'worst-to-best') {
    return filtered.sort((a, b) => clampRating(a.rating) - clampRating(b.rating));
  }
  if (sortBy === 'best-to-worst') {
    return filtered.sort((a, b) => clampRating(b.rating) - clampRating(a.rating));
  }
  return filtered;
}

export function computeReviewTierCounts(reviews: Review[]): {
  all: number;
  low: number;
  mid: number;
  high: number;
} {
  let low = 0;
  let mid = 0;
  let high = 0;
  for (const rev of reviews) {
    const r = clampRating(rev.rating);
    if (r <= 2.5) low += 1;
    else if (r < 4.0) mid += 1;
    else high += 1;
  }
  return { all: reviews.length, low, mid, high };
}

