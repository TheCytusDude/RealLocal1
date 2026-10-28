import { useState, useEffect } from 'react';
import { Place, Review } from '../types';
import {
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  isMustTryPlace,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsDirectionsUrl,
  getPlaceMacroProfiles
} from '../utils/directory';

interface PlaceDetailModalProps {
  place: Place | null;
  reviews: Review[];
  onClose: () => void;
  onWriteReview: (placeId: string) => void;
  onEditPlace: (place: Place) => void;
  onFocusOnMapSection: (placeId: string, profileId?: string) => void;
}

export function PlaceDetailModal({
  place,
  reviews,
  onClose,
  onWriteReview,
  onEditPlace,
  onFocusOnMapSection
}: PlaceDetailModalProps) {
  const [selectedProfileIdx, setSelectedProfileIdx] = useState<number>(0);
  const [showPdfPreview, setShowPdfPreview] = useState<boolean>(false);

  useEffect(() => {
    setSelectedProfileIdx(0);
    setShowPdfPreview(false);
  }, [place?.id]);

  if (!place) return null;

  const bubbles = getRatingBubbles(place.rating);
  const priceInfo = formatPriceLevel(place.priceLevel);
  const isMustTry = isMustTryPlace(place.rating);
  const embedMapUrl = getPlaceEmbedMapUrl(place);
  const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
  const directionsUrl = buildGoogleMapsDirectionsUrl(place);
  const spotReviews = reviews.filter((r) => r.placeId === place.id).slice(0, 4);
  const vddProfiles = getPlaceMacroProfiles(place);
  const activeVddProfile = vddProfiles[selectedProfileIdx] || vddProfiles[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1e1b19]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-modal-title"
      data-testid="place-detail-modal"
    >
      <div
        className="bg-white rounded-3xl max-w-5xl w-full shadow-2xl border border-[#e9e1dd] overflow-hidden my-6 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Image & Badges Header */}
        <div className="relative min-h-[220px] sm:min-h-[248px] w-full bg-[#1e1b19] shrink-0 flex flex-col justify-between p-4 sm:p-5 gap-4 sm:gap-6 overflow-hidden">
          <img
            src={place.imageUrl}
            alt={place.imagePrompt || place.name}
            className="absolute inset-0 w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1e1b19]/90 via-[#1e1b19]/50 to-[#1e1b19]/30" />

          {/* Top Bar: Pin Badge & Close Button */}
          <div className="relative z-10 flex items-start justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#00aa6c] text-white font-extrabold text-[11px] sm:text-xs shadow-sm">
                <span className="material-symbols-outlined text-[13px] sm:text-[14px]">location_on</span>
                Spot #{place.pinNumber} • {place.zone}
              </span>
              {activeVddProfile?.vddCode && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#006d43] text-white font-extrabold text-[11px] sm:text-xs shadow-xs border border-[#77fbb5]/40">
                  <span className="material-symbols-outlined text-[13px] text-[#77fbb5]">science</span>
                  VDD {vddProfiles.map((p) => p.vddCode).join(' & ')}
                </span>
              )}
              {place.googleCategory && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 text-[#1e1b19] font-extrabold text-[11px] sm:text-xs shadow-xs">
                  {place.googleCategory}
                </span>
              )}
              {isMustTry && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#006d43] text-white font-extrabold text-[11px] sm:text-xs shadow-sm border border-[#58de9b]/40">
                  <span className="material-symbols-outlined text-[13px] sm:text-[14px] text-[#77fbb5]">
                    local_fire_department
                  </span>
                  Must Try
                </span>
              )}
              {place.badges.map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ffddb8] text-[#2a1700] font-bold text-[11px] sm:text-xs shadow-xs"
                >
                  <span className="material-symbols-outlined text-[12px] sm:text-[13px] text-[#855300]">
                    verified
                  </span>
                  {badge}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close place details"
              data-testid="close-place-detail-modal"
              className="min-w-[44px] min-h-[44px] rounded-full bg-white/95 hover:bg-white text-[#1e1b19] shadow-md flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          {/* Bottom Title Overlay */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3 text-white pt-1">
            <div>
              <div className="text-[#77fbb5] font-extrabold text-[11px] sm:text-xs uppercase tracking-wider mb-1 leading-snug">
                {place.featuredDish || place.vietnameseDish}
              </div>
              <h3
                id="place-detail-modal-title"
                className="font-extrabold text-xl sm:text-3xl leading-tight"
              >
                {place.name}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2 bg-black/55 backdrop-blur-md px-3 sm:px-3.5 py-2 rounded-2xl border border-white/15 self-start sm:self-auto shrink-0">
              <div className="flex items-center gap-1">
                {bubbles.map((b, idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full inline-block ${
                      b === 'full'
                        ? 'bg-[#00aa6c]'
                        : b === 'half'
                        ? 'bg-[#58de9b]'
                        : 'bg-white/30'
                    }`}
                  />
                ))}
              </div>
              <span className="font-extrabold text-sm sm:text-base text-white">
                {formatRating(place.rating)} / 5.0
              </span>
              <span className="text-xs text-white/85">
                ({place.googleReviewsText || `${place.reviewsCount.toLocaleString()} reviews`})
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Body: Specific Information + VDD Nutrition + Embedded Google Map */}
        <div className="p-5 sm:p-7 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Specific Information, Official VDD Nutrition & Community Details (6 cols) */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#006d43] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">info</span>
                Specific Place Information
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditPlace(place);
                }}
                className="text-xs font-bold text-[#3d4a41] hover:text-[#006d43] flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">edit</span>
                Edit Info
              </button>
            </div>

            {/* Key Facts Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-1">
                <span className="text-[11px] font-bold text-[#6d7a70] uppercase flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-[#006d43]">
                    location_on
                  </span>
                  Street Address
                </span>
                <span className="text-xs font-bold text-[#1e1b19] leading-snug">
                  {place.address}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-1">
                <span className="text-[11px] font-bold text-[#6d7a70] uppercase flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-[#cf8400]">
                    schedule
                  </span>
                  Opening Hours
                </span>
                <span className="text-xs font-bold text-[#1e1b19]">
                  {place.openHours || '07:00 - 21:30 Daily'}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-1">
                <span className="text-[11px] font-bold text-[#6d7a70] uppercase flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-[#006d43]">
                    payments
                  </span>
                  Price Range ({priceInfo.symbols})
                </span>
                <span className="text-xs font-bold text-[#1e1b19]">
                  {place.priceRange || priceInfo.label}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-1">
                <span className="text-[11px] font-bold text-[#6d7a70] uppercase flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px] text-[#00aa6c]">
                    {place.phone ? 'call' : 'my_location'}
                  </span>
                  {place.phone ? 'Contact & Website' : 'GPS Coordinates'}
                </span>
                <span className="text-xs font-bold text-[#1e1b19]">
                  {place.phone
                    ? `${place.phone}${place.website ? ` • ${place.website}` : ''}`
                    : `${place.geoCoordinates.lat.toFixed(4)}° N, ${place.geoCoordinates.lng.toFixed(4)}° E`}
                </span>
              </div>
            </div>

            {/* Official Bộ Y Tế — Viện Dinh Dưỡng (VDD) Nutrition & Ingredients Card */}
            {activeVddProfile && (
              <div
                data-testid="modal-vdd-nutrition-card"
                className="p-4 rounded-2xl bg-[#faf2ee] border border-[#00aa6c]/40 flex flex-col gap-3 tabular-nums"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#006d43]">
                      Bộ Y Tế — Viện Dinh Dưỡng (VDD Official Sheet)
                    </div>
                    <div className="font-extrabold text-sm text-[#1e1b19]">
                      {activeVddProfile.dishName}
                    </div>
                  </div>
                  {activeVddProfile.vddCode && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#006d43] text-white font-extrabold text-[11px]">
                      Code: {activeVddProfile.vddCode}
                    </span>
                  )}
                </div>

                {/* Dish Switcher if place has multiple official VDD sheets (e.g. Bún Chả Đắc Kim) */}
                {vddProfiles.length > 1 && (
                  <div className="grid grid-cols-2 gap-2">
                    {vddProfiles.map((prof, idx) => {
                      const isActive = idx === selectedProfileIdx;
                      return (
                        <button
                          key={prof.id || idx}
                          type="button"
                          data-testid={`modal-vdd-switch-${prof.id}`}
                          onClick={() => setSelectedProfileIdx(idx)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-left transition-all cursor-pointer border ${
                            isActive
                              ? 'bg-[#006d43] text-white border-[#006d43]'
                              : 'bg-white text-[#3d4a41] border-[#e9e1dd] hover:bg-[#f4ece8]'
                          }`}
                        >
                          <div className="truncate">{prof.vietnameseTitle || prof.dishName}</div>
                          <div
                            className={`text-[10px] ${
                              isActive ? 'text-[#aaefc7]' : 'text-[#6d7a70]'
                            }`}
                          >
                            {prof.vddCode} · {prof.calories} kcal
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Core Macros Row */}
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded-xl bg-white border border-[#e9e1dd]">
                    <div className="text-[10px] font-bold text-[#6d7a70]">Energy</div>
                    <div className="font-extrabold text-sm text-[#1e1b19]">
                      {activeVddProfile.calories} <span className="text-[10px] font-normal">kcal</span>
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-[#e9e1dd]">
                    <div className="text-[10px] font-bold text-[#006d43]">Protein</div>
                    <div className="font-extrabold text-sm text-[#006d43]">
                      {activeVddProfile.protein}g
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-[#e9e1dd]">
                    <div className="text-[10px] font-bold text-[#855300]">Carbs</div>
                    <div className="font-extrabold text-sm text-[#855300]">
                      {activeVddProfile.carbs}g
                    </div>
                  </div>
                  <div className="p-2 rounded-xl bg-white border border-[#e9e1dd]">
                    <div className="text-[10px] font-bold text-[#3d4a41]">Fat</div>
                    <div className="font-extrabold text-sm text-[#1e1b19]">
                      {activeVddProfile.fat}g
                    </div>
                  </div>
                </div>

                {/* Micronutrients Strip */}
                {activeVddProfile.micronutrients && (
                  <div className="flex flex-wrap gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#3d4a41]">
                      Na: <strong>{activeVddProfile.micronutrients.sodiumMg}mg</strong> (Salt: {activeVddProfile.micronutrients.saltEquivalentG}g)
                    </span>
                    {activeVddProfile.micronutrients.calciumMg !== undefined && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#3d4a41]">
                        Ca: <strong>{activeVddProfile.micronutrients.calciumMg}mg</strong>
                      </span>
                    )}
                    {activeVddProfile.micronutrients.ironMg !== undefined && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#3d4a41]">
                        Fe: <strong>{activeVddProfile.micronutrients.ironMg}mg</strong>
                      </span>
                    )}
                    {activeVddProfile.micronutrients.vitaminAUg !== undefined && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#3d4a41]">
                        Vit A: <strong>{activeVddProfile.micronutrients.vitaminAUg}µg</strong>
                      </span>
                    )}
                    {activeVddProfile.micronutrients.cholesterolMg !== undefined && (
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#3d4a41]">
                        Cholesterol: <strong>{activeVddProfile.micronutrients.cholesterolMg}mg</strong>
                      </span>
                    )}
                  </div>
                )}

                {/* Ingredients Breakdown Table */}
                {activeVddProfile.ingredients && activeVddProfile.ingredients.length > 0 && (
                  <div className="bg-white rounded-xl border border-[#e9e1dd] p-2.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#3d4a41] mb-1.5 flex items-center justify-between">
                      <span>Thành phần món ăn (Ingredients)</span>
                      <span>
                        Total: {activeVddProfile.totalWeightG}g · {activeVddProfile.calories} kcal
                      </span>
                    </div>
                    <div className="max-h-36 overflow-y-auto divide-y divide-[#f4ece8] text-[11px]">
                      {activeVddProfile.ingredients.map((ing, i) => (
                        <div key={i} className="py-1 flex items-center justify-between gap-2">
                          <span className="text-[#1e1b19] font-semibold truncate">
                            {ing.nameVi}{' '}
                            <span className="text-[#6d7a70] font-normal">({ing.nameEn})</span>
                          </span>
                          <span className="text-[#006d43] font-bold shrink-0">
                            {ing.weightG}g ·{' '}
                            {ing.calories !== null ? `${ing.calories} kcal` : ing.note || 'Broth'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Official VDD PDF Sheet Inline Preview Toggle */}
                {activeVddProfile.vddPdfUrl && (
                  <div>
                    <button
                      type="button"
                      data-testid="modal-toggle-vdd-pdf-btn"
                      onClick={() => setShowPdfPreview((prev) => !prev)}
                      className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#f4ece8] border border-[#e9e1dd] text-xs font-bold text-[#006d43] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]">description</span>
                      <span>
                        {showPdfPreview
                          ? 'Hide Official VDD Sheet (PDF)'
                          : `View Official VDD Sheet (${activeVddProfile.vddCode} PDF)`}
                      </span>
                    </button>
                    {showPdfPreview && (
                      <div className="mt-2 w-full h-72 rounded-xl overflow-hidden border border-[#e9e1dd] bg-white">
                        <iframe
                          src={activeVddProfile.vddPdfUrl}
                          title={`VDD Sheet ${activeVddProfile.vddCode}`}
                          className="w-full h-full border-0"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Curator Quote */}
            <div className="p-4 rounded-2xl bg-[#f4ece8] border border-[#e9e1dd] text-xs text-[#3d4a41] italic leading-relaxed">
              &ldquo;{place.topQuote}&rdquo;
            </div>

            {/* Meals, Cuisines & Dietary Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {place.meals.map((meal) => (
                <span
                  key={meal}
                  className="px-2.5 py-1 rounded-full bg-[#aaefc7]/60 text-[#006d43] font-bold text-[11px]"
                >
                  {meal}
                </span>
              ))}
              {place.cuisines.map((c) => (
                <span
                  key={c}
                  className="px-2.5 py-1 rounded-full bg-[#faf2ee] border border-[#e9e1dd] text-[#3d4a41] font-semibold text-[11px]"
                >
                  {c}
                </span>
              ))}
              {place.dietary.map((d) => (
                <span
                  key={d}
                  className="px-2.5 py-1 rounded-full bg-[#ffddb8]/60 text-[#855300] font-semibold text-[11px]"
                >
                  {d}
                </span>
              ))}
            </div>

            {/* Recent Spot Reviews */}
            {spotReviews.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-[#f4ece8]">
                <span className="text-xs font-bold text-[#1e1b19]">
                  Google Maps &amp; Community Feedback ({spotReviews.length})
                </span>
                {spotReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] text-xs flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#1e1b19]">
                        {rev.authorName}{' '}
                        <span className="text-[10px] font-semibold text-[#006d43]">
                          • {rev.role}
                        </span>
                      </span>
                      <span className="font-extrabold text-[#00aa6c]">
                        {formatRating(rev.rating)} / 5.0 ★
                      </span>
                    </div>
                    <p className="text-[#3d4a41] line-clamp-2">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Embedded Google Map Matching Place Name + Pop-out Links (6 cols) */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#006d43] flex items-center gap-1.5 min-w-0">
                <span className="material-symbols-outlined text-[16px] shrink-0">map</span>
                <span className="truncate">Embedded Map — {place.name}</span>
              </span>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="modal-popout-gg-map-link"
                className="text-xs font-extrabold text-[#006d43] hover:text-[#00aa6c] underline flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <span>Open in Google Maps</span>
                <span className="material-symbols-outlined text-[14px]">open_in_new</span>
              </a>
            </div>

            {/* Embedded Google Map Iframe matched to the place name */}
            <div className="w-full h-[290px] sm:h-[330px] rounded-2xl overflow-hidden border-2 border-[#e9e1dd] bg-[#faf2ee] shadow-inner relative">
              <iframe
                key={place.id}
                src={embedMapUrl}
                title={`Google Map Embed - ${place.name}`}
                data-testid={`modal-embed-iframe-${place.id}`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>

            {/* Pop-Out to Google Maps Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="modal-open-google-maps-btn"
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#006d43] hover:bg-[#00aa6c] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">open_in_new</span>
                <span>Pop-out to Google Maps</span>
              </a>

              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="modal-directions-google-maps-btn"
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#faf2ee] hover:bg-[#f4ece8] text-[#1e1b19] border border-[#e9e1dd] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-[#006d43]">
                  directions
                </span>
                <span>Turn-by-Turn Directions</span>
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onWriteReview(place.id);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#00aa6c]/15 hover:bg-[#00aa6c] text-[#006d43] hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">rate_review</span>
                <span>Write Community Review</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFocusOnMapSection(place.id, activeVddProfile?.id);
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-[#006d43]">
                  nutrition
                </span>
                <span>Customize in Macro Tracker</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

