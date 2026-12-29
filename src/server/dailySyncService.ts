import fs from 'node:fs';
import path from 'node:path';
import type {
  DailySyncPlaceOverride,
  DailySyncSnapshot,
  PriceLevel,
  SimpleFoodMacros
} from '../types.ts';
import { loadKnownScrapedPlaces, scrapeGmapsInput } from './gmapsService.ts';

const HANOI_OFFSET_MS = 7 * 60 * 60 * 1000;
const FIRECRAWL_SEARCH_URL = 'https://api.firecrawl.dev/v1/search';
const MIN_FORCE_COOLDOWN_MS = 60_000;

let cachedSnapshot: DailySyncSnapshot | null = null;
let lastForcedSyncAtMs = 0;
let inFlightSync: Promise<DailySyncSnapshot> | null = null;

export function getHanoiDateKey(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + HANOI_OFFSET_MS);
  const yyyy = shifted.getUTCFullYear();
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function inferPriceLevelFromVnd(avgVnd: number): PriceLevel {
  if (avgVnd <= 55000) return 1;
  if (avgVnd <= 140000) return 2;
  return 3;
}

function formatVndDot(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Extracts a realistic Hanoi street-food / restaurant VND price range from
 * Firecrawl markdown output while rejecting phone numbers, years, and outliers.
 */
export function extractVndPriceRangeFromText(
  text: string
): { priceRange: string; priceLevel: PriceLevel } | null {
  const raw = (text || '').trim();
  if (!raw) return null;

  // 1. Explicit range patterns: "45.000 - 75.000 đ", "35.000₫ - 65.000₫", "150.000 - 1.200.000 đ", "45k - 75k"
  const rangeRegex =
    /(\d{1,3}(?:[.,]\d{3})+|\d{1,3}(?:[.,]\d)?\s*[kK])\s*(?:₫|vnđ|vnd|đ)?\s*(?:-|–|—|~|đến|to)\s*(\d{1,3}(?:[.,]\d{3})+|\d{1,3}(?:[.,]\d)?\s*[kK])\s*(?:₫|vnđ|vnd|đ)?(?![a-zA-ZÀ-ỹ0-9_])/gi;

  const parseToken = (tok: string): number => {
    const clean = tok.trim().toLowerCase();
    if (clean.endsWith('k')) {
      return Math.round(parseFloat(clean.slice(0, -1).replace(',', '.')) * 1000);
    }
    return parseInt(clean.replace(/[.,]/g, ''), 10);
  };

  let bestRange: { min: number; max: number } | null = null;
  let m: RegExpExecArray | null;
  while ((m = rangeRegex.exec(raw)) !== null) {
    const a = parseToken(m[1]);
    const b = parseToken(m[2]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    const min = Math.min(a, b);
    const max = Math.max(a, b);
    if (min >= 10000 && max <= 2_000_000 && max >= min && max <= min * 12) {
      bestRange = { min, max };
      break;
    }
  }

  if (bestRange) {
    const avg = Math.round((bestRange.min + bestRange.max) / 2);
    return {
      priceRange: `${formatVndDot(bestRange.min)} – ${formatVndDot(bestRange.max)} ₫`,
      priceLevel: inferPriceLevelFromVnd(avg)
    };
  }

  // 2. Single explicit VND prices tagged with currency symbol: "55.000₫", "55.000 đ", "60k đ", "65.000 vnđ"
  // Note: avoid `\b` after non-ASCII `đ` because JS regex treats `đ` as `\W`.
  const singleRegex =
    /(\d{1,3}(?:[.,]\d{3})+|\d{1,3}(?:[.,]\d)?\s*[kK])\s*(?:₫|vnđ|vnd|đ)(?![a-zA-ZÀ-ỹ0-9_])/gi;
  const singles: number[] = [];
  while ((m = singleRegex.exec(raw)) !== null) {
    const val = parseToken(m[1]);
    if (Number.isFinite(val) && val >= 10000 && val <= 2_000_000) {
      singles.push(val);
    }
  }
  if (singles.length > 0) {
    const min = Math.min(...singles);
    const max = Math.max(...singles);
    const avg = Math.round((min + max) / 2);
    return {
      priceRange:
        min === max
          ? `${formatVndDot(min)} ₫`
          : `${formatVndDot(min)} – ${formatVndDot(max)} ₫`,
      priceLevel: inferPriceLevelFromVnd(avg)
    };
  }

  return null;
}

/**
 * Extracts bounded dish macro estimates (calories/protein/carbs/fat) from scraped
 * nutrition markdown when explicitly present.
 */
export function extractMacrosFromText(
  text: string,
  dishName?: string
): SimpleFoodMacros | null {
  const raw = (text || '').trim();
  if (!raw) return null;

  const calMatch = raw.match(/(\d{2,4})\s*(?:kcal|calo|calories)\b/i);
  if (!calMatch) return null;
  const calories = Number(calMatch[1]);
  if (!Number.isFinite(calories) || calories < 50 || calories > 1800) return null;

  const extractGram = (labelPattern: string, maxVal: number): number | null => {
    // Pattern A: "<number>g <label>" (e.g. "28g protein", "30g đạm")
    const numFirst = new RegExp(
      `(\\d{1,3}(?:[.,]\\d)?)\\s*g(?![a-zA-ZÀ-ỹ0-9_])[^0-9,;\\n]{0,6}(?:${labelPattern})(?![a-zA-ZÀ-ỹ0-9_])`,
      'i'
    );
    const mNumFirst = raw.match(numFirst);
    if (mNumFirst) {
      const v = Number(mNumFirst[1].replace(',', '.'));
      if (Number.isFinite(v) && v >= 0 && v <= maxVal) return Math.round(v);
    }

    // Pattern B: "<label>: <number>g" (never crossing commas/semicolons/newlines into adjacent macros)
    const labelFirst = new RegExp(
      `(?:${labelPattern})[^0-9,;\\n]{0,8}(\\d{1,3}(?:[.,]\\d)?)\\s*g(?![a-zA-ZÀ-ỹ0-9_])`,
      'i'
    );
    const mLabelFirst = raw.match(labelFirst);
    if (mLabelFirst) {
      const v = Number(mLabelFirst[1].replace(',', '.'));
      if (Number.isFinite(v) && v >= 0 && v <= maxVal) return Math.round(v);
    }

    return null;
  };

  const protein = extractGram('protein|chất đạm|đạm', 120);
  const carbs = extractGram('carb(?:ohydrate)?s?|tinh bột|gluxit', 220);
  const fat = extractGram('fat|chất béo|lipit|béo', 100);

  if (protein === null && carbs === null && fat === null) {
    return null;
  }

  return {
    dishName,
    calories: Math.round(calories),
    protein: protein ?? 0,
    carbs: carbs ?? 0,
    fat: fat ?? 0
  };
}

export function getFirecrawlApiKey(): string {
  return (process.env.FIRECRAWL_API_KEY || '').trim();
}

function resolveSnapshotCachePath(): string {
  return path.join(process.cwd(), '.gmp_cache', 'daily_sync_snapshot.json');
}

function readDiskSnapshot(todayKey: string): DailySyncSnapshot | null {
  try {
    const filePath = resolveSnapshotCachePath();
    if (!fs.existsSync(filePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as DailySyncSnapshot;
    if (parsed && parsed.date === todayKey && parsed.overrides && typeof parsed.overrides === 'object') {
      return parsed;
    }
  } catch {
    // Ignore read errors on read-only/serverless environments
  }
  return null;
}

function writeDiskSnapshot(snapshot: DailySyncSnapshot): void {
  try {
    const filePath = resolveSnapshotCachePath();
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2), 'utf8');
  } catch {
    // Ignore write errors on read-only serverless environments (e.g. Vercel /var/task)
  }
}

async function fetchFirecrawlForPlace(
  apiKey: string,
  placeName: string,
  featuredDish: string,
  address: string
): Promise<{
  priceRange?: string;
  priceLevel?: PriceLevel;
  simpleMacros?: SimpleFoodMacros;
  sourceUrl?: string;
} | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const query = `"${placeName}" "${address.split(',')[0]}" Hoàn Kiếm Hà Nội giá menu ${featuredDish}`;
    const resp = await fetch(FIRECRAWL_SEARCH_URL, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        query,
        limit: 3,
        lang: 'vi',
        country: 'vn',
        scrapeOptions: {
          formats: ['markdown'],
          onlyMainContent: true
        }
      })
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      success?: boolean;
      data?: Array<{ url?: string; markdown?: string; description?: string }>;
    };
    if (!json.success || !Array.isArray(json.data) || json.data.length === 0) {
      return null;
    }

    const combinedText = json.data
      .map((item) => `${item.description || ''}\n${(item.markdown || '').slice(0, 4000)}`)
      .join('\n');
    const parsedPrice = extractVndPriceRangeFromText(combinedText);
    const parsedMacros = extractMacrosFromText(combinedText, featuredDish);

    if (!parsedPrice && !parsedMacros) return null;

    return {
      ...(parsedPrice ? { priceRange: parsedPrice.priceRange, priceLevel: parsedPrice.priceLevel } : {}),
      ...(parsedMacros ? { simpleMacros: parsedMacros } : {}),
      sourceUrl: json.data[0]?.url
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Selects a rotating batch of spots across the full directory using the Hanoi date key
 * (and prioritizing places without overrides yet today) so every spot — including new
 * Cathedral additions — gets refreshed over daily sync cycles.
 */
export function selectDailySyncBatch<T extends { id?: string | null }>(
  places: T[],
  maxSpots: number,
  dateKey: string,
  alreadySyncedIds: Set<string> = new Set()
): T[] {
  const count = Math.max(1, Math.min(maxSpots, places.length));
  if (places.length <= count) return places;

  // Deterministic daily offset from YYYY-MM-DD so each day rotates cleanly through the catalog
  const dayOrdinal = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000) || 0;
  const startIdx = ((dayOrdinal * count) % places.length + places.length) % places.length;
  const rotated = [...places.slice(startIdx), ...places.slice(0, startIdx)];

  const unsynced = rotated.filter((p) => !p.id || !alreadySyncedIds.has(String(p.id)));
  const synced = rotated.filter((p) => p.id && alreadySyncedIds.has(String(p.id)));
  return [...unsynced, ...synced].slice(0, count);
}

