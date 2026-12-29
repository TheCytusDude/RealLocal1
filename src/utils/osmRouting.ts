export const HOAN_KIEM_FALLBACK_ORIGIN: [number, number] = [105.8506, 21.0286]; // Hồ Hoàn Kiếm / Nhà Thờ Lớn center

export const MAPBOX_ACCESS_TOKEN: string = (
  (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined) || ''
).trim();

export const OPENFREEMAP_DEFAULT_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export function getPreferredVectorStyleUrl(): string {
  if (MAPBOX_ACCESS_TOKEN) {
    return `https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=${encodeURIComponent(
      MAPBOX_ACCESS_TOKEN
    )}`;
  }
  return OPENFREEMAP_DEFAULT_STYLE;
}

export function buildOpenStreetMapDirectionsUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/directions?to=${lat.toFixed(6)}%2C${lng.toFixed(6)}`;
}

export interface WalkingRouteResult {
  origin: [number, number];
  geometry: { type: 'LineString'; coordinates: [number, number][] };
  distanceM: number;
  durationMin: number;
  usedFallbackOrigin: boolean;
  provider: 'Mapbox' | 'OSRM';
}

export async function fetchWalkingRoute(dest: [number, number]): Promise<WalkingRouteResult> {
  let origin: [number, number] = HOAN_KIEM_FALLBACK_ORIGIN;
  let usedFallbackOrigin = true;

  if (typeof navigator !== 'undefined' && navigator.geolocation) {
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 4500,
          maximumAge: 60000
        });
      });
      const distDeg = Math.hypot(
        pos.coords.longitude - dest[0],
        pos.coords.latitude - dest[1]
      );
      // Use live GPS only when reasonably near Hanoi (~16km)
      if (distDeg < 0.15) {
        origin = [pos.coords.longitude, pos.coords.latitude];
        usedFallbackOrigin = false;
      }
    } catch {
      // Fall back to Hoàn Kiếm / Cathedral center
    }
  }

  let geometry: { type: 'LineString'; coordinates: [number, number][] } | null = null;
  let distanceM = 0;
  let durationS = 0;
  let provider: 'Mapbox' | 'OSRM' = 'OSRM';

  if (MAPBOX_ACCESS_TOKEN) {
    try {
      const mbUrl = `https://api.mapbox.com/directions/v5/mapbox/walking/${origin[0]},${origin[1]};${dest[0]},${dest[1]}?geometries=geojson&overview=full&access_token=${encodeURIComponent(
        MAPBOX_ACCESS_TOKEN
      )}`;
      const mbRes = await fetch(mbUrl);
      if (mbRes.ok) {
        const mbData = await mbRes.json();
        const first = mbData?.routes?.[0];
        if (first?.geometry?.coordinates?.length) {
          geometry = first.geometry;
          distanceM = Number(first.distance || 0);
          durationS = Number(first.duration || 0);
          provider = 'Mapbox';
        }
      }
    } catch {
      // Fall through to OSRM
    }
  }

  if (!geometry) {
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/foot/${origin[0]},${origin[1]};${dest[0]},${dest[1]}?overview=full&geometries=geojson`;
      const osrmRes = await fetch(osrmUrl);
      if (osrmRes.ok) {
        const osrmData = await osrmRes.json();
        const first = osrmData?.routes?.[0];
        if (first?.geometry?.coordinates?.length) {
          geometry = first.geometry;
          distanceM = Number(first.distance || 0);
          // Public OSRM demo server serves the car profile regardless of path,
          // so compute walking duration using a realistic ~4.7 km/h pace (1.3 m/s).
          durationS = distanceM / 1.3;
          provider = 'OSRM';
        }
      }
    } catch {
      // Fall through to straight-line estimate
    }
  }

  if (!geometry) {
    geometry = { type: 'LineString', coordinates: [origin, dest] };
    const dx = (dest[0] - origin[0]) * 103000;
    const dy = (dest[1] - origin[1]) * 111000;
    distanceM = Math.round(Math.hypot(dx, dy));
    durationS = distanceM / 1.3;
  }

  return {
    origin,
    geometry,
    distanceM: Math.round(distanceM),
    durationMin: Math.max(1, Math.round(durationS / 60)),
    usedFallbackOrigin,
    provider
  };
}
