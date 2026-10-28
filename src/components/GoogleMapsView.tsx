import { useState, useEffect, useCallback } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  useMap,
  MapMouseEvent
} from '@vis.gl/react-google-maps';
import { Place } from '../types';
import {
  MULTI_PIN_EMBED_MAP_URL,
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  clampToHoanKiemBounds,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsDirectionsUrl
} from '../utils/directory';

const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];

export const GOOGLE_MAPS_API_KEY: string =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

interface MapCameraSyncProps {
  targetCenter: { lat: number; lng: number } | null;
  targetZoom: number | null;
}

function MapCameraSync({ targetCenter, targetZoom }: MapCameraSyncProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !targetCenter) return;
    map.panTo(targetCenter);
    if (typeof targetZoom === 'number') {
      map.setZoom(targetZoom);
    }
  }, [map, targetCenter, targetZoom]);

  return null;
}

interface GoogleMapsExplorerProps {
  places: Place[];
  allPlaces: Place[];
  selectedPlaceId: string;
  onSelectPlace: (placeId: string) => void;
  onOpenPlaceDetail?: (place: Place) => void;
  onWriteReview: (placeId: string) => void;
}

export function GoogleMapsExplorer({
  places,
  allPlaces,
  selectedPlaceId,
  onSelectPlace,
  onOpenPlaceDetail,
  onWriteReview
}: GoogleMapsExplorerProps) {
  const [displayMode, setDisplayMode] = useState<'embed' | 'jsmap'>('embed');
  const [infoWindowOpen, setInfoWindowOpen] = useState<boolean>(true);

  const selectedPlace =
    places.find((p) => p.id === selectedPlaceId) ||
    allPlaces.find((p) => p.id === selectedPlaceId) ||
    places[0] ||
    allPlaces[0];

  useEffect(() => {
    setInfoWindowOpen(true);
  }, [selectedPlaceId]);

  const embedUrl = selectedPlace ? getPlaceEmbedMapUrl(selectedPlace) : '';
  const googleMapsPlaceUrl = selectedPlace ? buildGoogleMapsPlaceUrl(selectedPlace) : '';
  const googleMapsDirectionsUrl = selectedPlace ? buildGoogleMapsDirectionsUrl(selectedPlace) : '';
  const priceInfo = selectedPlace ? formatPriceLevel(selectedPlace.priceLevel) : null;

  return (
    <div className="flex flex-col w-full" data-testid="google-maps-explorer">
      {/* Step 1: Clickable Place Items Selector Bar ("clicking into 1 item, it will pop-out specific informations") */}
      <div className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#006d43] flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px]">touch_app</span>
            Click a place below to view its Embedded Google Map &amp; pop-out specific info:
          </span>
          <div
            className="inline-flex items-center bg-[#faf2ee] p-1 rounded-xl border border-[#e9e1dd]"
            role="group"
            aria-label="Google Map view mode"
          >
            <button
              type="button"
              onClick={() => setDisplayMode('embed')}
              data-testid="gmap-mode-embed"
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                displayMode === 'embed'
                  ? 'bg-[#006d43] text-white shadow-xs'
                  : 'text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">pin_drop</span>
              <span>Embedded Place Map</span>
            </button>
            <button
              type="button"
              onClick={() => setDisplayMode('jsmap')}
              data-testid="gmap-mode-js"
              className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                displayMode === 'jsmap'
                  ? 'bg-[#006d43] text-white shadow-xs'
                  : 'text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">map</span>
              <span>Multi-Pin Map</span>
            </button>
          </div>
        </div>

        {/* Clickable Place Pills */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2"
          role="listbox"
          aria-label="Hoàn Kiếm food spots on Google Maps"
        >
          {places.map((place) => {
            const isSelected = place.id === selectedPlace?.id;
            return (
              <button
                key={place.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                data-testid={`gmap-marker-${place.pinNumber}`}
                onClick={() => {
                  onSelectPlace(place.id);
                  setInfoWindowOpen(true);
                }}
                className={`min-h-[52px] p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#006d43] text-white border-[#006d43] shadow-md ring-2 ring-[#00aa6c]/40'
                    : 'bg-[#faf2ee] hover:bg-[#f4ece8] text-[#1e1b19] border-[#e9e1dd]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                      isSelected ? 'bg-white text-[#006d43]' : 'bg-[#00aa6c] text-white'
                    }`}
                  >
                    {place.pinNumber}
                  </span>
                  <div className="min-w-0">
                    <div className="font-extrabold text-xs truncate">{place.name}</div>
                    <div
                      className={`text-[11px] truncate ${
                        isSelected ? 'text-[#aaefc7]' : 'text-[#3d4a41]'
                      }`}
                    >
                      {place.featuredDish}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                    isSelected ? 'bg-black/25 text-white' : 'bg-white text-[#006d43]'
                  }`}
                >
                  {formatRating(place.rating)} / 5.0
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Map Frame + Pop-Out Specific Information Card */}
      <div className="flex flex-col gap-4">
        <div
          className="w-full h-[480px] sm:h-[520px] rounded-2xl overflow-hidden border border-[#e9e1dd] relative bg-[#faf2ee]"
          data-testid="google-map-canvas-wrapper"
        >
          {displayMode === 'embed' ? (
            selectedPlace ? (
              <iframe
                key={selectedPlace.id}
                src={embedUrl}
                title={`Google Map Embed - ${selectedPlace.name}`}
                data-testid="gmap-active-embed-iframe"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : null
          ) : (
            <iframe
              src={MULTI_PIN_EMBED_MAP_URL}
              width="640"
              height="480"
              title="Hoàn Kiếm Multi-Pin Google Map"
              data-testid="gmap-multipin-embed-iframe"
              className="w-full h-full border-0"
              allowFullScreen
              loading="lazy"
            />
          )}

          {/* Pop-Out Specific Information Card when an item is clicked */}
          {infoWindowOpen && selectedPlace && (
            <div
              data-testid="gmap-infowindow"
              className="absolute bottom-3 left-3 right-3 sm:left-4 sm:right-auto sm:w-[385px] z-20 bg-white/95 backdrop-blur-md rounded-2xl p-3.5 sm:p-4 shadow-2xl border-2 border-[#00aa6c] text-[#1e1b19] flex flex-col gap-2 animate-in fade-in max-h-[68%] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#006d43] text-white font-extrabold text-[11px]">
                    #{selectedPlace.pinNumber} • {selectedPlace.zone}
                  </span>
                  {selectedPlace.googleCategory && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#f4ece8] text-[10px] font-bold text-[#3d4a41]">
                      {selectedPlace.googleCategory}
                    </span>
                  )}
                  {priceInfo && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#faf2ee] border border-[#e9e1dd] text-[11px] font-extrabold text-[#006d43]">
                      {priceInfo.symbols}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setInfoWindowOpen(false)}
                  aria-label="Minimize pop-out info"
                  className="w-7 h-7 rounded-full bg-[#f4ece8] hover:bg-[#e9e1dd] flex items-center justify-center text-[#3d4a41] cursor-pointer shrink-0"
                >
                  <span className="material-symbols-outlined text-[15px]">close</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="flex items-center gap-1">
                  {getRatingBubbles(selectedPlace.rating).map((b, i) => (
                    <span
                      key={i}
                      className={`w-2.5 h-2.5 rounded-full inline-block ${
                        b === 'full'
                          ? 'bg-[#00aa6c]'
                          : b === 'half'
                          ? 'bg-[#58de9b]'
                          : 'bg-[#e9e1dd]'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-extrabold text-xs">
                  {formatRating(selectedPlace.rating)} / 5.0
                </span>
                <span className="text-[11px] text-[#6d7a70]">
                  ({selectedPlace.googleReviewsText || selectedPlace.reviewsCount.toLocaleString()})
                </span>
              </div>

              <div>
                <h4 className="font-extrabold text-base text-[#1e1b19] leading-snug">
                  {selectedPlace.name}
                </h4>
                <div className="text-xs font-bold text-[#006d43] leading-snug">
                  {selectedPlace.vietnameseDish || selectedPlace.featuredDish}
                </div>
              </div>

              {/* Specific Information Details */}
              <div className="flex flex-col gap-1 text-xs text-[#3d4a41] bg-[#faf2ee] p-2.5 rounded-xl border border-[#e9e1dd]">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[15px] text-[#006d43] shrink-0">
                    location_on
                  </span>
                  <span className="font-semibold text-[#1e1b19]">{selectedPlace.address}</span>
                </div>
                {selectedPlace.openHours && (
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-[#cf8400] shrink-0">
                      schedule
                    </span>
                    <span>Hours: {selectedPlace.openHours}</span>
                  </div>
                )}
                {selectedPlace.phone && (
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-[#00aa6c] shrink-0">
                      call
                    </span>
                    <span>Phone: {selectedPlace.phone}</span>
                  </div>
                )}
                {selectedPlace.priceRange && (
                  <div className="flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px] text-[#00aa6c] shrink-0">
                      payments
                    </span>
                    <span>Price: {selectedPlace.priceRange}</span>
                  </div>
                )}
              </div>

              <p className="text-[11px] italic text-[#3d4a41] line-clamp-2">
                &ldquo;{selectedPlace.topQuote}&rdquo;
              </p>

              {/* Primary Link: Click on the link pops out to Google Maps */}
              <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-[#e9e1dd]">
                <a
                  href={googleMapsPlaceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="gmap-popout-link"
                  className="flex-1 min-h-[38px] py-1.5 px-3 rounded-xl bg-[#006d43] hover:bg-[#00aa6c] text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                  <span>Open in Google Maps</span>
                </a>

                <a
                  href={googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] py-1.5 px-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-xs transition-colors flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-[15px] text-[#006d43]">
                    directions
                  </span>
                  <span>Directions</span>
                </a>

                <button
                  type="button"
                  onClick={() => onWriteReview(selectedPlace.id)}
                  className="min-h-[38px] py-1.5 px-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-xs transition-colors cursor-pointer"
                >
                  Review
                </button>

                {onOpenPlaceDetail && (
                  <button
                    type="button"
                    onClick={() => onOpenPlaceDetail(selectedPlace)}
                    data-testid="gmap-open-full-modal-btn"
                    className="min-h-[38px] py-1.5 px-2.5 rounded-xl bg-[#aaefc7]/50 hover:bg-[#aaefc7] text-[#006d43] font-bold text-xs transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[15px]">open_in_full</span>
                    <span>Full Info</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {!infoWindowOpen && selectedPlace && (
            <button
              type="button"
              onClick={() => setInfoWindowOpen(true)}
              className="absolute bottom-4 left-4 z-20 px-4 py-2.5 rounded-xl bg-[#006d43] hover:bg-[#00aa6c] text-white font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">info</span>
              <span>Show Pop-out Info: {selectedPlace.name}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface GoogleMapsCoordinatePickerProps {
  lat: number;
  lng: number;
  onSelectCoordinates: (coords: { lat: number; lng: number }) => void;
}

export function GoogleMapsCoordinatePicker({
  lat,
  lng,
  onSelectCoordinates
}: GoogleMapsCoordinatePickerProps) {
  const safeCoords = clampToHoanKiemBounds(lat, lng);

  const handleMapClick = useCallback(
    (event: MapMouseEvent) => {
      const clicked = event.detail.latLng;
      if (!clicked) return;
      const clamped = clampToHoanKiemBounds(clicked.lat, clicked.lng);
      onSelectCoordinates(clamped);
    },
    [onSelectCoordinates]
  );

  if (!GOOGLE_MAPS_API_KEY) {
    return null;
  }

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['marker']}>
      <div className="flex flex-col gap-1.5 mt-1" data-testid="gmap-coord-picker">
        <div className="flex items-center justify-between text-[11px] text-[#3d4a41]">
          <span className="font-semibold">
            Click anywhere on the Hoàn Kiếm map below to pin exact GPS coordinates:
          </span>
          <span className="font-mono font-bold text-[#006d43]">
            {safeCoords.lat.toFixed(4)}, {safeCoords.lng.toFixed(4)}
          </span>
        </div>
        <div className="w-full h-[210px] rounded-xl overflow-hidden border border-[#e9e1dd] relative">
          <Map
            mapId="DEMO_MAP_ID"
            defaultCenter={safeCoords}
            defaultZoom={15}
            gestureHandling="greedy"
            disableDefaultUI={true}
            zoomControl={true}
            onClick={handleMapClick}
            internalUsageAttributionIds={ATTRIBUTION_IDS}
            style={{ width: '100%', height: '100%' }}
          >
            <MapCameraSync targetCenter={safeCoords} targetZoom={null} />
            <AdvancedMarker position={safeCoords} title="Selected Spot Location">
              <div className="px-2.5 py-1 rounded-full bg-[#006d43] text-white font-extrabold text-[11px] shadow-md border-2 border-white flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">location_on</span>
                <span>Selected Spot</span>
              </div>
            </AdvancedMarker>
          </Map>
        </div>
      </div>
    </APIProvider>
  );
}
