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
  onOpenAddPlace,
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
  const viewDetailsLabel = lang === 'vn' ? 'Xem chi tiết' : 'View details';
  const openMapLabel = lang === 'vn' ? 'Mở bản đồ' : 'Open map';
  const writeReviewLabel = lang === 'vn' ? 'Viết đánh giá' : 'Write review';
  const loadingMapLabel =
    lang === 'vn' ? 'Đang tải bản đồ Hoàn Kiếm...' : 'Loading Hoàn Kiếm map...';

  return (
    <section className="section-corner-marks w-full pt-10 md:pt-14 pb-8 md:pb-10" id="directory-grid">
      <span aria-hidden="true" className="section-corner-mark tl" />
      <span aria-hidden="true" className="section-corner-mark tr" />
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Clean Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span aria-hidden="true" className="chapter-index shrink-0">01</span>
            <h2 className="font-bold text-xl sm:text-2xl text-[var(--ink-primary)] tracking-tight leading-[1.1]">
              {t.heading}
            </h2>
            <span className="text-sm font-normal text-[var(--ink-muted)] tabular-nums shrink-0">
              ({places.length})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={lang === 'vn' ? 'Chế độ hiển thị danh sách' : 'Browse layout mode'}
              className="cc-capsule-track inline-flex items-center p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
            >
              <button
                type="button"
                data-testid="view-mode-map"
                aria-pressed={viewMode === 'map'}
                onClick={() => setViewMode('map')}
                className={`relative rl-btn-sm rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                  viewMode === 'map'
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {viewMode === 'map' && (
                  <motion.span
                    layoutId="directory-view-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-[var(--bg-surface)] shadow-layered-sm"
                  />
                )}
                <MapIcon className="relative z-10 w-3.5 h-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                <span className="relative z-10">{t.mapMode}</span>
              </button>
              <button
                type="button"
                data-testid="view-mode-az"
                aria-pressed={viewMode === 'az'}
                onClick={() => setViewMode('az')}
                className={`relative rl-btn-sm rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'az'
                    ? 'text-[var(--ink-primary)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {viewMode === 'az' && (
                  <motion.span
                    layoutId="directory-view-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-[var(--bg-surface)] shadow-layered-sm"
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
                  className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex gap-3"
                >
                  <div className="w-20 h-20 rounded-lg bg-[var(--bg-muted)] shimmer-surface shrink-0" />
                  <div className="flex-1 space-y-2 py-1">
                    <div className="h-3 w-24 bg-[var(--bg-muted)] rounded shimmer-surface" />
                    <div className="h-4 w-44 bg-[var(--bg-muted)] rounded shimmer-surface" />
                    <div className="h-3 w-36 bg-[var(--bg-subtle)] rounded shimmer-surface" />
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden lg:block lg:col-span-7 h-[560px] rounded-2xl bg-[var(--bg-subtle)] shimmer-surface border border-[var(--border-subtle)]" />
          </div>
        ) : places.length === 0 ? (
          <div className="flex flex-col items-start text-left gap-3.5 p-7 md:p-8 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-subtle)] shadow-layered-sm">
            <h3 className="font-bold text-lg text-[var(--ink-primary)] leading-[1.1]">
              {t.emptyTitle}
            </h3>
            <p className="text-sm font-normal text-[var(--ink-muted)] max-w-lg leading-relaxed">
              {t.emptyBody}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onResetFilters}
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer shadow-layered-sm"
              >
                {t.resetAll}
              </button>
              <button
                type="button"
                onClick={onOpenAddPlace}
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4 text-[var(--brand-accent)]" aria-hidden="true" />
                <span>{t.addSpot}</span>
              </button>
            </div>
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
                {/* Mobile / Tablet List & Map Switcher */}
                <div
                  role="group"
                  aria-label="Mobile view switcher"
                  className="sticky top-[calc(62px+env(safe-area-inset-top))] z-20 flex lg:hidden items-center justify-between gap-1.5 bg-[var(--bg-surface)]/95 backdrop-blur-md border border-[var(--border-subtle)] rounded-xl p-1 shadow-layered-sm"
                >
                  <button
                    type="button"
                    data-testid="mobile-pane-list"
                    aria-pressed={mobileMapPane === 'list'}
                    onClick={() => setMobileMapPane('list')}
                    className={`flex-1 rl-btn-sm rounded-lg font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      mobileMapPane === 'list'
                        ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                        : 'text-[var(--ink-body)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.mapListToggle} ({places.length})</span>
                  </button>
                  <button
                    type="button"
                    data-testid="mobile-pane-map"
                    aria-pressed={mobileMapPane === 'map'}
                    onClick={() => setMobileMapPane('map')}
                    className={`flex-1 rl-btn-sm rounded-lg font-medium transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      mobileMapPane === 'map'
                        ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                        : 'text-[var(--ink-body)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.mapShowToggle} ({places.filter((p) => !p.isPlaceholder).length})</span>
                  </button>
                </div>

                {/* Split View: Scrollable List (Left) + Sticky Vector Map (Right) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* Left: Compact Place List */}
                  <div
                    className={`${
                      mobileMapPane === 'list' ? 'flex' : 'hidden lg:flex'
                    } lg:col-span-5 flex-col gap-2.5 lg:max-h-[calc(100dvh-148px)] lg:min-h-[560px] lg:overflow-y-auto lg:pr-1`}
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

                      if (place.isPlaceholder) {
                        return (
                          <button
                            key={place.id}
                            type="button"
                            onClick={() => onFillSlot(place)}
                            className="w-full text-left p-3 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--brand-soft-bg)] hover:border-[var(--brand-accent)] transition-colors cursor-pointer flex items-center gap-3"
                          >
                            <PlusCircle className="w-5 h-5 text-[var(--brand-accent)] shrink-0" />
                            <div className="min-w-0 flex flex-col gap-1">
                              <div className="font-bold text-sm text-[var(--brand-soft-ink)] leading-[1.2]">
                                {t.openSlotTitle} · {place.zone}
                              </div>
                              <div className="text-xs font-normal text-[var(--brand-soft-ink)] opacity-85 truncate">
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
                          style={{ contentVisibility: 'auto', containIntrinsicSize: '120px' }}
                          className={`w-full rounded-xl p-3 border transition-colors cursor-pointer flex gap-3 ${
                            isSelected
                              ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-primary)] ring-1 ring-[var(--brand-primary)]/25 shadow-layered-sm'
                              : isHovered
                              ? 'bg-[var(--bg-surface)] border-[var(--brand-accent)] shadow-layered-sm'
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                          }`}
                          data-testid={`map-list-item-${place.id}`}
                        >
                          <div className="relative w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-[var(--bg-subtle)] ring-1 ring-inset ring-black/5">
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
                              <span className="absolute bottom-1 left-1 px-2 py-0.5 rounded bg-[var(--brand-primary)]/95 backdrop-blur-xs text-[var(--brand-on-primary)] text-[10px] font-medium">
                                {t.mustTry}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
                            <div className="flex flex-col gap-1.5">
                              <div className="flex items-baseline justify-between gap-2">
                                <span
                                  className={`text-xs font-normal truncate ${
                                    isSelected ? 'text-[var(--brand-soft-ink)]' : 'text-[var(--brand-accent)]'
                                  }`}
                                >
                                  {place.zone}
                                </span>
                                <span
                                  className={`inline-flex items-baseline gap-1 px-2 py-0.5 rounded-full text-xs font-normal tabular-nums shrink-0 ${
                                    isSelected
                                      ? 'bg-[var(--bg-surface)]/75 text-[var(--brand-soft-ink)]'
                                      : 'bg-[var(--bg-subtle)] text-[var(--ink-primary)]'
                                  }`}
                                >
                                  <Star className="w-3 h-3 self-center fill-[var(--brand-accent)] text-[var(--brand-accent)]" />
                                  <span>{formatRating(ratingVal)}</span>
                                  <span
                                    className={`text-[11px] font-normal ${
                                      isSelected ? 'text-[var(--brand-soft-ink)] opacity-80' : 'text-[var(--ink-muted)]'
                                    }`}
                                  >
                                    ({reviewTotal.toLocaleString(locale)})
                                  </span>
                                </span>
                              </div>
                              <h3
                                className={`font-bold text-sm truncate leading-[1.2] ${
                                  isSelected ? 'text-[var(--brand-soft-ink)]' : 'text-[var(--ink-primary)]'
                                }`}
                              >
                                {place.name}
                              </h3>
                              <p
                                className={`text-xs font-normal truncate ${
                                  isSelected ? 'text-[var(--brand-soft-ink)] opacity-90' : 'text-[var(--ink-body)]'
                                }`}
                              >
                                {extractCleanFoodName(place.featuredDish || place.vietnameseDish || place.address)}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span
                                className={`text-xs font-normal truncate tabular-nums ${
                                  isSelected ? 'text-[var(--brand-soft-ink)] opacity-85' : 'text-[var(--ink-muted)]'
                                }`}
                              >
                                {place.priceRange || priceInfo.symbols} · {place.address.split(',')[0]}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenPlaceDetail(place);
                                }}
                                data-testid={`map-list-detail-btn-${place.id}`}
                                className={`rl-btn-sm rounded-lg font-medium shrink-0 cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] hover:bg-[var(--brand-primary-hover)]'
                                    : 'bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)] hover:bg-[var(--brand-soft-border)]/45 border border-[var(--brand-soft-border)]'
                                }`}
                              >
                                {viewDetailsLabel}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Right: Lazy-loaded Sticky OpenStreetMap / Mapbox Vector Map */}
                  <div
                    className={`${
                      mobileMapPane === 'map' ? 'block' : 'hidden lg:block'
                    } lg:col-span-7 lg:sticky lg:top-[82px]`}
                  >
                    {shouldMountMap && (
                      <Suspense
                        fallback={
                          <div className="w-full h-[540px] lg:h-[calc(100dvh-148px)] lg:min-h-[560px] lg:max-h-[780px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex flex-col items-center justify-center gap-2 text-xs font-normal text-[var(--ink-muted)]">
                            <MapIcon className="w-7 h-7 text-[var(--brand-accent)] animate-pulse" aria-hidden="true" />
                            <span>{loadingMapLabel}</span>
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
                className="space-y-5"
              >
                {/* Sticky A-Z Quick Jump Rail */}
                <nav
                  aria-label={t.quickJump}
                  data-testid="az-jump-rail"
                  className="sticky top-[calc(74px+env(safe-area-inset-top))] z-20 bg-[var(--bg-canvas)]/95 backdrop-blur-sm border border-[var(--border-subtle)] rounded-xl px-3.5 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shadow-layered-sm"
                >
                  <span className="text-xs font-normal text-[var(--ink-muted)] mr-1.5 shrink-0">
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
                        className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0 tabular-nums ${
                          isActive
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                            : 'bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink-primary)] border border-[var(--border-subtle)]'
                        }`}
                      >
                        {group.letter}
                      </button>
                    );
                  })}
                </nav>

                {/* Grouped Alphabetical Directory Tables */}
                <div className="space-y-6">
                  {azGroups.map((group) => {
                    const bucketId = `az-bucket-${group.letter === '#' ? 'hash' : group.letter}`;
                    return (
                      <div
                        key={group.letter}
                        id={bucketId}
                        data-testid={bucketId}
                        style={{ contentVisibility: 'auto', containIntrinsicSize: '200px' }}
                        className="scroll-mt-[132px] bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-subtle)] shadow-layered-sm overflow-hidden"
                      >
                        <div className="px-4 py-3 bg-[var(--bg-subtle)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-2.5">
                            <span className="w-7 h-7 rounded-lg bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-bold text-sm flex items-center justify-center self-center tabular-nums">
                              {group.letter}
                            </span>
                            <h3 className="text-sm font-bold text-[var(--ink-primary)] leading-[1.1]">
                              {group.letter === '#' ? t.openSlotsBucket : `${t.azMode} · ${group.letter}`}
                            </h3>
                          </div>
                          <span className="text-xs font-normal text-[var(--ink-muted)] tabular-nums">
                            {group.places.length} {t.spotsCountLabel}
                          </span>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[990px] table-fixed border-collapse text-left">
                            <colgroup>
                              <col />
                              <col className="w-[175px]" />
                              <col className="w-[155px]" />
                              <col className="w-[90px]" />
                              <col className="w-[290px]" />
                            </colgroup>
                            <thead>
                              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--ink-muted)]">
                                <th scope="col" className="px-4 py-2.5">
                                  {lang === 'vn' ? 'Quán & món nổi bật' : 'Spot & dish'}
                                </th>
                                <th scope="col" className="px-4 py-2.5">
                                  {lang === 'vn' ? 'Khu vực' : 'Zone'}
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-right whitespace-nowrap">
                                  {lang === 'vn' ? 'Giá tham khảo' : 'Price'}
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-right whitespace-nowrap">
                                  {lang === 'vn' ? 'Điểm' : 'Rating'}
                                </th>
                                <th scope="col" className="px-4 py-2.5 text-right whitespace-nowrap">
                                  {lang === 'vn' ? 'Thao tác' : 'Actions'}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border-subtle)]">
                              {group.places.map((place) => {
                                if (place.isPlaceholder) {
                                  return (
                                    <tr
                                      key={place.id}
                                      data-testid={`az-row-${place.id}`}
                                      onClick={() => onFillSlot(place)}
                                      tabIndex={0}
                                      onKeyDown={(e) => {
                                        if (e.target !== e.currentTarget) return;
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.preventDefault();
                                          onFillSlot(place);
                                        }
                                      }}
                                      className="hover:bg-[var(--bg-subtle)]/70 transition-colors cursor-pointer"
                                    >
                                      <td colSpan={4} className="px-4 py-3">
                                        <div className="text-sm font-bold text-[var(--ink-primary)]">
                                          {t.openSlotTitle} #{place.pinNumber}
                                        </div>
                                        <div className="text-xs font-normal text-[var(--ink-muted)] mt-1">
                                          {place.zone}
                                        </div>
                                      </td>
                                      <td className="px-4 py-3 text-right whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onFillSlot(place);
                                          }}
                                          className="btn-tactile rl-btn-sm rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                                        >
                                          <PlusCircle aria-hidden="true" className="w-3.5 h-3.5" />
                                          <span>{t.addPlaceAndFood}</span>
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                }

                                const priceInfo = formatPriceLevel(place.priceLevel);
                                const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
                                return (
                                  <tr
                                    key={place.id}
                                    data-testid={`az-row-${place.id}`}
                                    tabIndex={0}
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
                                    className="hover:bg-[var(--bg-subtle)]/75 transition-colors cursor-pointer align-middle"
                                  >
                                    <td className="px-4 py-3">
                                      <div className="flex items-baseline gap-2 flex-wrap">
                                        <span className="font-bold text-sm text-[var(--ink-primary)]">
                                          {place.name}
                                        </span>
                                        <span className="text-xs font-normal text-[var(--brand-accent)]">
                                          {extractCleanFoodName(place.featuredDish || place.vietnameseDish)}
                                        </span>
                                      </div>
                                      <div className="text-xs font-normal text-[var(--ink-muted)] mt-1 truncate">
                                        {place.address}
                                      </div>
                                    </td>
                                    <td className="px-4 py-3 text-xs font-normal text-[var(--ink-body)] truncate">
                                      {place.zone}
                                    </td>
                                    <td className="px-4 py-3 text-xs font-normal text-[var(--ink-body)] text-right tabular-nums whitespace-nowrap">
                                      {place.priceRange || priceInfo.symbols}
                                    </td>
                                    <td className="px-4 py-3 text-xs font-normal text-[var(--ink-primary)] text-right tabular-nums whitespace-nowrap">
                                      <span className="inline-flex items-center justify-end gap-1">
                                        <Star aria-hidden="true" className="w-3 h-3 fill-[var(--brand-accent)] text-[var(--brand-accent)]" />
                                        {formatRating(place.rating)}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                      <div className="inline-flex items-center justify-end gap-2">
                                        <a
                                          href={googleMapsUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={(e) => e.stopPropagation()}
                                          className="rl-btn-sm rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink-body)] font-medium inline-flex items-center gap-1"
                                        >
                                          <span>{openMapLabel}</span>
                                          <ExternalLink aria-hidden="true" className="w-3 h-3" />
                                        </a>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onWriteReview(place.id);
                                          }}
                                          className="rl-btn-sm rounded-lg bg-[var(--brand-soft-bg)] hover:bg-[var(--brand-soft-border)]/45 border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] font-medium inline-flex items-center gap-1 cursor-pointer"
                                        >
                                          <MessageSquarePlus aria-hidden="true" className="w-3.5 h-3.5" />
                                          <span>{writeReviewLabel}</span>
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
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
