import fs from 'node:fs';
import path from 'node:path';
import {
  cleanStreetAddress,
  extractCandidateDecimalCidsFromEmbedHtml,
  extractHexCidFromMapsUrl,
  extractPlaceQueryFromMapsUrl,
  hexCidToDecimalString,
  inferDishAndTaxonomy,
  mapGooglePlacesApiV1Enrichment,
  parseGoogleMapsEmbedHtml
} from '../utils/gmapsEmbedParser.ts';
import { inferZoneFromAddress } from '../utils/scraplingGmaps.ts';

const HOAN_KIEM_BOUNDS = {
  minLat: 21.0200,
  maxLat: 21.0420,
  minLng: 105.8400,
  maxLng: 105.8620
};

interface CachedScrapeEntry {
  expiresAt: number;
  payload: Record<string, unknown>;
}

const scrapeCache = new Map<string, CachedScrapeEntry>();

export interface ServerScrapedPlace {
  id?: string | null;
  pinNumber?: number | null;
  ownedName?: string | null;
  scrapedName?: string;
  address?: string;
  zone?: string;
  lat?: number;
  lng?: number;
  googleMapsUrl?: string | null;
  [key: string]: unknown;
}

let cachedKnownPlaces: ServerScrapedPlace[] | null = null;

function resolveKnownPlacesPath(): string | null {
  const candidates = [
    path.join(process.cwd(), 'src', 'data', 'scrapedOwnedPlaces.json'),
    path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..', 'data', 'scrapedOwnedPlaces.json')
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function loadKnownScrapedPlaces(): ServerScrapedPlace[] {
  if (cachedKnownPlaces) return cachedKnownPlaces;
  try {
    const filePath = resolveKnownPlacesPath();
    if (filePath) {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (Array.isArray(raw)) {
        cachedKnownPlaces = raw as ServerScrapedPlace[];
        return cachedKnownPlaces;
      }
    }
  } catch (err) {
    console.error('[gmapsService] Failed to load scrapedOwnedPlaces.json:', err);
  }
  return [];
}

function clampCoords(lat: number, lng: number) {
  const inBounds =
    lat >= HOAN_KIEM_BOUNDS.minLat &&
    lat <= HOAN_KIEM_BOUNDS.maxLat &&
    lng >= HOAN_KIEM_BOUNDS.minLng &&
    lng <= HOAN_KIEM_BOUNDS.maxLng;
  return {
    lat: Number(Math.min(HOAN_KIEM_BOUNDS.maxLat, Math.max(HOAN_KIEM_BOUNDS.minLat, lat)).toFixed(4)),
    lng: Number(Math.min(HOAN_KIEM_BOUNDS.maxLng, Math.max(HOAN_KIEM_BOUNDS.minLng, lng)).toFixed(4)),
    wasClamped: !inBounds
  };
}

export function parseCoordsFallback(rawInput: string) {
  const trimmed = rawInput.trim();
  let rawLat: number | null = null;
  let rawLng: number | null = null;
  let extractedName = '';

  const nameMatch = trimmed.match(/\/maps\/place\/([^/@?]+)/i);
  if (nameMatch?.[1]) {
    try {
      const decoded = decodeURIComponent(nameMatch[1].replace(/\+/g, ' ')).trim();
      if (decoded && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(decoded)) {
        extractedName = decoded.slice(0, 120);
      }
    } catch {
      // ignore
    }
  }

  const pbMatch = trimmed.match(/!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if (pbMatch) {
    rawLat = Number(pbMatch[1]);
    rawLng = Number(pbMatch[2]);
  }
  if (rawLat === null || rawLng === null) {
    const atMatch = trimmed.match(/@(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/);
    if (atMatch) {
      rawLat = Number(atMatch[1]);
      rawLng = Number(atMatch[2]);
    }
  }
  if (rawLat === null || rawLng === null) {
    const qMatch = trimmed.match(
      /[?&](?:q|ll|query|center|destination)=(-?\d{1,3}(?:\.\d+)?)(?:%2C|,)\s*(-?\d{1,3}(?:\.\d+)?)/i
    );
    if (qMatch) {
      rawLat = Number(qMatch[1]);
      rawLng = Number(qMatch[2]);
    }
  }
  if (rawLat === null || rawLng === null) {
    const plainMatch = trimmed.match(/(-?\d{1,3}\.\d{3,})[\s,;]+(-?\d{1,3}\.\d{3,})/);
    if (plainMatch) {
      rawLat = Number(plainMatch[1]);
      rawLng = Number(plainMatch[2]);
    }
  }

  if (rawLat === null || rawLng === null || !Number.isFinite(rawLat) || !Number.isFinite(rawLng)) {
    return null;
  }

  if (rawLat > 90 && rawLng >= -90 && rawLng <= 90) {
    const tmp = rawLat;
    rawLat = rawLng;
    rawLng = tmp;
  }

  const clamped = clampCoords(rawLat, rawLng);
  return {
    scrapedName: extractedName,
    address: '',
    zone: 'Old Quarter',
    lat: clamped.lat,
    lng: clamped.lng,
    wasClamped: clamped.wasClamped,
    googleMapsUrl: /^https?:\/\//i.test(trimmed) ? trimmed : null,
    scraperEngine: 'URLCoordinateFallback'
  };
}

const GENERIC_PLACE_WORDS = new Set([
  'cà phê',
  'ca phe',
  'cafe',
  'coffee',
  'phở',
  'pho',
  'phở bò',
  'pho bo',
  'bún chả',
  'bun cha',
  'bún bò',
  'bun bo',
  'bánh mì',
  'banh mi',
  'bánh cuốn',
  'banh cuon',
  'xôi',
  'xoi',
  'chè',
  'che',
  'nhà hàng',
  'nha hang',
  'restaurant'
]);

function isSafePartialNameMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  if (GENERIC_PLACE_WORDS.has(a) || GENERIC_PLACE_WORDS.has(b)) return false;
  const shorter = a.length <= b.length ? a : b;
  const longer = a.length <= b.length ? b : a;
  return shorter.length >= 8 && longer.includes(shorter);
}

function extractRawCoordsFromInput(rawInput: string): { lat: number; lng: number } | null {
  const pbMatch = rawInput.match(/!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if (pbMatch) {
    const lat = Number(pbMatch[1]);
    const lng = Number(pbMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  const atMatch = rawInput.match(/@(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  const qMatch = rawInput.match(
    /[?&](?:q|ll|query|center|destination)=(-?\d{1,3}(?:\.\d+)?)(?:%2C|,)\s*(-?\d{1,3}(?:\.\d+)?)/i
  );
  if (qMatch) {
    const lat = Number(qMatch[1]);
    const lng = Number(qMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  }
  return null;
}

export function findKnownScrapedPlace(
  rawInput: string,
  expectedCid?: string | null
): ServerScrapedPlace | null {
  const known = loadKnownScrapedPlaces();
  if (known.length === 0) return null;
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  const cidMatch = trimmed.match(/!1s(0x[a-f0-9]+:0x[a-f0-9]+)/i);
  const inputCid = (cidMatch?.[1] || expectedCid || '').trim().toLowerCase();

  if (inputCid) {
    const byCid = known.find((p) => (p.googleMapsUrl || '').toLowerCase().includes(inputCid));
    if (byCid) return byCid;
  }

  let extractedUrlName = '';
  const placeSeg = trimmed.match(/\/maps\/place\/([^/@?]+)/i);
  if (placeSeg?.[1]) {
    try {
      extractedUrlName = decodeURIComponent(placeSeg[1].replace(/\+/g, ' ')).trim().toLowerCase();
    } catch {
      extractedUrlName = '';
    }
  }

  const isMapsUrl = /^https?:\/\/[^/]*(google\.[^/]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(
    trimmed
  );
  const urlCoords = isMapsUrl ? extractRawCoordsFromInput(trimmed) : null;

  const exact = known.find((p) => {
    const owned = (p.ownedName || '').trim().toLowerCase();
    const scraped = (p.scrapedName || '').trim().toLowerCase();
    const url = (p.googleMapsUrl || '').trim().toLowerCase();
    const candidateCidMatch = url.match(/!1s(0x[a-f0-9]+:0x[a-f0-9]+)/i);
    const candidateCid = candidateCidMatch?.[1] || '';

    if (inputCid && candidateCid && inputCid !== candidateCid) {
      return false;
    }

    if (p.id && p.id.toLowerCase() === lower) return true;
    if (url && url === lower) return true;

    if (extractedUrlName) {
      const exactName = (owned && owned === extractedUrlName) || (scraped && scraped === extractedUrlName);
      const safePartial =
        isSafePartialNameMatch(owned, extractedUrlName) ||
        isSafePartialNameMatch(scraped, extractedUrlName);
      if (!exactName && !safePartial) return false;
      if (
        !exactName &&
        urlCoords &&
        typeof p.lat === 'number' &&
        typeof p.lng === 'number' &&
        (Math.abs(p.lat - urlCoords.lat) > 0.005 || Math.abs(p.lng - urlCoords.lng) > 0.005)
      ) {
        return false;
      }
      return true;
    }

    if (!isMapsUrl) {
      return isSafePartialNameMatch(owned, lower) || isSafePartialNameMatch(scraped, lower);
    }
    return false;
  });
  if (exact) return exact;

  if (!isMapsUrl && !inputCid && !extractedUrlName) {
    const fallbackParsed = parseCoordsFallback(trimmed);
    if (fallbackParsed) {
      const byNearby = known.find(
        (p) =>
          typeof p.lat === 'number' &&
          typeof p.lng === 'number' &&
          Math.abs(p.lat - fallbackParsed.lat) < 0.00012 &&
          Math.abs(p.lng - fallbackParsed.lng) < 0.00012
      );
      if (byNearby) return byNearby;
    }
  }

  return null;
}

export async function resolveShortMapsUrl(rawInput: string): Promise<string | null> {
  let current = rawInput.trim();
  if (!/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(current)) {
    return null;
  }

  for (let hop = 0; hop < 4; hop += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const response = await fetch(current, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const location = response.headers.get('location');
      if (location && response.status >= 300 && response.status < 400) {
        const nextUrl = new URL(location, current).toString();
        if (nextUrl.includes('/sorry/')) {
          try {
            const parsedSorry = new URL(nextUrl);
            const cont = parsedSorry.searchParams.get('continue');
            if (cont && /^https?:\/\/[^/]*google\.[^/]+\/maps/i.test(cont)) {
              return cont;
            }
          } catch {
            // ignore parse error
          }
          return current !== rawInput.trim() ? current : null;
        }
        current = nextUrl;
        if (
          /google\.com\/maps\/place\//i.test(current) ||
          extractHexCidFromMapsUrl(current)
        ) {
          return current;
        }
        continue;
      }

      if (response.url && !response.url.includes('/sorry/')) {
        return response.url;
      }
      return current !== rawInput.trim() ? current : null;
    } catch {
      return current !== rawInput.trim() ? current : null;
    } finally {
      clearTimeout(timer);
    }
  }
  return current !== rawInput.trim() ? current : null;
}

export function getServerGoogleMapsApiKey(): string {
  return (process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
}

async function fetchEmbedHtmlText(embedUrl: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(embedUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'vi-VN,vi;q=0.9,en;q=0.8'
      }
    });
    if (!resp.ok) return null;
    return await resp.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveGoogleMapsEmbed(targetInput: string, originalMapsUrl?: string | null) {
  const cid = extractHexCidFromMapsUrl(targetInput);
  const decimalCid = hexCidToDecimalString(cid);
  const queryFromUrl = extractPlaceQueryFromMapsUrl(targetInput);
  const rawCoords = extractRawCoordsFromInput(targetInput);
  const resolvedMapsUrl = /^https?:\/\//i.test(targetInput) ? targetInput : originalMapsUrl || null;

  const candidateEmbedUrls: string[] = [];
  if (decimalCid) {
    candidateEmbedUrls.push(`https://maps.google.com/maps?cid=${decimalCid}&hl=vi&output=embed`);
  }
  if (queryFromUrl) {
    if (!/(hà nội|ha noi|hoàn kiếm|hoan kiem)/i.test(queryFromUrl)) {
      candidateEmbedUrls.push(
        `https://maps.google.com/maps?q=${encodeURIComponent(`${queryFromUrl}, Hoàn Kiếm, Hà Nội`)}&hl=vi&output=embed`
      );
    }
    candidateEmbedUrls.push(
      `https://maps.google.com/maps?q=${encodeURIComponent(queryFromUrl)}&hl=vi&output=embed`
    );
  }
  if (!/^https?:\/\//i.test(targetInput) && targetInput.trim().length >= 2) {
    candidateEmbedUrls.push(
      `https://maps.google.com/maps?q=${encodeURIComponent(`${targetInput.trim()}, Hoàn Kiếm, Hà Nội`)}&hl=vi&output=embed`
    );
  }

  const visitedCids = new Set<string>();
  let fetchCount = 0;

  for (const embedUrl of candidateEmbedUrls) {
    if (fetchCount >= 6) break;
    fetchCount += 1;
    const html = await fetchEmbedHtmlText(embedUrl);
    if (!html) continue;

    const parsed = parseGoogleMapsEmbedHtml(html, resolvedMapsUrl);
    if (parsed) return parsed;

    const candidateCids = extractCandidateDecimalCidsFromEmbedHtml(
      html,
      rawCoords?.lat ?? null,
      rawCoords?.lng ?? null
    );
    for (const decCid of candidateCids) {
      if (visitedCids.has(decCid) || fetchCount >= 6) continue;
      visitedCids.add(decCid);
      fetchCount += 1;
      const cidHtml = await fetchEmbedHtmlText(
        `https://maps.google.com/maps?cid=${decCid}&hl=vi&output=embed`
      );
      if (!cidHtml) continue;
      const cidParsed = parseGoogleMapsEmbedHtml(cidHtml, resolvedMapsUrl);
      if (!cidParsed) continue;
      if (
        rawCoords &&
        (Math.abs(cidParsed.rawLat - rawCoords.lat) > 0.03 ||
          Math.abs(cidParsed.rawLng - rawCoords.lng) > 0.03)
      ) {
        continue;
      }
      return cidParsed;
    }
  }
  return null;
}

async function fetchPlacesApiV1Details(googlePlaceId: string) {
  const apiKey = getServerGoogleMapsApiKey();
  if (!apiKey || !googlePlaceId) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(googlePlaceId)}?languageCode=vi`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask':
          'id,displayName,formattedAddress,location,rating,userRatingCount,priceLevel,priceRange,regularOpeningHours,nationalPhoneNumber,websiteUri,primaryTypeDisplayName,photos,reviews'
      }
    });
    if (!resp.ok) return null;
    const json = (await resp.json()) as Record<string, unknown>;
    return mapGooglePlacesApiV1Enrichment(json, '/api/gmaps-photo?name=');
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function reverseGeocodeNominatimAddress(lat: number, lng: number): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=vi`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'RealLocalHoanKiem/1.0'
      }
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      display_name?: string;
      address?: { house_number?: string; road?: string; suburb?: string; city?: string };
    };
    if (data.address?.road) {
      const parts = [
        [data.address.house_number, data.address.road].filter(Boolean).join(' '),
        data.address.suburb || 'Hoàn Kiếm',
        'Hà Nội'
      ].filter(Boolean);
      return cleanStreetAddress(parts.join(', '));
    }
    return data.display_name ? cleanStreetAddress(data.display_name) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface ScrapeGmapsResult {
  status: number;
  body: Record<string, unknown>;
}

export async function scrapeGmapsInput(
  rawInputValue: unknown,
  options?: { runPythonFallback?: (target: string) => Promise<Record<string, unknown> | null> }
): Promise<ScrapeGmapsResult> {
  const rawInput = typeof rawInputValue === 'string' ? rawInputValue.trim() : '';
  if (!rawInput || rawInput.length > 600) {
    return {
      status: 400,
      body: { ok: false, error: 'Please provide a Google Maps URL or place name.' }
    };
  }

  const cacheKey = rawInput.toLowerCase();
  const cached = scrapeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { status: 200, body: cached.payload };
  }

  // 1. Pure coordinate pairs ("21.0336, 105.8465") resolve instantaneously
  const isPlainCoords = /^-?\d{1,3}\.\d+\s*[,;\s]\s*-?\d{1,3}\.\d+$/.test(rawInput);
  if (isPlainCoords) {
    const coordPlace = parseCoordsFallback(rawInput);
    if (coordPlace) {
      const nominatimAddr = await reverseGeocodeNominatimAddress(coordPlace.lat, coordPlace.lng);
      const zone = inferZoneFromAddress(nominatimAddr || '', coordPlace.lat, coordPlace.lng);
      return {
        status: 200,
        body: {
          ok: true,
          engine: 'coordinates',
          place: {
            ...coordPlace,
            address: nominatimAddr || coordPlace.address,
            zone,
            recentReviews: [],
            images: []
          }
        }
      };
    }
  }

  // 2. Match against curated verified Hoàn Kiếm dataset first
  const directKnown = findKnownScrapedPlace(rawInput);
  if (directKnown) {
    return {
      status: 200,
      body: { ok: true, engine: 'scraped-directory', place: directKnown }
    };
  }

  // 3. Resolve shortened maps.app.goo.gl / goo.gl/maps URLs via manual redirect inspection
  const redirectedUrl = await resolveShortMapsUrl(rawInput);
  const effectiveTarget = redirectedUrl || rawInput;
  if (redirectedUrl) {
    const matchedAfterRedirect = findKnownScrapedPlace(redirectedUrl);
    if (matchedAfterRedirect) {
      return {
        status: 200,
        body: { ok: true, engine: 'scraped-directory', place: matchedAfterRedirect }
      };
    }
  }

  // 4. Fetch live Google Maps Embed data (works completely FREE without API key!)
  const embedPlace = await fetchLiveGoogleMapsEmbed(effectiveTarget, rawInput);
  if (embedPlace) {
    const matchedByName = findKnownScrapedPlace(embedPlace.scrapedName, embedPlace.cid);
    if (matchedByName) {
      return {
        status: 200,
        body: {
          ok: true,
          engine: 'scraped-directory',
          place: {
            ...matchedByName,
            rating: embedPlace.rating ?? matchedByName.rating,
            reviewCount: embedPlace.reviewCount ?? matchedByName.reviewCount,
            googleReviewsText: embedPlace.googleReviewsText ?? matchedByName.googleReviewsText,
            openHours: embedPlace.openHours ?? matchedByName.openHours,
            phone: embedPlace.phone ?? matchedByName.phone,
            website: embedPlace.website ?? matchedByName.website,
            googleMapsUrl: effectiveTarget
          }
        }
      };
    }

    const placesApiEnrichment = embedPlace.googlePlaceId
      ? await fetchPlacesApiV1Details(embedPlace.googlePlaceId)
      : null;

    const mergedLive = {
      ...embedPlace,
      forceReplaceFromLink: true,
      scrapedName: placesApiEnrichment?.scrapedName || embedPlace.scrapedName,
      address: placesApiEnrichment?.address || embedPlace.address,
      rating: placesApiEnrichment?.rating ?? embedPlace.rating,
      reviewCount: placesApiEnrichment?.reviewCount ?? embedPlace.reviewCount,
      googleReviewsText: placesApiEnrichment?.googleReviewsText || embedPlace.googleReviewsText,
      googleCategory: placesApiEnrichment?.googleCategory || embedPlace.googleCategory,
      openHours: placesApiEnrichment?.openHours || embedPlace.openHours,
      phone: placesApiEnrichment?.phone || embedPlace.phone,
      website: placesApiEnrichment?.website || embedPlace.website,
      priceRange: placesApiEnrichment?.priceRange || embedPlace.priceRange,
      priceLevel: placesApiEnrichment?.priceLevel ?? embedPlace.priceLevel,
      images: placesApiEnrichment?.images?.length ? placesApiEnrichment.images : [],
      imageUrl: placesApiEnrichment?.images?.[0] || null,
      recentReviews: placesApiEnrichment?.recentReviews?.length ? placesApiEnrichment.recentReviews : [],
      googleMapsUrl: /^https?:\/\//i.test(effectiveTarget)
        ? effectiveTarget
        : embedPlace.googleMapsUrl,
      scraperEngine: placesApiEnrichment ? 'GoogleMapsPlacesAPI+Embed' : 'GoogleMapsEmbedLive'
    };

    const payload = {
      ok: true,
      engine: mergedLive.scraperEngine,
      hasPlacesApiKey: Boolean(getServerGoogleMapsApiKey()),
      place: mergedLive
    };
    scrapeCache.set(cacheKey, {
      expiresAt: Date.now() + 10 * 60 * 1000,
      payload
    });
    return { status: 200, body: payload };
  }

  // 5. Optional Python Scrapling fallback (local/container only)
  if (options?.runPythonFallback) {
    try {
      const pyResult = await options.runPythonFallback(effectiveTarget);
      if (pyResult) {
        return { status: 200, body: pyResult };
      }
    } catch {
      // Fall through cleanly to coordinate parser
    }
  }

  // 6. Coordinate + OSM Nominatim fallback
  const fallback = parseCoordsFallback(effectiveTarget);
  if (fallback) {
    const nominatimAddr = await reverseGeocodeNominatimAddress(fallback.lat, fallback.lng);
    const address = nominatimAddr || fallback.address;
    const zone = inferZoneFromAddress(address, fallback.lat, fallback.lng);
    const inferred = inferDishAndTaxonomy(fallback.scrapedName || '', null, null);
    return {
      status: 200,
      body: {
        ok: true,
        engine: 'fallback-coords',
        hasPlacesApiKey: Boolean(getServerGoogleMapsApiKey()),
        place: {
          ...fallback,
          address,
          zone,
          featuredDish: inferred.featuredDish,
          cuisines: inferred.cuisines,
          mealTypes: inferred.mealTypes,
          priceLevel: inferred.priceLevel,
          dishes: [inferred.featuredDish],
          recentReviews: [],
          images: [],
          googleMapsUrl: /^https?:\/\//i.test(effectiveTarget) ? effectiveTarget : fallback.googleMapsUrl
        }
      }
    };
  }

  return {
    status: 422,
    body: {
      ok: false,
      error: 'Could not extract a matching Hoan Kiem place or coordinates from that input.'
    }
  };
}

export interface GmapsPhotoResult {
  status: number;
  contentType?: string;
  buffer?: Buffer;
  errorBody?: Record<string, unknown>;
}

export async function fetchGmapsPhoto(rawNameInput: unknown): Promise<GmapsPhotoResult> {
  const rawName = typeof rawNameInput === 'string' ? rawNameInput.trim() : '';
  if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(rawName)) {
    return { status: 400, errorBody: { ok: false, error: 'Invalid Google Places photo resource.' } };
  }
  const apiKey = getServerGoogleMapsApiKey();
  if (!apiKey) {
    return { status: 503, errorBody: { ok: false, error: 'Google Maps Places API key is not configured.' } };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const mediaUrl = `https://places.googleapis.com/v1/${rawName}/media?maxWidthPx=900&key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(mediaUrl, { signal: controller.signal });
    if (!upstream.ok) {
      return { status: upstream.status };
    }
    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    const buffer = Buffer.from(await upstream.arrayBuffer());
    return { status: 200, contentType, buffer };
  } catch (err) {
    console.error('[gmapsService] Failed to fetch photo:', err);
    return { status: 502 };
  } finally {
    clearTimeout(timer);
  }
}