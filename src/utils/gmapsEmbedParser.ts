import type { MealType, PriceLevel, ScrapedReviewItem, Zone } from '../types.ts';
import { clampRating, clampToHoanKiemBounds, extractCleanFoodName } from './directory.ts';
import { inferZoneFromAddress } from './scraplingGmaps.ts';

export interface ParsedEmbedPlace {
  scrapedName: string;
  featuredDish: string;
  address: string;
  zone: Zone;
  lat: number;
  lng: number;
  rawLat: number;
  rawLng: number;
  wasClamped: boolean;
  rating: number | null;
  reviewCount: number | null;
  googleReviewsText: string | null;
  googleCategory: string | null;
  openHours: string | null;
  phone: string | null;
  website: string | null;
  priceRange: string | null;
  priceLevel: PriceLevel;
  cuisines: string[];
  mealTypes: MealType[];
  dishes: string[];
  googlePlaceId: string | null;
  cid: string | null;
  decimalCid: string | null;
  googleMapsUrl: string | null;
  recentReviews: ScrapedReviewItem[];
  images: string[];
  scraperEngine: string;
}

export function extractHexCidFromMapsUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const match = rawUrl.match(/!1s(0x[0-9a-f]+:0x[0-9a-f]+)/i);
  return match ? match[1] : null;
}

export function hexCidToDecimalString(cid?: string | null): string | null {
  if (!cid) return null;
  const parts = cid.trim().split(':');
  const hexPart = parts[1] || parts[0];
  if (!/^0x[0-9a-f]+$/i.test(hexPart)) return null;
  try {
    return BigInt(hexPart).toString();
  } catch {
    return null;
  }
}

export function extractPlaceQueryFromMapsUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const placeMatch = rawUrl.match(/\/maps\/place\/([^/@?]+)/i);
  if (placeMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
      if (decoded && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(decoded)) {
        return decoded.slice(0, 140);
      }
    } catch {
      // ignore
    }
  }
  try {
    const parsed = new URL(rawUrl.trim());
    const q = parsed.searchParams.get('q') || parsed.searchParams.get('query');
    if (q && q.trim() && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(q.trim())) {
      return q.trim().slice(0, 140);
    }
  } catch {
    // ignore
  }
  return null;
}

export function cleanStreetAddress(raw?: string | null): string {
  if (!raw) return '';
  return raw
    .replace(/[\ue000-\uf8ff]+/g, ' ')
    .replace(/^Địa chỉ:\s*/i, '')
    .replace(/^Address:\s*/i, '')
    .replace(/,\s*Việt Nam$/i, '')
    .replace(/,\s*Vietnam$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, 200);
}

export function parseReviewCountText(raw?: string | null): number | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  const num = Number(digits);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function extractWebsiteFromEmbedEntry(entry11: unknown): string | null {
  if (!Array.isArray(entry11)) return null;
  const rawRedirect = typeof entry11[0] === 'string' ? entry11[0] : '';
  const displayDomain = typeof entry11[1] === 'string' ? entry11[1].trim() : '';

  if (rawRedirect) {
    try {
      const queryPart = rawRedirect.includes('?') ? rawRedirect.split('?')[1] : '';
      const params = new URLSearchParams(queryPart);
      const qUrl = params.get('q');
      if (qUrl && /^https?:\/\//i.test(qUrl)) {
        const parsed = new URL(qUrl);
        const host = parsed.hostname.replace(/^www\./i, '');
        const cleanPath = parsed.pathname.replace(/\/+$/, '');
        if (cleanPath && cleanPath !== '/' && host.includes('facebook.com')) {
          return `${host}${cleanPath}`.slice(0, 160);
        }
        return host.slice(0, 160);
      }
    } catch {
      // fall back to display domain
    }
  }

  return displayDomain ? displayDomain.slice(0, 160) : null;
}

