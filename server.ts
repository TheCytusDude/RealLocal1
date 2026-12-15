import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  cleanStreetAddress,
  extractCandidateDecimalCidsFromEmbedHtml,
  extractHexCidFromMapsUrl,
  extractMapsPreviewPlaceUrl,
  extractPlaceQueryFromMapsUrl,
  hexCidToDecimalString,
  inferDishAndTaxonomy,
  mapGooglePlacesApiV1Enrichment,
  parseGoogleMapsEmbedHtml,
  parseGoogleMapsPreviewJson
} from './src/utils/gmapsEmbedParser.ts';
import { inferZoneFromAddress } from './src/utils/scraplingGmaps.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '--port' && args[i + 1]) {
      const parsed = Number(args[i + 1]);
      if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) return parsed;
    } else if (arg.startsWith('--port=')) {
      const parsed = Number(arg.slice('--port='.length));
      if (Number.isInteger(parsed) && parsed > 0 && parsed <= 65535) return parsed;
    }
  }
  const envPort = Number(process.env.PORT || 3000);
  return Number.isInteger(envPort) && envPort > 0 && envPort <= 65535 ? envPort : 3000;
}

const PORT = resolvePort();
const distDir = path.join(__dirname, 'dist');
const distIndexFile = path.join(distDir, 'index.html');
const isStartScript = process.env.npm_lifecycle_event === 'start';
const isProduction =
  process.env.NODE_ENV === 'production' ||
  ((isStartScript || process.env.NODE_ENV !== 'development') && fs.existsSync(distIndexFile));

const SCRAPER_SCRIPT = path.join(__dirname, 'scripts', 'scrape_gmaps_scrapling.py');
const VENV_PYTHON = '/tmp/scrapling_venv/bin/python';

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
const inFlightScrapes = new Map<string, Promise<Record<string, unknown>>>();

const VIEWS_FILE = path.join(__dirname, 'data', 'views.json');
const SAFE_PLACE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

interface ServerViewsState {
  totalViews: number;
  placeViews: Record<string, number>;
  updatedAt: string;
}

function loadInitialViewsState(): ServerViewsState {
  const fallback: ServerViewsState = {
    totalViews: 4820,
    placeViews: {
      'place-1': 612,
      'place-2': 745,
      'place-3': 534,
      'place-4': 688,
      'place-5': 890,
      'place-6': 418,
      'place-20': 933
    },
    updatedAt: new Date().toISOString()
  };

  try {
    if (fs.existsSync(VIEWS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(VIEWS_FILE, 'utf8')) as Partial<ServerViewsState>;
      if (parsed && typeof parsed.totalViews === 'number') {
        return {
          totalViews: Math.max(1, Math.round(parsed.totalViews)),
          placeViews:
            parsed.placeViews && typeof parsed.placeViews === 'object' ? parsed.placeViews : fallback.placeViews,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
        };
      }
    }
  } catch {
    // Use fallback if file doesn't exist or is unreadable
  }
  return fallback;
}

const viewsState: ServerViewsState = loadInitialViewsState();
const sseClients = new Set<express.Response>();
let persistViewsTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersistViews() {
  if (persistViewsTimer) return;
  persistViewsTimer = setTimeout(() => {
    persistViewsTimer = null;
    try {
      fs.mkdirSync(path.dirname(VIEWS_FILE), { recursive: true });
      fs.writeFileSync(VIEWS_FILE, JSON.stringify(viewsState, null, 2), 'utf8');
    } catch {
      // Ignore write failures in read-only environments
    }
  }, 800);
}

function getViewsPayload() {
  return {
    totalViews: viewsState.totalViews,
    activeViewers: Math.max(1, sseClients.size),
    placeViews: viewsState.placeViews,
    updatedAt: viewsState.updatedAt
  };
}

