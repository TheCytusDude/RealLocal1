import { useState, useEffect } from 'react';
import { Eye } from 'lucide-react';
import { Language, Place, Review } from '../types';
import { formatViewCount } from '../utils/views';
import {
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  isMustTryPlace,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  buildGoogleMapsDirectionsUrl,
  getSimpleDishMacrosForPlace,
  extractCleanFoodName,
  extractCoordsFromGoogleMapsLink
} from '../utils/directory';
import {
  renderVectorMapFallbackDataUrl,
  resolveCoordinateImage
} from '../utils/coordinateImage';
import {
  ReviewSortOrder,
  sortAndFilterReviews
} from '../utils/scraplingGmaps';
import {
  getTranslations,
  translateCuisineLabel,
  translateDietaryLabel,
  translateMealLabel,
  translateRoleLabel
} from '../utils/i18n';

interface PlaceDetailModalProps {
  lang: Language;
  place: Place | null;
  reviews: Review[];
  viewsCount?: number;
  onClose: () => void;
  onWriteReview: (placeId: string) => void;
  onEditPlace: (place: Place, focusSection?: 'details' | 'image') => void;
}

export function PlaceDetailModal({
  lang,
  place,
  reviews,
  viewsCount,
  onClose,
  onWriteReview,
  onEditPlace
}: PlaceDetailModalProps) {
  const t = getTranslations(lang).placeDetail;
  const tRev = getTranslations(lang).reviews;
  const tDir = getTranslations(lang).directory;
  const [selectedDishIdx, setSelectedDishIdx] = useState<number>(0);
  const [activePhotoUrl, setActivePhotoUrl] = useState<string>(place?.imageUrl || '');
  const [mapViewMode, setMapViewMode] = useState<'static' | 'embed'>('static');
  const [staticMapDataUrl, setStaticMapDataUrl] = useState<string>('');
  const [spotReviewSort, setSpotReviewSort] = useState<ReviewSortOrder>('recent');

  const linkCoords = place
    ? extractCoordsFromGoogleMapsLink(place.googleMapsUrl) || place.geoCoordinates
    : null;

  useEffect(() => {
    setSelectedDishIdx(0);
    setActivePhotoUrl(place?.imageUrl || '');
    setMapViewMode('static');
    setSpotReviewSort('recent');
  }, [place?.id, place?.imageUrl]);

  useEffect(() => {
    if (!place || place.isPlaceholder || !linkCoords) {
      setStaticMapDataUrl('');
      return;
    }
    let cancelled = false;
    const instantFallback = renderVectorMapFallbackDataUrl(
      linkCoords.lat,
      linkCoords.lng,
      place.zone
    );
    if (instantFallback) {
      setStaticMapDataUrl(instantFallback);
    }
    resolveCoordinateImage({
      lat: linkCoords.lat,
      lng: linkCoords.lng,
      zone: place.zone,
      mode: 'street-map'
    }).then((resolved) => {
      if (!cancelled && resolved) {
        setStaticMapDataUrl(resolved);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [place?.id, place?.isPlaceholder, place?.zone, linkCoords?.lat, linkCoords?.lng]);

  useEffect(() => {
    if (!place) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [place, onClose]);

  if (!place) return null;

  if (place.isPlaceholder) {
    return (
      <div
        className="modal-backdrop-enter fixed inset-0 z-50 bg-[#1e1b19]/65 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-detail-modal-title"
        data-testid="place-detail-modal"
      >
        <div
          className="modal-panel-enter bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#e9e1dd] flex flex-col gap-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#faf2ee] border border-[#e9e1dd] text-[#006d43] font-extrabold text-xs mb-2">
                {tDir.slotLabel} #{place.pinNumber} · {place.zone}
              </span>
              <h3
                id="place-detail-modal-title"
                className="font-extrabold text-2xl text-[#1e1b19]"
              >
                {t.blankSlotTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              data-testid="close-place-detail-modal"
              className="min-w-[44px] min-h-[44px] rounded-full bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[#faf2ee] border border-dashed border-[#bccabe] text-sm text-[#3d4a41] space-y-2">
            <p>
              <strong>{t.blankZoneLabel}</strong> {place.zone}
            </p>
            <p>
              <strong>{t.blankNameLabel}</strong> {t.blankNameValue}
            </p>
            <p>
              <strong>{t.blankMacrosLabel}</strong> {t.blankMacrosValue}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-sm cursor-pointer"
            >
              {t.close}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditPlace(place);
              }}
              className="btn-tactile min-h-[44px] px-5 py-2 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span>
              <span>{t.addPlaceAndFood}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const bubbles = getRatingBubbles(place.rating);
  const priceInfo = formatPriceLevel(place.priceLevel);
  const isMustTry = isMustTryPlace(place.rating);
  const embedMapUrl = getPlaceEmbedMapUrl(place);
  const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
  const directionsUrl = buildGoogleMapsDirectionsUrl(place);
  const allSpotReviews = reviews.filter((r) => r.placeId === place.id);
  const spotReviews = sortAndFilterReviews(allSpotReviews, { sortBy: spotReviewSort }).slice(0, 6);
  const simpleDishes = getSimpleDishMacrosForPlace(place);
  const activeDish = simpleDishes[selectedDishIdx] || simpleDishes[0];
  const galleryImages = Array.from(
    new Set([place.imageUrl, ...(place.images || [])].filter((u): u is string => Boolean(u && u.trim())))
  );
  const heroImageSrc = activePhotoUrl || place.imageUrl;

  return (
    <div
      className="modal-backdrop-enter fixed inset-0 z-50 bg-[#1e1b19]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-modal-title"
      data-testid="place-detail-modal"
    >
      <div
        className="modal-panel-enter bg-white rounded-3xl max-w-5xl w-full shadow-2xl border border-[#e9e1dd] overflow-hidden my-6 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Image & Badges Header */}
        <div className="relative min-h-[220px] sm:min-h-[248px] w-full bg-[#1e1b19] shrink-0 flex flex-col justify-between p-4 sm:p-5 gap-4 sm:gap-6 overflow-hidden">
          <img
            key={heroImageSrc}
            src={heroImageSrc}
            alt={place.imagePrompt || place.name}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
            onLoad={(e) => {
              (e.target as HTMLElement).style.display = '';
            }}
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1e1b19]/90 via-[#1e1b19]/50 to-[#1e1b19]/30" />

          {/* Top Bar: Clean Single Location Kicker & Close Button */}
          <div className="relative z-10 flex items-start justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-black/55 backdrop-blur-sm text-white font-semibold text-xs">
                <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#77fbb5]">
                  location_on
                </span>
                <span>
                  {t.spotPrefix} #{place.pinNumber} · {place.zone}
                  {place.googleCategory ? ` · ${place.googleCategory}` : ''}
                </span>
              </span>
              {isMustTry && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#006d43] text-white font-bold text-xs shadow-sm">
                  <span aria-hidden="true" className="material-symbols-outlined text-[13px] text-[#77fbb5]">
                    local_fire_department
                  </span>
                  {t.mustTry}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              data-testid="close-place-detail-modal"
              className="btn-tactile min-w-[44px] min-h-[44px] rounded-full bg-white/95 hover:bg-white text-[#1e1b19] shadow-md flex items-center justify-center cursor-pointer shrink-0"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          {/* Bottom Title Overlay */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3 text-white pt-1">
            <div>
              <div className="text-[#77fbb5] font-extrabold text-[11px] sm:text-xs uppercase tracking-wider mb-1 leading-snug">
                {extractCleanFoodName(place.featuredDish || place.vietnameseDish)}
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
                ({place.googleReviewsText || `${place.reviewsCount.toLocaleString()} ${t.reviewsWord}`})
              </span>
              {typeof viewsCount === 'number' && viewsCount > 0 && (
                <span
                  data-testid="modal-live-views"
                  className="inline-flex items-center gap-1 pl-2 ml-1 border-l border-white/25 text-xs font-bold text-[#77fbb5] tabular-nums"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{formatViewCount(viewsCount)}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Scraped Photo Gallery Strip */}
        {galleryImages.length > 1 && (
          <div
            data-testid="place-detail-gallery"
            className="bg-[#1e1b19] px-4 sm:px-5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-white/10 shrink-0"
          >
            {galleryImages.map((imgUrl, idx) => {
              const isSelected = heroImageSrc === imgUrl;
              return (
                <button
                  key={`${place.id}-thumb-${idx}`}
                  type="button"
                  onClick={() => setActivePhotoUrl(imgUrl)}
                  aria-label={`${place.name} (${idx + 1}/${galleryImages.length})`}
                  aria-pressed={isSelected}
                  className={`relative w-14 h-10 rounded-lg overflow-hidden shrink-0 cursor-pointer transition-all border-2 ${
                    isSelected
                      ? 'border-[#00aa6c] ring-2 ring-[#77fbb5]/40 opacity-100 scale-[1.03]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${place.name} photo ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="p-5 sm:p-7 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#006d43] flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">info</span>
                {t.placeDetails}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  data-testid="detail-edit-photo-btn"
                  onClick={() => {
                    onClose();
                    onEditPlace(place, 'image');
                  }}
                  className="text-xs font-bold text-[#006d43] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[15px]">photo_camera</span>
                  <span>{t.editPhoto}</span>
                </button>
                <button
                  type="button"
                  data-testid="detail-edit-spot-btn"
                  onClick={() => {
                    onClose();
                    onEditPlace(place, 'details');
                  }}
                  className="text-xs font-bold text-[#3d4a41] hover:text-[#006d43] flex items-center gap-1 cursor-pointer"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[15px]">edit</span>
                  <span>{t.edit}</span>
                </button>
              </div>
            </div>

            {/* Key Facts Grid (Clean flat surface, no double-nested borders) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#faf2ee] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#006d43]">
                    location_on
                  </span>
                  {t.address}
                </span>
                <span className="text-xs font-bold text-[#1e1b19] leading-snug">
                  {place.address}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#faf2ee] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#855300]">
                    schedule
                  </span>
                  {t.hours}
                </span>
                <span className="text-xs font-bold text-[#1e1b19]">
                  {place.openHours || t.hoursFallback}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#faf2ee] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#006d43]">
                    payments
                  </span>
                  {t.price} ({priceInfo.symbols})
                </span>
                <span className="text-xs font-bold text-[#1e1b19]">
                  {place.priceRange || priceInfo.label}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#faf2ee] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#006d43]">
                    {place.phone ? 'call' : 'my_location'}
                  </span>
                  {place.phone ? t.contact : t.coordinates}
                </span>
                <span className="text-xs font-bold text-[#1e1b19] tabular-nums">
                  {place.phone
                    ? `${place.phone}${place.website ? ` · ${place.website}` : ''}`
                    : `${place.geoCoordinates.lat.toFixed(4)}° N, ${place.geoCoordinates.lng.toFixed(4)}° E`}
                </span>
              </div>
            </div>

            {/* Simple Food Macros Section (Divider-separated rather than nested bordered cards) */}
            {activeDish && (
              <div
                data-testid="modal-vdd-nutrition-card"
                className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3 tabular-nums"
              >
                <div>
                  <div className="text-xs font-bold text-[#006d43]">
                    {t.foodMacros}
                  </div>
                  <div className="font-extrabold text-sm text-[#1e1b19]">
                    {extractCleanFoodName(activeDish.dishName)}
                  </div>
                </div>

                {simpleDishes.length > 1 && (
                  <div className="grid grid-cols-2 gap-2">
                    {simpleDishes.map((dish, idx) => {
                      const isActive = idx === selectedDishIdx;
                      return (
                        <button
                          key={dish.id || idx}
                          type="button"
                          aria-pressed={isActive}
                          data-testid={`modal-vdd-switch-${dish.id}`}
                          onClick={() => setSelectedDishIdx(idx)}
                          className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-left cursor-pointer border ${
                            isActive
                              ? 'bg-[#006d43] text-white border-[#006d43]'
                              : 'bg-white text-[#3d4a41] border-[#e9e1dd] hover:bg-[#f4ece8]'
                          }`}
                        >
                          <div className="truncate">{extractCleanFoodName(dish.dishName)}</div>
                          <div
                            className={`text-[11px] ${
                              isActive ? 'text-[#aaefc7]' : 'text-[#525e55]'
                            }`}
                          >
                            {dish.calories} kcal
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-4 divide-x divide-[#e9e1dd] bg-white rounded-xl py-2.5 text-center">
                  <div className="px-2">
                    <div className="text-[11px] font-bold text-[#525e55]">{t.calories}</div>
                    <div className="font-extrabold text-sm text-[#1e1b19]">
                      {activeDish.calories} <span className="text-[10px] font-normal">kcal</span>
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[11px] font-bold text-[#006d43]">{t.protein}</div>
                    <div className="font-extrabold text-sm text-[#006d43]">
                      {activeDish.protein}g
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[11px] font-bold text-[#855300]">{t.carbs}</div>
                    <div className="font-extrabold text-sm text-[#855300]">
                      {activeDish.carbs}g
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[11px] font-bold text-[#3d4a41]">{t.fat}</div>
                    <div className="font-extrabold text-sm text-[#1e1b19]">
                      {activeDish.fat}g
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Unboxed Meals, Cuisines & Dietary Metadata Line */}
            <p className="text-xs text-[#525e55] leading-relaxed">
              {[
                ...place.meals.map((meal) => translateMealLabel(meal, lang)),
                ...place.cuisines.map((c) => translateCuisineLabel(c, lang)),
                ...place.dietary.map((d) => translateDietaryLabel(d, lang))
              ].join(' · ')}
            </p>

            {/* Recent Spot Reviews with Variable Worst-to-Best Sort */}
            {allSpotReviews.length > 0 && (
              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#f4ece8]">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#1e1b19]">
                    {t.communityReviews} ({allSpotReviews.length})
                  </span>
                  <div className="flex items-center gap-1" role="group" aria-label={tRev.sortLabel}>
                    {(
                      [
                        { id: 'recent', label: tRev.sortRecent },
                        { id: 'worst-to-best', label: '1★→5★' },
                        { id: 'best-to-worst', label: '5★→1★' }
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`spot-review-sort-${opt.id}`}
                        aria-pressed={spotReviewSort === opt.id}
                        onClick={() => setSpotReviewSort(opt.id)}
                        className={`min-h-[28px] px-2 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                          spotReviewSort === opt.id
                            ? 'bg-[#007a4b] text-white border-[#007a4b]'
                            : 'bg-[#faf2ee] text-[#3d4a41] border-[#e9e1dd] hover:border-[#007a4b]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                {spotReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-3 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] text-xs flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1e1b19] truncate">
                        {rev.authorName}{' '}
                        <span className="text-[10px] font-semibold text-[#006d43]">
                          • {translateRoleLabel(rev.role, lang)}
                        </span>
                      </span>
                      <span className="font-extrabold text-[#007a4b] shrink-0 tabular-nums">
                        {formatRating(rev.rating)} / 5.0 ★
                      </span>
                    </div>
                    <p className="text-[#3d4a41] line-clamp-3">{rev.comment}</p>
                    {rev.time && (
                      <span className="text-[10px] font-medium text-[#525e55]">{rev.time}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#006d43] flex items-center gap-1.5 min-w-0">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px] shrink-0">map</span>
                <span className="truncate">{t.embeddedMap} — {place.name}</span>
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex rounded-lg bg-[#faf2ee] border border-[#e9e1dd] p-0.5">
                  <button
                    type="button"
                    data-testid="modal-map-mode-static"
                    aria-pressed={mapViewMode === 'static'}
                    onClick={() => setMapViewMode('static')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      mapViewMode === 'static'
                        ? 'bg-[#007a4b] text-white'
                        : 'text-[#3d4a41] hover:text-[#1e1b19]'
                    }`}
                  >
                    {t.staticMapTab}
                  </button>
                  <button
                    type="button"
                    data-testid="modal-map-mode-embed"
                    aria-pressed={mapViewMode === 'embed'}
                    onClick={() => setMapViewMode('embed')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      mapViewMode === 'embed'
                        ? 'bg-[#007a4b] text-white'
                        : 'text-[#3d4a41] hover:text-[#1e1b19]'
                    }`}
                  >
                    {t.liveEmbedTab}
                  </button>
                </div>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="modal-popout-gg-map-link"
                  className="text-xs font-extrabold text-[#006d43] hover:text-[#00aa6c] underline flex items-center gap-1 whitespace-nowrap"
                >
                  <span>{t.openGoogleMaps}</span>
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              </div>
            </div>

            <div className="w-full aspect-[16/10] min-h-[240px] rounded-2xl overflow-hidden border-2 border-[#e9e1dd] bg-[#faf2ee] shadow-inner relative">
              {mapViewMode === 'static' ? (
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid={`modal-static-map-${place.id}`}
                  className="group relative block w-full h-full focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                >
                  {staticMapDataUrl ? (
                    <img
                      src={staticMapDataUrl}
                      alt={`${place.name} static map (${linkCoords?.lat.toFixed(4)}, ${linkCoords?.lng.toFixed(4)})`}
                      className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[#525e55]">
                      {place.address}
                    </div>
                  )}
                  <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-sm border border-[#e9e1dd] text-[11px] font-bold text-[#1e1b19] shadow-sm">
                    <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#007a4b]">
                      pin_drop
                    </span>
                    <span>{t.staticMapBadge}</span>
                  </div>
                  <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#007a4b]/95 text-white text-[11px] font-bold shadow-sm opacity-95 group-hover:bg-[#006d43]">
                    <span>{t.openGoogleMaps}</span>
                    <span aria-hidden="true" className="material-symbols-outlined text-[13px]">open_in_new</span>
                  </div>
                </a>
              ) : (
                <iframe
                  key={`${place.id}-${embedMapUrl}`}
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
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="modal-open-google-maps-btn"
                className="btn-tactile min-h-[44px] px-4 py-2.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[17px]">open_in_new</span>
                <span>{t.popoutGoogleMaps}</span>
              </a>

              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="modal-directions-google-maps-btn"
                className="btn-tactile min-h-[44px] px-4 py-2.5 rounded-xl bg-[#faf2ee] hover:bg-[#f4ece8] text-[#1e1b19] border border-[#e9e1dd] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[17px] text-[#006d43]">
                  directions
                </span>
                <span>{t.directions}</span>
              </a>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onWriteReview(place.id);
              }}
              className="btn-tactile w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#007a4b]/12 hover:bg-[#007a4b] text-[#006d43] hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[17px]">rate_review</span>
              <span>{t.writeReview}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