export function formatHoursFromEmbedSchedule(entry35: unknown): string | null {
  if (!Array.isArray(entry35) || !Array.isArray(entry35[0])) return null;
  const days = entry35[0] as unknown[];
  const slots: Array<{ day: string; range: string }> = [];

  for (const row of days) {
    if (!Array.isArray(row)) continue;
    const dayName = typeof row[0] === 'string' ? row[0].trim() : '';
    const intervals = Array.isArray(row[3]) ? (row[3] as unknown[]) : [];
    const ranges = intervals
      .map((iv) => (Array.isArray(iv) && typeof iv[0] === 'string' ? iv[0].trim() : ''))
      .filter(Boolean);
    if (dayName && ranges.length > 0) {
      slots.push({ day: dayName, range: ranges.join(', ') });
    }
  }

  if (slots.length === 0) return null;
  const uniqueRanges = Array.from(new Set(slots.map((s) => s.range)));
  if (uniqueRanges.length === 1) {
    return uniqueRanges[0].slice(0, 140);
  }

  const dayShort = (name: string): string => {
    const low = name.toLowerCase();
    if (low.includes('hai') || low.includes('mon')) return 'T2';
    if (low.includes('ba') || low.includes('tue')) return 'T3';
    if (low.includes('tư') || low.includes('wed')) return 'T4';
    if (low.includes('năm') || low.includes('thu')) return 'T5';
    if (low.includes('sáu') || low.includes('fri')) return 'T6';
    if (low.includes('bảy') || low.includes('sat')) return 'T7';
    if (low.includes('nhật') || low.includes('sun')) return 'CN';
    return name.slice(0, 3);
  };

  return slots
    .slice(0, 4)
    .map((s) => `${dayShort(s.day)}: ${s.range}`)
    .join(' · ')
    .slice(0, 140);
}

