import { lazy, Suspense, useState, useEffect } from 'react';
import { ChevronDown, ExternalLink, Eye, Star } from 'lucide-react';
import { Language, Place, Review } from '../types';
import { formatViewCount } from '../utils/views';
import {
  buildGoogleMapsPlaceUrl,
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  isMustTryPlace,
  getSimpleDishMacrosForPlace,
  getPlaceMacroProfiles,
  extractCleanFoodName
} from '../utils/directory';

const LazyPlaceDetailOsmMap = lazy(() =>
  import('./PlaceDetailOsmMap').then((mod) => ({ default: mod.PlaceDetailOsmMap }))
);
import {
  buildReviewsTabHref,
  classifyReviewLanguage,
  isWebUserReview,
  ReviewSortOrder,
  sortAndFilterReviews
} from '../utils/scraplingGmaps';
import {
  formatOpenHours,
  formatPriceLevelLabel,
  formatRelativeTimeLabel,
  formatReviewCountLabel,
  getTranslations,
  translateCuisineLabel,
  translateDietaryLabel,
  translateGoogleCategory,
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
  onFillSlot: (place: Place) => void;
}

export function PlaceDetailModal({
  lang,
  place,
  reviews,
  viewsCount,
  onClose,
  onWriteReview,
  onFillSlot
}: PlaceDetailModalProps) {
  const t = getTranslations(lang).placeDetail;
  const tRev = getTranslations(lang).reviews;
  const tDir = getTranslations(lang).directory;
  const [selectedDishIdx, setSelectedDishIdx] = useState<number>(0);
  const [activePhotoUrl, setActivePhotoUrl] = useState<string>(place?.imageUrl || '');
  const [spotReviewSort, setSpotReviewSort] = useState<ReviewSortOrder>('recent');
  const [spotReviewTab, setSpotReviewTab] = useState<'google-maps' | 'web-user'>('google-maps');
  const [ingredientsOpen, setIngredientsOpen] = useState<boolean>(false);

  useEffect(() => {
    setSelectedDishIdx(0);
    setActivePhotoUrl(place?.imageUrl || '');
    setSpotReviewSort('recent');
    setSpotReviewTab('google-maps');
    setIngredientsOpen(false);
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
  const localizedPriceLabel = formatPriceLevelLabel(place.priceLevel, lang);
  const localizedCategory = translateGoogleCategory(place.googleCategory, lang);
  const localizedHours = formatOpenHours(place.openHours, lang) || t.hoursFallback;
  const isMustTry = isMustTryPlace(place.rating);

  // Separate Place & Dish reviews (Google Maps) from Web-User reviews inside Details
  const allSpotReviews = reviews.filter((r) => r.placeId === place.id);
  const spotDishReviewsAll = allSpotReviews.filter((r) => !isWebUserReview(r));
  const spotWebUserReviewsAll = allSpotReviews.filter((r) => isWebUserReview(r));
  const effectiveReviewTab: 'google-maps' | 'web-user' =
    spotReviewTab === 'google-maps' && spotDishReviewsAll.length === 0 && spotWebUserReviewsAll.length > 0
      ? 'web-user'
      : spotReviewTab;

  const activeTabRaw =
    effectiveReviewTab === 'web-user' ? spotWebUserReviewsAll : spotDishReviewsAll;
  const sortedSpotReviews = sortAndFilterReviews(activeTabRaw, {
    sortBy: spotReviewSort,
    languageFilter: 'all'
  });
  // Prefer active language first while keeping other reviews accessible instead of hiding them
  const prioritizedSpotReviews =
    spotReviewSort === 'recent'
      ? [
          ...sortedSpotReviews.filter((r) => classifyReviewLanguage(r.comment) === lang),
          ...sortedSpotReviews.filter((r) => classifyReviewLanguage(r.comment) !== lang)
        ]
      : sortedSpotReviews;
  const spotReviews = prioritizedSpotReviews.slice(0, 5);
  const moreSpotReviewsHref = buildReviewsTabHref({
    placeId: place.id,
    source: effectiveReviewTab,
    languageFilter: 'all'
  });
  const googleMapsExternalUrl = buildGoogleMapsPlaceUrl(place);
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
      className="modal-backdrop-enter fixed inset-0 z-50 bg-[#141a17]/45 backdrop-blur-[2px] flex items-end lg:items-stretch lg:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-modal-title"
      data-testid="place-detail-modal"
    >
      <div
        className="modal-panel-enter bg-white w-full max-h-[92vh] lg:max-h-full lg:h-full lg:max-w-[600px] rounded-t-3xl lg:rounded-none lg:rounded-l-2xl shadow-[0_0_48px_rgba(20,26,23,0.22)] border-t lg:border-t-0 lg:border-l border-[#dde5e0] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Bottom Sheet Grab Handle */}
        <div
          aria-hidden="true"
          className="lg:hidden w-full flex justify-center pt-2.5 pb-1 bg-[#141a17] shrink-0"
        >
          <span className="w-10 h-1 rounded-full bg-white/35" />
        </div>

        {/* Top Hero Image & Badges Header */}
        <div className="relative min-h-[200px] sm:min-h-[224px] w-full bg-[#141a17] shrink-0 flex flex-col justify-between p-4 sm:p-5 gap-4 overflow-hidden">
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
                  {localizedCategory ? ` · ${localizedCategory}` : ''}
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
                ({formatReviewCountLabel(place.reviewsCount, lang)})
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

        {/* Scrollable Body (clean single-column Swiss editorial flow for Drawer/Sheet) */}
        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto flex-1 flex flex-col gap-5">
          {/* Primary Column */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#006d43] flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">info</span>
                {t.placeDetails}
              </span>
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
                  {localizedHours}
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
                  {place.priceRange || localizedPriceLabel}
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

            {/* Bilingual Dish Description & History / Fun Facts */}
            {(place.descriptionVn ||
              place.description ||
              place.whatMakesItSpecialVn ||
              place.whatMakesItSpecial ||
              place.historyVn ||
              place.history ||
              place.whyFamousVn ||
              place.whyFamous ||
              place.famousSinceVn ||
              place.famousSince) && (
              <div className="flex flex-col gap-2.5">
                {(place.descriptionVn ||
                  place.description ||
                  place.whatMakesItSpecialVn ||
                  place.whatMakesItSpecial) && (
                  <div
                    data-testid="modal-dish-description"
                    className="p-3.5 rounded-xl bg-[#eef8f3] border border-[#cde7da] text-[13px] leading-relaxed text-[#14261e] flex flex-col gap-2"
                  >
                    {(place.descriptionVn || place.description) && (
                      <p>
                        <span className="font-extrabold text-[#006d43] mr-1.5">
                          {lang === 'vn' ? 'Về món ăn:' : 'About the dish:'}
                        </span>
                        {lang === 'vn'
                          ? place.descriptionVn || place.description
                          : place.description || place.descriptionVn}
                      </p>
                    )}

                    {(place.whatMakesItSpecialVn || place.whatMakesItSpecial) && (
                      <p className="pt-2 border-t border-[#cde7da]/80 text-[12.5px]">
                        <span className="font-extrabold text-[#006d43] mr-1.5">
                          {lang === 'vn' ? 'Điểm đặc biệt:' : 'What makes it special:'}
                        </span>
                        {lang === 'vn'
                          ? place.whatMakesItSpecialVn || place.whatMakesItSpecial
                          : place.whatMakesItSpecial || place.whatMakesItSpecialVn}
                      </p>
                    )}
                  </div>
                )}

                {(place.historyVn ||
                  place.history ||
                  place.whyFamousVn ||
                  place.whyFamous ||
                  place.famousSinceVn ||
                  place.famousSince) && (
                  <div
                    data-testid="modal-dish-history"
                    className="p-3.5 rounded-xl bg-[#fbf8f1] border border-[#e8dec5] text-[12.5px] leading-relaxed text-[#2f2818] flex flex-col gap-2"
                  >
                    {(place.historyVn || place.history) && (
                      <p>
                        <span className="font-extrabold text-[#7d5a10] mr-1.5 inline-flex items-center gap-1">
                          <span aria-hidden="true" className="material-symbols-outlined text-[15px]">
                            history_edu
                          </span>
                          {lang === 'vn' ? 'Lịch sử & Fun facts:' : 'Origin & Fun facts:'}
                        </span>
                        {lang === 'vn'
                          ? place.historyVn || place.history
                          : place.history || place.historyVn}
                      </p>
                    )}

                    {((place.whyFamousVn || place.whyFamous) ||
                      (place.famousSinceVn || place.famousSince)) && (
                      <div className="pt-2 border-t border-[#e8dec5] flex flex-col gap-1.5 text-[12px]">
                        {(place.whyFamousVn || place.whyFamous) && (
                          <p>
                            <span className="font-extrabold text-[#7d5a10] mr-1.5">
                              {lang === 'vn' ? 'Vì sao nổi tiếng:' : 'Why it is famous:'}
                            </span>
                            {lang === 'vn'
                              ? place.whyFamousVn || place.whyFamous
                              : place.whyFamous || place.whyFamousVn}
                          </p>
                        )}
                        {(place.famousSinceVn || place.famousSince) && (
                          <p>
                            <span className="font-extrabold text-[#7d5a10] mr-1.5">
                              {lang === 'vn' ? 'Thời điểm nổi bật:' : 'Era & peak time:'}
                            </span>
                            {lang === 'vn'
                              ? place.famousSinceVn || place.famousSince
                              : place.famousSince || place.famousSinceVn}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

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

            {/* Separated Spot & Dish Reviews vs Web-User Reviews (more opens in a new tab) */}
            {allSpotReviews.length > 0 && (
              <div
                data-testid="place-detail-reviews-section"
                className="flex flex-col gap-2.5 pt-2 border-t border-[#eaf0ec]"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div
                    role="tablist"
                    aria-label={tRev.placeDishReviewsTitle}
                    className="inline-flex items-center p-0.5 rounded-lg bg-[#eaf0ec] border border-[#dde5e0] gap-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveReviewTab === 'google-maps'}
                      data-testid="detail-tab-place-reviews"
                      onClick={() => setSpotReviewTab('google-maps')}
                      className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-extrabold cursor-pointer transition-colors ${
                        effectiveReviewTab === 'google-maps'
                          ? 'bg-white text-[#141a17] shadow-xs'
                          : 'text-[#45544c] hover:text-[#141a17]'
                      }`}
                    >
                      {tRev.placeDishReviewsTitle} ({spotDishReviewsAll.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveReviewTab === 'web-user'}
                      data-testid="detail-tab-web-reviews"
                      onClick={() => setSpotReviewTab('web-user')}
                      className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-extrabold cursor-pointer transition-colors ${
                        effectiveReviewTab === 'web-user'
                          ? 'bg-white text-[#006d43] shadow-xs'
                          : 'text-[#45544c] hover:text-[#141a17]'
                      }`}
                    >
                      {tRev.webUserReviewsTab} ({spotWebUserReviewsAll.length})
                    </button>
                  </div>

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
                  <div
                    data-testid="spot-reviews-tab-empty"
                    className="p-3.5 rounded-xl bg-[#f2f5f3] border border-[#dde5e0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#525e55]"
                  >
                    <span>
                      {effectiveReviewTab === 'web-user'
                        ? tRev.webUserEmptyTitle
                        : tRev.emptyPrompt}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onWriteReview(place.id);
                      }}
                      className="btn-tactile self-start sm:self-auto px-3 py-1.5 rounded-lg bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-[11px] cursor-pointer shrink-0"
                    >
                      {t.writeReview}
                    </button>
                  </div>
                ) : (
                  spotReviews.map((rev) => {
                    const revLang = classifyReviewLanguage(rev.comment);
                    const reviewTabHref = buildReviewsTabHref({
                      placeId: place.id,
                      source: effectiveReviewTab,
                      reviewId: rev.id
                    });
                    return (
                      <a
                        key={rev.id}
                        href={reviewTabHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid={`spot-review-open-tab-${rev.id}`}
                        className="w-full text-left p-3 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] border border-[#dde5e0] hover:border-[#007a4b]/40 transition-colors text-xs flex flex-col gap-1 group"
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
                            <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100" aria-hidden="true" />
                          </span>
                        </div>
                        <p className="text-[#3d4a41] line-clamp-3">{rev.comment}</p>
                        {rev.time && (
                          <span className="text-[11px] font-medium text-[#45544c]">
                            {formatRelativeTimeLabel(rev.time, lang)}
                          </span>
                        )}
                      </a>
                    );
                  })
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href={moreSpotReviewsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="spot-reviews-show-more-btn"
                    className="btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#006d43] border border-[#dde5e0] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <span>
                      {tRev.openMoreInNewTab} ({prioritizedSpotReviews.length})
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>

                  <a
                    href={googleMapsExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="spot-reviews-gmaps-more-btn"
                    className="btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#f2f5f3] text-[#3d4a41] border border-[#dde5e0] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <span>
                      {tRev.openGoogleMapsReviews} ({place.reviewsCount.toLocaleString(lang === 'vn' ? 'vi-VN' : 'en-US')})
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#006d43]" aria-hidden="true" />
                  </a>
                </div>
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

          {/* Lazy-loaded Interactive OpenStreetMap / Mapbox Mini-Map & In-App Walking Directions */}
          <Suspense
            fallback={
              <div className="w-full aspect-[16/10] min-h-[240px] rounded-2xl border border-[#dde5e0] bg-[#eef3f0] flex items-center justify-center text-xs font-bold text-[#45544c]">
                {lang === 'vn' ? 'Đang tải bản đồ...' : 'Loading map...'}
              </div>
            }
          >
            <LazyPlaceDetailOsmMap lang={lang} place={place} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
