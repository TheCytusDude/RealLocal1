import { useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// Use a .js worker URL served from public/ so every static host (Vite, Express, Vercel)
// returns application/javascript instead of falling back to index.html.
maplibregl.setWorkerUrl('/maplibre-gl-worker.js');
import {
  Box,
  Crosshair,
  ExternalLink,
  Layers,
  MessageSquarePlus,
  Navigation,
  Star,
  X
} from 'lucide-react';
import { Language, Place } from '../types';
import {
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPlaceUrl,
  extractCleanFoodName,
  formatPriceLevel,
  formatRating,
  getRatingBubbles,
  isMustTryPlace
} from '../utils/directory';

export type OsmMapStyleId = 'positron' | 'liberty' | 'mapbox';

const HOAN_KIEM_CENTER: [number, number] = [105.8525, 21.0285]; // [lng, lat]
const DEFAULT_ZOOM = 14.2;

const MAPBOX_TOKEN = (
  (import.meta.env.VITE_MAPBOX_ACCESS_TOKEN as string | undefined) || ''
).trim();

const OPENFREEMAP_STYLES: Record<'positron' | 'liberty', string> = {
  positron: 'https://tiles.openfreemap.org/styles/positron',
  liberty: 'https://tiles.openfreemap.org/styles/liberty'
};

function getMapStyleUrl(styleId: OsmMapStyleId): string {
  if (styleId === 'mapbox' && MAPBOX_TOKEN) {
    return `https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=${encodeURIComponent(
      MAPBOX_TOKEN
    )}`;
  }
  return styleId === 'liberty'
    ? OPENFREEMAP_STYLES.liberty
    : OPENFREEMAP_STYLES.positron;
}

function getValidCoords(place: Place): [number, number] | null {
  const lat = place.geoCoordinates?.lat;
  const lng = place.geoCoordinates?.lng;
  if (
    typeof lat !== 'number' ||
    typeof lng !== 'number' ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    Math.abs(lat) < 1 ||
    Math.abs(lng) < 1
  ) {
    return null;
  }
  return [lng, lat];
}

export interface TripadvisorOsmMapProps {
  lang: Language;
  places: Place[];
  selectedPlaceId: string;
  hoveredPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  onHoverPlace?: (placeId: string | null) => void;
  onOpenPlaceDetail: (place: Place) => void;
  onWriteReview: (placeId: string) => void;
  className?: string;
}

export function TripadvisorOsmMap({
  lang,
  places,
  selectedPlaceId,
  hoveredPlaceId,
  onSelectPlace,
  onHoverPlace,
  onOpenPlaceDetail,
  onWriteReview,
  className = ''
}: TripadvisorOsmMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>>(
    new Map()
  );
  const initialBoundsFitRef = useRef<boolean>(false);

  const [styleId, setStyleId] = useState<OsmMapStyleId>(
    MAPBOX_TOKEN ? 'mapbox' : 'liberty'
  );
  const [is3D, setIs3D] = useState<boolean>(true);
  const [mapReady, setMapReady] = useState<boolean>(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState<boolean>(true);
  const [styleMenuOpen, setStyleMenuOpen] = useState<boolean>(false);
  const [routeLoading, setRouteLoading] = useState<boolean>(false);
  const [routeInfo, setRouteInfo] = useState<{
    placeId: string;
    distanceM: number;
    durationMin: number;
    usedFallbackOrigin: boolean;
    provider: 'Mapbox' | 'OSRM';
  } | null>(null);
  const originMarkerRef = useRef<maplibregl.Marker | null>(null);

  const clearRouteOverlay = () => {
    const map = mapRef.current;
    if (originMarkerRef.current) {
      originMarkerRef.current.remove();
      originMarkerRef.current = null;
    }
    if (map) {
      if (map.getLayer('reallocal-route-line')) map.removeLayer('reallocal-route-line');
      if (map.getLayer('reallocal-route-casing')) map.removeLayer('reallocal-route-casing');
      if (map.getSource('reallocal-route-source')) map.removeSource('reallocal-route-source');
    }
    setRouteInfo(null);
  };

  useEffect(() => {
    if (routeInfo && routeInfo.placeId !== selectedPlaceId) {
      clearRouteOverlay();
    }
  }, [selectedPlaceId]);

  const handleDrawWalkingRoute = async (target: Place) => {
    const dest = getValidCoords(target);
    const map = mapRef.current;
    if (!dest || !map) return;

    setRouteLoading(true);
    let origin: [number, number] = [105.8506, 21.0286]; // Hồ Hoàn Kiếm / Nhà Thờ Lớn center fallback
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
        // Only use GPS when user is reasonably near Hanoi (< ~0.15 deg ~ 16km)
        if (distDeg < 0.15) {
          origin = [pos.coords.longitude, pos.coords.latitude];
          usedFallbackOrigin = false;
        }
      } catch {
        // Silently fall back to Hoàn Kiếm center
      }
    }

    try {
      let geometry: { type: 'LineString'; coordinates: [number, number][] } | null = null;
      let distanceM = 0;
      let durationS = 0;
      let provider: 'Mapbox' | 'OSRM' = 'OSRM';

      if (MAPBOX_TOKEN) {
        const mbUrl = `https://api.mapbox.com/directions/v5/mapbox/walking/${origin[0]},${origin[1]};${dest[0]},${dest[1]}?geometries=geojson&overview=full&access_token=${encodeURIComponent(
          MAPBOX_TOKEN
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
      }

      if (!geometry) {
        const osrmUrl = `https://router.project-osrm.org/route/v1/foot/${origin[0]},${origin[1]};${dest[0]},${dest[1]}?overview=full&geometries=geojson`;
        const osrmRes = await fetch(osrmUrl);
        if (osrmRes.ok) {
          const osrmData = await osrmRes.json();
          const first = osrmData?.routes?.[0];
          if (first?.geometry?.coordinates?.length) {
            geometry = first.geometry;
            distanceM = Number(first.distance || 0);
            durationS = Number(first.duration || 0);
            provider = 'OSRM';
          }
        }
      }

      if (!geometry) {
        // Straight-line fallback so button always gives immediate feedback
        geometry = { type: 'LineString', coordinates: [origin, dest] };
        const dx = (dest[0] - origin[0]) * 103000;
        const dy = (dest[1] - origin[1]) * 111000;
        distanceM = Math.round(Math.hypot(dx, dy));
        durationS = distanceM / 1.3;
      }

      clearRouteOverlay();
      map.addSource('reallocal-route-source', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry
        }
      });
      map.addLayer({
        id: 'reallocal-route-casing',
        type: 'line',
        source: 'reallocal-route-source',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': 7, 'line-opacity': 0.92 }
      });
      map.addLayer({
        id: 'reallocal-route-line',
        type: 'line',
        source: 'reallocal-route-source',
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
        .setLngLat(origin)
        .addTo(map);

      const bounds = new maplibregl.LngLatBounds(origin, origin);
      geometry.coordinates.forEach((pt) => bounds.extend(pt));
      map.fitBounds(bounds, { padding: { top: 64, bottom: 190, left: 48, right: 48 }, maxZoom: 16.5, duration: 600 });

      setRouteInfo({
        placeId: target.id,
        distanceM: Math.round(distanceM),
        durationMin: Math.max(1, Math.round(durationS / 60)),
        usedFallbackOrigin,
        provider
      });
    } catch {
      // ignore network errors silently
    } finally {
      setRouteLoading(false);
    }
  };

  const mappablePlaces = useMemo(
    () =>
      places
        .filter((p) => !p.isPlaceholder)
        .map((place) => ({ place, coords: getValidCoords(place) }))
        .filter((item): item is { place: Place; coords: [number, number] } => item.coords !== null),
    [places]
  );

  const activePlace = useMemo(() => {
    const id = selectedPlaceId;
    return mappablePlaces.find((m) => m.place.id === id)?.place || null;
  }, [mappablePlaces, selectedPlaceId]);

  const hoveredPlace = useMemo(() => {
    if (!hoveredPlaceId || hoveredPlaceId === selectedPlaceId) return null;
    return mappablePlaces.find((m) => m.place.id === hoveredPlaceId)?.place || null;
  }, [mappablePlaces, hoveredPlaceId, selectedPlaceId]);

  const copy = useMemo(
    () =>
      lang === 'vn'
        ? {
            styleLight: 'Tối giản',
            style3D: 'Phố 3D',
            styleMapbox: 'Mapbox',
            toggle3D: 'Góc nghiêng 3D',
            resetView: 'Xem toàn khu vực',
            details: 'Chi tiết & Macro',
            directions: 'Chỉ đường',
            review: 'Đánh giá',
            mustTry: 'Nên thử',
            reviews: 'đánh giá',
            osmNote: 'Bản đồ vector OpenStreetMap (tương thích Mapbox)',
            errorTitle: 'Không thể tải bản đồ WebGL',
            errorSub: 'Trình duyệt hiện tại không hỗ trợ WebGL hoặc bị chặn tải tile.',
            openGmaps: 'Mở Google Maps'
          }
        : {
            styleLight: 'Clean',
            style3D: '3D Street',
            styleMapbox: 'Mapbox',
            toggle3D: '3D Tilt',
            resetView: 'Fit all spots',
            details: 'Details & Macros',
            directions: 'Directions',
            review: 'Review',
            mustTry: 'Must Try',
            reviews: 'reviews',
            osmNote: 'OpenStreetMap vector tiles (Mapbox-ready)',
            errorTitle: 'Unable to load WebGL map',
            errorSub: 'WebGL is unavailable or map tiles are blocked in this browser.',
            openGmaps: 'Open Google Maps'
          },
    [lang]
  );

  // Initialize MapLibre GL map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: containerRef.current,
        style: getMapStyleUrl(styleId),
        center: HOAN_KIEM_CENTER,
        zoom: DEFAULT_ZOOM,
        pitch: is3D ? 42 : 0,
        bearing: is3D ? -10 : 0,
        maxZoom: 19,
        minZoom: 11,
        attributionControl: false
      });
    } catch (err) {
      setMapError(err instanceof Error ? err.message : 'WebGL initialization failed');
      return;
    }

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true, visualizePitch: true }),
      'top-right'
    );
    map.addControl(
      new maplibregl.AttributionControl({
        compact: true,
        customAttribution:
          styleId === 'mapbox' && MAPBOX_TOKEN
            ? '© Mapbox © OpenStreetMap'
            : '© OpenFreeMap © OpenStreetMap contributors'
      }),
      'bottom-right'
    );

    map.on('load', () => {
      setMapReady(true);
      setMapError(null);
    });

    map.on('error', (e: { error?: { message?: string } }) => {
      // Only show hard fallback if map style never loaded
      if (!map.isStyleLoaded() && e?.error) {
        setMapError(e.error.message || 'Tile loading error');
      }
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Switch basemap style cleanly
  const prevStyleRef = useRef<OsmMapStyleId>(styleId);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || prevStyleRef.current === styleId) return;
    prevStyleRef.current = styleId;
    map.setStyle(getMapStyleUrl(styleId));
  }, [styleId]);

  // Toggle 3D pitch
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.easeTo({
      pitch: is3D ? 45 : 0,
      bearing: is3D ? -12 : 0,
      duration: 500
    });
  }, [is3D, mapReady]);

  // Sync Tripadvisor-style rating pill pins with filtered places
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const activeIds = new Set(mappablePlaces.map((m) => m.place.id));

    // Remove stale markers
    markersRef.current.forEach((entry, id) => {
      if (!activeIds.has(id)) {
        entry.marker.remove();
        markersRef.current.delete(id);
      }
    });

    // Add or update rating pill markers
    mappablePlaces.forEach(({ place, coords }) => {
      const ratingNum =
        typeof place.rating === 'number' && place.rating > 0
          ? place.rating
          : place.avgRating || 0;
      const ratingText = ratingNum > 0 ? formatRating(ratingNum) : 'New';
      const mustTry = isMustTryPlace(ratingNum);

      let entry = markersRef.current.get(place.id);
      if (!entry) {
        const el = document.createElement('button');
        el.type = 'button';
        el.setAttribute('data-testid', `osm-pin-${place.id}`);
        el.setAttribute(
          'aria-label',
          `${place.name} (${ratingText} ★, ${place.zone})`
        );
        el.className = 'reallocal-map-pin';

        el.innerHTML = `
          <span class="reallocal-map-pin__inner">
            <span class="reallocal-map-pin__star" aria-hidden="true">★</span>
            <span class="reallocal-map-pin__score">${ratingText}</span>
            ${
              mustTry
                ? '<span class="reallocal-map-pin__badge" aria-hidden="true"></span>'
                : ''
            }
          </span>
          <span class="reallocal-map-pin__tip" aria-hidden="true"></span>
        `;

        el.addEventListener('click', (e) => {
          e.stopPropagation();
          onSelectPlace(place.id);
          setPreviewOpen(true);
        });
        el.addEventListener('mouseenter', () => {
          onHoverPlace?.(place.id);
        });
        el.addEventListener('mouseleave', () => {
          onHoverPlace?.(null);
        });

        const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
          .setLngLat(coords)
          .addTo(map);

        entry = { marker, el };
        markersRef.current.set(place.id, entry);
      } else {
        entry.marker.setLngLat(coords);
        const scoreEl = entry.el.querySelector('.reallocal-map-pin__score');
        if (scoreEl) scoreEl.textContent = ratingText;
      }

      // Highlight state
      entry.el.dataset.mustTry = mustTry ? 'true' : 'false';
    });

    // Fit bounds on initial render or when filtered list changes
    if (mappablePlaces.length > 0 && !initialBoundsFitRef.current) {
      initialBoundsFitRef.current = true;
      fitAllBounds(map, mappablePlaces, false);
    }
  }, [mappablePlaces, onSelectPlace, onHoverPlace]);

  // Apply selected & hovered pin styling without recreating markers
  useEffect(() => {
    markersRef.current.forEach(({ el }, id) => {
      const isSelected = id === selectedPlaceId;
      const isHovered = id === hoveredPlaceId;
      el.dataset.active = isSelected ? 'true' : 'false';
      el.dataset.hovered = isHovered ? 'true' : 'false';
      el.style.zIndex = isSelected ? '40' : isHovered ? '30' : '10';
    });
  }, [selectedPlaceId, hoveredPlaceId, mappablePlaces]);

  // Gently fly to selected place when user picks from card list
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPlaceId) return;
    const match = mappablePlaces.find((m) => m.place.id === selectedPlaceId);
    if (!match) return;

    setPreviewOpen(true);
    const currentZoom = map.getZoom();
    map.easeTo({
      center: match.coords,
      zoom: Math.max(currentZoom, 15.2),
      duration: 550,
      essential: true
    });
  }, [selectedPlaceId]);

  const handleResetBounds = () => {
    const map = mapRef.current;
    if (!map || mappablePlaces.length === 0) return;
    fitAllBounds(map, mappablePlaces, true);
  };

  if (mapError) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-8 text-center rounded-2xl border border-[#dde5e0] bg-[#f2f5f3] text-[#141a17] min-h-[420px] ${className}`}
        data-testid="osm-map-fallback"
      >
        <Navigation className="w-8 h-8 text-[#007a4b] mb-3" />
        <h3 className="font-bold text-base mb-1">{copy.errorTitle}</h3>
        <p className="text-xs text-[#525e55] max-w-xs mb-4">{copy.errorSub}</p>
        {activePlace && (
          <a
            href={buildGoogleMapsPlaceUrl(activePlace)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#006d43] text-white text-xs font-bold hover:bg-[#005a37] transition-colors"
          >
            <span>{copy.openGmaps}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    );
  }

  const priceInfo = activePlace ? formatPriceLevel(activePlace.priceLevel) : null;
  const ratingValue = activePlace
    ? typeof activePlace.rating === 'number' && activePlace.rating > 0
      ? activePlace.rating
      : activePlace.avgRating || 0
    : 0;
  const reviewCount = activePlace
    ? activePlace.reviewCount || activePlace.reviewsCount || 0
    : 0;

  return (
    <div
      className={`relative w-full h-[540px] lg:h-[calc(100vh-148px)] lg:min-h-[560px] lg:max-h-[780px] rounded-2xl overflow-hidden border border-[#d6e0d9] bg-[#eef3f0] shadow-beautiful-md ${className}`}
      data-testid="tripadvisor-osm-map"
    >
      {/* MapLibre GL Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left Floating Toolbar: Style Switcher + 3D + Fit Bounds (Liquid Glass + Swiss hairline) */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-64px)]">
        <div className="relative">
          <button
            type="button"
            onClick={() => setStyleMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-white/82 backdrop-blur-md border border-white/70 ring-1 ring-[#141a17]/10 shadow-[0_4px_16px_rgba(20,26,23,0.10)] text-[11px] font-bold text-[#141a17] hover:bg-white/95 transition-colors cursor-pointer"
            data-testid="osm-style-trigger"
          >
            <Layers className="w-3.5 h-3.5 text-[#007a4b]" />
            <span>
              {styleId === 'mapbox'
                ? copy.styleMapbox
                : styleId === 'liberty'
                ? copy.style3D
                : copy.styleLight}
            </span>
          </button>

          {styleMenuOpen && (
            <div className="absolute top-10 left-0 w-36 rounded-xl bg-white/98 backdrop-blur-md border border-[#d6e0d9] shadow-lg p-1 flex flex-col gap-0.5 z-30">
              <button
                type="button"
                onClick={() => {
                  setStyleId('positron');
                  setStyleMenuOpen(false);
                }}
                className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  styleId === 'positron'
                    ? 'bg-[#e6f5ee] text-[#006d43]'
                    : 'text-[#3d4a41] hover:bg-[#f2f5f3]'
                }`}
              >
                {copy.styleLight} (OSM)
              </button>
              <button
                type="button"
                onClick={() => {
                  setStyleId('liberty');
                  setStyleMenuOpen(false);
                }}
                className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  styleId === 'liberty'
                    ? 'bg-[#e6f5ee] text-[#006d43]'
                    : 'text-[#3d4a41] hover:bg-[#f2f5f3]'
                }`}
              >
                {copy.style3D} (OSM)
              </button>
              {MAPBOX_TOKEN && (
                <button
                  type="button"
                  onClick={() => {
                    setStyleId('mapbox');
                    setStyleMenuOpen(false);
                  }}
                  className={`text-left px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    styleId === 'mapbox'
                      ? 'bg-[#e6f5ee] text-[#006d43]'
                      : 'text-[#3d4a41] hover:bg-[#f2f5f3]'
                  }`}
                >
                  {copy.styleMapbox}
                </button>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIs3D((prev) => !prev)}
          aria-pressed={is3D}
          title={copy.toggle3D}
          className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg backdrop-blur-md border shadow-[0_4px_16px_rgba(20,26,23,0.10)] text-[11px] font-bold transition-colors cursor-pointer ${
            is3D
              ? 'bg-[#006d43]/95 border-[#006d43] text-white'
              : 'bg-white/82 border-white/70 ring-1 ring-[#141a17]/10 text-[#141a17] hover:bg-white/95'
          }`}
          data-testid="osm-3d-toggle"
        >
          <Box className="w-3.5 h-3.5" />
          <span>3D</span>
        </button>

        <button
          type="button"
          onClick={handleResetBounds}
          title={copy.resetView}
          className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-white/82 backdrop-blur-md border border-white/70 ring-1 ring-[#141a17]/10 shadow-[0_4px_16px_rgba(20,26,23,0.10)] text-[11px] font-bold text-[#141a17] hover:bg-white/95 transition-colors cursor-pointer tabular-nums"
          data-testid="osm-fit-bounds"
        >
          <Crosshair className="w-3.5 h-3.5 text-[#007a4b]" />
          <span className="hidden sm:inline">{mappablePlaces.length}</span>
        </button>
      </div>

      {/* Compact Hover Card (appears when hovering a different pin/row than the active preview card) */}
      {hoveredPlace && (
        <div
          role="status"
          aria-live="polite"
          data-testid="osm-hover-card"
          className="pointer-events-none hidden sm:flex items-center gap-2.5 absolute top-14 left-3 z-20 w-[268px] p-2 rounded-xl bg-white/88 backdrop-blur-md border border-white/80 ring-1 ring-[#141a17]/10 shadow-[0_8px_24px_rgba(20,26,23,0.14)]"
        >
          <img
            src={hoveredPlace.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[#eef3f0]"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#007a4b] truncate">
                {hoveredPlace.zone}
              </span>
              <span className="inline-flex items-center gap-0.5 text-[10.5px] font-extrabold text-[#141a17] tabular-nums shrink-0">
                <Star className="w-2.5 h-2.5 fill-[#00aa6c] text-[#00aa6c]" />
                {formatRating(
                  typeof hoveredPlace.rating === 'number' && hoveredPlace.rating > 0
                    ? hoveredPlace.rating
                    : hoveredPlace.avgRating || 0
                )}
              </span>
            </div>
            <div className="text-xs font-extrabold text-[#141a17] truncate">
              {hoveredPlace.name}
            </div>
            <div className="text-[10.5px] text-[#45544c] truncate">
              {extractCleanFoodName(hoveredPlace.featuredDish || hoveredPlace.vietnameseDish || hoveredPlace.address)}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Map Provider Badge (top-left second row on narrow or bottom-left when preview closed) */}
      {!previewOpen && (
        <div className="absolute bottom-3 left-3 z-20 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm border border-[#d6e0d9] text-[10px] font-semibold text-[#45544c] shadow-sm">
          {copy.osmNote}
        </div>
      )}

      {/* Tripadvisor-style Floating Mini Preview Card (Liquid Glass + Swiss alignment) */}
      {activePlace && previewOpen && (
        <div
          className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[348px] z-20 rounded-2xl bg-white/90 backdrop-blur-md border border-white/80 ring-1 ring-[#141a17]/10 shadow-[0_12px_32px_rgba(20,26,23,0.16)] overflow-hidden"
          data-testid="osm-preview-card"
        >
          <div className="flex gap-3 p-3">
            {/* Thumbnail */}
            <button
              type="button"
              onClick={() => onOpenPlaceDetail(activePlace)}
              className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[#eef3f0] cursor-pointer group"
            >
              <img
                src={activePlace.imageUrl}
                alt={activePlace.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
              {isMustTryPlace(ratingValue) && (
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#00aa6c] text-white text-[9px] font-extrabold uppercase tracking-wide shadow-xs">
                  {copy.mustTry}
                </span>
              )}
            </button>

            {/* Core Info */}
            <div className="min-w-0 flex-1 flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#007a4b] truncate">
                    {activePlace.zone}
                    {priceInfo ? ` · ${priceInfo.symbols}` : ''}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenPlaceDetail(activePlace)}
                    className="text-left font-extrabold text-sm text-[#141a17] hover:text-[#006d43] transition-colors truncate block w-full cursor-pointer"
                  >
                    {activePlace.name}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Close preview"
                  className="p-1 rounded-full text-[#5c6d64] hover:bg-[#f2f5f3] hover:text-[#141a17] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Rating Bubbles */}
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                  {getRatingBubbles(ratingValue).map((state, idx) => (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 rounded-full ${
                        state === 'full'
                          ? 'bg-[#00aa6c]'
                          : state === 'half'
                          ? 'bg-[#00aa6c]/55'
                          : 'bg-[#dde5e0]'
                      }`}
                    />
                  ))}
                </span>
                <span className="text-[11px] font-extrabold text-[#141a17] tabular-nums inline-flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-[#00aa6c] text-[#00aa6c]" />
                  {formatRating(ratingValue)}
                </span>
                <span className="text-[11px] text-[#525e55] tabular-nums">
                  ({reviewCount.toLocaleString()})
                </span>
              </div>

              {/* Dish / Description highlight */}
              <div className="text-[11px] font-bold text-[#141a17] truncate mt-0.5">
                {extractCleanFoodName(activePlace.featuredDish || activePlace.vietnameseDish || activePlace.address)}
              </div>
              {(activePlace.descriptionVn || activePlace.description) && (
                <p className="text-[11px] leading-snug text-[#45544c] line-clamp-2 mt-0.5">
                  {lang === 'vn'
                    ? activePlace.descriptionVn || activePlace.description
                    : activePlace.description || activePlace.descriptionVn}
                </p>
              )}
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex items-center gap-1.5 px-3 pb-3 pt-0.5">
            <button
              type="button"
              onClick={() => onOpenPlaceDetail(activePlace)}
              className="flex-1 h-8 px-2.5 rounded-lg bg-[#006d43] hover:bg-[#005a37] text-white text-[11px] font-bold transition-colors cursor-pointer"
              data-testid="osm-preview-details-btn"
            >
              {copy.details}
            </button>
            <button
              type="button"
              disabled={routeLoading}
              onClick={() => void handleDrawWalkingRoute(activePlace)}
              data-testid="osm-preview-route-btn"
              className="h-8 px-2.5 rounded-lg bg-[#f2f5f3] hover:bg-[#e4ebe6] disabled:opacity-60 text-[#141a17] text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Navigation className="w-3 h-3 text-[#007a4b]" />
              <span>{routeLoading ? (lang === 'vn' ? 'Đang tìm...' : 'Routing...') : copy.directions}</span>
            </button>
            <button
              type="button"
              onClick={() => onWriteReview(activePlace.id)}
              className="h-8 w-8 rounded-lg bg-[#f2f5f3] hover:bg-[#e4ebe6] text-[#141a17] inline-flex items-center justify-center transition-colors cursor-pointer"
              title={copy.review}
              aria-label={copy.review}
            >
              <MessageSquarePlus className="w-3.5 h-3.5 text-[#007a4b]" />
            </button>
          </div>
          {routeInfo && routeInfo.placeId === activePlace.id && (
            <div className="mx-3 mb-3 px-2.5 py-2 rounded-lg bg-[#eef7f2] border border-[#b9dfc9] flex items-center justify-between gap-2 text-[11px]">
              <div className="min-w-0 text-[#141a17] font-semibold truncate">
                <span className="font-extrabold text-[#006d43]">
                  {routeInfo.distanceM >= 1000
                    ? `${(routeInfo.distanceM / 1000).toFixed(1)} km`
                    : `${routeInfo.distanceM} m`}
                  {' · ~'}
                  {routeInfo.durationMin} {lang === 'vn' ? 'phút đi bộ' : 'min walk'}
                </span>
                <span className="text-[#45544c] ml-1.5">
                  ({routeInfo.provider}
                  {routeInfo.usedFallbackOrigin
                    ? lang === 'vn'
                      ? ' · từ Hồ Hoàn Kiếm'
                      : ' · from Lake Center'
                    : ''}
                  )
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={buildGoogleMapsDirectionsUrl(activePlace)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#006d43] hover:underline font-bold whitespace-nowrap inline-flex items-center gap-0.5"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Maps</span>
                </a>
                <button
                  type="button"
                  onClick={clearRouteOverlay}
                  aria-label="Clear route"
                  className="p-0.5 rounded text-[#525e55] hover:bg-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function fitAllBounds(
  map: maplibregl.Map,
  items: Array<{ place: Place; coords: [number, number] }>,
  animate: boolean
) {
  if (items.length === 0) return;
  if (items.length === 1) {
    map.easeTo({
      center: items[0].coords,
      zoom: 15.5,
      duration: animate ? 500 : 0
    });
    return;
  }

  const bounds = new maplibregl.LngLatBounds();
  items.forEach(({ coords }) => bounds.extend(coords));
  map.fitBounds(bounds, {
    padding: { top: 68, right: 56, bottom: 130, left: 48 },
    maxZoom: 16,
    duration: animate ? 550 : 0
  });
}
