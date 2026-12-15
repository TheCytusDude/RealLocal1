import type { MealType, PriceLevel, ScrapedReviewItem, Zone } from '../types.ts';
import { clampRating, clampToHoanKiemBounds, extractCleanFoodName } from './directory.ts';
import { classifyReviewLanguage, inferZoneFromAddress } from './scraplingGmaps.ts';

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

export interface ParsedPreviewEnrichment {
  scrapedName: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  rating: number | null;
  reviewCount: number | null;
  googleReviewsText: string | null;
  googleCategory: string | null;
  openHours: string | null;
  phone: string | null;
  website: string | null;
  priceRange: string | null;
  priceLevel: PriceLevel | null;
  images: string[];
  recentReviews: ScrapedReviewItem[];
}

/**
 * Extracts the pre-signed `/maps/preview/place?...` URL embedded in Google Maps place HTML.
 */
export function extractMapsPreviewPlaceUrl(html: string): string | null {
  if (!html || html.includes('/sorry/')) return null;
  const match = html.match(/\/maps\/preview\/place\?[^"'\\<>]+/);
  if (!match?.[0]) return null;
  const decoded = match[0].replace(/&amp;/g, '&').trim();
  if (!decoded.startsWith('/maps/preview/place?')) return null;
  return `https://www.google.com${decoded}`;
}

/**
 * Normalizes and upgrades a Google-hosted venue photo URL (grass-cs, gps-cs-s, gpms-cs-s, /p/)
 * to a clean 800x500 frame, rejecting avatars, default icons, and video streams.
 */
export function upgradeGooglePhotoUrl(rawUrl: string): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim().replace(/\\u003d/g, '=').replace(/\\u0026/g, '&');
  if (!/^https:\/\/lh[3-6]\.googleusercontent\.com\//i.test(trimmed)) {
    return null;
  }
  if (
    /\/a-\/|\/a\/|\/ogw\/|default-user|maps\.gstatic\.com|=m\d+$|=mm\b/i.test(trimmed)
  ) {
    return null;
  }
  if (
    !/googleusercontent\.com\/(?:grass-cs|gps-cs-s|gps-cs|gpms-cs-s|gpms-cs|p)\//i.test(
      trimmed
    )
  ) {
    return null;
  }

  const base = trimmed.replace(/=[ws]\d+[^"'\\\s<>]*$/i, '').replace(/=k-no$/i, '');
  const upgraded = `${base}=w800-h500-k-no`;
  return upgraded.length <= 1200 ? upgraded : null;
}

function collectPreviewPhotosFromInfo(info: unknown[]): string[] {
  const candidates: string[] = [];
  const seenBase = new Set<string>();

  const pushCandidate = (raw: unknown) => {
    if (typeof raw !== 'string') return;
    const upgraded = upgradeGooglePhotoUrl(raw);
    if (!upgraded) return;
    const baseKey = upgraded.split('=')[0];
    if (seenBase.has(baseKey)) return;
    seenBase.add(baseKey);
    candidates.push(upgraded);
  };

  const scanContainer = (node: unknown, depth = 0) => {
    if (!node || depth > 5 || candidates.length >= 12) return;
    if (Array.isArray(node)) {
      if (
        Array.isArray(node[6]) &&
        typeof node[6][0] === 'string' &&
        node[20] !== 'Video'
      ) {
        pushCandidate(node[6][0]);
      }
      for (const child of node) {
        if (Array.isArray(child)) {
          scanContainer(child, depth + 1);
        }
      }
    }
  };

  // Prefer hero/gallery containers at info[72], info[51], and info[37] first
  scanContainer(info[72]);
  scanContainer(info[51]);
  scanContainer(info[37]);

  if (candidates.length === 0) {
    const serialized = JSON.stringify([info[72], info[51], info[37]]).slice(0, 120000);
    const matches =
      serialized.match(
        /https:\/\/lh[3-6]\.googleusercontent\.com\/(?:grass-cs|gps-cs-s|gps-cs|gpms-cs-s|gpms-cs|p)\/[A-Za-z0-9_\-=]+/g
      ) || [];
    for (const m of matches) {
      pushCandidate(m);
      if (candidates.length >= 8) break;
    }
  }

  return candidates.slice(0, 8);
}

function inferPriceLevelFromVndText(priceText?: string | null): PriceLevel | null {
  if (!priceText) return null;
  const matches = priceText.match(/\d[\d.,]*/g) || [];
  const rawNums = matches
    .map((m) => Number(m.replace(/[^\d]/g, '')))
    .filter((n) => Number.isFinite(n) && n > 0 && n <= 5000000);
  const maxVal = rawNums.reduce((m, n) => Math.max(m, n), 0);
  const nums = rawNums
    .map((n) => (n < 1000 && maxVal >= 5000 ? n * 1000 : n))
    .filter((n) => n >= 1000);
  if (nums.length === 0) return null;
  const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
  if (avg <= 75000) return 1;
  if (avg <= 165000) return 2;
  return 3;
}

function extractPriceRangeFromPreviewInfo(info: unknown[]): {
  priceRange: string | null;
  priceLevel: PriceLevel | null;
} {
  // Check structured price strings inside info[175] or info[4] (avoiding false "1 ₫" alone)
  const hay = JSON.stringify([info[4], info[175]]).slice(0, 90000);
  const rangeMatch = hay.match(
    /(\d[\d.,]*\s*[–-]\s*\d[\d.,]{3,}\s*₫|\d[\d.,]{3,}\s*₫\s*[–-]\s*\d[\d.,]{3,}\s*₫)/
  );
  if (rangeMatch?.[1]) {
    const normalized = rangeMatch[1]
      .replace(/\u00a0/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/\s*-\s*/g, '–')
      .trim()
      .slice(0, 80);
    return {
      priceRange: normalized,
      priceLevel: inferPriceLevelFromVndText(normalized)
    };
  }
  return { priceRange: null, priceLevel: null };
}

function extractReviewsFromPreviewInfo(info: unknown[]): ScrapedReviewItem[] {
  const revSection = Array.isArray(info[175]) ? info[175] : null;
  const revGroup = Array.isArray(revSection?.[9]) && Array.isArray(revSection[9][0])
    ? (revSection[9][0] as unknown[])
    : [];
  const candidateLists: unknown[][] = [];
  if (Array.isArray(revGroup[0])) {
    candidateLists.push(revGroup[0] as unknown[]);
  }

  const out: ScrapedReviewItem[] = [];
  const seenAuthors = new Set<string>();

  for (const list of candidateLists) {
    for (const item of list) {
      const r = Array.isArray(item) && Array.isArray(item[0]) ? item[0] : item;
      if (!Array.isArray(r)) continue;
      const head = Array.isArray(r[1]) ? r[1] : null;
      const body = Array.isArray(r[2]) ? r[2] : null;
      const authorBlock = Array.isArray(head?.[4]) && Array.isArray(head[4][5]) ? head[4][5] : null;
      const authorName =
        typeof authorBlock?.[0] === 'string' ? authorBlock[0].trim().slice(0, 80) : '';
      const authorMeta =
        Array.isArray(authorBlock?.[10]) && typeof authorBlock[10][0] === 'string'
          ? authorBlock[10][0].trim().slice(0, 120)
          : 'Google Maps Diner';
      const relativeTime =
        typeof head?.[6] === 'string' && head[6].trim()
          ? head[6].trim().slice(0, 80)
          : 'Google Maps';
      const rawStars = Array.isArray(body?.[0]) ? Number(body[0][0]) : NaN;
      const rating = Number.isFinite(rawStars) && rawStars > 0 ? clampRating(rawStars) : 5;
      const rawComment =
        Array.isArray(body?.[15]) &&
        Array.isArray(body[15][0]) &&
        typeof body[15][0][0] === 'string'
          ? body[15][0][0].replace(/\s+/g, ' ').trim().slice(0, 1600)
          : '';

      if (!authorName || !rawComment || /https?:\/\/|youtu\.be|youtube\.com/i.test(rawComment)) {
        continue;
      }
      if (seenAuthors.has(authorName)) continue;
      seenAuthors.add(authorName);

      const revLang = classifyReviewLanguage(rawComment);
      out.push({
        authorName,
        authorMeta,
        role: revLang === 'vn' ? 'Local resident' : 'Visitor',
        rating,
        relativeTime,
        comment: rawComment
      });
      if (out.length >= 10) return out;
    }
  }
  return out;
}

/**
 * Parses Google Maps `/maps/preview/place` JSON (`)]}'\n[...]`) for real venue photos,
 * authentic Google Maps diner reviews, price ranges, and schedules without an API key.
 */
export function parseGoogleMapsPreviewJson(rawBody: string): ParsedPreviewEnrichment | null {
  if (!rawBody || rawBody.includes('/sorry/')) return null;
  const cleaned = rawBody.replace(/^\)\]\}'\s*\n?/, '').trim();
  if (!cleaned.startsWith('[')) return null;

  let arr: unknown;
  try {
    arr = JSON.parse(cleaned);
  } catch {
    return null;
  }
  if (!Array.isArray(arr) || !Array.isArray(arr[6])) return null;
  const info = arr[6] as unknown[];

  const scrapedName =
    typeof info[11] === 'string' && info[11].trim() ? info[11].trim().slice(0, 120) : null;
  const rawAddr =
    typeof info[18] === 'string'
      ? info[18]
      : typeof info[39] === 'string'
      ? info[39]
      : '';
  let address = cleanStreetAddress(rawAddr);
  if (scrapedName && address.toLowerCase().startsWith(`${scrapedName.toLowerCase()},`)) {
    address = address.slice(scrapedName.length + 1).trim();
  }

  const coordsBlock = Array.isArray(info[9]) ? info[9] : null;
  const rawLat = typeof coordsBlock?.[2] === 'number' ? coordsBlock[2] : null;
  const rawLng = typeof coordsBlock?.[3] === 'number' ? coordsBlock[3] : null;

  const ratingBlock = Array.isArray(info[4]) ? info[4] : null;
  const ratingVal = typeof ratingBlock?.[7] === 'number' ? clampRating(ratingBlock[7]) : null;
  const reviewCount =
    typeof ratingBlock?.[8] === 'number' && Number.isFinite(ratingBlock[8])
      ? Math.round(ratingBlock[8])
      : null;
  const googleReviewsText =
    Array.isArray(ratingBlock?.[3]) && typeof ratingBlock[3][1] === 'string'
      ? ratingBlock[3][1].trim().slice(0, 80)
      : reviewCount != null
      ? `${reviewCount.toLocaleString('vi-VN')} bài viết`
      : null;

  const googleCategory =
    Array.isArray(info[13]) && typeof info[13][0] === 'string'
      ? info[13][0].trim().slice(0, 100)
      : null;

  const openHours =
    formatHoursFromEmbedSchedule(info[203]) || formatHoursFromEmbedSchedule(info[34]);
  const images = collectPreviewPhotosFromInfo(info);
  const recentReviews = extractReviewsFromPreviewInfo(info);
  const { priceRange, priceLevel } = extractPriceRangeFromPreviewInfo(info);

  let website: string | null = null;
  if (Array.isArray(info[7]) && typeof info[7][0] === 'string') {
    try {
      const u = new URL(info[7][0]);
      website = u.hostname.replace(/^www\./i, '').slice(0, 160);
    } catch {
      website = info[7][0].slice(0, 160);
    }
  }

  const phone =
    Array.isArray(info[178]) &&
    Array.isArray(info[178][0]) &&
    typeof info[178][0][0] === 'string'
      ? info[178][0][0].trim().slice(0, 60)
      : null;

  return {
    scrapedName,
    address: address || null,
    lat: rawLat,
    lng: rawLng,
    rating: ratingVal,
    reviewCount,
    googleReviewsText,
    googleCategory,
    openHours,
    phone,
    website,
    priceRange,
    priceLevel,
    images,
    recentReviews
  };
}
