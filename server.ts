import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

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

function findKnownScrapedPlace(rawInput: string): ServerScrapedPlace | null {
  const known = loadKnownScrapedPlaces();
  if (known.length === 0) return null;
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  const cidMatch = trimmed.match(/!1s(0x[a-f0-9]+:0x[a-f0-9]+)/i);
  if (cidMatch?.[1]) {
    const cid = cidMatch[1].toLowerCase();
    const byCid = known.find((p) => (p.googleMapsUrl || '').toLowerCase().includes(cid));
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

  const exact = known.find((p) => {
    const owned = (p.ownedName || '').trim().toLowerCase();
    const scraped = (p.scrapedName || '').trim().toLowerCase();
    const url = (p.googleMapsUrl || '').trim().toLowerCase();
    return (
      (p.id && p.id.toLowerCase() === lower) ||
      (owned && (owned === lower || lower.includes(owned) || (extractedUrlName && extractedUrlName.includes(owned)))) ||
      (scraped && (scraped === lower || lower.includes(scraped) || (extractedUrlName && extractedUrlName.includes(scraped)))) ||
      (url && url === lower)
    );
  });
  if (exact) return exact;

  const fallbackParsed = parseCoordsFallback(trimmed);
  if (fallbackParsed) {
    const byNearby = known.find(
      (p) =>
        typeof p.lat === 'number' &&
        typeof p.lng === 'number' &&
        Math.abs(p.lat - fallbackParsed.lat) < 0.0006 &&
        Math.abs(p.lng - fallbackParsed.lng) < 0.0006
    );
    if (byNearby) return byNearby;
  }

  return null;
}

async function resolveShortMapsUrl(rawInput: string): Promise<string | null> {
  const trimmed = rawInput.trim();
  if (!/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//i.test(trimmed)) {
    return null;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(trimmed, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; RealLocalHoanKiem/1.0)'
      }
    });
    return response.url || null;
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

  app.post('/api/scrape-gmaps', async (req, res) => {
    const rawInput = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    if (!rawInput || rawInput.length > 600) {
      res.status(400).json({ ok: false, error: 'Please provide a Google Maps URL or place name.' });
      return;
    }

    // Pure coordinate pairs ("21.0336, 105.8465") resolve instantaneously without launching a browser
    const isPlainCoords = /^-?\d{1,3}\.\d+\s*[,;\s]\s*-?\d{1,3}\.\d+$/.test(rawInput);
    if (isPlainCoords) {
      const coordPlace = parseCoordsFallback(rawInput);
      if (coordPlace) {
        res.json({ ok: true, engine: 'coordinates', place: coordPlace });
        return;
      }
    }

    // Resolve known spots from our verified Hoan Kiem dataset immediately
    const directKnown = findKnownScrapedPlace(rawInput);
    if (directKnown) {
      res.json({ ok: true, engine: 'scraped-directory', place: directKnown });
      return;
    }

    // Resolve shortened maps.app.goo.gl URLs natively in Node
    const redirectedUrl = await resolveShortMapsUrl(rawInput);
    if (redirectedUrl) {
      const matchedAfterRedirect = findKnownScrapedPlace(redirectedUrl);
      if (matchedAfterRedirect) {
        res.json({ ok: true, engine: 'scraped-directory', place: matchedAfterRedirect });
        return;
      }
      const redirectedCoords = parseCoordsFallback(redirectedUrl);
      if (redirectedCoords) {
        res.json({
          ok: true,
          engine: 'fallback-coords',
          place: { ...redirectedCoords, googleMapsUrl: redirectedUrl }
        });
        return;
      }
    }

    const pythonAvailable = fs.existsSync(VENV_PYTHON) && fs.existsSync(SCRAPER_SCRIPT);
    if (pythonAvailable) {
      try {
        const result = await runScraplingLookup(redirectedUrl || rawInput);
        res.json(result);
        return;
      } catch {
        // Fall through cleanly to coordinate parser
      }
    }

    const fallback = parseCoordsFallback(redirectedUrl || rawInput);
    if (fallback) {
      res.json({ ok: true, engine: 'fallback-coords', place: fallback });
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
