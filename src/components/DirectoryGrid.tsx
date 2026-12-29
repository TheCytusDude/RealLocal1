import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Map as MapIcon,
  MapPin,
  ExternalLink,
  MessageSquarePlus,
  PlusCircle,
  Star
} from 'lucide-react';
import { Language, Place } from '../types';
import {
  formatRating,
  formatPriceLevel,
  isMustTryPlace,
  buildGoogleMapsPlaceUrl,
  extractCleanFoodName,
  groupPlacesAlphabetically
} from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { MOTION_CURVE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motion';
import { formatMacroInline } from '../utils/views';

const LazyTripadvisorOsmMap = lazy(() =>
  import('./TripadvisorOsmMap').then((mod) => ({ default: mod.TripadvisorOsmMap }))
);

interface DirectoryGridProps {
  lang: Language;
  places: Place[];
  placeViewsMap?: Record<string, number>;
  isLoading?: boolean;
  selectedPlaceId: string;
  onSelectPlace: (placeId: string, shouldScrollToMacro?: boolean) => void;
  onOpenPlaceDetail: (place: Place) => void;
  onWriteReview: (placeId: string) => void;
  onOpenAddPlace: () => void;
  onFillSlot: (place: Place) => void;
  onOpenCommandPalette?: () => void;
  onResetFilters: () => void;
}

export function DirectoryGrid({
  lang,
  places,
  isLoading = false,
  selectedPlaceId,
  onSelectPlace,
  onOpenPlaceDetail,
  onWriteReview,
  onOpenAddPlace: _onOpenAddPlace,
  onFillSlot,
  onOpenCommandPalette: _onOpenCommandPalette,
  onResetFilters
}: DirectoryGridProps) {
  const t = getTranslations(lang).directory;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [viewMode, setViewMode] = useState<'map' | 'az'>('map');
  const [hoveredMapPlaceId, setHoveredMapPlaceId] = useState<string | null>(null);
  const [mobileMapPane, setMobileMapPane] = useState<'map' | 'list'>('list');
  const [isDesktopViewport, setIsDesktopViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  const [hasLoadedMapOnce, setHasLoadedMapOnce] = useState<boolean>(false);
  const [activeAzLetter, setActiveAzLetter] = useState<string>('');
  const cardsContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktopViewport(e.matches);
    setIsDesktopViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const shouldMountMap = isDesktopViewport || mobileMapPane === 'map' || hasLoadedMapOnce;

  useEffect(() => {
    if (shouldMountMap && !hasLoadedMapOnce) {
      setHasLoadedMapOnce(true);
    }
  }, [shouldMountMap, hasLoadedMapOnce]);

  const azGroups = useMemo(() => groupPlacesAlphabetically(places), [places]);

  useEffect(() => {
    if (azGroups.length > 0 && !azGroups.some((g) => g.letter === activeAzLetter)) {
      setActiveAzLetter(azGroups[0].letter);
    }
  }, [azGroups, activeAzLetter]);

  const locale = lang === 'vn' ? 'vi-VN' : 'en-US';

  return (
    <section className="section-corner-marks w-full py-6 md:py-9" id="directory-grid">
      <span aria-hidden="true" className="section-corner-mark tl" />
      <span aria-hidden="true" className="section-corner-mark tr" />
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Clean Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-baseline gap-2 min-w-0">
            <span aria-hidden="true" className="chapter-index shrink-0">01</span>
            <h2 className="font-extrabold text-lg sm:text-xl md:text-2xl text-[#141a17] tracking-tight leading-snug">
              {t.heading}
            </h2>
            <span className="text-xs font-bold text-[#525e55] tabular-nums shrink-0">
              ({places.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Browse layout mode"
              className="cc-capsule-track inline-flex items-center p-0.5 rounded-lg bg-[#e4ebe6] border border-[#e3d9d3]"
            >
              <button
                type="button"
                data-testid="view-mode-map"
                aria-pressed={viewMode === 'map'}
                onClick={() => setViewMode('map')}
                className={`relative min-h-[32px] px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                  viewMode === 'map'
                    ? 'text-[#141a17]'
                    : 'text-[#525e55] hover:text-[#141a17]'
                }`}
              >
                {viewMode === 'map' && (
                  <motion.span
                    layoutId="directory-view-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                  />
                )}
                <MapIcon className="relative z-10 w-3.5 h-3.5 text-[#007a4b]" aria-hidden="true" />
                <span className="relative z-10">{t.mapMode}</span>
              </button>
              <button
                type="button"
                data-testid="view-mode-az"
                aria-pressed={viewMode === 'az'}
                onClick={() => setViewMode('az')}
                className={`relative min-h-[32px] px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'az'
                    ? 'text-[#141a17]'
                    : 'text-[#525e55] hover:text-[#141a17]'
                }`}
              >
                {viewMode === 'az' && (
                  <motion.span
                    layoutId="directory-view-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">{t.azMode}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Loading / Empty / Split View */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 flex flex-col gap-2.5">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-white border border-[#e5ece7] flex gap-3"
                >
                  <div className="w-20 h-20 rounded-lg bg-[#dde5e0] shimmer-surface shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 w-24 bg-[#dde5e0] rounded shimmer-surface" />
                    <div className="h-4 w-44 bg-[#dde5e0] rounded shimmer-surface" />
                    <div className="h-3 w-36 bg-[#eaf0ec] rounded shimmer-surface" />
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden lg:block lg:col-span-7 h-[560px] rounded-2xl bg-[#eaf0ec] shimmer-surface border border-[#dde5e0]" />
          </div>
        ) : places.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-[#dde5e0]">
            <h3 className="font-bold text-lg text-[#141a17] mb-1">{t.emptyTitle}</h3>
            <p className="text-xs text-[#525e55] mb-4 max-w-sm">{t.emptyBody}</p>
            <button
              type="button"
              onClick={onResetFilters}
              className="btn-tactile min-h-[40px] px-4 py-2 rounded-xl bg-[#006d43] hover:bg-[#005a37] text-white font-bold text-xs cursor-pointer"
            >
              {t.resetAll}
            </button>
          </div>
        ) : (
          <div ref={cardsContainerRef}>
            {viewMode === 'map' ? (
              <motion.div
                key="directory-map-view"
                data-testid="directory-map-view"
                initial={shouldReduceMotion ? false : { y: 4 }}
                animate={{ y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: MOTION_CURVE_OUT_EXPO }}
                className="flex flex-col gap-3"
              >
                {/* Mobile / Tablet List & Map Switcher (list first on phones for instant LCP!) */}
                <div className="sticky top-[62px] z-20 flex lg:hidden items-center justify-between gap-2 bg-white/95 backdrop-blur-md border border-[#dde5e0] rounded-xl p-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setMobileMapPane('list')}
                    className={`flex-1 min-h-[42px] rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      mobileMapPane === 'list'
                        ? 'bg-[#006d43] text-white'
                        : 'text-[#45544c] hover:bg-[#f2f5f3]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.mapListToggle} ({places.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMapPane('map')}
                    className={`flex-1 min-h-[42px] rounded-lg text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      mobileMapPane === 'map'
                        ? 'bg-[#006d43] text-white'
                        : 'text-[#45544c] hover:bg-[#f2f5f3]'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.mapShowToggle} ({places.filter((p) => !p.isPlaceholder).length})</span>
                  </button>
                </div>

                {/* Tripadvisor-style Split View: Scrollable List (Left) + Sticky Vector Map (Right) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Left: Compact Place List */}
                  <div
                    className={`${
                      mobileMapPane === 'list' ? 'flex' : 'hidden lg:flex'
                    } lg:col-span-5 flex-col gap-2.5 lg:max-h-[calc(100vh-148px)] lg:min-h-[560px] lg:overflow-y-auto lg:pr-1`}
                    data-testid="map-split-list"
                  >
                    {places.map((place, idx) => {
                      const isSelected = place.id === selectedPlaceId;
                      const isHovered = place.id === hoveredMapPlaceId;
                      const ratingVal =
                        typeof place.rating === 'number' && place.rating > 0
                          ? place.rating
                          : place.avgRating || 0;
                      const reviewTotal = place.reviewCount || place.reviewsCount || 0;
                      const priceInfo = formatPriceLevel(place.priceLevel);
                      const macroInline = formatMacroInline(place);

                      if (place.isPlaceholder) {
                        return (
                          <button
                            key={place.id}
                            type="button"
                            onClick={() => onFillSlot(place)}
                            className="w-full text-left p-3 rounded-xl border border-dashed border-[#b6c8bc] bg-[#f4f8f5] hover:border-[#007a4b] transition-colors cursor-pointer flex items-center gap-3"
                          >
                            <PlusCircle className="w-5 h-5 text-[#007a4b] shrink-0" />
                            <div className="min-w-0">
                              <div className="font-bold text-xs text-[#141a17]">
                                {t.openSlotTitle} · {place.zone}
                              </div>
                              <div className="text-[11px] text-[#525e55] truncate">
                                {t.addPlaceAndFood}
                              </div>
                            </div>
                          </button>
                        );
                      }

                      return (
                        <div
                          key={place.id}
                          onMouseEnter={() => setHoveredMapPlaceId(place.id)}
                          onMouseLeave={() => setHoveredMapPlaceId(null)}
                          onClick={() => onSelectPlace(place.id)}
                          style={{ contentVisibility: 'auto', containIntrinsicSize: '112px' }}
                          className={`w-full rounded-xl p-2.5 border transition-colors cursor-pointer flex gap-3 ${
                            isSelected
                              ? 'bg-[#f1faf5] border-[#00aa6c] ring-1 ring-[#00aa6c]/25'
                              : isHovered
                              ? 'bg-white border-[#007a4b]'
                              : 'bg-white border-[#e2e9e4] hover:border-[#9eb5a6]'
                          }`}
                          data-testid={`map-list-item-${place.id}`}
                        >
                          <div className="relative w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[#eef3f0] ring-1 ring-inset ring-black/5">
                            <img
                              src={place.imageUrl}
                              alt={place.name}
                              loading={idx < 4 ? 'eager' : 'lazy'}
                              decoding="async"
                              width={80}
                              height={80}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {isMustTryPlace(ratingVal) && (
                              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#006d43]/95 backdrop-blur-xs text-white text-[9px] font-extrabold uppercase tracking-wide">
                                {t.mustTry}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-extrabold uppercase tracking-[0.06em] text-[#006d43] truncate">
                                  {place.zone}
                                </span>
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#f2f7f4] text-[10.5px] font-extrabold text-[#141a17] tabular-nums shrink-0">
                                  <Star className="w-2.5 h-2.5 fill-[#00aa6c] text-[#00aa6c]" />
                                  {formatRating(ratingVal)}
                                  <span className="font-medium text-[#525e55]">
                                    ({reviewTotal.toLocaleString(locale)})
                                  </span>
                                </span>
                              </div>
                              <h3 className="font-extrabold text-sm text-[#141a17] truncate mt-0.5">
                                {place.name}
                              </h3>
                              <p className="text-[11px] font-semibold text-[#141a17] truncate">
                                {extractCleanFoodName(place.featuredDish || place.vietnameseDish || place.address)}
                              </p>
                              {(place.descriptionVn || place.description) && (
                                <p className="text-[10.5px] leading-snug text-[#525e55] line-clamp-1 mt-0.5">
                                  {lang === 'vn'
                                    ? place.descriptionVn || place.description
                                    : place.description || place.descriptionVn}
                                </p>
                              )}
                              {macroInline && (
                                <p className="text-[10px] font-bold text-[#334139] tabular-nums truncate mt-0.5">
                                  {macroInline}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-1">
                              <span className="text-[11px] font-semibold text-[#525e55] truncate tabular-nums">
                                {place.priceRange || priceInfo.symbols} · {place.address.split(',')[0]}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenPlaceDetail(place);
                                }}
                                className="text-[11px] font-bold text-[#006d43] hover:underline shrink-0 cursor-pointer"
                              >
                                {t.detailsAndMacros} →
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right: Lazy-loaded Sticky OpenStreetMap / Mapbox Vector Map (deferred on mobile until Map tab tapped) */}
                  <div
                    className={`${
                      mobileMapPane === 'map' ? 'block' : 'hidden lg:block'
                    } lg:col-span-7 lg:sticky lg:top-[82px]`}
                  >
                    {shouldMountMap && (
                      <Suspense
                        fallback={
                          <div className="w-full h-[540px] lg:h-[calc(100vh-148px)] lg:min-h-[560px] lg:max-h-[780px] rounded-2xl border border-[#d6e0d9] bg-[#eef3f0] flex flex-col items-center justify-center gap-2 text-xs font-bold text-[#45544c]">
                            <MapIcon className="w-7 h-7 text-[#007a4b] animate-pulse" aria-hidden="true" />
                            <span>{lang === 'vn' ? 'Đang tải bản đồ Hoàn Kiếm...' : 'Loading Hoàn Kiếm map...'}</span>
                          </div>
                        }
                      >
                        <LazyTripadvisorOsmMap
                          lang={lang}
                          places={places}
                          selectedPlaceId={selectedPlaceId}
                          hoveredPlaceId={hoveredMapPlaceId}
                          onSelectPlace={(id) => onSelectPlace(id)}
                          onHoverPlace={(id) => setHoveredMapPlaceId(id)}
                          onOpenPlaceDetail={onOpenPlaceDetail}
                          onWriteReview={onWriteReview}
                        />
                      </Suspense>
                    )}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="directory-az-view"
                data-testid="directory-az-view"
                initial={shouldReduceMotion ? false : { y: 4 }}
                animate={{ y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: MOTION_CURVE_OUT_EXPO }}
                className="space-y-4"
              >
                {/* Sticky A-Z Quick Jump Rail */}
                <nav
                  aria-label={t.quickJump}
                  data-testid="az-jump-rail"
                  className="sticky top-[74px] z-20 bg-[#f8faf9]/95 backdrop-blur-sm border border-[#dde5e0] rounded-xl px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-beautiful-sm"
                >
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#43574c] mr-1 shrink-0">
                    {t.quickJump}
                  </span>
                  {azGroups.map((group) => {
                    const isActive = activeAzLetter === group.letter;
                    return (
                      <button
                        key={group.letter}
                        type="button"
                        data-testid={`az-jump-${group.letter === '#' ? 'hash' : group.letter}`}
                        onClick={() => {
                          setActiveAzLetter(group.letter);
                          const bucketId = `az-bucket-${group.letter === '#' ? 'hash' : group.letter}`;
                          document
                            .getElementById(bucketId)
                            ?.scrollIntoView({
                              behavior: shouldReduceMotion ? 'auto' : 'smooth',
                              block: 'start'
                            });
                        }}
                        className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-extrabold transition-colors cursor-pointer shrink-0 tabular-nums ${
                          isActive
                            ? 'bg-[#24483a] text-[#eff3f0]'
                            : 'bg-white hover:bg-[#f2f5f3] text-[#141a17] border border-[#dde5e0]'
                        }`}
                      >
                        {group.letter}
                      </button>
                    );
                  })}
                </nav>

                {/* Grouped Alphabetical Directory Rows */}
                <div className="space-y-5">
                  {azGroups.map((group) => {
                    const bucketId = `az-bucket-${group.letter === '#' ? 'hash' : group.letter}`;
                    return (
                      <div
                        key={group.letter}
                        id={bucketId}
                        data-testid={bucketId}
                        style={{ contentVisibility: 'auto', containIntrinsicSize: '200px' }}
                        className="scroll-mt-[132px] bg-white rounded-2xl border border-[#dde5e0] shadow-beautiful-sm overflow-hidden"
                      >
                        <div className="px-4 py-2.5 bg-[#f2f5f3] border-b border-[#e4ebe6] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-lg bg-[#24483a] text-[#eff3f0] font-extrabold text-sm flex items-center justify-center tabular-nums">
                              {group.letter}
                            </span>
                            <span className="text-xs font-extrabold uppercase tracking-wider text-[#43574c]">
                              {group.letter === '#' ? t.openSlotsBucket : `${t.azMode} · ${group.letter}`}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-[#525e55] tabular-nums">
                            {group.places.length} {t.spotsCountLabel}
                          </span>
                        </div>

                        <div className="divide-y divide-[#eaf0ec]">
                          {group.places.map((place) => {
                            if (place.isPlaceholder) {
                              return (
                                <div
                                  key={place.id}
                                  data-testid={`az-row-${place.id}`}
                                  onClick={() => onFillSlot(place)}
                                  role="button"
                                  tabIndex={0}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      onFillSlot(place);
                                    }
                                  }}
                                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#f2f5f3]/70 transition-colors cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-bold text-[#141a17]">
                                      {t.openSlotTitle} #{place.pinNumber}
                                    </div>
                                    <div className="text-xs text-[#525e55]">{place.zone}</div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onFillSlot(place);
                                    }}
                                    className="btn-tactile px-3 py-1.5 rounded-lg bg-[#006d43] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    <PlusCircle aria-hidden="true" className="w-3.5 h-3.5" />
                                    <span>{t.addPlaceAndFood}</span>
                                  </button>
                                </div>
                              );
                            }

                            const priceInfo = formatPriceLevel(place.priceLevel);
                            const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
                            const macroInline = formatMacroInline(place);
                            return (
                              <div
                                key={place.id}
                                data-testid={`az-row-${place.id}`}
                                tabIndex={0}
                                role="button"
                                onClick={() => {
                                  onSelectPlace(place.id, false);
                                  onOpenPlaceDetail(place);
                                }}
                                onKeyDown={(e) => {
                                  if (e.target !== e.currentTarget) return;
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    onSelectPlace(place.id, false);
                                    onOpenPlaceDetail(place);
                                  }
                                }}
                                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[#f2f5f3]/80 transition-colors cursor-pointer"
                              >
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-extrabold text-sm text-[#141a17] hover:text-[#006d43]">
                                      {place.name}
                                    </span>
                                    <span className="text-[11px] font-bold text-[#006d43]">
                                      {extractCleanFoodName(place.featuredDish || place.vietnameseDish)}
                                    </span>
                                  </div>
                                  <div className="text-xs text-[#525e55] flex items-center gap-1.5 flex-wrap">
                                    <span className="font-semibold text-[#24483a]">{place.zone}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">{place.address}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-bold text-[#006d43] tabular-nums">
                                      {place.priceRange || priceInfo.symbols}
                                    </span>
                                    {macroInline && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="text-[11px] font-semibold text-[#43574c] tabular-nums">
                                          {macroInline}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-3 shrink-0 text-xs">
                                  <span className="inline-flex items-center gap-1 font-extrabold text-[#141a17] tabular-nums">
                                    <Star aria-hidden="true" className="w-3.5 h-3.5 fill-[#007a4b] text-[#007a4b]" />
                                    {formatRating(place.rating)}
                                  </span>
                                  <a
                                    href={googleMapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="font-bold text-[#525e55] hover:text-[#006d43] inline-flex items-center gap-0.5"
                                  >
                                    <span>{t.mapLink}</span>
                                    <ExternalLink aria-hidden="true" className="w-3 h-3" />
                                  </a>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onWriteReview(place.id);
                                    }}
                                    className="font-bold text-[#006d43] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <MessageSquarePlus aria-hidden="true" className="w-3.5 h-3.5" />
                                    <span>{t.reviewBtn}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
