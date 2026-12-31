import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ExternalLink, Navigation, X } from 'lucide-react';
import { Language, Place } from '../types';
import { buildGoogleMapsPlaceUrl } from '../utils/directory';
import {
  buildOpenStreetMapDirectionsUrl,
  fetchWalkingRoute,
  getPreferredVectorStyleUrl,
  MAPBOX_ACCESS_TOKEN,
  WalkingRouteResult
} from '../utils/osmRouting';

// Keep explicit .js worker path served from public/ for Vite, Express, and Vercel
maplibregl.setWorkerUrl('/maplibre-gl-worker.js');

interface PlaceDetailOsmMapProps {
  lang: Language;
  place: Place;
}

export function PlaceDetailOsmMap({ lang, place }: PlaceDetailOsmMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);

  const [routeLoading, setRouteLoading] = useState(false);
  const [routeInfo, setRouteInfo] = useState<WalkingRouteResult | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const lat = place.geoCoordinates?.lat ?? 21.0285;
  const lng = place.geoCoordinates?.lng ?? 105.8522;

  const clearRouteOverlay = () => {
    const map = mapRef.current;
    if (originMarkerRef.current) {
      originMarkerRef.current.remove();
      originMarkerRef.current = null;
    }
    if (map && map.isStyleLoaded()) {
      try {
        if (map.getLayer('detail-route-line')) map.removeLayer('detail-route-line');
        if (map.getLayer('detail-route-casing')) map.removeLayer('detail-route-casing');
        if (map.getSource('detail-route-source')) map.removeSource('detail-route-source');
      } catch {
        // Ignore transient style-teardown errors
      }
    }
    setRouteInfo(null);
    setRouteError(null);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setRouteInfo(null);
    setRouteError(null);
    setMapError(null);

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: getPreferredVectorStyleUrl(),
        center: [lng, lat],
        zoom: 15.6,
        attributionControl: { compact: true }
      });
    } catch (err) {
      setMapError(err instanceof Error ? err.message : 'WebGL initialization failed');
      return;
    }

    let hasLoaded = false;
    map.on('load', () => {
      hasLoaded = true;
      setMapError(null);
    });

    map.on('error', (e: { error?: unknown }) => {
      const errObj = e?.error;
      const isGpuFatal = errObj instanceof maplibregl.GPUInitializationError;
      if (isGpuFatal) {
        setMapError(errObj.message || 'WebGL unavailable');
        return;
      }
      if (!hasLoaded && errObj instanceof Error && /style/i.test(errObj.message)) {
        setMapError(errObj.message);
      }
    });

    const canvas = map.getCanvas();
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    const pinEl = document.createElement('div');
    pinEl.className =
      'px-2.5 py-1 rounded-full bg-[#006d43] text-white text-[11px] font-extrabold shadow-md border-2 border-white whitespace-nowrap';
    pinEl.textContent = place.name.length > 22 ? `${place.name.slice(0, 21)}…` : place.name;

    const destMarker = new maplibregl.Marker({ element: pinEl, anchor: 'bottom' })
      .setLngLat([lng, lat])
      .addTo(map);

    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (container.clientWidth > 0 && container.clientHeight > 0) {
              map.resize();
            }
          })
        : null;
    resizeObserver?.observe(container);

    return () => {
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      if (originMarkerRef.current) {
        originMarkerRef.current.remove();
        originMarkerRef.current = null;
      }
      destMarker.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [place.id, place.name, lat, lng, retryTick]);

  const handleDrawRoute = async () => {
    const map = mapRef.current;
    if (!map) return;

    setRouteLoading(true);
    setRouteError(null);
    try {
      const result = await fetchWalkingRoute([lng, lat]);
      if (mapRef.current !== map) return;

      const applyLayers = () => {
        if (mapRef.current !== map) return;
        clearRouteOverlay();

        map.addSource('detail-route-source', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: result.geometry
          }
        });
        map.addLayer({
          id: 'detail-route-casing',
          type: 'line',
          source: 'detail-route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.92 }
        });
        map.addLayer({
          id: 'detail-route-line',
          type: 'line',
          source: 'detail-route-source',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#007a4b',
            'line-width': 4,
            'line-dasharray': [1.2, 1.2]
          }
        });

        const dotEl = document.createElement('div');
        dotEl.className = 'w-3.5 h-3.5 rounded-full bg-[#2563eb] border-2 border-white shadow-md';
        originMarkerRef.current = new maplibregl.Marker({ element: dotEl })
          .setLngLat(result.origin)
          .addTo(map);

        const bounds = new maplibregl.LngLatBounds(result.origin, result.origin);
        result.geometry.coordinates.forEach((pt) => bounds.extend(pt));
        map.fitBounds(bounds, { padding: 48, maxZoom: 16.5, duration: 550 });
        setRouteInfo(result);
      };

      if (map.isStyleLoaded()) {
        applyLayers();
      } else {
        map.once('load', applyLayers);
      }
    } catch {
      setRouteError(
        lang === 'vn'
          ? 'Không thể tính tuyến đi bộ lúc này. Bạn có thể mở Google Maps hoặc OSM bên dưới.'
          : 'Could not calculate walking route right now. Use Google Maps or OSM below.'
      );
    } finally {
      setRouteLoading(false);
    }
  };

  const osmUrl = buildOpenStreetMapDirectionsUrl(lat, lng);
  const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
  const mapEngineLabel = MAPBOX_ACCESS_TOKEN ? 'Mapbox · OSM' : 'OpenStreetMap';

  return (
    <div className="flex flex-col gap-3 pt-4 border-t border-[var(--border-subtle)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--brand-accent)] flex items-center gap-1.5 min-w-0">
          <span aria-hidden="true" className="material-symbols-outlined text-[16px] shrink-0">map</span>
          <span className="truncate">
            {lang === 'vn' ? 'Bản đồ' : 'Map'} ({mapEngineLabel}) — {place.name}
          </span>
        </span>
      </div>

      <div
        data-testid={`modal-osm-map-${place.id}`}
        className="relative w-full h-[240px] sm:h-[260px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-subtle)] shadow-layered-sm"
      >
        <div ref={containerRef} className="w-full h-full" />
        {mapError && (
          <div
            data-testid="detail-osm-map-fallback"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 p-4 text-center bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
          >
            <Navigation className="w-6 h-6 text-[var(--brand-accent)]" aria-hidden="true" />
            <p className="text-xs font-medium text-[var(--ink-muted)] max-w-xs">
              {lang === 'vn'
                ? 'Không tải được bản đồ tương tác trên thiết bị này.'
                : 'Interactive map could not load on this device.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setMapError(null);
                setRetryTick((t) => t + 1);
              }}
              className="px-3 py-1.5 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-on-primary)] text-xs font-bold hover:bg-[var(--brand-primary-hover)] transition-colors cursor-pointer"
            >
              {lang === 'vn' ? 'Thử lại' : 'Retry'}
            </button>
          </div>
        )}
      </div>

      {routeError && (
        <p className="text-xs text-[var(--danger-soft-ink)] bg-[var(--danger-soft-bg)] border border-[var(--danger-soft-border)] rounded-xl px-3 py-2">
          {routeError}
        </p>
      )}

      {routeInfo && (
        <div
          data-testid="modal-osm-route-summary"
          className="px-3.5 py-2.5 rounded-xl bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] flex items-center justify-between gap-2 text-xs"
        >
          <div className="min-w-0 font-normal truncate">
            <span className="font-bold">
              {routeInfo.distanceM >= 1000
                ? `${(routeInfo.distanceM / 1000).toFixed(1)} km`
                : `${routeInfo.distanceM} m`}
              {' · ~'}
              {routeInfo.durationMin} {lang === 'vn' ? 'phút đi bộ' : 'min walk'}
            </span>
            <span className="opacity-85 ml-1.5 text-[11px]">
              ({routeInfo.provider}
              {routeInfo.usedFallbackOrigin
                ? lang === 'vn'
                  ? ' · từ Hồ Hoàn Kiếm'
                  : ' · from Lake Center'
                : ''}
              )
            </span>
          </div>
          <button
            type="button"
            onClick={clearRouteOverlay}
            aria-label={lang === 'vn' ? 'Xóa tuyến đi bộ' : 'Clear walking route'}
            className="p-1 rounded-lg text-[var(--brand-soft-ink)] hover:bg-[var(--bg-surface)]/60 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2 pt-0.5">
        <button
          type="button"
          disabled={routeLoading}
          onClick={() => void handleDrawRoute()}
          data-testid="modal-directions-osm-btn"
          className="cc-plunger-btn rl-btn-md w-full rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 text-[var(--brand-on-primary)] font-medium flex items-center justify-center gap-2 cursor-pointer shadow-layered-sm whitespace-nowrap"
        >
          <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {routeLoading
              ? lang === 'vn'
                ? 'Đang tính tuyến đi bộ...'
                : 'Finding walking route...'
              : lang === 'vn'
              ? 'Hiện đường đi bộ'
              : 'Show walking route'}
          </span>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
          <a
            href={osmUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="modal-open-osm-btn"
            className="btn-tactile rl-btn-md w-full rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" aria-hidden="true" />
            <span>{lang === 'vn' ? 'Mở OpenStreetMap' : 'Open OpenStreetMap'}</span>
          </a>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="modal-open-google-maps-btn"
            className="btn-tactile rl-btn-md w-full rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" aria-hidden="true" />
            <span>{lang === 'vn' ? 'Mở Google Maps' : 'Open Google Maps'}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
