import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform
} from 'motion/react';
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
import {
  rubberband,
  shouldDismissFromGesture,
  SPRING_CRITICALLY_DAMPED,
  SPRING_SHEET_MOMENTUM
} from '../utils/motion';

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
  toSentenceCaseLabel,
  translateCuisineLabel,
  translateDietaryLabel,
  translateGoogleCategory,
  translateMealLabel,
  translateRoleLabel,
  translateZoneLabel
} from '../utils/i18n';

interface PlaceDetailModalProps {
  lang: Language;
  place: Place | null;
  reviews: Review[];
  viewsCount?: number;
  onClose: () => void;
  onWriteReview: (placeId: string) => void;
}

interface PlaceDetailContentProps extends Omit<PlaceDetailModalProps, 'place'> {
  place: Place;
}

function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return isDesktop;
}

export function PlaceDetailModal({
  lang,
  place,
  reviews,
  viewsCount,
  onClose,
  onWriteReview
}: PlaceDetailModalProps) {
  return (
    <AnimatePresence>
      {place && (
        <PlaceDetailContent
          key={place.id}
          lang={lang}
          place={place}
          reviews={reviews}
          viewsCount={viewsCount}
          onClose={onClose}
          onWriteReview={onWriteReview}
        />
      )}
    </AnimatePresence>
  );
}