export async function runDailyFirecrawlSync(options?: {
  force?: boolean;
  bypassCooldown?: boolean;
  maxSpots?: number;
  placeIds?: string[];
}): Promise<DailySyncSnapshot> {
  const todayKey = getHanoiDateKey();
  const apiKey = getFirecrawlApiKey();
  const force = Boolean(options?.force);
  const bypassCooldown = Boolean(options?.bypassCooldown);

  if (!force) {
    if (cachedSnapshot && cachedSnapshot.date === todayKey) {
      return cachedSnapshot;
    }
    const disk = readDiskSnapshot(todayKey);
    if (disk) {
      cachedSnapshot = disk;
      return disk;
    }
  } else if (
    !bypassCooldown &&
    cachedSnapshot &&
    cachedSnapshot.date === todayKey &&
    Date.now() - lastForcedSyncAtMs < MIN_FORCE_COOLDOWN_MS
  ) {
    // Cooldown protects Firecrawl quota from rapid repeated public refresh clicks
    return cachedSnapshot;
  }

  if (inFlightSync) {
    return inFlightSync;
  }

  if (force) {
    lastForcedSyncAtMs = Date.now();
  }

  const job = (async (): Promise<DailySyncSnapshot> => {
    const knownPlaces = loadKnownScrapedPlaces();
    const existingOverrides: Record<string, DailySyncPlaceOverride> = {
      ...(cachedSnapshot?.date === todayKey ? cachedSnapshot.overrides : {})
    };
    const syncedTodaySet = new Set(Object.keys(existingOverrides));
    const maxBatch = Math.max(1, Math.min(options?.maxSpots ?? 8, knownPlaces.length));
    const targetList =
      options?.placeIds && options.placeIds.length > 0
        ? knownPlaces.filter((p) => p.id && options.placeIds!.includes(String(p.id)))
        : selectDailySyncBatch(knownPlaces, maxBatch, todayKey, syncedTodaySet);

    const overrides: Record<string, DailySyncPlaceOverride> = { ...existingOverrides };
    const nowIso = new Date().toISOString();

    if (apiKey) {
      // Live Firecrawl v1 daily price & macro sync
      const results = await Promise.allSettled(
        targetList.map(async (place) => {
          const id = String(place.id || '');
          const name = String(place.ownedName || place.scrapedName || '');
          const dish = String(place.featuredDish || name);
          const addr = String(place.address || 'Hoàn Kiếm, Hà Nội');
          if (!id || !name) return;

          const extracted = await fetchFirecrawlForPlace(apiKey, name, dish, addr);
          if (extracted) {
            overrides[id] = {
              placeId: id,
              ...extracted,
              updatedAt: nowIso
            };
          }
        })
      );
      void results;

      const snapshot: DailySyncSnapshot = {
        date: todayKey,
        syncedAt: nowIso,
        engine: 'firecrawl',
        firecrawlConfigured: true,
        updatedCount: Object.keys(overrides).length,
        totalPlaces: knownPlaces.length,
        overrides
      };
      cachedSnapshot = snapshot;
      writeDiskSnapshot(snapshot);
      return snapshot;
    }

    // Without FIRECRAWL_API_KEY: refresh a small live Google Maps embed sample on explicit force refresh,
    // otherwise return verified daily baseline honestly (never fabricating Firecrawl results).
    if (force && targetList.length > 0) {
      const sample = targetList.slice(0, 4);
      await Promise.allSettled(
        sample.map(async (place) => {
          const id = String(place.id || '');
          const query = String(place.googleMapsUrl || place.ownedName || place.scrapedName || '');
          if (!id || !query) return;
          const res = await scrapeGmapsInput(query);
          const live = (res.body?.place || null) as Record<string, unknown> | null;
          if (!live) return;
          const liveRating = typeof live.rating === 'number' ? live.rating : undefined;
          const liveReviews = typeof live.reviewCount === 'number' ? live.reviewCount : undefined;
          const liveHours = typeof live.openHours === 'string' && live.openHours ? live.openHours : undefined;
          if (liveRating || liveReviews || liveHours) {
            overrides[id] = {
              placeId: id,
              ...(liveRating ? { rating: liveRating } : {}),
              ...(liveReviews ? { reviewCount: liveReviews } : {}),
              ...(liveHours ? { openHours: liveHours } : {}),
              updatedAt: nowIso
            };
          }
        })
      );
    }

    const snapshot: DailySyncSnapshot = {
      date: todayKey,
      syncedAt: nowIso,
      engine: Object.keys(overrides).length > 0 ? 'gmaps-embed-live' : 'verified-baseline',
      firecrawlConfigured: false,
      updatedCount: Object.keys(overrides).length,
      totalPlaces: knownPlaces.length,
      overrides
    };
    cachedSnapshot = snapshot;
    writeDiskSnapshot(snapshot);
    return snapshot;
  })().finally(() => {
    inFlightSync = null;
  });

  inFlightSync = job;
  return job;
}
