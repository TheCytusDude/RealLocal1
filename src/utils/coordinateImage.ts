import { GeoCoordinates, Zone } from '../types';
import {
  HOAN_KIEM_BOUNDS,
  HOAN_KIEM_MAP_CENTER,
  clampToHoanKiemBounds,
  isValidHoanKiemCoords
} from './directory';

export type CoordinateImageMode = 'street-map' | 'satellite' | 'nearby-photo';

export interface ParsedGoogleMapsInput {
  lat: number;
  lng: number;
  extractedName?: string;
  wasClamped: boolean;
  sourceUrl?: string;
}

export interface TilePoint {
  zoom: number;
  tileX: number;
  tileY: number;
  pixelXInTile: number;
  pixelYInTile: number;
  exactX: number;
  exactY: number;
}

const DEFAULT_TILE_ZOOM = 17;
const TILE_SIZE = 256;
const MAX_FIRESTORE_IMAGE_LEN = 90000;

const coordinateImageCache = new Map<string, string>();

export function buildCoordinateCacheKey(
  lat: number,
  lng: number,
  mode: CoordinateImageMode = 'street-map'
): string {
  const safe = clampToHoanKiemBounds(lat, lng);
  return `${safe.lat.toFixed(4)},${safe.lng.toFixed(4)}:${mode}`;
}

export function getCachedCoordinateImage(
  lat: number,
  lng: number,
  mode: CoordinateImageMode = 'street-map'
): string | undefined {
  return coordinateImageCache.get(buildCoordinateCacheKey(lat, lng, mode));
}

/**
 * Parses Google Maps share URLs, embed URLs, or raw coordinate strings
 * (e.g. "@21.0336,105.8465", "?q=21.0336,105.8465", "!3d21.0336!4d105.8465", or "21.0336, 105.8465").
 */
export function parseGoogleMapsInput(rawInput: string): ParsedGoogleMapsInput | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  let rawLat: number | null = null;
  let rawLng: number | null = null;
  let extractedName: string | undefined;

  // 1. Extract optional place name from /maps/place/<Name>/...
  const placeNameMatch = trimmed.match(/\/maps\/place\/([^/@?]+)/i);
  if (placeNameMatch && placeNameMatch[1]) {
    try {
      const decoded = decodeURIComponent(placeNameMatch[1].replace(/\+/g, ' ')).trim();
      if (decoded && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(decoded)) {
        extractedName = decoded.slice(0, 120);
      }
    } catch {
      // Ignore malformed URI component
    }
  }

  // 2. Priority: Exact pin coordinates (!3dLAT!4dLNG) inside Google Maps place/embed URLs
  const pbMatch = trimmed.match(/!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if (pbMatch) {
    rawLat = Number(pbMatch[1]);
    rawLng = Number(pbMatch[2]);
  }

  // 3. Next: @lat,lng viewport/pin token in Google Maps URLs
  if (rawLat === null || rawLng === null) {
    const atMatch = trimmed.match(/@(-?\d{1,3}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/);
    if (atMatch) {
      rawLat = Number(atMatch[1]);
      rawLng = Number(atMatch[2]);
    }
  }

  // 4. Next: ?q=lat,lng or ?ll=lat,lng or destination=lat,lng
  if (rawLat === null || rawLng === null) {
    const queryCoordMatch = trimmed.match(
      /[?&](?:q|ll|query|center|destination)=(-?\d{1,3}(?:\.\d+)?)(?:%2C|,)\s*(-?\d{1,3}(?:\.\d+)?)/i
    );
    if (queryCoordMatch) {
      rawLat = Number(queryCoordMatch[1]);
      rawLng = Number(queryCoordMatch[2]);
    }
  }

  // 5. Next: Raw "lat, lng" or "lat lng" text
  if (rawLat === null || rawLng === null) {
    const plainMatch = trimmed.match(
      /(-?\d{1,3}\.\d{3,})[\s,;]+(-?\d{1,3}\.\d{3,})/
    );
    if (plainMatch) {
      rawLat = Number(plainMatch[1]);
      rawLng = Number(plainMatch[2]);
    }
  }

  if (
    rawLat === null ||
    rawLng === null ||
    !Number.isFinite(rawLat) ||
    !Number.isFinite(rawLng)
  ) {
    return null;
  }

  // Handle accidental swapped lng, lat (Hanoi lng ~105.8, lat ~21.0)
  if (rawLat > 90 && rawLng >= -90 && rawLng <= 90) {
    const tmp = rawLat;
    rawLat = rawLng;
    rawLng = tmp;
  }

  const inBounds = isValidHoanKiemCoords(rawLat, rawLng);
  const clamped = clampToHoanKiemBounds(rawLat, rawLng);

  return {
    lat: clamped.lat,
    lng: clamped.lng,
    extractedName,
    wasClamped: !inBounds,
    sourceUrl: /^https?:\/\//i.test(trimmed) ? trimmed : undefined
  };
}

/**
 * Converts WGS84 lat/lng coordinates to Slippy Map tile coordinates at the requested zoom level.
 */
export function latLngToTilePoint(
  lat: number,
  lng: number,
  zoom: number = DEFAULT_TILE_ZOOM
): TilePoint {
  const safeLat = Math.min(85.0511, Math.max(-85.0511, lat));
  const n = Math.pow(2, zoom);
  const exactX = ((lng + 180) / 360) * n;
  const latRad = (safeLat * Math.PI) / 180;
  const exactY =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;

  const tileX = Math.floor(exactX);
  const tileY = Math.floor(exactY);

  return {
    zoom,
    tileX,
    tileY,
    pixelXInTile: (exactX - tileX) * TILE_SIZE,
    pixelYInTile: (exactY - tileY) * TILE_SIZE,
    exactX,
    exactY
  };
}

export function buildCartoVoyagerTileUrl(zoom: number, tileX: number, tileY: number): string {
  return `https://basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${tileX}/${tileY}.png`;
}

export function buildEsriWorldStreetTileUrl(zoom: number, tileX: number, tileY: number): string {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${zoom}/${tileY}/${tileX}`;
}

export function buildEsriWorldImageryTileUrl(zoom: number, tileX: number, tileY: number): string {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${tileY}/${tileX}`;
}

export function buildWikimediaGeoSearchUrl(
  lat: number,
  lng: number,
  radiusMeters: number = 400
): string {
  const safeLat = Number(lat.toFixed(5));
  const safeLng = Number(lng.toFixed(5));
  return `https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggsnamespace=6&ggscoord=${safeLat}|${safeLng}&ggsradius=${radiusMeters}&ggslimit=12&prop=imageinfo&iiprop=url|mime|dimensions&iiurlwidth=640&format=json&origin=*`;
}

export function needsAutoCoordinateImage(
  imageUrl: string | undefined | null,
  defaultFallbackUrl?: string
): boolean {
  const trimmed = (imageUrl || '').trim();
  if (!trimmed) return true;
  if (defaultFallbackUrl && trimmed === defaultFallbackUrl) return true;
  if (trimmed.includes('regenerated_image_1793059706528')) return true;
  return false;
}

function loadCorsImage(url: string, timeoutMs: number = 4500): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('Tile load timeout'));
    }, timeoutMs);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Tile load failed'));
    };
    img.src = url;
  });
}

