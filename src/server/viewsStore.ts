import fs from 'node:fs';
import path from 'node:path';

const VIEWS_FILE = path.join(process.cwd(), 'data', 'views.json');
const SAFE_PLACE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export interface ServerViewsState {
  totalViews: number;
  placeViews: Record<string, number>;
  updatedAt: string;
}

export function loadInitialViewsState(): ServerViewsState {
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
let persistViewsTimer: ReturnType<typeof setTimeout> | null = null;

function schedulePersistViews() {
  if (persistViewsTimer) return;
  persistViewsTimer = setTimeout(() => {
    persistViewsTimer = null;
    try {
      fs.mkdirSync(path.dirname(VIEWS_FILE), { recursive: true });
      fs.writeFileSync(VIEWS_FILE, JSON.stringify(viewsState, null, 2), 'utf8');
    } catch {
      // Ignore write failures in read-only serverless environments
    }
  }, 800);
}

export function getViewsPayload(activeViewers = 1) {
  return {
    totalViews: viewsState.totalViews,
    activeViewers: Math.max(1, activeViewers),
    placeViews: viewsState.placeViews,
    updatedAt: viewsState.updatedAt
  };
}

export function recordViewHit(rawPlaceIdInput: unknown, rawBaseInput: unknown, activeViewers = 1) {
  const rawPlaceId = typeof rawPlaceIdInput === 'string' ? rawPlaceIdInput.trim() : '';
  const placeId = SAFE_PLACE_ID_RE.test(rawPlaceId) ? rawPlaceId : '';
  const rawBase = Number(rawBaseInput);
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
  return getViewsPayload(activeViewers);
}