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

  const lat = place.geoCoordinates?.lat ?? 21.0285;
  const lng = place.geoCoordinates?.lng ?? 105.8522;

  const clearRouteOverlay = () => {
    const map = mapRef.current;
    if (originMarkerRef.current) {
      originMarkerRef.current.remove();
      originMarkerRef.current = null;
    }
    if (map) {
      if (map.getLayer('detail-route-line')) map.removeLayer('detail-route-line');
      if (map.getLayer('detail-route-casing')) map.removeLayer('detail-route-casing');
      if (map.getSource('detail-route-source')) map.removeSource('detail-route-source');
    }
    setRouteInfo(null);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setRouteInfo(null);

    const map = new maplibregl.Map({
      container,
      style: getPreferredVectorStyleUrl(),
      center: [lng, lat],
      zoom: 15.6,
      attributionControl: { compact: true }
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    const pinEl = document.createElement('div');
    pinEl.className =
      'px-2.5 py-1 rounded-full bg-[#006d43] text-white text-[11px] font-extrabold shadow-md border-2 border-white whitespace-nowrap';
    pinEl.textContent = place.name.length > 22 ? `${place.name.slice(0, 21)}…` : place.name;

    const destMarker = new maplibregl.Marker({ element: pinEl, anchor: 'bottom' })
      .setLngLat([lng, lat])
      .addTo(map);

    mapRef.current = map;

    return () => {
      if (originMarkerRef.current) {
        originMarkerRef.current.remove();
        originMarkerRef.current = null;
      }
      destMarker.remove();
      map.remove();
      mapRef.current = null;
    };
  }, [place.id, place.name, lat, lng]);

  const handleDrawRoute = async () => {
    const map = mapRef.current;
    if (!map) return;

    setRouteLoading(true);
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
    } finally {
      setRouteLoading(false);
    }
  };

  const osmUrl = buildOpenStreetMapDirectionsUrl(lat, lng);
  const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
  const mapEngineLabel = MAPBOX_ACCESS_TOKEN ? 'Mapbox · OSM' : 'OpenStreetMap';

  return (
    <div className="flex flex-col gap-3 pt-2 border-t border-[#e5ece7]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-[#006d43] flex items-center gap-1.5 min-w-0">
          <span aria-hidden="true" className="material-symbols-outlined text-[16px] shrink-0">map</span>
          <span className="truncate">
            {lang === 'vn' ? 'Bản đồ' : 'Map'} ({mapEngineLabel}) — {place.name}
          </span>
        </span>
      </div>

      <div
        data-testid={`modal-osm-map-${place.id}`}
        className="relative w-full aspect-[16/10] min-h-[240px] rounded-2xl overflow-hidden border border-[#dde5e0] bg-[#eef3f0]"
      >
        <div ref={containerRef} className="w-full h-full" />
      </div>

      {routeInfo && (
        <div
          data-testid="modal-osm-route-summary"
          className="px-3 py-2 rounded-xl bg-[#eef7f2] border border-[#b9dfc9] flex items-center justify-between gap-2 text-xs"
        >
          <div className="min-w-0 text-[#141a17] font-semibold truncate">
            <span className="font-extrabold text-[#006d43]">
              {routeInfo.distanceM >= 1000
                ? `${(routeInfo.distanceM / 1000).toFixed(1)} km`
                : `${routeInfo.distanceM} m`}
              {' · ~'}
              {routeInfo.durationMin} {lang === 'vn' ? 'phút đi bộ' : 'min walk'}
            </span>
            <span className="text-[#45544c] ml-1.5 text-[11px]">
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
            aria-label="Clear walking route"
            className="p-1 rounded-lg text-[#525e55] hover:bg-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
        <button
          type="button"
          disabled={routeLoading}
          onClick={() => void handleDrawRoute()}
          data-testid="modal-directions-osm-btn"
          className="cc-plunger-btn min-h-[44px] px-4 py-2.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
        >
          <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {routeLoading
              ? lang === 'vn'
                ? 'Đang tính tuyến đi bộ...'
                : 'Routing walk...'
              : lang === 'vn'
              ? 'Chỉ đường đi bộ (OSM/Mapbox)'
              : 'Walking Route (OSM/Mapbox)'}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <a
            href={osmUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="modal-open-osm-btn"
            className="btn-tactile min-h-[44px] px-3 py-2.5 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#141a17] border border-[#dde5e0] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#006d43] shrink-0" aria-hidden="true" />
            <span>OSM</span>
          </a>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="modal-open-google-maps-btn"
            className="btn-tactile min-h-[44px] px-3 py-2.5 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#141a17] border border-[#dde5e0] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#006d43] shrink-0" aria-hidden="true" />
            <span>Maps</span>
          </a>
        </div>
      </div>
    </div>
  );
}