function PlaceDetailContent({
  lang,
  place,
  reviews,
  viewsCount,
  onClose,
  onWriteReview
}: PlaceDetailContentProps) {
  const t = getTranslations(lang).placeDetail;
  const tRev = getTranslations(lang).reviews;
  const tDir = getTranslations(lang).directory;
  const isDesktop = useIsDesktopViewport();
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [selectedDishIdx, setSelectedDishIdx] = useState<number>(0);
  const [activePhotoUrl, setActivePhotoUrl] = useState<string>(place.imageUrl || '');
  const [spotReviewSort, setSpotReviewSort] = useState<ReviewSortOrder>('recent');
  const [spotReviewTab, setSpotReviewTab] = useState<'google-maps' | 'web-user'>('google-maps');
  const [ingredientsOpen, setIngredientsOpen] = useState<boolean>(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const activeAnimRef = useRef<{ stop: () => void } | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startOffset: number;
    committed: boolean;
    samples: Array<{ pos: number; time: number }>;
  } | null>(null);
  const dismissedByDragRef = useRef(false);

  const scrimFade = useTransform([dragX, dragY], (latest: number[]) => {
    const xVal = latest[0] ?? 0;
    const yVal = latest[1] ?? 0;
    const active = Math.max(0, isDesktop ? xVal : yVal);
    return Math.max(0.15, 1 - active / 520);
  });

  useEffect(() => {
    setSelectedDishIdx(0);
    setActivePhotoUrl(place.imageUrl || '');
    setSpotReviewSort('recent');
    setSpotReviewTab('google-maps');
    setIngredientsOpen(false);
    dragX.set(0);
    dragY.set(0);
    dismissedByDragRef.current = false;
  }, [place.id, place.imageUrl, dragX, dragY]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      panelRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleDragPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (shouldReduceMotion || e.button > 0) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea')) return;

      // Interrupt any running spring from live presentation value
      if (activeAnimRef.current) {
        activeAnimRef.current.stop();
        activeAnimRef.current = null;
      }

      const startOffset = isDesktop ? dragX.get() : dragY.get();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragStateRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffset,
        committed: false,
        samples: [{ pos: isDesktop ? e.clientX : e.clientY, time: performance.now() }]
      };
    },
    [shouldReduceMotion, isDesktop, dragX, dragY]
  );

  const handleDragPointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const state = dragStateRef.current;
      if (!state || state.pointerId !== e.pointerId) return;

      const deltaPrimary = isDesktop
        ? e.clientX - state.startClientX
        : e.clientY - state.startClientY;
      const deltaCross = isDesktop
        ? e.clientY - state.startClientY
        : e.clientX - state.startClientX;

      if (!state.committed) {
        if (Math.abs(deltaPrimary) < 8) return;
        if (Math.abs(deltaCross) > Math.abs(deltaPrimary) * 1.25) {
          dragStateRef.current = null;
          return;
        }
        state.committed = true;
      }

      const panelDim = isDesktop
        ? panelRef.current?.offsetWidth || 600
        : panelRef.current?.offsetHeight || 640;
      const rawOffset = state.startOffset + deltaPrimary;
      const applied = rawOffset < 0 ? rubberband(rawOffset, panelDim) : rawOffset;

      if (isDesktop) {
        dragX.set(applied);
      } else {
        dragY.set(applied);
      }

      const now = performance.now();
      state.samples.push({ pos: isDesktop ? e.clientX : e.clientY, time: now });
      const cutoff = now - 100;
      while (state.samples.length > 2 && state.samples[0].time < cutoff) {
        state.samples.shift();
      }
    },
    [isDesktop, dragX, dragY]
  );

  const handleDragPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const state = dragStateRef.current;
      if (!state || state.pointerId !== e.pointerId) return;
      dragStateRef.current = null;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (!state.committed) return;

      let velocity = 0;
      if (state.samples.length >= 2) {
        const first = state.samples[0];
        const last = state.samples[state.samples.length - 1];
        const dt = (last.time - first.time) / 1000;
        if (dt > 0.005) {
          velocity = (last.pos - first.pos) / dt;
        }
      }

      const axis = isDesktop ? dragX : dragY;
      const offset = axis.get();
      const panelDim = isDesktop
        ? panelRef.current?.offsetWidth || 600
        : panelRef.current?.offsetHeight || 640;

      if (shouldDismissFromGesture(offset, velocity, panelDim)) {
        dismissedByDragRef.current = true;
        activeAnimRef.current = animate(axis, panelDim + 24, {
          ...SPRING_SHEET_MOMENTUM,
          velocity,
          onComplete: () => {
            activeAnimRef.current = null;
            onClose();
          }
        });
      } else {
        activeAnimRef.current = animate(axis, 0, {
          ...SPRING_SHEET_MOMENTUM,
          velocity,
          onComplete: () => {
            activeAnimRef.current = null;
          }
        });
      }
    },
    [isDesktop, dragX, dragY, onClose]
  );

  if (place.isPlaceholder) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.14 : 0.2 }}
        className="touch-none fixed inset-0 z-50 bg-[#0b1018]/65 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-detail-modal-title"
        data-testid="place-detail-modal"
      >
        <motion.div
          ref={panelRef}
          tabIndex={-1}
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
          transition={shouldReduceMotion ? { duration: 0.16 } : SPRING_CRITICALLY_DAMPED}
          className="apple-surface-elevated rounded-3xl max-w-lg w-full p-6 sm:p-8 border border-[var(--border-subtle)] flex flex-col gap-5 outline-none"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2.5">
              <span className="self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] font-medium text-xs">
                {tDir.slotLabel} #{place.pinNumber} · {translateZoneLabel(place.zone, lang)}
              </span>
              <h3
                id="place-detail-modal-title"
                className="font-bold text-2xl text-[var(--ink-primary)] leading-[1.1]"
              >
                {t.blankSlotTitle}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              data-testid="close-place-detail-modal"
              className="apple-icon-hit btn-tactile min-w-[40px] min-h-[40px] rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] flex items-center justify-center cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]">close</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--bg-subtle)] border border-dashed border-[var(--border-strong)] text-sm font-normal text-[var(--ink-body)] space-y-2">
            <p>
              <span className="font-medium text-[var(--ink-primary)]">{t.blankZoneLabel}</span>{' '}
              {translateZoneLabel(place.zone, lang)}
            </p>
            <p>
              <span className="font-medium text-[var(--ink-primary)]">{t.blankNameLabel}</span>{' '}
              {t.blankNameValue}
            </p>
            <p>
              <span className="font-medium text-[var(--ink-primary)]">{t.blankMacrosLabel}</span>{' '}
              {t.blankMacrosValue}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer"
            >
              {lang === 'vn' ? 'Đóng chi tiết' : 'Close details'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    );
  }

  const bubbles = getRatingBubbles(place.rating);
  const priceInfo = formatPriceLevel(place.priceLevel);
  const localizedPriceLabel = toSentenceCaseLabel(formatPriceLevelLabel(place.priceLevel, lang), lang);
  const localizedCategory = place.googleCategory
    ? toSentenceCaseLabel(translateGoogleCategory(place.googleCategory, lang), lang)
    : '';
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
  const locale = lang === 'vn' ? 'vi-VN' : 'en-US';
  const ingredients = activeMacroProfile?.ingredients || [];
  const totalWeightG = ingredients.reduce(
    (sum, ing) => sum + (typeof ing.weightG === 'number' ? ing.weightG : 0),
    0
  );
  const hasCalories = ingredients.some((ing) => typeof ing.calories === 'number');
  const totalCalories = ingredients.reduce(
    (sum, ing) => sum + (typeof ing.calories === 'number' ? ing.calories : 0),
    0
  );

  const sheetInitial = shouldReduceMotion
    ? { opacity: 0 }
    : isDesktop
    ? { x: '100%' }
    : { y: '100%' };
  const sheetAnimate = shouldReduceMotion ? { opacity: 1 } : { x: 0, y: 0 };
  const sheetExit = shouldReduceMotion
    ? { opacity: 0 }
    : dismissedByDragRef.current
    ? { opacity: 0, transition: { duration: 0.08 } }
    : isDesktop
    ? { x: '100%' }
    : { y: '100%' };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: shouldReduceMotion ? 0.14 : 0.22 }}
      className="touch-none fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-detail-modal-title"
      data-testid="place-detail-modal"
    >
      {/* Dynamic Backdrop Scrim that fades continuously as the user drags */}
      <motion.div
        aria-hidden="true"
        style={shouldReduceMotion ? undefined : { opacity: scrimFade }}
        className="absolute inset-0 bg-[#0b1018]/52 backdrop-blur-[2px]"
      />

      {/* Symmetric Enter/Exit Motion Container */}
      <motion.div
        initial={sheetInitial}
        animate={sheetAnimate}
        exit={sheetExit}
        transition={shouldReduceMotion ? { duration: 0.16 } : SPRING_CRITICALLY_DAMPED}
        className="relative z-10 w-full max-h-[92dvh] lg:max-h-full lg:h-full lg:max-w-[600px] flex"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Interactive 1:1 Pointer-Drag Surface */}
        <motion.div
          ref={panelRef}
          tabIndex={-1}
          style={shouldReduceMotion ? undefined : { x: dragX, y: dragY }}
          className="apple-surface-elevated relative w-full max-h-[92dvh] lg:max-h-full lg:h-full rounded-t-3xl lg:rounded-none lg:rounded-l-2xl border-t lg:border-t-0 lg:border-l border-[var(--border-subtle)] overflow-hidden flex flex-col outline-none"
        >
          {/* Desktop Subtle Left-Edge Drag Rail */}
          <div
            aria-hidden="true"
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={handleDragPointerEnd}
            onPointerCancel={handleDragPointerEnd}
            className="hidden lg:flex items-center justify-center absolute left-0 top-0 bottom-0 w-3 z-30 cursor-grab active:cursor-grabbing group"
            style={{ touchAction: 'pan-y' }}
          >
            <span className="w-1 h-14 rounded-full bg-[var(--ink-faint)]/0 group-hover:bg-[var(--brand-accent)]/60 transition-colors" />
          </div>

          {/* Mobile Bottom Sheet Grab Handle (direct 1:1 drag zone) */}
          <div
            data-testid="sheet-drag-handle"
            aria-hidden="true"
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={handleDragPointerEnd}
            onPointerCancel={handleDragPointerEnd}
            className="lg:hidden w-full flex justify-center pt-3 pb-2 bg-[#111824] shrink-0 cursor-grab active:cursor-grabbing select-none"
            style={{ touchAction: 'none' }}
          >
            <span className="w-10 h-1.5 rounded-full bg-[#edf2f9]/40" />
          </div>

          {/* Top Hero Image & Badges Header (also draggable to dismiss) */}
          <div
            onPointerDown={handleDragPointerDown}
            onPointerMove={handleDragPointerMove}
            onPointerUp={handleDragPointerEnd}
            onPointerCancel={handleDragPointerEnd}
            className="relative min-h-[200px] sm:min-h-[224px] w-full bg-[#111824] shrink-0 flex flex-col justify-between p-4 sm:p-5 gap-4 overflow-hidden cursor-grab active:cursor-grabbing"
          >
            <img
              key={heroImageSrc}
              src={heroImageSrc}
              alt={place.imagePrompt || place.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none"
              onLoad={(e) => {
                (e.target as HTMLElement).style.display = '';
              }}
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d131d]/92 via-[#0d131d]/52 to-[#0d131d]/30 pointer-events-none" />

            {/* Top Bar */}
            <div className="relative z-10 flex items-start justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="cut-corner-chip inline-flex items-center gap-1.5 px-3 py-1 bg-[#0b1018]/65 backdrop-blur-sm text-[#edf2f9] font-normal text-xs">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[#7ed6b0]">
                    location_on
                  </span>
                  <span>
                    {t.spotPrefix} #{place.pinNumber} · {translateZoneLabel(place.zone, lang)}
                    {localizedCategory ? ` · ${localizedCategory}` : ''}
                  </span>
                </span>
                {isMustTry && (
                  <span className="cc-holo-badge inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[#e7f8f0] font-medium text-xs">
                    <span aria-hidden="true" className="material-symbols-outlined text-[13px] text-[#9be4c4]">
                      local_fire_department
                    </span>
                    {t.mustTry}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={lang === 'vn' ? 'Đóng chi tiết' : 'Close details'}
                data-testid="close-place-detail-modal"
                className="apple-icon-hit btn-tactile min-w-[40px] min-h-[40px] rounded-full bg-[var(--bg-surface)]/95 hover:bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-layered-md flex items-center justify-center cursor-pointer shrink-0"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

          {/* Bottom Title Overlay */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-3 text-[#edf2f9] pt-1">
            <div className="flex flex-col gap-1.5">
              <div className="text-[#8adab7] font-normal text-xs leading-snug">
                {extractCleanFoodName(place.featuredDish || place.vietnameseDish)}
              </div>
              <h3
                id="place-detail-modal-title"
                className="font-bold text-2xl sm:text-3xl leading-[1.1] text-[#f4f7fb]"
              >
                {place.name}
              </h3>
            </div>

            <div className="flex flex-wrap items-baseline gap-2 bg-[#0b1018]/60 backdrop-blur-md px-3 sm:px-3.5 py-2 rounded-2xl border border-[#edf2f9]/15 self-start sm:self-auto shrink-0">
              <div className="flex items-center gap-1 self-center">
                {bubbles.map((b, idx) => (
                  <span
                    key={idx}
                    className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full inline-block ${
                      b === 'full'
                        ? 'bg-[#68b596]'
                        : b === 'half'
                        ? 'bg-[#8adab7]/70'
                        : 'bg-[#edf2f9]/30'
                    }`}
                  />
                ))}
              </div>
              <span className="font-bold text-sm sm:text-base text-[#f4f7fb] tabular-nums">
                {formatRating(place.rating)} / 5.0
              </span>
              <span className="text-xs font-normal text-[#c8d3e3] tabular-nums">
                ({formatReviewCountLabel(place.reviewsCount, lang)})
              </span>
              {typeof viewsCount === 'number' && viewsCount > 0 && (
                <span
                  data-testid="modal-live-views"
                  className="inline-flex items-baseline gap-1 pl-2 ml-1 border-l border-[#edf2f9]/25 text-xs font-normal text-[#8adab7] tabular-nums"
                >
                  <Eye className="w-3.5 h-3.5 self-center" aria-hidden="true" />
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
            className="apple-scroll-snap-x bg-[#111824] px-4 sm:px-5 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-[#edf2f9]/10 shrink-0"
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
                      ? 'border-[#68b596] ring-2 ring-[#8adab7]/40 opacity-100 scale-[1.03]'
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
        <div className="p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain flex-1 flex flex-col gap-6">
          {/* Primary Column */}
          <div className="flex flex-col">
            <div className="mt-0 mb-2.5 flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[var(--ink-primary)] leading-[1.1] flex items-center gap-1.5">
                <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[var(--brand-accent)]">info</span>
                {t.placeDetails}
              </h4>
            </div>

            {/* Key Facts Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-1.5">
                <span className="text-xs font-normal text-[var(--ink-muted)] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[var(--brand-accent)]">
                    location_on
                  </span>
                  {t.address}
                </span>
                <span className="text-xs font-medium text-[var(--ink-primary)] leading-snug">
                  {place.address}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-1.5">
                <span className="text-xs font-normal text-[var(--ink-muted)] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[var(--amber-accent-ink)]">
                    schedule
                  </span>
                  {t.hours}
                </span>
                <span className="text-xs font-medium text-[var(--ink-primary)]">
                  {localizedHours}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-1.5">
                <span className="text-xs font-normal text-[var(--ink-muted)] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[var(--brand-accent)]">
                    payments
                  </span>
                  {t.price} ({priceInfo.symbols})
                </span>
                <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums">
                  {place.priceRange || localizedPriceLabel}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-1.5">
                <span className="text-xs font-normal text-[var(--ink-muted)] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px] text-[var(--brand-accent)]">
                    {place.phone ? 'call' : 'my_location'}
                  </span>
                  {place.phone ? t.contact : t.coordinates}
                </span>
                <span className="text-xs font-medium text-[var(--ink-primary)] tabular-nums">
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
              <div className="mt-6 flex flex-col gap-3">
                {(place.descriptionVn ||
                  place.description ||
                  place.whatMakesItSpecialVn ||
                  place.whatMakesItSpecial) && (
                  <div
                    data-testid="modal-dish-description"
                    className="p-4 rounded-xl bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-sm font-normal leading-relaxed text-[var(--brand-soft-ink)] flex flex-col gap-2.5 text-left"
                  >
                    {(place.descriptionVn || place.description) && (
                      <p>
                        <span className="font-bold mr-1.5">
                          {lang === 'vn' ? 'Về món ăn:' : 'About the dish:'}
                        </span>
                        {lang === 'vn'
                          ? place.descriptionVn || place.description
                          : place.description || place.descriptionVn}
                      </p>
                    )}

                    {(place.whatMakesItSpecialVn || place.whatMakesItSpecial) && (
                      <p className="pt-2.5 border-t border-[var(--brand-soft-border)]/80 text-xs font-normal leading-relaxed">
                        <span className="font-bold mr-1.5">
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
                    className="p-4 rounded-xl bg-[var(--amber-soft-bg)] border border-[var(--amber-soft-border)] text-sm font-normal leading-relaxed text-[var(--amber-soft-ink)] flex flex-col gap-2.5 text-left"
                  >
                    {(place.historyVn || place.history) && (
                      <p>
                        <span className="font-bold mr-1.5 inline-flex items-center gap-1">
                          <span aria-hidden="true" className="material-symbols-outlined text-[15px]">
                            history_edu
                          </span>
                          {lang === 'vn' ? 'Lịch sử & fun facts:' : 'Origin & fun facts:'}
                        </span>
                        {lang === 'vn'
                          ? place.historyVn || place.history
                          : place.history || place.historyVn}
                      </p>
                    )}

                    {((place.whyFamousVn || place.whyFamous) ||
                      (place.famousSinceVn || place.famousSince)) && (
                      <div className="pt-2.5 border-t border-[var(--amber-soft-border)] flex flex-col gap-2 text-xs font-normal leading-relaxed">
                        {(place.whyFamousVn || place.whyFamous) && (
                          <p>
                            <span className="font-bold mr-1.5">
                              {lang === 'vn' ? 'Vì sao nổi tiếng:' : 'Why it is famous:'}
                            </span>
                            {lang === 'vn'
                              ? place.whyFamousVn || place.whyFamous
                              : place.whyFamous || place.whyFamousVn}
                          </p>
                        )}
                        {(place.famousSinceVn || place.famousSince) && (
                          <p>
                            <span className="font-bold mr-1.5">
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
                className="mt-6 p-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-3 tabular-nums"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-normal text-[var(--brand-accent)]">
                    {t.foodMacros}
                  </span>
                  <h4 className="font-bold text-sm text-[var(--ink-primary)] leading-[1.1]">
                    {extractCleanFoodName(activeDish.dishName)}
                  </h4>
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
                          className={`btn-tactile px-3.5 py-2 rounded-xl text-xs text-left cursor-pointer border transition-colors ${
                            isActive
                              ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] border-[var(--brand-primary)]'
                              : 'bg-[var(--bg-surface)] text-[var(--ink-body)] border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]'
                          }`}
                        >
                          <div className="font-medium truncate">{extractCleanFoodName(dish.dishName)}</div>
                          <div
                            className={`text-[11px] font-normal mt-0.5 ${
                              isActive ? 'opacity-85' : 'text-[var(--ink-muted)]'
                            }`}
                          >
                            {dish.calories} kcal
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-4 divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl py-2.5 text-center">
                  <div className="px-2">
                    <div className="text-[11px] font-normal text-[var(--ink-muted)]">{t.calories}</div>
                    <div className="inline-flex items-baseline justify-center gap-0.5 mt-0.5">
                      <span className="font-bold text-sm text-[var(--ink-primary)]">{activeDish.calories}</span>
                      <span className="text-[11px] font-normal text-[var(--ink-muted)]">kcal</span>
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[11px] font-normal text-[var(--ink-muted)]">{t.protein}</div>
                    <div className="font-bold text-sm text-[var(--brand-accent)] mt-0.5">
                      {activeDish.protein}g
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[11px] font-normal text-[var(--ink-muted)]">{t.carbs}</div>
                    <div className="font-bold text-sm text-[var(--amber-accent-ink)] mt-0.5">
                      {activeDish.carbs}g
                    </div>
                  </div>
                  <div className="px-2">
                    <div className="text-[11px] font-normal text-[var(--ink-muted)]">{t.fat}</div>
                    <div className="font-bold text-sm text-[var(--ink-primary)] mt-0.5">
                      {activeDish.fat}g
                    </div>
                  </div>
                </div>

                {/* Expandable VDD Ingredients & Prep Notes Accordion */}
                {(ingredients.length > 0 || activeMacroProfile?.nutritionNote) && (
                  <div className="border-t border-[var(--border-subtle)] pt-2.5">
                    <button
                      type="button"
                      data-testid="macro-ingredients-accordion-btn"
                      aria-expanded={ingredientsOpen}
                      aria-controls="macro-ingredients-panel"
                      onClick={() => setIngredientsOpen((prev) => !prev)}
                      className="w-full rl-btn-sm flex items-center justify-between gap-2 rounded-lg hover:bg-[var(--bg-surface)] text-[var(--brand-accent)] font-medium transition-colors cursor-pointer"
                    >
                      <span className="truncate">
                        {ingredientsOpen
                          ? lang === 'vn'
                            ? 'Ẩn nguyên liệu và ghi chú chế biến'
                            : 'Hide ingredients and prep notes'
                          : lang === 'vn'
                          ? 'Hiện nguyên liệu và ghi chú chế biến'
                          : 'Show ingredients and prep notes'}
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
                        className="mt-2 p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5 text-xs"
                      >
                        {ingredients.length > 0 ? (
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left">
                              <thead>
                                <tr className="border-b border-[var(--border-subtle)] text-[11px] font-medium text-[var(--ink-muted)]">
                                  <th scope="col" className="pb-1.5 pr-2">
                                    {lang === 'vn' ? 'Nguyên liệu' : 'Ingredient'}
                                  </th>
                                  <th scope="col" className="pb-1.5 px-2 text-right whitespace-nowrap">
                                    {lang === 'vn' ? 'Khối lượng' : 'Weight'}
                                  </th>
                                  <th scope="col" className="pb-1.5 pl-2 text-right whitespace-nowrap">
                                    {lang === 'vn' ? 'Năng lượng' : 'Calories'}
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--border-subtle)]">
                                {ingredients.map((ing, idx) => (
                                  <tr key={`${ing.nameVi}-${idx}`}>
                                    <td className="py-1.5 pr-2 font-normal text-[var(--ink-body)]">
                                      {lang === 'vn' ? ing.nameVi : `${ing.nameEn} (${ing.nameVi})`}
                                    </td>
                                    <td className="py-1.5 px-2 text-right font-normal text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
                                      {ing.weightG}g
                                    </td>
                                    <td className="py-1.5 pl-2 text-right font-normal text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                                      {typeof ing.calories === 'number' ? `${ing.calories} kcal` : '—'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot>
                                <tr className="border-t border-[var(--border-strong)] text-xs font-bold text-[var(--ink-primary)]">
                                  <th scope="row" className="pt-2 pr-2 font-medium">
                                    {lang === 'vn' ? 'Tổng cộng' : 'Total'}
                                  </th>
                                  <td className="pt-2 px-2 text-right tabular-nums whitespace-nowrap">
                                    {totalWeightG}g
                                  </td>
                                  <td className="pt-2 pl-2 text-right tabular-nums whitespace-nowrap">
                                    {hasCalories ? `${totalCalories} kcal` : '—'}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        ) : (
                          <p className="text-xs font-normal text-[var(--ink-muted)] text-left">{t.ingredientsEmpty}</p>
                        )}

                        {activeMacroProfile?.nutritionNote && (
                          <p className="text-xs font-normal leading-relaxed text-[var(--ink-muted)] pt-2 border-t border-[var(--border-subtle)] text-left">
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
            <p className="mt-4 text-xs font-normal text-[var(--ink-muted)] leading-relaxed text-left">
              {[
                ...place.meals.map((meal) => toSentenceCaseLabel(translateMealLabel(meal, lang), lang)),
                ...place.cuisines.map((c) => toSentenceCaseLabel(translateCuisineLabel(c, lang), lang)),
                ...place.dietary.map((d) => toSentenceCaseLabel(translateDietaryLabel(d, lang), lang))
              ].join(' · ')}
            </p>

            {/* Separated Spot & Dish Reviews vs Web-User Reviews */}
            {allSpotReviews.length > 0 && (
              <div
                data-testid="place-detail-reviews-section"
                className="flex flex-col gap-3 mt-6 pt-5 border-t border-[var(--border-subtle)]"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div
                    role="tablist"
                    aria-label={tRev.placeDishReviewsTitle}
                    className="inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] gap-0.5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={effectiveReviewTab === 'google-maps'}
                      data-testid="detail-tab-place-reviews"
                      onClick={() => setSpotReviewTab('google-maps')}
                      className={`rl-btn-sm rounded-md font-medium cursor-pointer transition-colors ${
                        effectiveReviewTab === 'google-maps'
                          ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-layered-sm'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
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
                      className={`rl-btn-sm rounded-md font-medium cursor-pointer transition-colors ${
                        effectiveReviewTab === 'web-user'
                          ? 'bg-[var(--bg-surface)] text-[var(--brand-accent)] shadow-layered-sm'
                          : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {tRev.webUserReviewsTab} ({spotWebUserReviewsAll.length})
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label={tRev.sortLabel}>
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
                        className={`rl-btn-sm rounded-lg font-medium cursor-pointer border transition-colors ${
                          spotReviewSort === opt.id
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] border-[var(--brand-primary)]'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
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
                    className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col items-start gap-3 text-left text-xs text-[var(--ink-muted)]"
                  >
                    <p className="font-normal text-sm leading-relaxed">
                      {effectiveReviewTab === 'web-user'
                        ? tRev.webUserEmptyTitle
                        : tRev.emptyPrompt}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onWriteReview(place.id);
                      }}
                      className="btn-tactile rl-btn-sm rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer shrink-0"
                    >
                      {lang === 'vn' ? 'Viết đánh giá' : 'Write a review'}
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
                        className="w-full text-left p-3.5 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors text-xs flex flex-col gap-2 group"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[var(--ink-primary)] truncate flex items-baseline gap-1.5 min-w-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-medium shrink-0 self-center border ${
                                revLang === 'vn'
                                  ? 'bg-[var(--danger-soft-bg)] text-[var(--danger-soft-ink)] border-[var(--danger-soft-border)]'
                                  : 'bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)] border-[var(--brand-soft-border)]'
                              }`}
                            >
                              {revLang === 'vn' ? 'VN' : 'EN'}
                            </span>
                            <span className="font-bold text-sm truncate group-hover:text-[var(--brand-accent)]">
                              {rev.authorName}
                            </span>
                            <span className="text-[11px] font-normal text-[var(--ink-muted)] shrink-0">
                              • {toSentenceCaseLabel(translateRoleLabel(rev.role, lang), lang)}
                            </span>
                          </span>
                          <span className="font-normal text-[var(--ink-primary)] shrink-0 tabular-nums inline-flex items-baseline gap-1">
                            <Star className="w-3 h-3 self-center text-[var(--amber-star-stroke)] fill-[var(--amber-star)]" aria-hidden="true" />
                            <span>{formatRating(rev.rating)} / 5.0</span>
                            <ExternalLink className="w-3 h-3 self-center opacity-60 group-hover:opacity-100 text-[var(--ink-muted)]" aria-hidden="true" />
                          </span>
                        </div>
                        <p className="text-xs font-normal leading-relaxed text-[var(--ink-body)] line-clamp-3 text-left">
                          {rev.comment}
                        </p>
                        {rev.time && (
                          <span className="text-[11px] font-normal text-[var(--ink-muted)]">
                            {formatRelativeTimeLabel(rev.time, lang)}
                          </span>
                        )}
                      </a>
                    );
                  })
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <a
                    href={moreSpotReviewsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="spot-reviews-show-more-btn"
                    className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--brand-accent)] border border-[var(--border-subtle)] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="truncate">
                      {tRev.openMoreInNewTab} ({prioritizedSpotReviews.length})
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>

                  <a
                    href={googleMapsExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="spot-reviews-gmaps-more-btn"
                    className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink-body)] border border-[var(--border-subtle)] font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="truncate">
                      {tRev.openGoogleMapsReviews} ({place.reviewsCount.toLocaleString(locale)})
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--brand-accent)]" aria-hidden="true" />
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
              className="btn-tactile rl-btn-lg mt-5 w-full rounded-xl bg-[var(--brand-soft-bg)] hover:bg-[var(--brand-primary)] text-[var(--brand-soft-ink)] hover:text-[var(--brand-on-primary)] border border-[var(--brand-soft-border)] font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">rate_review</span>
              <span>{lang === 'vn' ? 'Viết đánh giá' : 'Write a review'}</span>
            </button>
          </div>

          {/* Lazy-loaded Interactive OpenStreetMap / Mapbox Mini-Map & In-App Walking Directions */}
          <Suspense
            fallback={
              <div className="w-full aspect-[16/10] min-h-[240px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex items-center justify-center text-xs font-normal text-[var(--ink-muted)]">
                {lang === 'vn' ? 'Đang tải bản đồ...' : 'Loading map...'}
              </div>
            }
          >
            <LazyPlaceDetailOsmMap lang={lang} place={place} />
          </Suspense>
        </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
