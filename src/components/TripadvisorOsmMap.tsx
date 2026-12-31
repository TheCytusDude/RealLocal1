import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
import {
  SPRING_CRITICALLY_DAMPED,
  SPRING_CRITICALLY_DAMPED_FAST
} from '../utils/motion';
import { fetchWalkingRoute } from '../utils/osmRouting';
import { translateZoneLabel } from '../utils/i18n';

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
  const shouldReduceMotion = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const styleMenuRef = useRef<HTMLDivElement | null>(null);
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
  const [mapRetryKey, setMapRetryKey] = useState<number>(0);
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

  useEffect(() => {
    if (!styleMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStyleMenuOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (styleMenuRef.current && !styleMenuRef.current.contains(e.target as Node)) {
        setStyleMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [styleMenuOpen]);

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
    try {
      const result = await fetchWalkingRoute(dest);
      if (mapRef.current !== map) return;

      const applyLayers = () => {
        if (mapRef.current !== map) return;
        clearRouteOverlay();

        map.addSource('reallocal-route-source', {
          type: 'geojson',
          data: {
            type: 'Feature',
            properties: {},
            geometry: result.geometry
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
          .setLngLat(result.origin)
          .addTo(map);

        const bounds = new maplibregl.LngLatBounds(result.origin, result.origin);
        result.geometry.coordinates.forEach((pt) => bounds.extend(pt));
        map.fitBounds(bounds, { padding: { top: 64, bottom: 190, left: 48, right: 48 }, maxZoom: 16.5, duration: 600 });

        setRouteInfo({
          placeId: target.id,
          distanceM: result.distanceM,
          durationMin: result.durationMin,
          usedFallbackOrigin: result.usedFallbackOrigin,
          provider: result.provider
        });
      };

      if (map.isStyleLoaded()) {
        applyLayers();
      } else {
        map.once('load', applyLayers);
      }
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
            styleLight: 'Bản đồ tối giản',
            style3D: 'Phố 3D',
            styleMapbox: 'Mapbox',
            toggle3D: 'Góc nhìn 3D',
            resetView: `Xem tất cả ${mappablePlaces.length} quán`,
            details: 'Xem chi tiết & macro',
            directions: 'Hiện đường đi bộ',
            review: 'Viết đánh giá',
            mustTry: 'Nên thử',
            reviews: 'đánh giá',
            osmNote: 'Bản đồ vector OpenStreetMap (tương thích Mapbox)',
            errorTitle: 'Không thể tải bản đồ WebGL',
            errorSub: 'Trình duyệt hiện tại không hỗ trợ WebGL hoặc bị chặn tải tile.',
            retryMap: 'Thử tải lại bản đồ',
            openGmaps: 'Mở Google Maps'
          }
        : {
            styleLight: 'Clean',
            style3D: '3D street',
            styleMapbox: 'Mapbox',
            toggle3D: '3D view',
            resetView: `Fit all ${mappablePlaces.length} spots`,
            details: 'View details & macros',
            directions: 'Show walking route',
            review: 'Write review',
            mustTry: 'Must try',
            reviews: 'reviews',
            osmNote: 'OpenStreetMap vector tiles (Mapbox-ready)',
            errorTitle: 'Unable to load WebGL map',
            errorSub: 'WebGL is unavailable or map tiles are blocked in this browser.',
            retryMap: 'Retry map',
            openGmaps: 'Open Google Maps'
          },
    [lang, mappablePlaces.length]
  );

  // Initialize MapLibre GL map once (or retry on error)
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

    const canvas = map.getCanvas();
    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    canvas.addEventListener('webglcontextlost', onContextLost);

    map.on('load', () => {
      setMapReady(true);
      setMapError(null);
    });

    map.on('error', (e: { error?: unknown }) => {
      const errObj = e?.error;
      if (errObj instanceof maplibregl.GPUInitializationError) {
        setMapError(errObj.message || 'WebGL unavailable');
        return;
      }
      // Only show hard fallback if map style never loaded
      if (!map.isStyleLoaded() && errObj instanceof Error && /style/i.test(errObj.message)) {
        setMapError(errObj.message || 'Tile loading error');
      }
    });

    mapRef.current = map;

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (containerRef.current && containerRef.current.clientWidth > 0 && containerRef.current.clientHeight > 0) {
              map.resize();
            }
          })
        : null;
    resizeObserver?.observe(containerRef.current);

    return () => {
      resizeObserver?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, [mapRetryKey]);

  // Switch basemap style cleanly
  const prevStyleRef = useRef<OsmMapStyleId>(styleId);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || prevStyleRef.current === styleId) return;
    prevStyleRef.current = styleId;
    clearRouteOverlay();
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
      const ratingText = ratingNum > 0 ? formatRating(ratingNum) : lang === 'vn' ? 'Mới' : 'New';
      const mustTry = isMustTryPlace(ratingNum);

      let entry = markersRef.current.get(place.id);
      if (!entry) {
        const el = document.createElement('button');
        el.type = 'button';
        el.setAttribute('data-testid', `osm-pin-${place.id}`);
        el.setAttribute(
          'aria-label',
          `${place.name} (${ratingText} ★, ${translateZoneLabel(place.zone, lang)})`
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

  const priceInfo = activePlace ? formatPriceLevel(activePlace.priceLevel) : null;
  const ratingValue = activePlace
    ? typeof activePlace.rating === 'number' && activePlace.rating > 0
      ? activePlace.rating
      : activePlace.avgRating || 0
    : 0;
  const reviewCount = activePlace
    ? activePlace.reviewCount || activePlace.reviewsCount || 0
    : 0;
  const locale = lang === 'vn' ? 'vi-VN' : 'en-US';

  return (
    <div
      className={`relative w-full h-[540px] lg:h-[calc(100dvh-148px)] lg:min-h-[560px] lg:max-h-[780px] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-subtle)] shadow-layered-md ${className}`}
      data-testid="tripadvisor-osm-map"
    >
      {/* MapLibre GL Canvas (always mounted so retries do not leak contexts) */}
      <div ref={containerRef} className="w-full h-full" />

      {mapError && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-start justify-center gap-3 p-8 text-left bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
          data-testid="osm-map-fallback"
        >
          <Navigation className="w-8 h-8 text-[var(--brand-accent)]" />
          <h3 className="font-bold text-lg leading-[1.1]">{copy.errorTitle}</h3>
          <p className="text-sm font-normal text-[var(--ink-muted)] max-w-md leading-relaxed">
            {copy.errorSub}
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setMapError(null);
                setMapRetryKey((k) => k + 1);
              }}
              className="btn-tactile rl-btn-md rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium transition-colors cursor-pointer"
            >
              {copy.retryMap}
            </button>
            {activePlace && (
              <a
                href={buildGoogleMapsPlaceUrl(activePlace)}
                target="_blank"
                rel="noopener noreferrer"
                className="rl-btn-md inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium transition-colors"
              >
                <span>{copy.openGmaps}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Top-Left Floating Toolbar: Style Switcher + 3D + Fit Bounds */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 max-w-[calc(100%-64px)]">
        <div ref={styleMenuRef} className="relative">
          <button
            type="button"
            onClick={() => setStyleMenuOpen((prev) => !prev)}
            aria-expanded={styleMenuOpen}
            className="apple-material-chrome btn-tactile rl-btn-sm inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            data-testid="osm-style-trigger"
          >
            <Layers className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
            <span>
              {styleId === 'mapbox'
                ? copy.styleMapbox
                : styleId === 'liberty'
                ? copy.style3D
                : copy.styleLight}
            </span>
          </button>

          <AnimatePresence>
            {styleMenuOpen && (
              <motion.div
                key="osm-style-dropdown"
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -4 }}
                transition={shouldReduceMotion ? { duration: 0.12 } : SPRING_CRITICALLY_DAMPED_FAST}
                className="apple-material-sheet origin-top-left absolute top-10 left-0 w-44 rounded-xl border border-[var(--border-subtle)] p-1 flex flex-col gap-0.5 z-30"
              >
                <button
                  type="button"
                  onClick={() => {
                    setStyleId('positron');
                    setStyleMenuOpen(false);
                  }}
                  className={`text-left btn-tactile rl-btn-sm rounded-lg font-medium transition-colors cursor-pointer ${
                    styleId === 'positron'
                      ? 'bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)]'
                      : 'text-[var(--ink-body)] hover:bg-[var(--bg-subtle)]'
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
                  className={`text-left btn-tactile rl-btn-sm rounded-lg font-medium transition-colors cursor-pointer ${
                    styleId === 'liberty'
                      ? 'bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)]'
                      : 'text-[var(--ink-body)] hover:bg-[var(--bg-subtle)]'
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
                    className={`text-left btn-tactile rl-btn-sm rounded-lg font-medium transition-colors cursor-pointer ${
                      styleId === 'mapbox'
                        ? 'bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)]'
                        : 'text-[var(--ink-body)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    {copy.styleMapbox}
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => setIs3D((prev) => !prev)}
          aria-pressed={is3D}
          title={copy.toggle3D}
          className={`btn-tactile rl-btn-sm inline-flex items-center gap-1 rounded-lg border font-medium transition-colors cursor-pointer ${
            is3D
              ? 'bg-[var(--brand-primary)] border-[var(--brand-primary)] text-[var(--brand-on-primary)] shadow-layered-md'
              : 'apple-material-chrome border-[var(--border-subtle)] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
          }`}
          data-testid="osm-3d-toggle"
        >
          <Box className="w-3.5 h-3.5" />
          <span>{copy.toggle3D}</span>
        </button>

        <button
          type="button"
          onClick={handleResetBounds}
          title={copy.resetView}
          className="apple-material-chrome btn-tactile rl-btn-sm inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer tabular-nums"
          data-testid="osm-fit-bounds"
        >
          <Crosshair className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
          <span className="hidden sm:inline">{copy.resetView}</span>
        </button>
      </div>

      {/* Compact Hover Card */}
      <AnimatePresence>
        {hoveredPlace && (
          <motion.div
            key="osm-hover-card"
            role="status"
            aria-live="polite"
            data-testid="osm-hover-card"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            transition={shouldReduceMotion ? { duration: 0.1 } : SPRING_CRITICALLY_DAMPED_FAST}
            className="apple-material-sheet origin-top-left pointer-events-none hidden sm:flex items-center gap-2.5 absolute top-14 left-3 z-20 w-[276px] p-2.5 rounded-xl border border-[var(--border-subtle)]"
          >
            <img
              src={hoveredPlace.imageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[var(--bg-subtle)]"
            />
            <div className="min-w-0 flex-1 flex flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-1.5">
                <span className="text-[11px] font-normal text-[var(--brand-accent)] truncate">
                  {translateZoneLabel(hoveredPlace.zone, lang)}
                </span>
                <span className="inline-flex items-baseline gap-0.5 text-xs font-normal text-[var(--ink-primary)] tabular-nums shrink-0">
                  <Star className="w-2.5 h-2.5 self-center fill-[var(--brand-accent)] text-[var(--brand-accent)]" />
                  {formatRating(
                    typeof hoveredPlace.rating === 'number' && hoveredPlace.rating > 0
                      ? hoveredPlace.rating
                      : hoveredPlace.avgRating || 0
                  )}
                </span>
              </div>
              <div className="text-xs font-bold text-[var(--ink-primary)] truncate">
                {hoveredPlace.name}
              </div>
              <div className="text-[11px] font-normal text-[var(--ink-muted)] truncate">
                {extractCleanFoodName(hoveredPlace.featuredDish || hoveredPlace.vietnameseDish || hoveredPlace.address)}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Map Provider Badge */}
      {!previewOpen && (
        <div className="apple-material-chrome absolute bottom-3 left-3 z-20 px-3 py-1 rounded-full border border-[var(--border-subtle)] text-[11px] font-normal text-[var(--ink-muted)]">
          {copy.osmNote}
        </div>
      )}

      {/* Floating Mini Preview Card */}
      <AnimatePresence>
        {activePlace && previewOpen && (
          <motion.div
            key="osm-preview-card"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
            transition={shouldReduceMotion ? { duration: 0.14 } : SPRING_CRITICALLY_DAMPED}
            className="apple-material-sheet origin-bottom absolute bottom-3 left-3 right-3 sm:right-auto sm:w-[368px] z-20 rounded-2xl border border-[var(--border-subtle)] overflow-hidden"
            data-testid="osm-preview-card"
          >
            <div className="flex gap-3 p-3.5">
              {/* Thumbnail */}
              <button
                type="button"
                onClick={() => onOpenPlaceDetail(activePlace)}
                className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0 bg-[var(--bg-subtle)] cursor-pointer group"
              >
                <img
                  src={activePlace.imageUrl}
                  alt={activePlace.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                />
                {isMustTryPlace(ratingValue) && (
                  <span className="absolute bottom-1 left-1 px-2 py-0.5 rounded bg-[var(--brand-primary)]/95 text-[var(--brand-on-primary)] text-[10px] font-medium shadow-layered-sm">
                    {copy.mustTry}
                  </span>
                )}
              </button>

              {/* Core Info */}
              <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <div className="text-[11px] font-normal text-[var(--brand-accent)] truncate">
                      {translateZoneLabel(activePlace.zone, lang)}
                      {activePlace.priceRange
                        ? ` · ${activePlace.priceRange}`
                        : priceInfo
                        ? ` · ${priceInfo.symbols}`
                        : ''}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenPlaceDetail(activePlace)}
                      className="text-left font-bold text-sm leading-[1.2] text-[var(--ink-primary)] hover:text-[var(--brand-accent)] transition-colors truncate block w-full cursor-pointer"
                    >
                      {activePlace.name}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(false)}
                    aria-label={lang === 'vn' ? 'Đóng thẻ xem trước' : 'Close preview'}
                    className="apple-icon-hit btn-tactile p-1.5 rounded-full text-[var(--ink-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--ink-primary)] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Rating Bubbles */}
                <div className="flex items-baseline gap-1.5">
                  <span className="inline-flex items-center gap-0.5 self-center" aria-hidden="true">
                    {getRatingBubbles(ratingValue).map((state, idx) => (
                      <span
                        key={idx}
                        className={`w-2.5 h-2.5 rounded-full ${
                          state === 'full'
                            ? 'bg-[var(--brand-accent)]'
                            : state === 'half'
                            ? 'bg-[var(--brand-accent)]/50'
                            : 'bg-[var(--bg-muted)]'
                        }`}
                      />
                    ))}
                  </span>
                  <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums inline-flex items-baseline gap-0.5">
                    <Star className="w-3 h-3 self-center fill-[var(--brand-accent)] text-[var(--brand-accent)]" />
                    {formatRating(ratingValue)}
                  </span>
                  <span className="text-[11px] font-normal text-[var(--ink-muted)] tabular-nums">
                    ({reviewCount.toLocaleString(locale)})
                  </span>
                </div>

                {/* Dish / Description highlight */}
                <div className="text-xs font-normal text-[var(--ink-body)] truncate">
                  {extractCleanFoodName(activePlace.featuredDish || activePlace.vietnameseDish || activePlace.address)}
                </div>
                {(activePlace.descriptionVn || activePlace.description) && (
                  <p className="text-xs font-normal leading-snug text-[var(--ink-muted)] line-clamp-2">
                    {lang === 'vn'
                      ? activePlace.descriptionVn || activePlace.description
                      : activePlace.description || activePlace.descriptionVn}
                  </p>
                )}
              </div>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-1.5 px-3.5 pb-3.5 pt-0.5">
              <button
                type="button"
                onClick={() => onOpenPlaceDetail(activePlace)}
                className="btn-tactile flex-1 rl-btn-sm rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium transition-colors cursor-pointer whitespace-nowrap"
                data-testid="osm-preview-details-btn"
              >
                {copy.details}
              </button>
              <button
                type="button"
                disabled={routeLoading}
                onClick={() => void handleDrawWalkingRoute(activePlace)}
                data-testid="osm-preview-route-btn"
                className="btn-tactile rl-btn-sm rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] disabled:opacity-60 text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Navigation className="w-3 h-3 text-[var(--brand-accent)]" />
                <span>{routeLoading ? (lang === 'vn' ? 'Đang tìm...' : 'Routing...') : copy.directions}</span>
              </button>
              <button
                type="button"
                onClick={() => onWriteReview(activePlace.id)}
                className="apple-icon-hit btn-tactile h-[30px] w-[30px] rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--ink-primary)] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title={copy.review}
                aria-label={copy.review}
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-[var(--brand-accent)]" />
              </button>
            </div>
            {routeInfo && routeInfo.placeId === activePlace.id && (
              <div className="mx-3.5 mb-3.5 px-3 py-2 rounded-lg bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0 font-normal truncate">
                  <span className="font-bold">
                    {routeInfo.distanceM >= 1000
                      ? `${(routeInfo.distanceM / 1000).toFixed(1)} km`
                      : `${routeInfo.distanceM} m`}
                    {' · ~'}
                    {routeInfo.durationMin} {lang === 'vn' ? 'phút đi bộ' : 'min walk'}
                  </span>
                  <span className="opacity-85 ml-1.5">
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
                    className="text-[var(--brand-soft-ink)] hover:underline font-medium whitespace-nowrap inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>{copy.openGmaps}</span>
                  </a>
                  <button
                    type="button"
                    onClick={clearRouteOverlay}
                    aria-label={lang === 'vn' ? 'Xóa đường đi' : 'Clear route'}
                    className="apple-icon-hit p-1 rounded text-[var(--brand-soft-ink)] hover:bg-[var(--bg-surface)]/60 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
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