export function inferDishAndTaxonomy(
  placeName: string,
  googleCategory?: string | null,
  gcid?: string | null
): {
  featuredDish: string;
  cuisines: string[];
  mealTypes: MealType[];
  priceLevel: PriceLevel;
} {
  const hay = `${placeName} ${googleCategory || ''} ${gcid || ''}`.toLowerCase();

  if (/(?:^|[\s,./(-])phở(?:$|[\s,./)-])|\bpho\b|gcid:pho_restaurant/.test(hay)) {
    return {
      featuredDish: 'Phở bò',
      cuisines: ['Vietnamese', 'Soups'],
      mealTypes: ['Breakfast', 'Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/bún chả|bun cha/.test(hay)) {
    return {
      featuredDish: 'Bún chả',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/(?:^|[\s,./(-])ngan(?:$|[\s,./)-])|(?:^|[\s,./(-])vịt(?:$|[\s,./)-])|\bvit\b/.test(hay)) {
    return {
      featuredDish: 'Bún ngan & Ngan cháy tỏi',
      cuisines: ['Vietnamese', 'Specialty'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 2
    };
  }
  if (/bún đậu|bun dau/.test(hay)) {
    return {
      featuredDish: 'Bún đậu mắm tôm',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/bún riêu|bun rieu/.test(hay)) {
    return {
      featuredDish: 'Bún riêu cua',
      cuisines: ['Vietnamese', 'Soups'],
      mealTypes: ['Breakfast', 'Lunch'],
      priceLevel: 1
    };
  }
  if (/bún thang|bun thang/.test(hay)) {
    return {
      featuredDish: 'Bún thang Hà Nội',
      cuisines: ['Vietnamese', 'Soups'],
      mealTypes: ['Breakfast', 'Lunch'],
      priceLevel: 1
    };
  }
  if (/bún bò nam bộ|bun bo nam bo/.test(hay)) {
    return {
      featuredDish: 'Bún bò Nam Bộ',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/bún bò|bun bo/.test(hay)) {
    return {
      featuredDish: 'Bún bò Huế',
      cuisines: ['Vietnamese', 'Soups'],
      mealTypes: ['Breakfast', 'Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/bún ốc|bun oc/.test(hay)) {
    return {
      featuredDish: 'Bún ốc Hà Nội',
      cuisines: ['Vietnamese', 'Soups'],
      mealTypes: ['Breakfast', 'Lunch'],
      priceLevel: 1
    };
  }
  if (/miến|mien/.test(hay)) {
    return {
      featuredDish: 'Miến trộn / Miến nước',
      cuisines: ['Vietnamese', 'Soups'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/chả cá|cha ca/.test(hay)) {
    return {
      featuredDish: 'Chả cá lã vọng',
      cuisines: ['Vietnamese', 'Specialty'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 2
    };
  }
  if (/bánh mì|banh mi|sandwich/.test(hay)) {
    return {
      featuredDish: 'Bánh mì',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Breakfast', 'Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/bánh cuốn|banh cuon/.test(hay)) {
    return {
      featuredDish: 'Bánh cuốn nóng',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Breakfast', 'Lunch'],
      priceLevel: 1
    };
  }
  if (/bánh gối|banh goi|bánh tôm|banh tom|nem chua rán/.test(hay)) {
    return {
      featuredDish: 'Bánh gối & Đồ ăn vặt',
      cuisines: ['Vietnamese', 'Snacks'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/(?:^|[\s,./(-])cháo(?:$|[\s,./)-])|\bchao\b/.test(hay)) {
    return {
      featuredDish: 'Cháo sườn & Cháo nóng',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Breakfast', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/xôi|xoi/.test(hay)) {
    return {
      featuredDish: 'Xôi xéo',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Breakfast', 'Lunch'],
      priceLevel: 1
    };
  }
  if (/nộm|nom/.test(hay)) {
    return {
      featuredDish: 'Nộm bò khô',
      cuisines: ['Vietnamese', 'Snacks'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/cà phê|cafe|café|coffee|runam|trà chanh|trà sữa|gcid:cafe|gcid:coffee/.test(hay)) {
    const isUpscaleCafe = /runam|bistro|roastery|specialty|hotel/.test(hay);
    return {
      featuredDish: 'Cà phê & Đồ uống',
      cuisines: ['Cafe', 'Heritage Beverage'],
      mealTypes: ['Breakfast', 'Lunch'],
      priceLevel: isUpscaleCafe ? 2 : 1
    };
  }
  if (/chè|kem|tào phớ|bánh ngọt|dessert|bakery|tiệm bánh/.test(hay)) {
    return {
      featuredDish: 'Chè & Tráng miệng',
      cuisines: ['Dessert', 'Snacks'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 1
    };
  }
  if (/(?:^|[\s,./(-])ốc(?:$|[\s,./)-])|hải sản|seafood/.test(hay)) {
    return {
      featuredDish: 'Ốc & Hải sản',
      cuisines: ['Vietnamese', 'Seafood'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 2
    };
  }
  if (/bia|pub|bar|nhậu|nướng|lẩu/.test(hay)) {
    return {
      featuredDish: /lẩu/.test(hay) ? 'Lẩu & Đồ nhậu' : 'Món nướng & Bia hơi',
      cuisines: ['Vietnamese', 'Street Food'],
      mealTypes: ['Dinner'],
      priceLevel: 2
    };
  }
  if (/indian|ấn độ|tandoor|curry/.test(hay)) {
    return {
      featuredDish: 'Cà ri & Món Ấn Độ',
      cuisines: ['Indian', 'Asian'],
      mealTypes: ['Lunch', 'Dinner'],
      priceLevel: 2
    };
  }

  const cleanCat =
    googleCategory && !/^nhà hàng$/i.test(googleCategory.trim())
      ? googleCategory.trim()
      : 'Đặc sản địa phương';
  return {
    featuredDish: extractCleanFoodName(cleanCat) || 'Đặc sản địa phương',
    cuisines: ['Vietnamese'],
    mealTypes: ['Lunch', 'Dinner'],
    priceLevel: 1
  };
}

/**
 * Extracts the JSON array argument passed to `initEmbed([...])` using balanced bracket scanning.
 */
export function extractInitEmbedJsonArray(html: string): unknown[] | null {
  if (!html) return null;
  const markerIdx = html.indexOf('initEmbed(');
  if (markerIdx === -1) return null;

  const startBracket = html.indexOf('[', markerIdx);
  if (startBracket === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startBracket; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '[') {
      depth += 1;
    } else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        const rawJson = html.slice(startBracket, i + 1);
        try {
          const parsed = JSON.parse(rawJson);
          return Array.isArray(parsed) ? parsed : null;
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

/**
 * Extracts candidate decimal CIDs from categorical/multi-result Google Maps `output=embed` responses
 * (`root[5][3][0][4]`), ranking by proximity to `(targetLat, targetLng)` when available or preferring Hoàn Kiếm.
 */
export function extractCandidateDecimalCidsFromEmbedHtml(
  html: string,
  targetLat?: number | null,
  targetLng?: number | null
): string[] {
  if (!html || html.includes('/sorry/')) return [];
  const root = extractInitEmbedJsonArray(html);
  if (!root) return [];

  const root5 = Array.isArray(root[5]) ? (root[5] as unknown[]) : null;
  const root53 = Array.isArray(root5?.[3]) ? (root5[3] as unknown[]) : null;
  const root530 = Array.isArray(root53?.[0]) ? (root53[0] as unknown[]) : null;
  const rawCandidates = Array.isArray(root530?.[4]) ? (root530[4] as unknown[]) : [];
  if (rawCandidates.length === 0) return [];

  interface CandidateItem {
    decimalCid: string;
    lat: number | null;
    lng: number | null;
    idx: number;
  }

  const parsed: CandidateItem[] = [];
  const seen = new Set<string>();

  for (let idx = 0; idx < rawCandidates.length; idx += 1) {
    const item = rawCandidates[idx];
    if (!Array.isArray(item)) continue;
    const idPair = Array.isArray(item[0]) ? (item[0] as unknown[]) : null;
    const decimalCid =
      idPair && typeof idPair[1] === 'string' && /^\d{8,25}$/.test(idPair[1].trim())
        ? idPair[1].trim()
        : null;
    if (!decimalCid || seen.has(decimalCid)) continue;
    seen.add(decimalCid);

    const coordsE7 = Array.isArray(item[3]) ? (item[3] as unknown[]) : null;
    const lat =
      coordsE7 && typeof coordsE7[0] === 'number' && Number.isFinite(coordsE7[0])
        ? coordsE7[0] / 1e7
        : null;
    const lng =
      coordsE7 && typeof coordsE7[1] === 'number' && Number.isFinite(coordsE7[1])
        ? coordsE7[1] / 1e7
        : null;

    parsed.push({ decimalCid, lat, lng, idx });
  }

  if (parsed.length === 0) return [];

  const hasTargetCoords =
    typeof targetLat === 'number' &&
    Number.isFinite(targetLat) &&
    typeof targetLng === 'number' &&
    Number.isFinite(targetLng);

  const isNearHoanKiem = (lat: number | null, lng: number | null) =>
    lat != null && lng != null && lat >= 21.012 && lat <= 21.048 && lng >= 105.835 && lng <= 105.868;

  parsed.sort((a, b) => {
    if (hasTargetCoords) {
      const distA =
        a.lat != null && a.lng != null
          ? (a.lat - targetLat!) ** 2 + (a.lng - targetLng!) ** 2
          : Number.POSITIVE_INFINITY;
      const distB =
        b.lat != null && b.lng != null
          ? (b.lat - targetLat!) ** 2 + (b.lng - targetLng!) ** 2
          : Number.POSITIVE_INFINITY;
      if (distA !== distB) return distA - distB;
    } else {
      const aHk = isNearHoanKiem(a.lat, a.lng) ? 0 : 1;
      const bHk = isNearHoanKiem(b.lat, b.lng) ? 0 : 1;
      if (aHk !== bHk) return aHk - bHk;
    }
    return a.idx - b.idx;
  });

  return parsed.slice(0, 3).map((c) => c.decimalCid);
}

/**
 * Parses Google Maps `output=embed` HTML (`initEmbed([...])`) into structured place fields.
 * Never fabricates or AI-generates reviews.
 */
export function parseGoogleMapsEmbedHtml(
  html: string,
  sourceMapsUrl?: string | null
): ParsedEmbedPlace | null {
  if (!html || html.includes('/sorry/')) return null;

  const root = extractInitEmbedJsonArray(html);
  if (!root) return null;

  let entry: unknown[] | null =
    Array.isArray(root[21]) && Array.isArray(root[21][3]) ? (root[21][3] as unknown[]) : null;
  if (!entry) {
    for (const item of root) {
      if (
        Array.isArray(item) &&
        Array.isArray(item[3]) &&
        Array.isArray(item[3][0]) &&
        typeof item[3][1] === 'string' &&
        Array.isArray(item[3][0][2])
      ) {
        entry = item[3] as unknown[];
        break;
      }
    }
  }
  if (!entry) return null;

  const identityBlock = Array.isArray(entry[0]) ? entry[0] : [];
  const rawCid = typeof identityBlock[0] === 'string' ? identityBlock[0] : null;
  const coordsPair = Array.isArray(identityBlock[2]) ? identityBlock[2] : null;
  const decimalCid =
    typeof identityBlock[3] === 'string'
      ? identityBlock[3]
      : hexCidToDecimalString(rawCid);

  const rawName = typeof entry[1] === 'string' ? entry[1].trim().slice(0, 120) : '';
  if (!rawName) return null;

  const rawLat = coordsPair && typeof coordsPair[0] === 'number' ? coordsPair[0] : NaN;
  const rawLng = coordsPair && typeof coordsPair[1] === 'number' ? coordsPair[1] : NaN;
  if (!Number.isFinite(rawLat) || !Number.isFinite(rawLng)) return null;

  const clamped = clampToHoanKiemBounds(rawLat, rawLng);
  const wasClamped = clamped.lat !== rawLat || clamped.lng !== rawLng;

  const addressLines = Array.isArray(entry[2])
    ? entry[2].filter((s): s is string => typeof s === 'string' && s.trim().length > 0).join(', ')
    : '';
  const rawFullAddress = typeof entry[13] === 'string' ? entry[13] : addressLines;
  const address = cleanStreetAddress(rawFullAddress) || 'Hoàn Kiếm, Hà Nội';

  const rating =
    typeof entry[3] === 'number' && Number.isFinite(entry[3]) && entry[3] > 0
      ? clampRating(entry[3])
      : null;

  const rawReviewsText = typeof entry[4] === 'string' ? entry[4].trim().slice(0, 80) : null;
  const reviewCount = parseReviewCountText(rawReviewsText);
  const googleReviewsText =
    rawReviewsText || (reviewCount != null ? `${reviewCount.toLocaleString('vi-VN')} bài viết` : null);

  const phone = typeof entry[7] === 'string' && entry[7].trim() ? entry[7].trim().slice(0, 60) : null;
  const website = extractWebsiteFromEmbedEntry(entry[11]);
  const googleCategory =
    typeof entry[12] === 'string' && entry[12].trim() ? entry[12].trim().slice(0, 100) : null;
  const googlePlaceId =
    typeof entry[27] === 'string' && entry[27].trim() ? entry[27].trim() : null;
  let openHours = formatHoursFromEmbedSchedule(entry[35]) || formatHoursFromEmbedSchedule(entry[39]);
  if (!openHours) {
    for (let idx = 30; idx < Math.min(entry.length, 46); idx += 1) {
      const candidate = formatHoursFromEmbedSchedule(entry[idx]);
      if (candidate) {
        openHours = candidate;
        break;
      }
    }
  }

  const root5 = Array.isArray(root?.[5]) ? (root[5] as unknown[]) : null;
  const root53 = Array.isArray(root5?.[3]) ? (root5[3] as unknown[]) : null;
  const root530 = Array.isArray(root53?.[0]) ? (root53[0] as unknown[]) : null;
  const root5300 = Array.isArray(root530?.[0]) ? (root530[0] as unknown[]) : null;
  const gcid = typeof root5300?.[13] === 'string' ? (root5300[13] as string) : null;

  const zone = inferZoneFromAddress(address, clamped.lat, clamped.lng, 'Old Quarter');
  const inferred = inferDishAndTaxonomy(rawName, googleCategory, gcid);

  return {
    scrapedName: rawName,
    featuredDish: inferred.featuredDish,
    address,
    zone,
    lat: clamped.lat,
    lng: clamped.lng,
    rawLat,
    rawLng,
    wasClamped,
    rating,
    reviewCount,
    googleReviewsText,
    googleCategory,
    openHours,
    phone,
    website,
    priceRange: null,
    priceLevel: inferred.priceLevel,
    cuisines: inferred.cuisines,
    mealTypes: inferred.mealTypes,
    dishes: [inferred.featuredDish],
    googlePlaceId,
    cid: rawCid,
    decimalCid,
    googleMapsUrl:
      sourceMapsUrl && /^https?:\/\//i.test(sourceMapsUrl)
        ? sourceMapsUrl.slice(0, 600)
        : decimalCid
        ? `https://www.google.com/maps?cid=${decimalCid}`
        : null,
    recentReviews: [],
    images: [],
    scraperEngine: 'GoogleMapsEmbedLive'
  };
}

function formatVndUnits(units?: string | number | null): string | null {
  if (units == null) return null;
  const num = Number(units);
  if (!Number.isFinite(num) || num <= 0) return null;
  return num.toLocaleString('vi-VN');
}

export function mapPlacesApiV1PriceLevel(rawPriceLevel?: string | null): PriceLevel | null {
  switch (rawPriceLevel) {
    case 'PRICE_LEVEL_FREE':
    case 'PRICE_LEVEL_INEXPENSIVE':
      return 1;
    case 'PRICE_LEVEL_MODERATE':
      return 2;
    case 'PRICE_LEVEL_EXPENSIVE':
    case 'PRICE_LEVEL_VERY_EXPENSIVE':
      return 3;
    default:
      return null;
  }
}

export function formatPlacesApiV1PriceRange(rawPriceRange?: {
  startPrice?: { currencyCode?: string; units?: string | number };
  endPrice?: { currencyCode?: string; units?: string | number };
} | null): string | null {
  if (!rawPriceRange || typeof rawPriceRange !== 'object') return null;
  const start = formatVndUnits(rawPriceRange.startPrice?.units);
  const end = formatVndUnits(rawPriceRange.endPrice?.units);
  const currency =
    rawPriceRange.startPrice?.currencyCode === 'VND' ||
    rawPriceRange.endPrice?.currencyCode === 'VND'
      ? '₫'
      : rawPriceRange.startPrice?.currencyCode || '₫';
  if (start && end) return `${start}–${end} ${currency}`.slice(0, 80);
  if (start) return `${start}+ ${currency}`.slice(0, 80);
  if (end) return `Đến ${end} ${currency}`.slice(0, 80);
  return null;
}

/**
 * Maps a live Google Places API (New) `places/{placeId}` JSON payload into verified enrichment fields
 * (authentic photos via proxy, authentic diner reviews, and real price tier/range).
 */
export function mapGooglePlacesApiV1Enrichment(
  apiJson: Record<string, any>,
  photoProxyPrefix = '/api/gmaps-photo?name='
): {
  priceLevel: PriceLevel | null;
  priceRange: string | null;
  images: string[];
  recentReviews: ScrapedReviewItem[];
  openHours: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviewCount: number | null;
  googleReviewsText: string | null;
  googleCategory: string | null;
  address: string | null;
  scrapedName: string | null;
} {
  const photosRaw = Array.isArray(apiJson?.photos) ? apiJson.photos : [];
  const images: string[] = [];
  for (const photo of photosRaw) {
    const resourceName = typeof photo?.name === 'string' ? photo.name.trim() : '';
    if (!resourceName || !/^places\/[^/]+\/photos\/[^/]+$/.test(resourceName)) continue;
    images.push(`${photoProxyPrefix}${encodeURIComponent(resourceName)}`);
    if (images.length >= 8) break;
  }

  const reviewsRaw = Array.isArray(apiJson?.reviews) ? apiJson.reviews : [];
  const recentReviews: ScrapedReviewItem[] = [];
  for (const rev of reviewsRaw) {
    const authorName =
      typeof rev?.authorAttribution?.displayName === 'string'
        ? rev.authorAttribution.displayName.trim().slice(0, 80)
        : '';
    const comment =
      typeof rev?.originalText?.text === 'string' && rev.originalText.text.trim()
        ? rev.originalText.text.trim().slice(0, 1600)
        : typeof rev?.text?.text === 'string'
        ? rev.text.text.trim().slice(0, 1600)
        : '';
    if (!authorName || !comment || /https?:\/\/|youtu\.be|youtube\.com/i.test(comment)) {
      continue;
    }
    const ratingNum = Number(rev?.rating);
    const rating = Number.isFinite(ratingNum) && ratingNum > 0 ? clampRating(ratingNum) : 5;
    const relativeTime =
      typeof rev?.relativePublishTimeDescription === 'string' &&
      rev.relativePublishTimeDescription.trim()
        ? rev.relativePublishTimeDescription.trim().slice(0, 80)
        : 'Google Maps';

    recentReviews.push({
      authorName,
      authorMeta: 'Google Maps Diner',
      role: 'Visitor',
      rating,
      relativeTime,
      comment
    });
    if (recentReviews.length >= 10) break;
  }

  const weekdayDesc = Array.isArray(apiJson?.regularOpeningHours?.weekdayDescriptions)
    ? apiJson.regularOpeningHours.weekdayDescriptions
    : [];
  const openHours =
    weekdayDesc.length > 0 && typeof weekdayDesc[0] === 'string'
      ? weekdayDesc[0].replace(/^[^:]+:\s*/, '').trim().slice(0, 140) || null
      : null;

  const userRatingCount =
    typeof apiJson?.userRatingCount === 'number' && Number.isFinite(apiJson.userRatingCount)
      ? Math.round(apiJson.userRatingCount)
      : null;

  const rating =
    typeof apiJson?.rating === 'number' && Number.isFinite(apiJson.rating) && apiJson.rating > 0
      ? clampRating(apiJson.rating)
      : null;

  const websiteUri = typeof apiJson?.websiteUri === 'string' ? apiJson.websiteUri.trim() : '';
  let website: string | null = null;
  if (websiteUri) {
    try {
      const u = new URL(websiteUri);
      website = u.hostname.replace(/^www\./i, '').slice(0, 160);
    } catch {
      website = websiteUri.slice(0, 160);
    }
  }

  return {
    priceLevel: mapPlacesApiV1PriceLevel(apiJson?.priceLevel),
    priceRange: formatPlacesApiV1PriceRange(apiJson?.priceRange),
    images,
    recentReviews,
    openHours,
    phone:
      typeof apiJson?.nationalPhoneNumber === 'string' && apiJson.nationalPhoneNumber.trim()
        ? apiJson.nationalPhoneNumber.trim().slice(0, 60)
        : null,
    website,
    rating,
    reviewCount: userRatingCount,
    googleReviewsText:
      userRatingCount != null ? `${userRatingCount.toLocaleString('vi-VN')} bài viết` : null,
    googleCategory:
      typeof apiJson?.primaryTypeDisplayName?.text === 'string'
        ? apiJson.primaryTypeDisplayName.text.trim().slice(0, 100)
        : null,
    address:
      typeof apiJson?.formattedAddress === 'string'
        ? cleanStreetAddress(apiJson.formattedAddress)
        : null,
    scrapedName:
      typeof apiJson?.displayName?.text === 'string'
        ? apiJson.displayName.text.trim().slice(0, 120)
        : null
  };
}