function broadcastViewsUpdate() {
  const payload = `data: ${JSON.stringify(getViewsPayload())}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function findPythonExecutable(): string {
  if (fs.existsSync(VENV_PYTHON)) return VENV_PYTHON;
  return 'python3';
}

function findChromeExecutable(): string | undefined {
  if (process.env.SCRAPLING_EXECUTABLE_PATH && fs.existsSync(process.env.SCRAPLING_EXECUTABLE_PATH)) {
    return process.env.SCRAPLING_EXECUTABLE_PATH;
  }
  const direct = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
  if (fs.existsSync(direct)) return direct;
  const known = '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell';
  if (fs.existsSync(known)) return known;
  return undefined;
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

function parseCoordsFallback(rawInput: string) {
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

function runScraplingLookup(input: string): Promise<Record<string, unknown>> {
  const cacheKey = input.trim().toLowerCase();
  const cached = scrapeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.payload);
  }

  const existingFlight = inFlightScrapes.get(cacheKey);
  if (existingFlight) {
    return existingFlight;
  }

  const promise = new Promise<Record<string, unknown>>((resolve, reject) => {
    const pythonBin = findPythonExecutable();
    const chromePath = findChromeExecutable();
    const env = {
      ...process.env,
      ...(chromePath ? { SCRAPLING_EXECUTABLE_PATH: chromePath } : {})
    };

    const child = spawn(pythonBin, [SCRAPER_SCRIPT, '--json', '--input', input], {
      cwd: __dirname,
      env
    });

    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('Scrapling lookup timed out'));
    }, 35000);

    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      const lines = stdout
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.startsWith('{'));
      const lastJson = lines[lines.length - 1];
      if (code === 0 && lastJson) {
        try {
          const parsed = JSON.parse(lastJson) as Record<string, unknown>;
          if (parsed && parsed.ok && parsed.place) {
            scrapeCache.set(cacheKey, {
              expiresAt: Date.now() + 10 * 60 * 1000,
              payload: parsed
            });
            resolve(parsed);
            return;
          }
        } catch {
          // fall through
        }
      }
      reject(new Error(stderr.trim() || `Scrapling exited with code ${code}`));
    });
  }).finally(() => {
    inFlightScrapes.delete(cacheKey);
  });

  inFlightScrapes.set(cacheKey, promise);
  return promise;
}

const SCRAPED_PLACES_FILE = path.join(__dirname, 'src', 'data', 'scrapedOwnedPlaces.json');

interface ServerScrapedPlace {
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
function loadKnownScrapedPlaces(): ServerScrapedPlace[] {
  if (cachedKnownPlaces) return cachedKnownPlaces;
  try {
    if (fs.existsSync(SCRAPED_PLACES_FILE)) {
      const raw = JSON.parse(fs.readFileSync(SCRAPED_PLACES_FILE, 'utf8'));
      if (Array.isArray(raw)) {
        cachedKnownPlaces = raw as ServerScrapedPlace[];
        return cachedKnownPlaces;
      }
    }
  } catch {
    // ignore read failure
  }
  return [];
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

function findKnownScrapedPlace(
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

    // Never match two Google Maps listings that explicitly carry different CIDs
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

  // Only fall back to coordinate proximity for bare coordinate inputs ("21.0335, 105.8545"),
  // NEVER for Google Maps place URLs or CIDs (Old Quarter has many distinct stalls within 50m).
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

async function resolveShortMapsUrl(rawInput: string): Promise<string | null> {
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

function getServerGoogleMapsApiKey(): string {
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

    // Categorical / multi-branch responses put candidate decimal CIDs + coordinates in root[5][3][0][4]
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

const DESKTOP_CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function fetchGooglePageText(pageUrl: string, timeoutMs = 8000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(pageUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': DESKTOP_CHROME_UA,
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

async function fetchLiveGoogleMapsPreviewEnrichment(
  targetUrl: string,
  decimalCid?: string | null
) {
  const pageCandidates: string[] = [];
  if (/^https?:\/\/[^/]*google\.[^/]+\/maps\/place\//i.test(targetUrl)) {
    try {
      const parsed = new URL(targetUrl);
      if (!parsed.searchParams.has('hl')) {
        parsed.searchParams.set('hl', 'vi');
      }
      pageCandidates.push(parsed.toString());
    } catch {
      pageCandidates.push(targetUrl);
    }
  }
  if (decimalCid && /^\d{8,25}$/.test(decimalCid)) {
    pageCandidates.push(`https://www.google.com/maps?cid=${decimalCid}&hl=vi`);
  }

  for (const pageUrl of pageCandidates) {
    const html = await fetchGooglePageText(pageUrl, 8500);
    if (!html) continue;
    const previewUrl = extractMapsPreviewPlaceUrl(html);
    if (!previewUrl) continue;
    const previewBody = await fetchGooglePageText(previewUrl, 8500);
    if (!previewBody) continue;
    const parsed = parseGoogleMapsPreviewJson(previewBody);
    if (parsed && (parsed.images.length > 0 || parsed.recentReviews.length > 0 || parsed.scrapedName)) {
      return parsed;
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

async function reverseGeocodeNominatimAddress(lat: number, lng: number): Promise<string | null> {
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

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'scrapling',
      pythonAvailable: fs.existsSync(VENV_PYTHON),
      scriptAvailable: fs.existsSync(SCRAPER_SCRIPT)
    });
  });

  app.get('/api/views', (_req, res) => {
    res.json(getViewsPayload());
  });

  app.get('/api/views/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    sseClients.add(res);
    res.write(`data: ${JSON.stringify(getViewsPayload())}\n\n`);
    broadcastViewsUpdate();

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
      broadcastViewsUpdate();
    });
  });

  app.post('/api/views/hit', (req, res) => {
    const rawPlaceId = typeof req.body?.placeId === 'string' ? req.body.placeId.trim() : '';
    const placeId = SAFE_PLACE_ID_RE.test(rawPlaceId) ? rawPlaceId : '';
    const rawBase = Number(req.body?.baseViews);
    const boundedBase =
      Number.isFinite(rawBase) && rawBase >= 120 && rawBase <= 100000
        ? Math.round(rawBase)
        : 140;

    viewsState.totalViews += 1;
    if (placeId) {
      const current = viewsState.placeViews[placeId];
      viewsState.placeViews[placeId] =
        typeof current === 'number' && Number.isFinite(current) && current > 0
          ? current + 1
          : boundedBase + 1;
    }
    viewsState.updatedAt = new Date().toISOString();
    schedulePersistViews();
    broadcastViewsUpdate();

    res.json(getViewsPayload());
  });

  app.get('/api/gmaps-photo', async (req, res) => {
    const rawName = typeof req.query?.name === 'string' ? req.query.name.trim() : '';
    if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(rawName)) {
      res.status(400).json({ ok: false, error: 'Invalid Google Places photo resource.' });
      return;
    }
    const apiKey = getServerGoogleMapsApiKey();
    if (!apiKey) {
      res.status(503).json({ ok: false, error: 'Google Maps Places API key is not configured.' });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const mediaUrl = `https://places.googleapis.com/v1/${rawName}/media?maxWidthPx=900&key=${encodeURIComponent(apiKey)}`;
      const upstream = await fetch(mediaUrl, { signal: controller.signal });
      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }
      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
    } catch {
      res.status(502).end();
    } finally {
      clearTimeout(timer);
    }
  });

  app.post('/api/scrape-gmaps', async (req, res) => {
    const rawInput = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    if (!rawInput || rawInput.length > 600) {
      res.status(400).json({ ok: false, error: 'Please provide a Google Maps URL or place name.' });
      return;
    }

    const cacheKey = rawInput.toLowerCase();
    const cached = scrapeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    // 1. Pure coordinate pairs ("21.0336, 105.8465") resolve instantaneously
    const isPlainCoords = /^-?\d{1,3}\.\d+\s*[,;\s]\s*-?\d{1,3}\.\d+$/.test(rawInput);
    if (isPlainCoords) {
      const coordPlace = parseCoordsFallback(rawInput);
      if (coordPlace) {
        const nominatimAddr = await reverseGeocodeNominatimAddress(coordPlace.lat, coordPlace.lng);
        const zone = inferZoneFromAddress(nominatimAddr || '', coordPlace.lat, coordPlace.lng);
        res.json({
          ok: true,
          engine: 'coordinates',
          place: {
            ...coordPlace,
            address: nominatimAddr || coordPlace.address,
            zone,
            recentReviews: [],
            images: []
          }
        });
        return;
      }
    }

    // 2. Match against curated verified Hoàn Kiếm dataset first (includes real photos, prices, and reviews)
    const directKnown = findKnownScrapedPlace(rawInput);
    if (directKnown) {
      res.json({ ok: true, engine: 'scraped-directory', place: directKnown });
      return;
    }

    // 3. Resolve shortened maps.app.goo.gl / goo.gl/maps URLs via manual redirect inspection (avoids /sorry CAPTCHA)
    const redirectedUrl = await resolveShortMapsUrl(rawInput);
    const effectiveTarget = redirectedUrl || rawInput;
    if (redirectedUrl) {
      const matchedAfterRedirect = findKnownScrapedPlace(redirectedUrl);
      if (matchedAfterRedirect) {
        res.json({ ok: true, engine: 'scraped-directory', place: matchedAfterRedirect });
        return;
      }
    }

    // 4. Fetch live Google Maps Embed data (works completely FREE without API key!)
    const embedPlace = await fetchLiveGoogleMapsEmbed(effectiveTarget, rawInput);
    if (embedPlace) {
      // Re-check curated dataset by extracted name + CID (refuses match if CIDs differ)
      const matchedByName = findKnownScrapedPlace(embedPlace.scrapedName, embedPlace.cid);
      if (matchedByName) {
        res.json({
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
        });
        return;
      }

      // Enrich in parallel: Free Google Maps /maps/preview/place (real photos, diner reviews, VND price range)
      // plus optional Google Places API (New) if a server API key is configured.
      const [previewEnrichment, placesApiEnrichment] = await Promise.all([
        fetchLiveGoogleMapsPreviewEnrichment(effectiveTarget, embedPlace.decimalCid),
        embedPlace.googlePlaceId
          ? fetchPlacesApiV1Details(embedPlace.googlePlaceId)
          : Promise.resolve(null)
      ]);

      const mergedImages =
        placesApiEnrichment?.images?.length
          ? placesApiEnrichment.images
          : previewEnrichment?.images?.length
          ? previewEnrichment.images
          : [];
      const mergedReviews =
        placesApiEnrichment?.recentReviews?.length
          ? placesApiEnrichment.recentReviews
          : previewEnrichment?.recentReviews?.length
          ? previewEnrichment.recentReviews
          : [];

      const mergedLive = {
        ...embedPlace,
        forceReplaceFromLink: true,
        scrapedName: placesApiEnrichment?.scrapedName || embedPlace.scrapedName || previewEnrichment?.scrapedName,
        address: placesApiEnrichment?.address || embedPlace.address || previewEnrichment?.address,
        rating: placesApiEnrichment?.rating ?? embedPlace.rating ?? previewEnrichment?.rating,
        reviewCount: placesApiEnrichment?.reviewCount ?? embedPlace.reviewCount ?? previewEnrichment?.reviewCount,
        googleReviewsText:
          placesApiEnrichment?.googleReviewsText ||
          embedPlace.googleReviewsText ||
          previewEnrichment?.googleReviewsText,
        googleCategory:
          placesApiEnrichment?.googleCategory ||
          embedPlace.googleCategory ||
          previewEnrichment?.googleCategory,
        openHours:
          placesApiEnrichment?.openHours || embedPlace.openHours || previewEnrichment?.openHours,
        phone: placesApiEnrichment?.phone || embedPlace.phone || previewEnrichment?.phone,
        website: placesApiEnrichment?.website || embedPlace.website || previewEnrichment?.website,
        priceRange:
          placesApiEnrichment?.priceRange ||
          previewEnrichment?.priceRange ||
          embedPlace.priceRange,
        priceLevel:
          placesApiEnrichment?.priceLevel ??
          previewEnrichment?.priceLevel ??
          embedPlace.priceLevel,
        images: mergedImages,
        imageUrl: mergedImages[0] || null,
        recentReviews: mergedReviews,
        googleMapsUrl: /^https?:\/\//i.test(effectiveTarget)
          ? effectiveTarget
          : embedPlace.googleMapsUrl,
        scraperEngine: placesApiEnrichment
          ? 'GoogleMapsPlacesAPI+Embed'
          : previewEnrichment?.images?.length
          ? 'GoogleMapsPreview+EmbedLive'
          : 'GoogleMapsEmbedLive'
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
      res.json(payload);
      return;
    }

    // 5. Optional Python Scrapling fallback if installed in container
    const pythonAvailable = fs.existsSync(VENV_PYTHON) && fs.existsSync(SCRAPER_SCRIPT);
    if (pythonAvailable) {
      try {
        const result = await runScraplingLookup(effectiveTarget);
        res.json(result);
        return;
      } catch {
        // Fall through cleanly to coordinate parser
      }
    }

    // 6. Coordinate + OSM Nominatim fallback when only coordinates/place-path exist
    const fallback = parseCoordsFallback(effectiveTarget);
    if (fallback) {
      const nominatimAddr = await reverseGeocodeNominatimAddress(fallback.lat, fallback.lng);
      const address = nominatimAddr || fallback.address;
      const zone = inferZoneFromAddress(address, fallback.lat, fallback.lng);
      const inferred = inferDishAndTaxonomy(fallback.scrapedName || '', null, null);
      res.json({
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
      });
      return;
    }

    res.status(422).json({
      ok: false,
      error: 'Could not extract a matching Hoan Kiem place or coordinates from that input.'
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR !== 'true'
      },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      if (!fs.existsSync(distIndexFile)) {
        res.status(503).send('Production build missing. Run npm run build first.');
        return;
      }
      res.sendFile(distIndexFile);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    httpServer.close(() => process.exit(0));
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
