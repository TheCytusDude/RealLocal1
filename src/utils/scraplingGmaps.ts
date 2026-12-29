import type { MealType, Place, PriceLevel, Review, ScrapedReviewItem, SimpleFoodMacros, Zone } from '../types.ts';
import {
  ALL_ZONES,
  VALID_ZONE_VALUES,
  clampRating,
  clampToHoanKiemBounds,
  extractCleanFoodName,
  isRetiredPlace,
  latLngToSvgCoords
} from './directory.ts';
import { needsAutoCoordinateImage } from './coordinateImage.ts';

export interface ScrapedGmapsPlace {
  id?: string | null;
  pinNumber?: number | null;
  ownedName?: string | null;
  featuredDish?: string | null;
  forceReplaceFromLink?: boolean;
  preferLocalImage?: boolean;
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
  cuisines?: string[];
  mealTypes?: MealType[];
  dietary?: string[];
  dishes?: string[];
  badges?: string[];
  description?: string;
  descriptionVn?: string;
  history?: string;
  historyVn?: string;
  whyFamous?: string;
  whyFamousVn?: string;
  famousSince?: string;
  famousSinceVn?: string;
  whatMakesItSpecial?: string;
  whatMakesItSpecialVn?: string;
  simpleMacros?: SimpleFoodMacros;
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
    ['hàng cót', 'Phùng Hưng'],
    ['hàng buồm', 'Hàng Buồm'],
    ['mã mây', 'Hàng Buồm'],
    ['chương dương', 'Chương Dương'],
    ['hàm tử quan', 'Chương Dương'],
    ['lý nam đế', 'Cửa Đông'],
    ['cửa đông', 'Cửa Đông'],
    ['nhà thờ', 'Nhà Thờ'],
    ['lý quốc sư', 'Nhà Thờ'],
    ['ấu triệu', 'Nhà Thờ'],
    ['au trieu', 'Nhà Thờ'],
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

export function isAllowedImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return isSafeHttpUrl(trimmed) || /^\/[a-zA-Z0-9._\-\/]+$/.test(trimmed);
}

