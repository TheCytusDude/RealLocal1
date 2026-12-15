import { useState, useEffect } from 'react';
import { ChevronDown, Eye, Maximize2, Pencil, Star, Trash2 } from 'lucide-react';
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
  getPlaceMacroProfiles,
  extractCleanFoodName
} from '../utils/directory';
import {
  classifyReviewLanguage,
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
  canManage?: boolean;
  onClose: () => void;
  onWriteReview: (placeId: string) => void;
  onFillSlot: (place: Place) => void;
  onEditSpot?: (place: Place) => void;
  onDeleteSpot?: (placeId: string) => Promise<void> | void;
  onOpenReviewPopout: (opts: { mode: 'single' | 'place'; placeId: string; reviewId?: string }) => void;
}

export function PlaceDetailModal({
  lang,
  place,
  reviews,
  viewsCount,
  canManage = false,
  onClose,
  onWriteReview,
  onFillSlot,
  onEditSpot,
  onDeleteSpot,
  onOpenReviewPopout
}: PlaceDetailModalProps) {
  const t = getTranslations(lang).placeDetail;
  const tRev = getTranslations(lang).reviews;
  const tDir = getTranslations(lang).directory;
  const [selectedDishIdx, setSelectedDishIdx] = useState<number>(0);
  const [activePhotoUrl, setActivePhotoUrl] = useState<string>(place?.imageUrl || '');
  const [spotReviewSort, setSpotReviewSort] = useState<ReviewSortOrder>('recent');
  const [ingredientsOpen, setIngredientsOpen] = useState<boolean>(false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  useEffect(() => {
    setSelectedDishIdx(0);
    setActivePhotoUrl(place?.imageUrl || '');
    setSpotReviewSort('recent');
    setIngredientsOpen(false);
    setConfirmDelete(false);
    setIsDeleting(false);
  }, [place?.id, place?.imageUrl]);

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
        className="modal-backdrop-enter fixed inset-0 z-50 bg-[#141a17]/65 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-detail-modal-title"
        data-testid="place-detail-modal"
      >
        <div
          className="modal-panel-enter bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-beautiful-lg border border-[#dde5e0] flex flex-col gap-5"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f2f5f3] border border-[#dde5e0] text-[#006d43] font-extrabold text-xs mb-2">
                {tDir.slotLabel} #{place.pinNumber} · {place.zone}
              </span>
              <h3
                id="place-detail-modal-title"
                className="font-extrabold text-2xl text-[#141a17]"
              >
                {t.blankSlotTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              data-testid="close-place-detail-modal"
              className="min-w-[44px] min-h-[44px] rounded-full bg-[#eaf0ec] hover:bg-[#dde5e0] text-[#141a17] flex items-center justify-center cursor-pointer"
            >
              <span className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[#f2f5f3] border border-dashed border-[#bccabe] text-sm text-[#3d4a41] space-y-2">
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
              className="btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#eaf0ec] hover:bg-[#dde5e0] text-[#141a17] font-bold text-sm cursor-pointer"
            >
              {t.close}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onFillSlot(place);
              }}
              className="cc-plunger-btn min-h-[44px] px-5 py-2 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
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
  const langScopedSpotReviews = sortAndFilterReviews(allSpotReviews, {
    sortBy: spotReviewSort,
    languageFilter: lang
  });
  const spotReviews = langScopedSpotReviews.slice(0, 6);
  const simpleDishes = getSimpleDishMacrosForPlace(place);
  const activeDish = simpleDishes[selectedDishIdx] || simpleDishes[0];
  const macroProfiles = getPlaceMacroProfiles(place);
  const activeMacroProfile =
    macroProfiles.find((p) => activeDish?.id && p.id === activeDish.id) || macroProfiles[0];
  const galleryImages = Array.from(
    new Set([place.imageUrl, ...(place.images || [])].filter((u): u is string => Boolean(u && u.trim())))
  );
  const heroImageSrc = activePhotoUrl || place.imageUrl;

  return (
    <div
      className="modal-backdrop-enter fixed inset-0 z-50 bg-[#141a17]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-modal-title"
      data-testid="place-detail-modal"
    >
      <div
        className="modal-panel-enter bg-white rounded-3xl max-w-5xl w-full shadow-beautiful-lg border border-[#dde5e0] overflow-hidden my-6 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Hero Image & Badges Header */}
        <div className="relative min-h-[220px] sm:min-h-[248px] w-full bg-[#141a17] shrink-0 flex flex-col justify-between p-4 sm:p-5 gap-4 sm:gap-6 overflow-hidden">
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
          <div className="absolute inset-0 bg-gradient-to-t from-[#141a17]/90 via-[#141a17]/50 to-[#141a17]/30" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-start justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="cut-corner-chip inline-flex items-center gap-1.5 px-3 py-1 bg-black/60 backdrop-blur-sm text-white font-semibold text-xs">
                <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#77fbb5]">
                  location_on
                </span>
                <span>
                  {t.spotPrefix} #{place.pinNumber} · {place.zone}
                  {place.googleCategory ? ` · ${place.googleCategory}` : ''}
                </span>
              </span>
              {isMustTry && (
                <span className="cc-holo-badge inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-white font-bold text-xs">
                  <span aria-hidden="true" className="material-symbols-outlined text-[13px] text-[#9bf0bc]">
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
              className="btn-tactile min-w-[44px] min-h-[44px] rounded-full bg-white/95 hover:bg-white text-[#141a17] shadow-md flex items-center justify-center cursor-pointer shrink-0"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[22px]">close</span>
            </button>
          </div>

          {/* Bottom Title Overlay */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3 text-white pt-1">
            <div>
              <div className="text-[#77fbb5] font-extrabold text-xs mb-1 leading-snug">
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
            className="bg-[#141a17] px-4 sm:px-5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-white/10 shrink-0"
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
                  className={`photo-frame-inset relative w-14 h-10 rounded-lg overflow-hidden shrink-0 cursor-pointer transition-[opacity,transform,border-color] duration-150 border-2 ${
                    isSelected
                      ? 'border-[#00aa6c] ring-2 ring-[#77fbb5]/40 opacity-100 scale-[1.03]'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${place.name} photo ${idx + 1}`}
                    decoding="async"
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
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-extrabold text-[#006d43] flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">info</span>
                {t.placeDetails}
              </span>

              {canManage && !place.isPlaceholder && (onEditSpot || onDeleteSpot) && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  {onEditSpot && !confirmDelete && (
                    <button
                      type="button"
                      data-testid="detail-edit-spot-btn"
                      onClick={() => {
                        onClose();
                        onEditSpot(place);
                      }}
                      className="btn-tactile min-h-[32px] px-2.5 py-1 rounded-lg bg-[#f2f5f3] hover:bg-[#eaf0ec] border border-[#dde5e0] text-[#141a17] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-[#006d43]" aria-hidden="true" />
                      <span>{t.edit}</span>
                    </button>
                  )}

                  {onDeleteSpot && (
                    confirmDelete ? (
                      <>
                        <button
                          type="button"
                          data-testid="detail-confirm-delete-spot-btn"
                          disabled={isDeleting}
                          onClick={async () => {
                            if (isDeleting) return;
                            setIsDeleting(true);
                            try {
                              await onDeleteSpot(place.id);
                              onClose();
                            } catch {
                              setConfirmDelete(false);
                            } finally {
                              setIsDeleting(false);
                            }
                          }}
                          className="btn-tactile min-h-[32px] px-2.5 py-1 rounded-lg bg-[#ba1a1a] hover:bg-[#93000a] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.confirmDeleteSpot}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => setConfirmDelete(false)}
                          className="btn-tactile min-h-[32px] px-2.5 py-1 rounded-lg bg-[#eaf0ec] hover:bg-[#dde5e0] text-[#141a17] text-xs font-bold cursor-pointer"
                        >
                          {t.cancelDeleteSpot}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        data-testid="detail-delete-spot-btn"
                        onClick={() => setConfirmDelete(true)}
                        className="btn-tactile min-h-[32px] px-2.5 py-1 rounded-lg bg-[#ffdad6]/75 hover:bg-[#ffdad6] text-[#93000a] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.deleteSpot}</span>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Key Facts Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#f2f5f3] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#006d43]">
                    location_on
                  </span>
                  {t.address}
                </span>
                <span className="text-xs font-bold text-[#141a17] leading-snug">
                  {place.address}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f2f5f3] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#855300]">
                    schedule
                  </span>
                  {t.hours}
                </span>
                <span className="text-xs font-bold text-[#141a17]">
                  {place.openHours || t.hoursFallback}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f2f5f3] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#006d43]">
                    payments
                  </span>
                  {t.price} ({priceInfo.symbols})
                </span>
                <span className="text-xs font-bold text-[#141a17]">
                  {place.priceRange || priceInfo.label}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f2f5f3] flex flex-col gap-1">
                <span className="text-xs font-bold text-[#525e55] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#006d43]">
                    {place.phone ? 'call' : 'my_location'}
                  </span>
                  {place.phone ? t.contact : t.coordinates}
                </span>
                <span className="text-xs font-bold text-[#141a17] tabular-nums">
                  {place.phone
                    ? `${place.phone}${place.website ? ` · ${place.website}` : ''}`
                    : `${place.geoCoordinates.lat.toFixed(4)}° N, ${place.geoCoordinates.lng.toFixed(4)}° E`}
                </span>
              </div>
            </div>

            {/* Simple Food Macros Section */}
            {activeDish && (
              <div
                data-testid="modal-vdd-nutrition-card"
                className="p-4 rounded-2xl bg-[#f2f5f3] border border-[#dde5e0] flex flex-col gap-3 tabular-nums"
              >
                <div>
                  <div className="text-xs font-bold text-[#006d43]">
                    {t.foodMacros}
                  </div>
                  <div className="font-extrabold text-sm text-[#141a17]">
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
                              : 'bg-white text-[#3d4a41] border-[#dde5e0] hover:bg-[#eaf0ec]'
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

                <div className="grid grid-cols-4 divide-x divide-[#dde5e0] bg-white rounded-xl py-2.5 text-center">
                  <div className="px-2">
                    <div className="text-[11px] font-bold text-[#525e55]">{t.calories}</div>
                    <div className="font-extrabold text-sm text-[#141a17]">
                      {activeDish.calories} <span className="text-[11px] font-normal">kcal</span>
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
                    <div className="font-extrabold text-sm text-[#141a17]">
                      {activeDish.fat}g
                    </div>
                  </div>
                </div>

                {/* Expandable VDD Ingredients & Prep Notes Accordion */}
                {(activeMacroProfile?.ingredients?.length || activeMacroProfile?.nutritionNote) && (
                  <div className="border-t border-[#dde5e0] pt-2.5">
                    <button
                      type="button"
                      data-testid="macro-ingredients-accordion-btn"
                      aria-expanded={ingredientsOpen}
                      aria-controls="macro-ingredients-panel"
                      onClick={() => setIngredientsOpen((prev) => !prev)}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-white/75 text-xs font-bold text-[#006d43] transition-colors cursor-pointer"
                    >
                      <span className="truncate">
                        {ingredientsOpen ? t.hideIngredients : t.ingredientsToggle}
                        {activeMacroProfile?.vddCode ? ` · ${activeMacroProfile.vddCode}` : ''}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          ingredientsOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {ingredientsOpen && (
                      <div
                        id="macro-ingredients-panel"
                        data-testid="macro-ingredients-panel"
                        className="mt-2 p-3 rounded-xl bg-white border border-[#dde5e0] space-y-2.5 text-xs"
                      >
                        {activeMacroProfile?.ingredients && activeMacroProfile.ingredients.length > 0 ? (
                          <div className="divide-y divide-[#eaf0ec]">
                            {activeMacroProfile.ingredients.map((ing, idx) => (
                              <div
                                key={`${ing.nameVi}-${idx}`}
                                className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                              >
                                <span className="font-semibold text-[#141a17] truncate">
                                  {lang === 'vn' ? ing.nameVi : `${ing.nameEn} (${ing.nameVi})`}
                                </span>
                                <span className="text-[11px] font-bold text-[#525e55] tabular-nums shrink-0">
                                  {ing.weightG}g
                                  {typeof ing.calories === 'number' ? ` · ${ing.calories} kcal` : ''}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-[11px] text-[#525e55]">{t.ingredientsEmpty}</p>
                        )}

                        {activeMacroProfile?.nutritionNote && (
                          <p className="text-[11px] leading-relaxed text-[#525e55] pt-2 border-t border-[#eaf0ec]">
                            {activeMacroProfile.nutritionNote}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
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

            {/* Spot Reviews (Auto-synced to EN/VN, every review & Show more opens in pop-out modal) */}
            {allSpotReviews.length > 0 && (
              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#eaf0ec]">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#141a17]">
                    {lang === 'vn' ? tRev.vnSectionTitle : tRev.enSectionTitle} ({langScopedSpotReviews.length})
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
                        className={`min-h-[30px] px-2.5 py-0.5 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                          spotReviewSort === opt.id
                            ? 'bg-[#141a17] text-white border-[#141a17]'
                            : 'bg-[#f2f5f3] text-[#3d4a41] border-[#dde5e0] hover:border-[#007a4b]/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {spotReviews.length === 0 ? (
                  <p className="text-xs text-[#525e55] p-3 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
                    {tRev.noLangMatches}
                  </p>
                ) : (
                  spotReviews.map((rev) => {
                    const revLang = classifyReviewLanguage(rev.comment);
                    return (
                      <button
                        key={rev.id}
                        type="button"
                        onClick={() =>
                          onOpenReviewPopout({
                            mode: 'single',
                            placeId: place.id,
                            reviewId: rev.id
                          })
                        }
                        data-testid={`spot-review-popout-${rev.id}`}
                        className="w-full text-left p-3 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] border border-[#dde5e0] hover:border-[#007a4b]/40 transition-colors text-xs flex flex-col gap-1 group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#141a17] truncate flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.2 rounded text-[11px] font-extrabold ${
                                revLang === 'vn'
                                  ? 'bg-[#ffe8e3] text-[#9b2c1a]'
                                  : 'bg-[#e6f4ee] text-[#005c36]'
                              }`}
                            >
                              {revLang.toUpperCase()}
                            </span>
                            <span className="truncate group-hover:text-[#005c36]">{rev.authorName}</span>
                            <span className="text-[11px] font-semibold text-[#005c36] shrink-0">
                              • {translateRoleLabel(rev.role, lang)}
                            </span>
                          </span>
                          <span className="font-extrabold text-[#007a4b] shrink-0 tabular-nums inline-flex items-center gap-1">
                            <Star className="w-3 h-3 text-[#e08e00] fill-[#f59e0b]" aria-hidden="true" />
                            <span>{formatRating(rev.rating)} / 5.0</span>
                            <Maximize2 className="w-3 h-3 opacity-60 group-hover:opacity-100" aria-hidden="true" />
                          </span>
                        </div>
                        <p className="text-[#3d4a41] line-clamp-3">{rev.comment}</p>
                        {rev.time && (
                          <span className="text-[11px] font-medium text-[#45544c]">{rev.time}</span>
                        )}
                      </button>
                    );
                  })
                )}

                {langScopedSpotReviews.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onOpenReviewPopout({
                        mode: 'place',
                        placeId: place.id
                      })
                    }
                    data-testid="spot-reviews-show-more-btn"
                    className="btn-tactile min-h-[36px] px-3 py-1.5 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#006d43] border border-[#dde5e0] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {tRev.showMore} ({langScopedSpotReviews.length})
                    </span>
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              data-testid="modal-write-review-btn"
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

          {/* Right Column: Minimal Live Google Map + Turn-by-Turn Directions + Open in Google Maps ONLY */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <span className="text-xs font-extrabold text-[#006d43] flex items-center gap-1.5 min-w-0">
              <span aria-hidden="true" className="material-symbols-outlined text-[16px] shrink-0">map</span>
              <span className="truncate">{t.embeddedMap} — {place.name}</span>
            </span>

            <div className="photo-frame-inset w-full aspect-[16/10] min-h-[260px] rounded-2xl overflow-hidden border border-[#dde5e0] bg-[#f2f5f3]">
              <iframe
                key={`${place.id}-${embedMapUrl}`}
                src={embedMapUrl}
                title={`Google Map - ${place.name}`}
                data-testid={`modal-embed-iframe-${place.id}`}
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="eager"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="modal-directions-google-maps-btn"
                className="btn-tactile min-h-[44px] px-4 py-2.5 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#141a17] border border-[#dde5e0] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[17px] text-[#006d43]">
                  directions
                </span>
                <span>{t.directions}</span>
              </a>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="modal-open-google-maps-btn"
                className="cc-plunger-btn min-h-[44px] px-4 py-2.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[17px]">open_in_new</span>
                <span>{t.popoutGoogleMaps}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
