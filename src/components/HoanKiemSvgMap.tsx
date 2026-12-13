import React, { useState } from 'react';
import { Place } from '../types';
import {
  MULTI_PIN_EMBED_MAP_URL,
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsDirectionsUrl
} from '../utils/directory';

interface HoanKiemMapProps {
  places: Place[];
  allPlaces?: Place[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  onOpenReviewForPlace?: (placeId: string) => void;
}

export function HoanKiemSvgMap({
  places,
  allPlaces,
  selectedPlaceId,
  onSelectPlace,
  onOpenReviewForPlace
}: HoanKiemMapProps) {
  // Available map display modes:
  // 1. 'multipin': The Google My Maps embed (mid=1Te7lTjtRVC2YAcvGiKrjkCxQfku3p8M)
  // 2. 'embed': Google Maps embed for the active selected spot with pop-out info card
  const [mapMode, setMapMode] = useState<'multipin' | 'embed'>('multipin');
  const [infoWindowOpen, setInfoWindowOpen] = useState<boolean>(true);

  const placesToDisplay = places.length > 0 ? places : (allPlaces || []);

  const selectedPlace =
    placesToDisplay.find((p) => p.id === selectedPlaceId) ||
    placesToDisplay[0];

  const embedUrl = selectedPlace ? getPlaceEmbedMapUrl(selectedPlace) : '';
  const googleMapsPlaceUrl = selectedPlace ? buildGoogleMapsPlaceUrl(selectedPlace) : '';
  const googleMapsDirectionsUrl = selectedPlace ? buildGoogleMapsDirectionsUrl(selectedPlace) : '';
  const priceInfo = selectedPlace ? formatPriceLevel(selectedPlace.priceLevel) : null;

  return (
    <section id="map" className="w-full bg-[#fbf9f6] py-14 px-4 sm:px-8 lg:px-[120px] border-t border-gray-200">
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        
        {/* Section Header & Mode Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[#00aa6c] font-bold text-xs uppercase tracking-wider mb-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#00aa6c]" />
              <span>Verified District Locations</span>
            </div>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-black tracking-tight"
              style={{ fontFamily: "'Fustat', sans-serif" }}
            >
              Hoàn Kiếm Food Map &amp; Navigation
            </h2>
            <p className="text-sm text-[#505050] mt-1" style={{ fontFamily: "'Inter', sans-serif" }}>
              Explore street-verified culinary spots with our embedded Google Maps and multi-pin itinerary.
            </p>
          </div>

          {/* Map Mode Tabs (Multi-Pin vs Place Embed) */}
          <div className="inline-flex items-center p-1 bg-white rounded-xl border border-gray-200 shadow-xs self-start md:self-auto">
            <button
              type="button"
              onClick={() => {
                setMapMode('multipin');
                setInfoWindowOpen(true);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                mapMode === 'multipin'
                  ? 'bg-[#00aa6c] text-white shadow-xs'
                  : 'text-gray-600 hover:text-black hover:bg-gray-50'
              }`}
            >
              <span>📍 Multi-Pin Map</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMapMode('embed');
                setInfoWindowOpen(true);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                mapMode === 'embed'
                  ? 'bg-[#00aa6c] text-white shadow-xs'
                  : 'text-gray-600 hover:text-black hover:bg-gray-50'
              }`}
            >
              <span>🗺️ Place Embed Map</span>
            </button>
          </div>
        </div>

        {/* Active Map Selection Pills: All 6 Spots */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-bold text-gray-700">
            <span className="flex items-center gap-1.5 text-[#006d43]">
              <span className="w-2 h-2 rounded-full bg-[#00aa6c]" />
              ACTIVE MAP SELECTION ({placesToDisplay.length} spots) — Click any spot to focus map &amp; pop out details:
            </span>
            <span className="text-gray-500 font-normal hidden sm:inline">
              Ratings &amp; review totals synced with verified Google Maps data
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {placesToDisplay.map((place, idx) => {
              const isSelected = place.id === selectedPlace?.id;
              const ratingVal = typeof place.rating === 'number' ? place.rating : (place.avgRating || 0);

              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => {
                    onSelectPlace(place.id);
                    setInfoWindowOpen(true);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2.5 cursor-pointer shadow-xs ${
                    isSelected
                      ? 'bg-[#006d43] text-white border-[#006d43] shadow-md ring-2 ring-[#00aa6c]/30'
                      : 'bg-white hover:bg-gray-50 text-gray-900 border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                        isSelected ? 'bg-white text-[#006d43]' : 'bg-[#00aa6c] text-white'
                      }`}
                    >
                      {place.pinNumber || idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-extrabold text-xs truncate">
                        {place.name}
                      </div>
                      <div
                        className={`text-[11px] truncate ${
                          isSelected ? 'text-[#aaefc7]' : 'text-gray-500'
                        }`}
                      >
                        {place.vietnameseDish || place.featuredDish || (place as any).dish}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[11px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-black/25 text-white' : 'bg-gray-100 text-[#006d43]'
                    }`}
                  >
                    {ratingVal > 0 ? ratingVal.toFixed(1) : '5.0'} / 5.0
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Map Frame with Pop-Out Specific Information Card */}
        <div className="w-full h-[500px] sm:h-[560px] rounded-2xl overflow-hidden border border-gray-200 shadow-md relative bg-[#f2f5f3]">
          
          {/* Mode 1: Multi-Pin Google Map Embed */}
          {mapMode === 'multipin' && (
            <iframe
              src={MULTI_PIN_EMBED_MAP_URL}
              title="Hoàn Kiếm Multi-Pin Google Map"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              className="w-full h-full"
            />
          )}

          {/* Mode 2: Embedded Place Google Map */}
          {mapMode === 'embed' && (
            selectedPlace ? (
              <iframe
                key={selectedPlace.id}
                src={embedUrl}
                title={`Google Map Embed - ${selectedPlace.name}`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                className="w-full h-full"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-gray-500 text-sm">
                Select a food spot above to load its Google Map.
              </div>
            )
          )}

          {/* Pop-Out Specific Information Card */}
          {infoWindowOpen && selectedPlace && (
            <div
              data-testid="gmap-infowindow"
              className="absolute bottom-3 left-3 right-3 sm:left-4 sm:right-auto sm:w-[390px] z-20 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-2xl border-2 border-[#00aa6c] text-[#141a17] flex flex-col gap-2.5 max-h-[75%] overflow-y-auto animate-in fade-in"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#006d43] text-white font-extrabold text-[11px]">
                    Spot #{selectedPlace.pinNumber || placesToDisplay.findIndex((p) => p.id === selectedPlace.id) + 1} • {selectedPlace.zone}
                  </span>
                  {selectedPlace.googleCategory && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#eaf0ec] text-[11px] font-bold text-[#3d4a41]">
                      {selectedPlace.googleCategory}
                    </span>
                  )}
                  {priceInfo && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#f2f5f3] border border-[#dde5e0] text-[11px] font-extrabold text-[#006d43]">
                      {priceInfo.symbols}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setInfoWindowOpen(false)}
                  aria-label="Minimize pop-out info"
                  className="w-7 h-7 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700 cursor-pointer shrink-0"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Exact Google Map Ratings & Feedback Data */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1">
                  {getRatingBubbles(selectedPlace.rating).map((b, i) => (
                    <span
                      key={i}
                      className={`w-2.5 h-2.5 rounded-full inline-block ${
                        b === 'full'
                          ? 'bg-[#00aa6c]'
                          : b === 'half'
                          ? 'bg-[#58de9b]'
                          : 'bg-[#dde5e0]'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-extrabold text-xs">
                  {formatRating(selectedPlace.rating)} / 5.0
                </span>
                <span className="text-[11px] text-[#6d7a70]">
                  ({selectedPlace.googleReviewsText || `${selectedPlace.reviewsCount || 0} reviews`})
                </span>
              </div>

              <div>
                <h4 className="font-extrabold text-base text-[#141a17] leading-snug" style={{ fontFamily: "'Fustat', sans-serif" }}>
                  {selectedPlace.name}
                </h4>
                <div className="text-xs font-bold text-[#00aa6c] leading-snug">
                  {selectedPlace.vietnameseDish || selectedPlace.featuredDish || (selectedPlace as any).dish}
                </div>
              </div>

              {/* Specific Details Box */}
              <div className="flex flex-col gap-1 text-xs text-[#3d4a41] bg-[#f2f5f3] p-2.5 rounded-xl border border-[#dde5e0]">
                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-700 font-bold shrink-0">📍</span>
                  <span className="font-semibold text-[#141a17]">{selectedPlace.address}</span>
                </div>
                {selectedPlace.openHours && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-amber-600 font-bold shrink-0">🕒</span>
                    <span>Hours: {selectedPlace.openHours}</span>
                  </div>
                )}
                {selectedPlace.phone && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-700 font-bold shrink-0">📞</span>
                    <span>Phone: {selectedPlace.phone}</span>
                  </div>
                )}
                {selectedPlace.priceRange && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-emerald-700 font-bold shrink-0">💵</span>
                    <span>Price: {selectedPlace.priceRange}</span>
                  </div>
                )}
              </div>

              {selectedPlace.topQuote && (
                <p className="text-[11px] italic text-[#3d4a41] line-clamp-2">
                  &ldquo;{selectedPlace.topQuote}&rdquo;
                </p>
              )}

              {/* Links & Review Action */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#dde5e0]">
                <a
                  href={googleMapsPlaceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[36px] py-1.5 px-3 rounded-xl bg-[#006d43] hover:bg-[#00aa6c] text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  <span>Open in Google Maps</span>
                </a>

                <a
                  href={googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[36px] py-1.5 px-2.5 rounded-xl bg-[#eaf0ec] hover:bg-[#dde5e0] text-[#141a17] font-bold text-xs transition-colors flex items-center justify-center gap-1"
                >
                  <span>Directions</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    if (onOpenReviewForPlace) onOpenReviewForPlace(selectedPlace.id);
                    const formEl = document.getElementById('review-form');
                    if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="min-h-[36px] py-1.5 px-3 rounded-xl bg-[#00aa6c] text-white hover:bg-[#008f5a] font-bold text-xs transition-colors cursor-pointer"
                >
                  Review
                </button>
              </div>
            </div>
          )}

          {/* Minimized Show Button */}
          {!infoWindowOpen && selectedPlace && (
            <button
              type="button"
              onClick={() => setInfoWindowOpen(true)}
              className="absolute bottom-4 left-4 z-20 px-4 py-2.5 rounded-xl bg-[#006d43] hover:bg-[#00aa6c] text-white font-bold text-xs shadow-lg flex items-center gap-1.5 cursor-pointer"
            >
              <span>ℹ️ Show Pop-out Info: {selectedPlace.name}</span>
            </button>
          )}

        </div>

      </div>
    </section>
  );
}