function exportCanvasBounded(canvas: HTMLCanvasElement): string {
  const attempts: Array<{ type: 'image/webp' | 'image/jpeg'; quality: number }> = [
    { type: 'image/webp', quality: 0.84 },
    { type: 'image/webp', quality: 0.68 },
    { type: 'image/jpeg', quality: 0.72 },
    { type: 'image/jpeg', quality: 0.56 }
  ];

  let last = '';
  for (const attempt of attempts) {
    const encoded = canvas.toDataURL(attempt.type, attempt.quality);
    last = encoded;
    if (encoded.length <= MAX_FIRESTORE_IMAGE_LEN) {
      return encoded;
    }
  }

  for (const scale of [0.72, 0.55, 0.4]) {
    const scaled = document.createElement('canvas');
    scaled.width = Math.max(160, Math.round(canvas.width * scale));
    scaled.height = Math.max(100, Math.round(canvas.height * scale));
    const sctx = scaled.getContext('2d');
    if (!sctx) continue;
    sctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
    const encoded = scaled.toDataURL('image/jpeg', 0.5);
    last = encoded;
    if (encoded.length <= MAX_FIRESTORE_IMAGE_LEN) {
      return encoded;
    }
  }
  return last;
}

function drawPinAndBadge(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  coords: GeoCoordinates,
  zone?: Zone,
  isSatellite?: boolean
) {
  const cx = width / 2;
  const cy = height / 2;

  // Soft outer GPS halo
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 46);
  halo.addColorStop(0, 'rgba(0, 170, 108, 0.35)');
  halo.addColorStop(1, 'rgba(0, 170, 108, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  // Drop shadow for pin
  ctx.fillStyle = 'rgba(30, 27, 25, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Botanical pin teardrop
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy - 16, 13, Math.PI * 0.82, Math.PI * 0.18, false);
  ctx.quadraticCurveTo(cx + 8, cy - 4, cx, cy + 3);
  ctx.quadraticCurveTo(cx - 8, cy - 4, cx - 10.8, cy - 9.2);
  ctx.closePath();
  ctx.fillStyle = '#007a4b';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();

  // Inner white dot
  ctx.beginPath();
  ctx.arc(cx, cy - 16, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  // Bottom vignette for subtle legibility
  const vignette = ctx.createLinearGradient(0, height - 72, 0, height);
  vignette.addColorStop(0, 'rgba(30, 27, 25, 0)');
  vignette.addColorStop(1, isSatellite ? 'rgba(18, 22, 20, 0.72)' : 'rgba(30, 27, 25, 0.56)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, height - 72, width, 72);

  // Subtle coordinate pill at bottom-left
  const coordText = `${coords.lat.toFixed(4)}°N, ${coords.lng.toFixed(4)}°E${zone ? ` · ${zone}` : ''}`;
  ctx.font = '600 12px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  const textMetrics = ctx.measureText(coordText);
  const pillW = Math.min(width - 28, Math.ceil(textMetrics.width) + 22);
  const pillX = 14;
  const pillY = height - 38;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, 24, 8);
  ctx.fill();

  ctx.fillStyle = '#1e1b19';
  ctx.fillText(coordText, pillX + 11, pillY + 16);
}

