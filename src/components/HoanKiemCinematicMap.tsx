import { useState } from 'react';
import { Place } from '../types';
import {
  latLngToSvgCoords,
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  MULTI_PIN_EMBED_MAP_URL,
  getPlaceEmbedMapUrl,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsPlaceUrl
} from '../utils/directory';

interface HoanKiemCinematicMapProps {
  places: Place[];
  allPlaces?: Place[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  onOpenReviewDialogForPlace: (placeId: string) => void;
}

export type MapDisplayMode = 'cartography' | 'multipin' | 'embed';

export function HoanKiemCinematicMap({
  places,
  allPlaces,
  selectedPlaceId,
  onSelectPlace,
  onOpenReviewDialogForPlace
}: HoanKiemCinematicMapProps) {
  const [mapMode, setMapMode] = useState<MapDisplayMode>('multipin');
  const [hoveredPlaceId, setHoveredPlaceId] = useState<string | null>(null);

  const placesToDisplay = places.length > 0 ? places : (allPlaces || []);

  const selectedPlace =
    placesToDisplay.find((p) => p.id === (hoveredPlaceId || selectedPlaceId)) ||
    placesToDisplay[0];

  const embedUrl = selectedPlace ? getPlaceEmbedMapUrl(selectedPlace) : '';
  const directionsUrl = selectedPlace ? buildGoogleMapsDirectionsUrl(selectedPlace) : '';
  const gmapsPlaceUrl = selectedPlace ? buildGoogleMapsPlaceUrl(selectedPlace) : '';
  const priceInfo = selectedPlace ? formatPriceLevel(selectedPlace.priceLevel) : null;

  return (
    <section
      id="map"
      className="relative z-10 w-full min-h-screen py-24 px-4 sm:px-8 lg:px-16 overflow-hidden flex flex-col justify-center"
    >
      {/* Container Panel */}
      <div className="relative z-10 max-w-7xl mx-auto w-full p-6 sm:p-10 lg:p-12 rounded-3xl bg-[#f5f0e4]/95 backdrop-blur-xl border border-[#8fa28c]/30 shadow-xl text-[#13201d] flex flex-col gap-6">
        
        {/* Header & Mode Switcher */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#8fa28c]/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-serif uppercase tracking-widest text-[#8fa28c] font-semibold mb-1">
              <span>Chapter III</span>
              <span>•</span>
              <span>Cartography &amp; Navigation</span>
            </div>
            <h2
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#13201d]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Hoàn Kiếm Food Map
            </h2>
            <p
              className="text-sm sm:text-base text-[#13201d]/75 mt-1.5 max-w-2xl font-normal leading-relaxed"
              style={{ fontFamily: "var(--font-body)" }}
            >
              Explore verified locations across the 36 guild streets. Switch freely between the live Google Multi-Pin map, detailed spot embed, and custom cartographic art map.
            </p>
          </div>

          {/* Map Display Mode Switcher Tabs */}
          <div className="inline-flex items-center p-1 bg-[#13201d]/10 rounded-2xl border border-[#8fa28c]/30 shadow-xs self-start md:self-auto font-sans">
            <button
              type="button"
              onClick={() => setMapMode('multipin')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                mapMode === 'multipin'
                  ? 'bg-[#13201d] text-[#f5f0e4] shadow-sm'
                  : 'text-[#13201d]/70 hover:text-[#13201d] hover:bg-white/40'
              }`}
            >
              <span>📍 Google Multi-Pin</span>
            </button>

            <button
              type="button"
              onClick={() => setMapMode('embed')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                mapMode === 'embed'
                  ? 'bg-[#13201d] text-[#f5f0e4] shadow-sm'
                  : 'text-[#13201d]/70 hover:text-[#13201d] hover:bg-white/40'
              }`}
            >
              <span>🗺️ Place Embed</span>
            </button>

            <button
              type="button"
              onClick={() => setMapMode('cartography')}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                mapMode === 'cartography'
                  ? 'bg-[#13201d] text-[#f5f0e4] shadow-sm'
                  : 'text-[#13201d]/70 hover:text-[#13201d] hover:bg-white/40'
              }`}
            >
              <span>🧭 Cartographic Art</span>
            </button>
          </div>
        </div>

        {/* Quick Spot Selector Pills */}
        <div className="flex flex-col gap-2 font-sans">
          <div className="flex items-center justify-between text-xs font-bold text-[#13201d]/80">
            <span className="flex items-center gap-1.5 text-[#8fa28c]">
              <span className="w-2 h-2 rounded-full bg-[#8fa28c] animate-pulse" />
              <span>ACTIVE SPOTS ({placesToDisplay.length}) — Click any spot to focus map and details:</span>
            </span>
            <span className="text-xs text-[#13201d]/60 hidden sm:inline">
              Synced with live Firestore ratings
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
            {placesToDisplay.map((place, idx) => {
              const isSelected = place.id === selectedPlace?.id;
              const ratingVal = typeof place.rating === 'number' ? place.rating : (place.avgRating || 0);

              return (
                <button
                  key={place.id}
                  type="button"
                  onClick={() => onSelectPlace(place.id)}
                  className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer shadow-xs hover-inset-border ${
                    isSelected
                      ? 'bg-[#13201d] text-[#f5f0e4] border-[#13201d] ring-2 ring-[#8fa28c]/40'
                      : 'bg-white/90 hover:bg-white text-[#13201d] border-[#8fa28c]/30'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                        isSelected ? 'bg-[#8fa28c] text-[#13201d]' : 'bg-[#13201d]/15 text-[#13201d]'
                      }`}
                    >
                      {place.pinNumber || idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-[11px] truncate">
                        {place.name}
                      </div>
                      <div
                        className={`text-[10px] truncate ${
                          isSelected ? 'text-[#8fa28c]' : 'text-[#13201d]/60'
                        }`}
                      >
                        {place.featuredDish || (place as any).dish}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                      isSelected ? 'bg-white/20 text-[#f5f0e4]' : 'bg-[#8fa28c]/20 text-[#13201d]'
                    }`}
                  >
                    {ratingVal > 0 ? ratingVal.toFixed(1) : 'New'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Map Layout: Active Map Frame + Selected Spot Details Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Main Map Viewer */}
          <div className="lg:col-span-8 bg-[#13201d] rounded-2xl border border-[#8fa28c]/40 p-2 sm:p-3 shadow-md relative overflow-hidden min-h-[480px] sm:min-h-[540px] flex flex-col">
            
            {/* Mode 1: Multi-Pin Google Map Embed */}
            {mapMode === 'multipin' && (
              <div className="w-full h-full min-h-[460px] sm:min-h-[520px] rounded-xl overflow-hidden relative">
                <iframe
                  src={MULTI_PIN_EMBED_MAP_URL}
                  title="Hoàn Kiếm Multi-Pin Google Map"
                  width="100%"
                  height="100%"
                  style={{ border: 0, minHeight: '480px' }}
                  allowFullScreen
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="w-full h-full min-h-[480px]"
                />
                <div className="absolute top-3 left-3 bg-[#13201d]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-[#8fa28c]/30 text-[11px] text-[#f5f0e4] font-sans font-semibold flex items-center gap-2 shadow-md">
                  <span className="w-2 h-2 rounded-full bg-[#8fa28c] animate-pulse" />
                  <span>Google My Maps • Multi-Pin Itinerary</span>
                </div>
              </div>
            )}

            {/* Mode 2: Place Embed Map */}
            {mapMode === 'embed' && (
              <div className="w-full h-full min-h-[460px] sm:min-h-[520px] rounded-xl overflow-hidden relative">
                {selectedPlace ? (
                  <iframe
                    key={selectedPlace.id}
                    src={embedUrl}
                    title={`Google Map Embed - ${selectedPlace.name}`}
                    width="100%"
                    height="100%"
                    style={{ border: 0, minHeight: '480px' }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="w-full h-full min-h-[480px]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#f5f0e4]/60 text-sm">
                    Select a culinary spot above to load its Google Map.
                  </div>
                )}
                {selectedPlace && (
                  <div className="absolute top-3 left-3 bg-[#13201d]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-[#8fa28c]/30 text-[11px] text-[#f5f0e4] font-sans font-semibold flex items-center gap-2 shadow-md">
                    <span className="w-2 h-2 rounded-full bg-[#8fa28c]" />
                    <span>Google Maps Embed: {selectedPlace.name}</span>
                  </div>
                )}
              </div>
            )}

            {/* Mode 3: Cartographic SVG Map */}
            {mapMode === 'cartography' && (
              <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-[#162723] border border-[#8fa28c]/20">
                <svg
                  viewBox="0 0 800 650"
                  className="w-full h-full select-none"
                  style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }}
                >
                  <rect width="800" height="650" fill="#13201d" />

                  {/* District Boundary outline */}
                  <path
                    d="M 120 40 L 460 30 L 740 120 L 710 490 L 520 630 L 260 610 L 140 440 Z"
                    fill="#1a2d29"
                    stroke="#8fa28c"
                    strokeWidth="1.5"
                    strokeDasharray="6 3"
                    opacity="0.8"
                  />

                  {/* Red River (Sông Hồng) on the East */}
                  <path
                    d="M 680 0 Q 730 160 700 320 T 730 650 L 800 650 L 800 0 Z"
                    fill="#233d36"
                    opacity="0.9"
                  />
                  <text
                    x="735"
                    y="240"
                    fill="#8fa28c"
                    fontSize="11"
                    fontWeight="600"
                    transform="rotate(75, 735, 240)"
                    opacity="0.7"
                  >
                    SÔNG HỒNG
                  </text>

                  {/* Hoàn Kiếm Lake (Hồ Gươm) */}
                  <path
                    d="M 390 280 Q 430 290 415 360 Q 395 440 375 480 Q 345 460 355 380 Q 360 310 390 280 Z"
                    fill="#8fa28c"
                    stroke="#f5f0e4"
                    strokeWidth="1.5"
                    opacity="0.45"
                  />
                  {/* Turtle Tower */}
                  <ellipse cx="382" cy="385" rx="7" ry="5" fill="#f5f0e4" />
                  <text x="382" y="388" fill="#13201d" fontSize="6" fontWeight="bold" textAnchor="middle">
                    TT
                  </text>
                  <text
                    x="385"
                    y="345"
                    fill="#f5f0e4"
                    fontSize="10"
                    fontWeight="700"
                    textAnchor="middle"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    HỒ HOÀN KIẾM
                  </text>

                  {/* Major Streets */}
                  <path d="M 170 250 L 580 250" stroke="#8fa28c" strokeWidth="2" opacity="0.4" />
                  <text x="250" y="244" fill="#8fa28c" fontSize="8" opacity="0.8">
                    Hàng Gai / Cầu Gỗ
                  </text>

                  <path d="M 425 260 Q 435 370 410 490" stroke="#8fa28c" strokeWidth="2" fill="none" opacity="0.4" />
                  <text x="430" y="340" fill="#8fa28c" fontSize="8" opacity="0.8" transform="rotate(70, 430, 340)">
                    Đinh Tiên Hoàng
                  </text>

                  <path d="M 395 480 L 670 495" stroke="#8fa28c" strokeWidth="2" opacity="0.4" />
                  <text x="480" y="475" fill="#8fa28c" fontSize="8" opacity="0.8">
                    Tràng Tiền
                  </text>

                  <path d="M 180 180 L 520 180" stroke="#8fa28c" strokeWidth="1.5" opacity="0.3" />
                  <text x="200" y="175" fill="#8fa28c" fontSize="8" opacity="0.7">
                    Bát Đàn
                  </text>

                  <path d="M 480 140 L 510 320" stroke="#8fa28c" strokeWidth="1.5" opacity="0.3" />
                  <text x="515" y="210" fill="#8fa28c" fontSize="8" opacity="0.7">
                    Nguyễn Hữu Huân
                  </text>

                  {/* Zone Labels */}
                  <g opacity="0.75">
                    <rect x="250" y="95" width="160" height="22" rx="4" fill="#13201d" stroke="#8fa28c" strokeWidth="1" />
                    <text x="330" y="110" fill="#f5f0e4" fontSize="9" fontWeight="bold" textAnchor="middle">
                      OLD QUARTER (PHỐ CỔ)
                    </text>

                    <rect x="470" y="525" width="170" height="22" rx="4" fill="#13201d" stroke="#8fa28c" strokeWidth="1" />
                    <text x="555" y="540" fill="#f5f0e4" fontSize="9" fontWeight="bold" textAnchor="middle">
                      FRENCH QUARTER
                    </text>
                  </g>

                  {/* Interactive Map Pins */}
                  {placesToDisplay.map((place, index) => {
                    const lat = place.geoCoordinates?.lat ?? (place as any).lat ?? 21.0285;
                    const lng = place.geoCoordinates?.lng ?? (place as any).lng ?? 105.8542;
                    const coords = latLngToSvgCoords(lat, lng);

                    const isSelected = place.id === selectedPlace?.id;
                    const isHovered = place.id === hoveredPlaceId;

                    return (
                      <g
                        key={place.id}
                        className="cursor-pointer transition-transform duration-200"
                        transform={`translate(${coords.x}, ${coords.y})`}
                        onClick={() => onSelectPlace(place.id)}
                        onMouseEnter={() => setHoveredPlaceId(place.id)}
                        onMouseLeave={() => setHoveredPlaceId(null)}
                        role="button"
                        aria-label={`Select ${place.name}`}
                      >
                        {(isSelected || isHovered) && (
                          <circle r="22" fill="#8fa28c" opacity="0.3" className="animate-ping" />
                        )}

                        <path
                          d="M 0 -28 C -11 -28 -16 -18 -16 -8 C -16 5 0 2 0 2 C 0 2 16 5 16 -8 C 16 -18 11 -28 0 -28 Z"
                          fill={isSelected ? '#f5f0e4' : isHovered ? '#8fa28c' : '#1c332e'}
                          stroke="#8fa28c"
                          strokeWidth="1.5"
                        />

                        <circle cx="0" cy="-14" r="7" fill={isSelected ? '#13201d' : '#f5f0e4'} />
                        <text
                          x="0"
                          cy="-11"
                          fill={isSelected ? '#f5f0e4' : '#13201d'}
                          fontSize="9"
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          {place.pinNumber || index + 1}
                        </text>

                        {(isHovered || isSelected) && (
                          <g transform="translate(0, -36)">
                            <rect
                              x="-65"
                              y="-22"
                              width="130"
                              height="22"
                              rx="5"
                              fill="#13201d"
                              stroke="#8fa28c"
                              strokeWidth="1"
                            />
                            <text
                              x="0"
                              y="-7"
                              fill="#f5f0e4"
                              fontSize="9"
                              fontWeight="600"
                              textAnchor="middle"
                            >
                              {place.name.slice(0, 18)}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>

                <div className="absolute bottom-3 left-3 bg-[#13201d]/90 backdrop-blur-xs px-2.5 py-1 rounded text-[10px] text-[#8fa28c] font-sans font-semibold border border-[#8fa28c]/30">
                  Cartographic Projection · RealLocal Hoàn Kiếm
                </div>
              </div>
            )}
          </div>

          {/* Selected Location Details Panel */}
          <div className="lg:col-span-4 bg-white/90 rounded-2xl border border-[#8fa28c]/30 p-5 sm:p-6 flex flex-col gap-4 shadow-sm">
            {selectedPlace ? (
              <div className="flex flex-col gap-3.5">
                <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-gray-100 shadow-inner">
                  <img
                    src={selectedPlace.imageUrl || (selectedPlace as any).photoUrl || 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=600&q=80'}
                    alt={selectedPlace.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=600&q=80';
                    }}
                  />
                  <div className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#13201d] text-[#f5f0e4] font-bold text-xs shadow-xs font-sans">
                    Spot #{placesToDisplay.findIndex((p) => p.id === selectedPlace.id) + 1}
                  </div>
                  <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-white/90 text-[#13201d] font-semibold text-[11px] shadow-xs font-sans">
                    {selectedPlace.zone}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#8fa28c] font-sans tracking-wide uppercase">
                      {selectedPlace.featuredDish || (selectedPlace as any).dish}
                    </span>
                    {priceInfo && (
                      <span className="text-[11px] font-bold text-[#13201d]/75 font-sans px-2 py-0.5 rounded bg-[#13201d]/10">
                        {priceInfo.symbols} ({priceInfo.label})
                      </span>
                    )}
                  </div>
                  <h3
                    className="text-xl font-bold text-[#13201d] mt-0.5 leading-snug"
                    style={{ fontFamily: "var(--font-serif)" }}
                  >
                    {selectedPlace.name}
                  </h3>
                  <p className="text-xs text-[#13201d]/75 mt-1 line-clamp-2" style={{ fontFamily: "var(--font-body)" }}>
                    {selectedPlace.address}
                  </p>
                </div>

                {/* Rating bubbles row */}
                <div className="flex items-center gap-2 pt-2 border-t border-[#8fa28c]/20">
                  <div className="flex items-center gap-1">
                    {getRatingBubbles(selectedPlace.rating).map((b, i) => (
                      <span
                        key={i}
                        className={`w-3 h-3 rounded-full ${
                          b === 'full' ? 'bg-[#8fa28c]' : 'bg-[#13201d]/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold font-sans text-[#13201d]">
                    {formatRating(selectedPlace.rating)} / 5.0
                  </span>
                  <span className="text-xs text-[#13201d]/60 font-sans">
                    ({selectedPlace.reviewsCount || selectedPlace.reviewCount || 0} reviews)
                  </span>
                </div>

                {/* Direct Google Maps Action Links */}
                <div className="flex items-center gap-2 pt-1 font-sans">
                  {directionsUrl && (
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2 px-3 rounded-xl bg-[#8fa28c] hover:bg-[#8fa28c]/80 text-[#13201d] text-xs font-bold text-center cursor-pointer transition-all flex items-center justify-center gap-1.5 shadow-xs"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                      </svg>
                      <span>Directions</span>
                    </a>
                  )}

                  {gmapsPlaceUrl && (
                    <a
                      href={gmapsPlaceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 rounded-xl bg-[#13201d]/10 hover:bg-[#13201d]/15 text-[#13201d] text-xs font-semibold text-center cursor-pointer transition-colors"
                      title="Open in Google Maps"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                      </svg>
                    </a>
                  )}
                </div>

                {/* Additional Action Buttons */}
                <div className="flex items-center gap-2 pt-1 font-sans border-t border-[#8fa28c]/20">
                  <a
                    href="#dishes"
                    onClick={() => {
                      document.getElementById('dishes')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#13201d]/10 hover:bg-[#13201d]/15 text-[#13201d] text-xs font-semibold text-center cursor-pointer transition-colors"
                  >
                    View in Dishes
                  </a>
                  <button
                    type="button"
                    onClick={() => onOpenReviewDialogForPlace(selectedPlace.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#13201d] text-[#f5f0e4] hover:bg-[#8fa28c] hover:text-[#13201d] text-xs font-semibold text-center cursor-pointer transition-all hover:scale-[1.02]"
                  >
                    Add Review
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500 text-sm">
                Select a pin to inspect the culinary establishment.
              </div>
            )}
          </div>

        </div>

      </div>
    </section>
  );
}
