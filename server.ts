import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fetchGmapsPhoto, scrapeGmapsInput } from './src/server/gmapsService.ts';
import { runDailyFirecrawlSync } from './src/server/dailySyncService.ts';
import {
  extractClientIp,
  scrapeGmapsRateLimiter,
  verifyCronAuthorization
} from './src/server/apiSecurity.ts';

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

interface CachedScrapeEntry {
  expiresAt: number;
  payload: Record<string, unknown>;
}

const scrapeCache = new Map<string, CachedScrapeEntry>();
const inFlightScrapes = new Map<string, Promise<Record<string, unknown>>>();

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

async function loadVercelSecurityHeaders(): Promise<Array<{ key: string; value: string }>> {
  try {
    const vercelConfigPath = path.join(__dirname, 'vercel.json');
    if (!fs.existsSync(vercelConfigPath)) return [];
    const raw = JSON.parse(fs.readFileSync(vercelConfigPath, 'utf8')) as {
      headers?: Array<{ source?: string; headers?: Array<{ key: string; value: string }> }>;
    };
    const globalRule = raw.headers?.find((rule) => rule.source === '/(.*)');
    return Array.isArray(globalRule?.headers) ? globalRule.headers : [];
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '64kb' }));

  if (isProduction) {
    const securityHeaders = await loadVercelSecurityHeaders();
    if (securityHeaders.length > 0) {
      app.use((_req, res, next) => {
        for (const h of securityHeaders) {
          if (h?.key && typeof h.value === 'string') {
            res.setHeader(h.key, h.value);
          }
        }
        next();
      });
    }
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'scrapling',
      pythonAvailable: fs.existsSync(VENV_PYTHON),
      scriptAvailable: fs.existsSync(SCRAPER_SCRIPT)
    });
  });

  app.get('/api/gmaps-photo', async (req, res) => {
    const result = await fetchGmapsPhoto(req.query?.name);
    if (result.errorBody) {
      res.status(result.status).json(result.errorBody);
      return;
    }
    if (!result.buffer) {
      res.status(result.status).end();
      return;
    }
    res.setHeader('Content-Type', result.contentType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(result.buffer);
  });

  app.post('/api/scrape-gmaps', async (req, res) => {
    const clientIp = extractClientIp(req.headers, req.ip);
    const rate = scrapeGmapsRateLimiter.check(clientIp);
    res.setHeader('X-RateLimit-Limit', String(rate.limit));
    res.setHeader('X-RateLimit-Remaining', String(rate.remaining));
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.setHeader('Cache-Control', 'no-store');
      res.status(429).json({
        ok: false,
        error: 'Too many lookup requests. Please try again shortly.'
      });
      return;
    }
    const pythonAvailable = fs.existsSync(VENV_PYTHON) && fs.existsSync(SCRAPER_SCRIPT);
    const result = await scrapeGmapsInput(req.body?.input, {
      runPythonFallback: pythonAvailable ? runScraplingLookup : undefined
    });
    res.status(result.status).json(result.body);
  });

  app.get('/api/daily-sync', async (req, res) => {
    try {
      const isCron = req.query?.cron === '1';
      const isRefresh = req.query?.refresh === '1';
      const force = isRefresh || isCron;
      if (force) {
        const auth = verifyCronAuthorization(
          String(req.headers.authorization || ''),
          process.env.CRON_SECRET
        );
        if (!auth.ok) {
          res.setHeader('Cache-Control', 'no-store');
          res.status(auth.status).json({ ok: false, error: auth.error });
          return;
        }
      }
      const snapshot = await runDailyFirecrawlSync({
        force,
        bypassCooldown: isCron,
        maxSpots: isCron ? 12 : 6
      });
      res.setHeader('Cache-Control', force ? 'no-store' : 'public, max-age=300');
      res.json({ ok: true, ...snapshot });
    } catch (err) {
      console.error('[server] /api/daily-sync error:', err);
      res.status(500).json({ ok: false, error: 'Failed to load daily price & macro sync.' });
    }
  });

  app.post('/api/daily-sync', async (req, res) => {
    try {
      const auth = verifyCronAuthorization(
        String(req.headers.authorization || ''),
        process.env.CRON_SECRET
      );
      if (!auth.ok) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(auth.status).json({ ok: false, error: auth.error });
        return;
      }
      const placeIds = Array.isArray(req.body?.placeIds)
        ? req.body.placeIds.filter((x: unknown): x is string => typeof x === 'string').slice(0, 10)
        : undefined;
      const snapshot = await runDailyFirecrawlSync({
        force: req.body?.force !== false,
        bypassCooldown: true,
        placeIds
      });
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, ...snapshot });
    } catch (err) {
      console.error('[server] POST /api/daily-sync error:', err);
      res.status(500).json({ ok: false, error: 'Failed to refresh daily sync.' });
    }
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
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});