/**
 * Renders a deterministic vector map fallback of Hoàn Kiếm centered on (lat, lng)
 * when remote tiles are unreachable (e.g., offline environments).
 */
export function renderVectorMapFallbackDataUrl(
  lat: number,
  lng: number,
  zone?: Zone
): string {
  const safe = clampToHoanKiemBounds(lat, lng);
  const width = 640;
  const height = 400;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm cartographic paper background
  ctx.fillStyle = '#f6efe9';
  ctx.fillRect(0, 0, width, height);

  // Subtle street grid oriented relative to exact coordinate
  const latScale = 22000;
  const lngScale = 22000;
  const project = (pLat: number, pLng: number) => ({
    x: width / 2 + (pLng - safe.lng) * lngScale,
    y: height / 2 - (pLat - safe.lat) * latScale
  });

  // Draw synthetic Hanoi block grid aligned to lat/lng steps
  const step = 0.0012;
  const startLat = Math.floor(HOAN_KIEM_BOUNDS.minLat / step) * step;
  const startLng = Math.floor(HOAN_KIEM_BOUNDS.minLng / step) * step;

  ctx.strokeStyle = '#e7ddd6';
  ctx.lineWidth = 4;
  for (let gLat = startLat; gLat <= HOAN_KIEM_BOUNDS.maxLat + step; gLat += step) {
    const p1 = project(gLat, HOAN_KIEM_BOUNDS.minLng - 0.01);
    const p2 = project(gLat, HOAN_KIEM_BOUNDS.maxLng + 0.01);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }
  for (let gLng = startLng; gLng <= HOAN_KIEM_BOUNDS.maxLng + step; gLng += step) {
    const p1 = project(HOAN_KIEM_BOUNDS.minLat - 0.01, gLng);
    const p2 = project(HOAN_KIEM_BOUNDS.maxLat + 0.01, gLng);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  // Draw Hoàn Kiếm Lake water polygon relative to current coords
  const lakeVertices: Array<[number, number]> = [
    [21.0319, 105.8509],
    [21.0318, 105.8528],
    [21.0298, 105.8534],
    [21.0273, 105.8536],
    [21.0258, 105.8526],
    [21.0261, 105.8511],
    [21.0289, 105.8506]
  ];
  ctx.beginPath();
  lakeVertices.forEach(([vLat, vLng], idx) => {
    const pt = project(vLat, vLng);
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.closePath();
  ctx.fillStyle = '#bfe3d7';
  ctx.fill();
  ctx.strokeStyle = '#8ecab6';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawPinAndBadge(ctx, width, height, safe, zone, false);
  return exportCanvasBounded(canvas);
}

/**
 * Renders a 640x400 map snapshot from real CORS-enabled CartoDB Voyager or Esri Satellite tiles
 * centered precisely at (lat, lng).
 */
async function renderTileSnapshot(
  lat: number,
  lng: number,
  mode: 'street-map' | 'satellite',
  zone?: Zone
): Promise<string> {
  const safe = clampToHoanKiemBounds(lat, lng);
  const tp = latLngToTilePoint(safe.lat, safe.lng, DEFAULT_TILE_ZOOM);

  const width = 640;
  const height = 400;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = mode === 'satellite' ? '#1e2621' : '#f6efe9';
  ctx.fillRect(0, 0, width, height);

  // Center of canvas corresponds to (tp.exactX * 256, tp.exactY * 256)
  const centerWorldX = tp.exactX * TILE_SIZE;
  const centerWorldY = tp.exactY * TILE_SIZE;
  const originWorldX = centerWorldX - width / 2;
  const originWorldY = centerWorldY - height / 2;

  const minTileX = Math.floor(originWorldX / TILE_SIZE);
  const maxTileX = Math.floor((originWorldX + width - 1) / TILE_SIZE);
  const minTileY = Math.floor(originWorldY / TILE_SIZE);
  const maxTileY = Math.floor((originWorldY + height - 1) / TILE_SIZE);

  const tileTasks: Array<{ tx: number; ty: number; dx: number; dy: number }> = [];
  for (let ty = minTileY; ty <= maxTileY; ty++) {
    for (let tx = minTileX; tx <= maxTileX; tx++) {
      tileTasks.push({
        tx,
        ty,
        dx: Math.round(tx * TILE_SIZE - originWorldX),
        dy: Math.round(ty * TILE_SIZE - originWorldY)
      });
    }
  }

  let loadedCount = 0;
  await Promise.all(
    tileTasks.map(async (tile) => {
      const url =
        mode === 'satellite'
          ? buildEsriWorldImageryTileUrl(tp.zoom, tile.tx, tile.ty)
          : buildEsriWorldStreetTileUrl(tp.zoom, tile.tx, tile.ty);
      try {
        const img = await loadCorsImage(url);
        ctx.drawImage(img, tile.dx, tile.dy, TILE_SIZE, TILE_SIZE);
        loadedCount++;
      } catch {
        // Individual tile failure handled gracefully below
      }
    })
  );

  if (loadedCount === 0) {
    return renderVectorMapFallbackDataUrl(safe.lat, safe.lng, zone);
  }

  drawPinAndBadge(ctx, width, height, safe, zone, mode === 'satellite');
  return exportCanvasBounded(canvas);
}

/**
 * Fetches a free geolocated street/landmark photo near (lat, lng) via Wikimedia Commons GeoSearch.
 */
async function fetchNearbyGeoPhotoUrl(lat: number, lng: number): Promise<string | null> {
  const safe = clampToHoanKiemBounds(lat, lng);
  const endpoint = buildWikimediaGeoSearchUrl(safe.lat, safe.lng, 420);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(endpoint, { signal: controller.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            index?: number;
            title?: string;
            imageinfo?: Array<{
              thumburl?: string;
              url?: string;
              mime?: string;
              width?: number;
              height?: number;
            }>;
          }
        >;
      };
    };

    const pages = Object.values(data.query?.pages || {});
    pages.sort((a, b) => (a.index ?? 999) - (b.index ?? 999));

    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = (info.mime || '').toLowerCase();
      if (!mime.includes('jpeg') && !mime.includes('jpg') && !mime.includes('png')) {
        continue;
      }
      if ((info.width ?? 0) < 320 || (info.height ?? 0) < 200) {
        continue;
      }
      const chosen = info.thumburl || info.url;
      if (chosen && /^https:\/\//i.test(chosen)) {
        return chosen;
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Resolves an automatic image for a place purely from its Google Maps coordinates (free, no paid API key needed).
 * Results are cached in memory per (lat, lng, mode).
 */
export async function resolveCoordinateImage(options: {
  lat: number;
  lng: number;
  zone?: Zone;
  mode?: CoordinateImageMode;
}): Promise<string> {
  const mode: CoordinateImageMode = options.mode || 'street-map';
  const safe = clampToHoanKiemBounds(
    Number.isFinite(options.lat) ? options.lat : HOAN_KIEM_MAP_CENTER.lat,
    Number.isFinite(options.lng) ? options.lng : HOAN_KIEM_MAP_CENTER.lng
  );
  const cacheKey = buildCoordinateCacheKey(safe.lat, safe.lng, mode);
  const cached = coordinateImageCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let resolved = '';
  if (mode === 'nearby-photo') {
    const geoPhoto = await fetchNearbyGeoPhotoUrl(safe.lat, safe.lng);
    if (geoPhoto) {
      resolved = geoPhoto;
    } else {
      resolved = await renderTileSnapshot(safe.lat, safe.lng, 'street-map', options.zone);
    }
  } else {
    resolved = await renderTileSnapshot(safe.lat, safe.lng, mode, options.zone);
  }

  if (!resolved) {
    resolved = renderVectorMapFallbackDataUrl(safe.lat, safe.lng, options.zone);
  }

  if (resolved) {
    coordinateImageCache.set(cacheKey, resolved);
  }
  return resolved;
}