export function sanitizeImageList(rawImages: unknown, primaryImageUrl: string | null): string[] {
  const list: string[] = [];
  const seen = new Set<string>();
  const push = (candidate: unknown) => {
    if (!isAllowedImageUrl(candidate)) return;
    const clean = candidate.trim();
    if (clean.length > 1200) return;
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

export function sanitizeRecentReviews(rawReviews: unknown): ScrapedReviewItem[] {
  if (!Array.isArray(rawReviews)) return [];
  const out: ScrapedReviewItem[] = [];
  for (const item of rawReviews) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const authorName = typeof obj.authorName === 'string' ? obj.authorName.trim().slice(0, 80) : '';
    const comment = typeof obj.comment === 'string' ? obj.comment.trim().slice(0, 1600) : '';
    if (!authorName || !comment || /https?:\/\/|youtu\.be|youtube\.com/i.test(comment)) continue;
    const ratingVal = Number(obj.rating);
    const rating = Number.isFinite(ratingVal) && ratingVal > 0 ? clampRating(ratingVal) : 5;
    const cleanReview: ScrapedReviewItem = {
      authorName,
      role: obj.role === 'Visitor' ? 'Visitor' : 'Local resident',
      rating,
      relativeTime:
        typeof obj.relativeTime === 'string' && obj.relativeTime.trim()
          ? obj.relativeTime.trim().slice(0, 80)
          : 'Google Maps',
      comment
    };
    if (typeof obj.id === 'string' && obj.id.trim()) {
      cleanReview.id = obj.id.trim().slice(0, 80);
    }
    if (typeof obj.authorMeta === 'string' && obj.authorMeta.trim()) {
      cleanReview.authorMeta = obj.authorMeta.trim().slice(0, 120);
    }
    out.push(cleanReview);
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

  const imageUrl = isAllowedImageUrl(raw.imageUrl) ? raw.imageUrl.trim().slice(0, 1200) : null;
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
    preferLocalImage: Boolean(raw.preferLocalImage),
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
    cuisines: Array.isArray(raw.cuisines)
      ? raw.cuisines.filter((x): x is string => typeof x === 'string')
      : undefined,
    mealTypes: Array.isArray(raw.mealTypes)
      ? raw.mealTypes.filter((x): x is MealType => x === 'Breakfast' || x === 'Lunch' || x === 'Dinner')
      : undefined,
    dietary: Array.isArray(raw.dietary)
      ? raw.dietary.filter((x): x is string => typeof x === 'string')
      : undefined,
    dishes: Array.isArray(raw.dishes)
      ? raw.dishes.filter((x): x is string => typeof x === 'string')
      : undefined,
    badges: Array.isArray(raw.badges)
      ? raw.badges.filter((x): x is string => typeof x === 'string')
      : undefined,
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

export function mergeScrapedDataIntoPlace(
  place: Place,
  scraped: ScrapedGmapsPlace | undefined,
  defaultFallbackUrl?: string
): Place {
  if (!scraped || (place.isPlaceholder && !scraped.forceReplaceFromLink)) return place;

  const isCustomDataUpload =
    typeof place.imageUrl === 'string' && place.imageUrl.startsWith('data:image/');
  const scrapedRecentReviews = sanitizeRecentReviews(scraped.recentReviews);

  if (scraped.forceReplaceFromLink) {
    const nextName = (scraped.ownedName || scraped.scrapedName || place.name).trim();
    const isRenamedSpot =
      place.isPlaceholder ||
      !place.name.trim() ||
      place.name.trim().toLowerCase() !== nextName.toLowerCase();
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
      : scraped.imageUrl && isAllowedImageUrl(scraped.imageUrl)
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
      isRenamedSpot ||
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
    const nextDishes =
      scraped.dishes && scraped.dishes.length > 0
        ? scraped.dishes
        : isRenamedSpot || hasOldDishOnly || existingDishes.length === 0
        ? [cleanDish]
        : existingDishes;

    const nextMeals =
      scraped.mealTypes && scraped.mealTypes.length > 0
        ? scraped.mealTypes
        : place.meals.length > 0
        ? place.meals
        : (['Lunch', 'Dinner'] as MealType[]);
    const nextCuisines =
      scraped.cuisines && scraped.cuisines.length > 0
        ? scraped.cuisines
        : place.cuisines.length > 0
        ? place.cuisines
        : ['Vietnamese', 'Street Food'];
    const nextDietary =
      scraped.dietary && scraped.dietary.length > 0 ? scraped.dietary : place.dietary;
    const nextBadges =
      scraped.badges && scraped.badges.length > 0 ? scraped.badges : place.badges;

    const nextSimpleMacros = scraped.simpleMacros
      ? scraped.simpleMacros
      : isRenamedSpot ||
        (place.simpleMacros?.dishName &&
          place.simpleMacros.dishName.toLowerCase().includes('bún riêu'))
      ? undefined
      : place.simpleMacros;

    const nextFilters = place.filters
      ? {
          ...place.filters,
          mealTypes: nextMeals,
          cuisines: nextCuisines,
          dietary: nextDietary,
          dishes: nextDishes,
          badges: nextBadges
        }
      : undefined;

    return {
      ...place,
      isPlaceholder: false,
      name: nextName,
      featuredDish: cleanDish,
      vietnameseDish: cleanDish,
      meals: nextMeals,
      cuisines: nextCuisines,
      dietary: nextDietary,
      dishes: nextDishes,
      badges: nextBadges,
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

  const shouldUpgradeCoords =
    isGenericZoneDefaultCoords(
      place.geoCoordinates.lat,
      place.geoCoordinates.lng
    ) || Boolean(scraped.googleMapsUrl?.includes('!1s0x'));
  const nextGeo = shouldUpgradeCoords
    ? clampToHoanKiemBounds(scraped.lat, scraped.lng)
    : place.geoCoordinates;
  const nextSvg = shouldUpgradeCoords
    ? latLngToSvgCoords(nextGeo.lat, nextGeo.lng)
    : place.coordinates;

  const isFallbackImg = needsAutoCoordinateImage(place.imageUrl, defaultFallbackUrl);
  const nextImageUrl =
    !isCustomDataUpload &&
    scraped.imageUrl &&
    isAllowedImageUrl(scraped.imageUrl) &&
    (isFallbackImg ||
      scraped.preferLocalImage ||
      scraped.imageUrl.startsWith('https://lh3.googleusercontent.com/'))
      ? scraped.imageUrl
      : place.imageUrl;
  const nextImages = mergeGalleryImages(nextImageUrl, scraped.images);

  const hasBaselineReviewsOnly = place.reviewCount <= 1;
  const hasFresherGoogleCount =
    typeof scraped.reviewCount === 'number' &&
    scraped.reviewCount > 0 &&
    (hasBaselineReviewsOnly ||
      scraped.reviewCount >= place.reviewCount ||
      scraped.scraperEngine === 'Playwright/GoogleMapsLive');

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

  const nextDishes =
    scraped.dishes && scraped.dishes.length > 0 ? scraped.dishes : place.dishes;
  const nextFeaturedDish =
    scraped.preferLocalImage && scraped.featuredDish
      ? extractCleanFoodName(scraped.featuredDish) || scraped.featuredDish
      : place.featuredDish;

  return {
    ...place,
    featuredDish: nextFeaturedDish,
    vietnameseDish: nextFeaturedDish,
    dishes: nextDishes,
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
    simpleMacros: scraped.simpleMacros ?? place.simpleMacros,
    description: scraped.description ?? place.description,
    descriptionVn: scraped.descriptionVn ?? place.descriptionVn,
    history: scraped.history ?? place.history,
    historyVn: scraped.historyVn ?? place.historyVn,
    whyFamous: scraped.whyFamous ?? place.whyFamous,
    whyFamousVn: scraped.whyFamousVn ?? place.whyFamousVn,
    famousSince: scraped.famousSince ?? place.famousSince,
    famousSinceVn: scraped.famousSinceVn ?? place.famousSinceVn,
    whatMakesItSpecial: scraped.whatMakesItSpecial ?? place.whatMakesItSpecial,
    whatMakesItSpecialVn: scraped.whatMakesItSpecialVn ?? place.whatMakesItSpecialVn,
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
    const placeName = place.name?.trim();
    if (
      place.isPlaceholder ||
      isRetiredPlace(place) ||
      !placeName ||
      !place.recentReviews ||
      place.recentReviews.length === 0
    ) {
      return;
    }

    place.recentReviews.forEach((rev, revIdx) => {
      const authorName = rev.authorName?.trim();
      const comment = rev.comment?.trim();
      if (!authorName || !comment || /https?:\/\/|youtu\.be|youtube\.com/i.test(comment)) {
        return;
      }

      items.push({
        review: {
          id: `gmaps-${place.id}-${revIdx}`,
          placeId: place.id,
          placeName,
          authorName,
          author: authorName,
          isAnonymous: false,
          role: rev.role,
          source: 'google-maps',
          rating: clampRating(rev.rating),
          comment,
          time: `Google Maps • ${rev.relativeTime || 'Verified'}`,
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
export type ReviewLanguageFilter = 'all' | 'vn' | 'en';
export type ReviewSourceFilter = 'all' | 'web-user' | 'google-maps';

export function isWebUserReview(review: Pick<Review, 'id' | 'source' | 'uid'>): boolean {
  if (review.source === 'web-user') return true;
  if (review.source === 'google-maps') return false;
  return Boolean(review.uid) && !review.id.startsWith('gmaps-');
}

export function prioritizeWebUserReviews(reviews: Review[]): Review[] {
  const webUsers: Review[] = [];
  const placeReviews: Review[] = [];
  for (const rev of reviews) {
    if (isWebUserReview(rev)) webUsers.push(rev);
    else placeReviews.push(rev);
  }
  return [...webUsers, ...placeReviews];
}

const VN_PROPER_NOUNS_IN_ENGLISH =
  /\b(hoàn kiếm|hà nội|phố cổ|hồ gươm|café giảng|giảng|phở bò|phở|bát đàn|bún chả|đắc kim|hàng mành|bánh mì|hàng cá|long vi dung|nộm bò khô|hàng bạc|chả cá|lý thường kiệt|chân cầm|tố tịch|tạ hiện|thuốc bắc|hàng gai|tôn thất thiệp|lý nam đế|quế hoa|ngô gạch|hàng lược|hàng điếu|hàng giầy|lê duẩn|hàng bông|lý quốc sư|lê thạch|hàng dầu|đinh liệt|gia ngư|phạm bằng|yến phương|thắng béo|lê thịnh|hà trang|nem nướng|bánh gối|bánh trôi tàu|xôi chè|ốc nóng)\b/gi;

const VN_INDICATOR_WORDS =
  /\b(mình|bạn|quán|ngon|ăn|uống|giá|nước|thịt|không|được|rất|hơi|nhưng|nên|với|của|cho|đây|lắm|thấy|nhân viên|khách|người|chỗ|ngồi|món|đồ|sẽ|trải nghiệm|tạm|dở|tệ|nguội|mặn|nhạt|chật|đông|nóng|béo|ngậy|giòn|thơm|sạch|vừa|đậm|bát|suất|đĩa|cốc|ly|nhà|hôm|này|khi|cũng|quá|nhiều|ít|mọi người|lâu|nhanh|chậm|thái độ|phục vụ|đắt|rẻ|ổn|xuất sắc|tuyệt vời|thất vọng|hài lòng|thật|luôn|nhé|nha|ạ)\b/gi;

const EN_INDICATOR_WORDS =
  /\b(the|and|was|were|with|very|good|great|best|nice|place|food|coffee|staff|service|price|worth|wait|waited|order|ordered|try|tried|clean|small|busy|recommend|delicious|tasty|bad|slow|rude|overpriced|disappointing|table|street|noodles|soup|broth|crispy|fresh|menu|tea|egg|duck|pork|beef|salad|restaurant|friendly|atmosphere|portion|flavor|flavour|average|ok|okay|nothing|special|tourists|locals|noisy|crowded|amazing|terrible|horrible)\b/gi;

/**
 * Classifies a review into Vietnamese (`vn`) vs English & other international languages (`en`).
 * Strips known Hanoi dish/street loanwords before checking Vietnamese diacritics so English reviews
 * mentioning "Hoàn Kiếm" or "Phở" stay in `en`.
 */
export function classifyReviewLanguage(comment: string): 'vn' | 'en' {
  const text = (comment || '').trim();
  if (!text) return 'en';

  const strippedLoanwords = text.replace(VN_PROPER_NOUNS_IN_ENGLISH, ' ');
  const vnWordMatches = strippedLoanwords.match(VN_INDICATOR_WORDS)?.length ?? 0;
  const enWordMatches = strippedLoanwords.match(EN_INDICATOR_WORDS)?.length ?? 0;
  const vnSpecificChars =
    strippedLoanwords.match(/[ăâđêôơưàảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/gi)
      ?.length ?? 0;

  if (vnSpecificChars >= 2 && vnWordMatches >= 1) {
    return vnWordMatches * 2 + vnSpecificChars >= enWordMatches * 2 ? 'vn' : 'en';
  }
  if (vnSpecificChars >= 3 && enWordMatches === 0) {
    return 'vn';
  }
  if (vnWordMatches >= 2 && enWordMatches === 0) {
    return 'vn';
  }
  return 'en';
}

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
    languageFilter?: ReviewLanguageFilter;
  } = {}
): Review[] {
  const sortBy = options.sortBy ?? 'recent';
  const ratingFilter = options.ratingFilter ?? 'all';
  const languageFilter = options.languageFilter ?? 'all';

  let filtered =
    languageFilter === 'all'
      ? [...reviews]
      : reviews.filter((r) => classifyReviewLanguage(r.comment) === languageFilter);

  if (ratingFilter !== 'all') {
    filtered = filtered.filter((r) => matchesReviewRatingTier(r.rating, ratingFilter));
  }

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

export function computeReviewLanguageCounts(reviews: Review[]): {
  all: number;
  vn: number;
  en: number;
} {
  let vn = 0;
  let en = 0;
  for (const rev of reviews) {
    if (classifyReviewLanguage(rev.comment) === 'vn') vn += 1;
    else en += 1;
  }
  return { all: reviews.length, vn, en };
}

export function buildReviewsTabHref(params: {
  languageFilter?: ReviewLanguageFilter;
  source?: ReviewSourceFilter;
  placeId?: string;
  reviewId?: string;
}): string {
  const search = new URLSearchParams();
  search.set('reviewsTab', '1');
  if (params.source && params.source !== 'all') {
    search.set('source', params.source);
  }
  if (params.languageFilter && params.languageFilter !== 'all') {
    search.set('reviewLang', params.languageFilter);
  }
  if (params.placeId) {
    search.set('placeId', params.placeId);
  }
  if (params.reviewId) {
    search.set('reviewId', params.reviewId);
  }
  return `?${search.toString()}`;
}


