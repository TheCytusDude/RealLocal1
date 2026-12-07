import { useEffect, useRef, useState } from 'react';
import { Language, Place } from '../types';
import {
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  isMustTryPlace,
  buildGoogleMapsPlaceUrl,
  extractCleanFoodName
} from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { computeCarouselProgress } from '../utils/motion';

interface DirectoryGridProps {
  lang: Language;
  places: Place[];
  isLoading?: boolean;
  selectedPlaceId: string;
  onSelectPlace: (placeId: string, shouldScrollToMacro?: boolean) => void;
  onOpenPlaceDetail: (place: Place) => void;
  onWriteReview: (placeId: string) => void;
  onOpenAddPlace: () => void;
  onEditPlace: (place: Place, focusSection?: 'details' | 'image') => void;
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
  onEditPlace,
  onResetFilters
}: DirectoryGridProps) {
  const t = getTranslations(lang).directory;
  const [viewMode, setViewMode] = useState<'swipe' | 'grid'>('swipe');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const pillStripRef = useRef<HTMLDivElement | null>(null);
  const carouselProgressRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const programmaticScrollUntilRef = useRef<number>(0);
  const targetIndexRef = useRef<number>(0);
  const wheelAccumRef = useRef<number>(0);
  const dragStateRef = useRef<{
    pointerDown: boolean;
    dragging: boolean;
    startX: number;
    startScrollLeft: number;
  }>({
    pointerDown: false,
    dragging: false,
    startX: 0,
    startScrollLeft: 0
  });
  const suppressCardClickRef = useRef<boolean>(false);

  const syncCarouselProgress = () => {
    const track = trackRef.current;
    const bar = carouselProgressRef.current;
    if (!track || !bar) return;
    const progress = computeCarouselProgress(
      track.scrollLeft,
      track.scrollWidth,
      track.clientWidth
    );
    const minSlice = places.length > 0 ? Math.max(0.04, 1 / Math.max(places.length, 1)) : 0;
    const scale = Math.min(1, Math.max(minSlice, progress));
    bar.style.transform = `scaleX(${scale})`;
  };

  // Keep activeIndex in bounds when filter results change
  useEffect(() => {
    setActiveIndex(0);
    targetIndexRef.current = 0;
    wheelAccumRef.current = 0;
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
    if (pillStripRef.current) {
      pillStripRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
    requestAnimationFrame(syncCarouselProgress);
  }, [places.length, places[0]?.id, viewMode]);

  // Keep the active slot pill visible in the horizontal pill strip
  useEffect(() => {
    const strip = pillStripRef.current;
    const activePill = pillRefs.current[activeIndex];
    if (!strip || !activePill) return;
    const targetLeft = Math.max(
      0,
      activePill.offsetLeft - strip.clientWidth / 2 + activePill.offsetWidth / 2
    );
    strip.scrollTo({ left: targetLeft, behavior: 'smooth' });
  }, [activeIndex]);

  const scrollToIndex = (index: number) => {
    const bounded = Math.max(0, Math.min(places.length - 1, index));
    targetIndexRef.current = bounded;
    setActiveIndex(bounded);
    const track = trackRef.current;
    const targetCard = cardRefs.current[bounded];
    if (track && targetCard) {
      programmaticScrollUntilRef.current = Date.now() + 550;
      const isMobile = window.innerWidth < 640;
      const targetLeft = isMobile
        ? Math.max(0, targetCard.offsetLeft - (track.clientWidth - targetCard.offsetWidth) / 2)
        : Math.max(0, targetCard.offsetLeft);
      track.scrollTo({
        left: targetLeft,
        behavior: 'smooth'
      });
    }
  };

  // Sync activeIndex & real-time 1:1 carousel progress when user swipes or scrolls horizontally
  const handleTrackScroll = () => {
    syncCarouselProgress();
    if (Date.now() < programmaticScrollUntilRef.current || dragStateRef.current.dragging) return;
    const track = trackRef.current;
    if (!track || places.length === 0) return;

    const isMobile = window.innerWidth < 640;
    const anchorX = isMobile ? track.scrollLeft + track.clientWidth / 2 : track.scrollLeft + 24;
    let closestIdx = 0;
    let minDistance = Number.POSITIVE_INFINITY;

    cardRefs.current.forEach((cardEl, idx) => {
      if (!cardEl || idx >= places.length) return;
      const cardPoint = isMobile
        ? cardEl.offsetLeft + cardEl.offsetWidth / 2
        : cardEl.offsetLeft;
      const dist = Math.abs(cardPoint - anchorX);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
      targetIndexRef.current = closestIdx;
    }
  };

  // Mouse wheel horizontal scrolling over the carousel (vertical wheel -> horizontal slot swipe)
  useEffect(() => {
    const track = trackRef.current;
    if (!track || viewMode !== 'swipe' || places.length <= 1) return;

    const handleWheel = (e: WheelEvent) => {
      // Allow touchpad native horizontal swiping untouched
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      if (e.deltaY === 0) return;

      const atStart = targetIndexRef.current <= 0 && track.scrollLeft <= 2;
      const atEnd =
        targetIndexRef.current >= places.length - 1 ||
        track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;

      // Let page scroll vertically once user reaches the carousel edges
      if ((e.deltaY < 0 && atStart) || (e.deltaY > 0 && atEnd)) {
        wheelAccumRef.current = 0;
        return;
      }

      e.preventDefault();

      if (Math.abs(e.deltaY) >= 40) {
        wheelAccumRef.current = 0;
        const step = e.deltaY > 0 ? 1 : -1;
        scrollToIndex(targetIndexRef.current + step);
      } else {
        wheelAccumRef.current += e.deltaY;
        if (Math.abs(wheelAccumRef.current) >= 40) {
          const step = wheelAccumRef.current > 0 ? 1 : -1;
          wheelAccumRef.current = 0;
          scrollToIndex(targetIndexRef.current + step);
        }
      }
    };

    track.addEventListener('wheel', handleWheel, { passive: false });
    return () => track.removeEventListener('wheel', handleWheel);
  }, [viewMode, places.length]);

  // Mouse click-and-drag horizontal swipe support
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const state = dragStateRef.current;
      const track = trackRef.current;
      if (!state.pointerDown || !track) return;

      const dx = e.clientX - state.startX;
      if (!state.dragging && Math.abs(dx) > 6) {
        state.dragging = true;
        suppressCardClickRef.current = true;
        setIsDragging(true);
      }

      if (state.dragging) {
        e.preventDefault();
        track.scrollLeft = state.startScrollLeft - dx;
        syncCarouselProgress();
      }
    };

    const handleMouseUp = () => {
      const state = dragStateRef.current;
      const track = trackRef.current;
      if (!state.pointerDown) return;

      const wasDragging = state.dragging;
      state.pointerDown = false;
      state.dragging = false;
      setIsDragging(false);

      if (wasDragging && track && places.length > 0) {
        // Snap cleanly to the nearest slot after mouse release
        const isMobile = window.innerWidth < 640;
        const anchorX = isMobile ? track.scrollLeft + track.clientWidth / 2 : track.scrollLeft + 24;
        let closestIdx = 0;
        let minDistance = Number.POSITIVE_INFINITY;

        cardRefs.current.forEach((cardEl, idx) => {
          if (!cardEl || idx >= places.length) return;
          const cardPoint = isMobile
            ? cardEl.offsetLeft + cardEl.offsetWidth / 2
            : cardEl.offsetLeft;
          const dist = Math.abs(cardPoint - anchorX);
          if (dist < minDistance) {
            minDistance = dist;
            closestIdx = idx;
          }
        });

        scrollToIndex(closestIdx);
        setTimeout(() => {
          suppressCardClickRef.current = false;
        }, 80);
      } else {
        suppressCardClickRef.current = false;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [places.length]);

  const handleTrackMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || viewMode !== 'swipe' || !trackRef.current) return;
    dragStateRef.current = {
      pointerDown: true,
      dragging: false,
      startX: e.clientX,
      startScrollLeft: trackRef.current.scrollLeft
    };
  };

  const firstOpenSlotIndex = places.findIndex((p) => Boolean(p.isPlaceholder));

  const renderPlaceCard = (place: Place, index: number, isCarouselCard: boolean) => {
    const cardWidthClass = isCarouselCard
      ? 'w-[84vw] max-w-[360px] sm:w-[345px] md:w-[370px] shrink-0 snap-center sm:snap-start'
      : 'w-full';

    if (place.isPlaceholder) {
      return (
        <div
          key={place.id}
          ref={(el) => {
            if (isCarouselCard) cardRefs.current[index] = el;
          }}
          tabIndex={0}
          role="button"
          aria-label={`${t.openSlotTitle} #${place.pinNumber} · ${place.zone}`}
          data-testid={`place-card-${place.id}`}
          onClick={() => {
            if (suppressCardClickRef.current) return;
            onEditPlace(place);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEditPlace(place);
            }
          }}
          className={`${cardWidthClass} group card-interactive bg-[#faf2ee]/80 hover:bg-white rounded-2xl border-2 border-dashed border-[#bccabe] hover:border-[#007a4b] p-6 flex flex-col justify-between gap-5 cursor-pointer min-h-[340px]`}
        >
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#525e55]">
              <span className="inline-flex items-center gap-1 text-[#006d43]">
                <span aria-hidden="true" className="material-symbols-outlined text-[15px]">location_on</span>
                <span>{place.zone}</span>
              </span>
              <span className="tabular-nums">
                {t.slotLabel} #{place.pinNumber}
              </span>
            </div>

            <div className="py-4 flex flex-col items-center text-center gap-2.5">
              <div className="w-14 h-14 rounded-2xl bg-white border border-[#e9e1dd] flex items-center justify-center text-[#007a4b] group-hover:scale-105 transition-transform duration-150 shadow-xs">
                <span aria-hidden="true" className="material-symbols-outlined text-[28px]">add_business</span>
              </div>
              <h3 className="font-bold text-xl text-[#1e1b19] group-hover:text-[#006d43] transition-colors">
                {t.openSlotTitle} #{place.pinNumber}
              </h3>
              <p className="text-xs text-[#525e55] max-w-[240px]">
                {t.openSlotHint.replace('{zone}', place.zone)}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid={`fill-placeholder-btn-${place.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onEditPlace(place);
            }}
            className="btn-tactile w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white group-hover:bg-[#007a4b] text-[#006d43] group-hover:text-white border border-[#e9e1dd] group-hover:border-[#007a4b] font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>{t.addPlaceAndFood}</span>
          </button>
        </div>
      );
    }

    const isSelected = place.id === selectedPlaceId;
    const bubbles = getRatingBubbles(place.rating);
    const priceInfo = formatPriceLevel(place.priceLevel);
    const isMustTry = isMustTryPlace(place.rating);
    const googleMapsUrl = buildGoogleMapsPlaceUrl(place);

    return (
      <div
        key={place.id}
        ref={(el) => {
          if (isCarouselCard) cardRefs.current[index] = el;
        }}
        tabIndex={0}
        data-testid={`place-card-${place.id}`}
        onClick={() => {
          if (suppressCardClickRef.current) return;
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
        className={`${cardWidthClass} group card-interactive bg-white rounded-2xl overflow-hidden shadow-sm flex flex-col cursor-pointer border ${
          isSelected ? 'ring-2 ring-[#007a4b] border-[#007a4b]' : 'border-[#eee7e3]'
        }`}
      >
        {/* Photo Header (Clean media with measured scrim & single top-left recognition) */}
        <div className="relative w-full aspect-[16/10] min-h-[180px] overflow-hidden bg-[#f4ece8] flex flex-col justify-between p-3">
          <img
            key={place.imageUrl}
            src={place.imageUrl}
            alt={place.imagePrompt || place.name}
            referrerPolicy="no-referrer"
            draggable={false}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]"
            onLoad={(e) => {
              (e.target as HTMLElement).style.display = '';
            }}
            onError={(e) => {
              (e.target as HTMLElement).style.display = 'none';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1e1b19]/50 via-transparent to-[#1e1b19]/25 pointer-events-none" />

          {/* Top Row: Single Recognition Marker + Edit */}
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              {isMustTry ? (
                <span
                  data-testid={`must-try-badge-${place.id}`}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#006d43] text-white font-bold text-[11px] shadow-xs"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[13px] text-[#77fbb5]">
                    local_fire_department
                  </span>
                  <span>{t.mustTry}</span>
                </span>
              ) : (
                place.badges[0] && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#ffddb8] text-[#2a1700] font-bold text-[11px] shadow-xs">
                    {place.badges[0]}
                  </span>
                )
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid={`edit-photo-btn-${place.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onEditPlace(place, 'image');
                }}
                aria-label={`${t.editPhotoAria} ${place.name}`}
                className="btn-tactile w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#006d43] shadow-xs flex items-center justify-center cursor-pointer shrink-0"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">
                  photo_camera
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditPlace(place, 'details');
                }}
                aria-label={`${t.editAria} ${place.name}`}
                className="btn-tactile group/edit w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#1e1b19] shadow-xs flex items-center justify-center cursor-pointer shrink-0"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px] transition-transform duration-150 group-hover/edit:-rotate-12">edit</span>
              </button>
            </div>
          </div>
        </div>

        {/* Card Body */}
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div>
            {/* Clean Unboxed Metadata Line: Zone · Price Tier */}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#525e55] mb-1">
              <span>{place.zone}</span>
              <span aria-hidden="true">·</span>
              <span
                data-testid={`price-level-${place.id}`}
                title={
                  place.priceRange
                    ? `${priceInfo.label}: ${place.priceRange}`
                    : priceInfo.label
                }
                className="font-bold tracking-wider tabular-nums"
              >
                <span className="text-[#006d43]">{priceInfo.symbols}</span>
                {priceInfo.inactiveSymbols && (
                  <span className="text-[#9aa69d]">{priceInfo.inactiveSymbols}</span>
                )}
              </span>
            </div>

            <h3 className="font-bold text-lg text-[#1e1b19] group-hover:text-[#006d43] transition-colors line-clamp-1">
              {place.name}
            </h3>

            <div
              data-testid={`place-food-name-${place.id}`}
              className="text-[#006d43] font-semibold text-xs line-clamp-1 mt-0.5"
            >
              {extractCleanFoodName(place.featuredDish || place.vietnameseDish)}
            </div>

            <p className="text-xs text-[#525e55] flex items-center gap-1 mt-1.5">
              <span aria-hidden="true" className="material-symbols-outlined text-[15px] text-[#525e55] shrink-0">
                location_on
              </span>
              <span className="truncate">{place.address}</span>
            </p>

            {/* Rating + Google Maps Link */}
            <div className="flex items-center justify-between gap-2 mt-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {bubbles.map((b, idx) => (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 rounded-full inline-block ${
                        b === 'full'
                          ? 'bg-[#007a4b]'
                          : b === 'half'
                          ? 'bg-[#58de9b]'
                          : 'bg-[#e9e1dd]'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-extrabold text-sm text-[#1e1b19] tabular-nums">
                  {formatRating(place.rating)}
                </span>
                <span className="text-xs font-medium text-[#525e55] tabular-nums">
                  ({place.reviewsCount.toLocaleString()})
                </span>
              </div>

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`card-ggmap-link-${place.id}`}
                onClick={(e) => e.stopPropagation()}
                className="group/map text-xs font-bold text-[#006d43] hover:underline flex items-center gap-0.5 shrink-0"
              >
                <span>{t.mapLink}</span>
                <span aria-hidden="true" className="material-symbols-outlined text-[14px] transition-transform duration-150 group-hover/map:translate-x-0.5 group-hover/map:-translate-y-0.5">open_in_new</span>
              </a>
            </div>
          </div>

          {/* Card Actions */}
          <div className="pt-3 border-t border-[#f4ece8] flex items-center gap-2">
            <button
              type="button"
              data-testid={`popout-info-btn-${place.id}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectPlace(place.id, false);
                onOpenPlaceDetail(place);
              }}
              className="btn-tactile flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#f4ece8] hover:bg-[#eee7e3] text-[#1e1b19] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px] text-[#006d43]">
                open_in_full
              </span>
              <span>{t.detailsAndMacros}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onWriteReview(place.id);
              }}
              className="btn-tactile flex-1 min-h-[44px] px-3 py-2 rounded-xl bg-[#007a4b]/12 hover:bg-[#007a4b] text-[#006d43] hover:text-white font-bold text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[16px]">edit_note</span>
              <span>{t.reviewBtn}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="w-full py-8 md:py-12" id="directory-grid">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Section Heading & Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
          <div>
            <h2 className="font-extrabold text-2xl md:text-3xl text-[#1e1b19] tracking-tight">
              {t.heading}
            </h2>
            <p className="text-sm text-[#3d4a41] mt-1">
              <span className="font-bold text-[#1e1b19] tabular-nums">{places.length}</span>{' '}
              {t.subtitleSuffix}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Swipe vs Grid Toggle with Sliding Spring Indicator */}
            <div
              role="group"
              aria-label="Browse layout mode"
              className="relative grid grid-cols-2 p-1 rounded-xl bg-[#f4ece8] border border-[#e9e1dd]"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  viewMode === 'grid' ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <button
                type="button"
                data-testid="view-mode-swipe"
                aria-pressed={viewMode === 'swipe'}
                onClick={() => setViewMode('swipe')}
                className={`relative z-10 min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'swipe'
                    ? 'text-[#1e1b19]'
                    : 'text-[#525e55] hover:text-[#1e1b19]'
                }`}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">view_carousel</span>
                <span>{t.swipeMode}</span>
              </button>
              <button
                type="button"
                data-testid="view-mode-grid"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`relative z-10 min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'text-[#1e1b19]'
                    : 'text-[#525e55] hover:text-[#1e1b19]'
                }`}
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">grid_view</span>
                <span>{t.gridMode}</span>
              </button>
            </div>

            {viewMode === 'swipe' && firstOpenSlotIndex >= 0 && (
              <button
                type="button"
                data-testid="jump-open-slot-btn"
                onClick={() => scrollToIndex(firstOpenSlotIndex)}
                className="btn-tactile min-h-[44px] px-3.5 py-2 rounded-xl bg-[#faf2ee] hover:bg-[#eee7e3] border border-[#e9e1dd] text-[#006d43] font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">fast_forward</span>
                <span>{t.nextOpenSlot}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenAddPlace}
              data-testid="add-spot-btn"
              className="btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs md:text-sm flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">add_location_alt</span>
              <span>{t.addSpot}</span>
            </button>
          </div>
        </div>

        {/* Loading Skeleton (Directional Shimmer) */}
        {isLoading ? (
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="w-[84vw] max-w-[360px] shrink-0 bg-white rounded-2xl overflow-hidden shadow-xs border border-[#eee7e3]"
              >
                <div className="w-full aspect-[16/10] bg-[#e9e1dd] shimmer-surface" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-[#e9e1dd] rounded shimmer-surface" />
                  <div className="h-5 w-48 bg-[#e9e1dd] rounded shimmer-surface" />
                  <div className="h-3 w-40 bg-[#f4ece8] rounded shimmer-surface" />
                </div>
              </div>
            ))}
          </div>
        ) : places.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-10 text-center bg-white rounded-2xl shadow-sm border border-[#e9e1dd]">
            <span aria-hidden="true" className="material-symbols-outlined text-[#525e55] text-[48px] mb-2">
              soup_kitchen
            </span>
            <h3 className="font-bold text-xl text-[#1e1b19] mb-1">
              {t.emptyTitle}
            </h3>
            <p className="text-sm text-[#3d4a41] mb-5 max-w-sm">
              {t.emptyBody}
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="btn-tactile min-h-[44px] px-5 py-2.5 rounded-xl bg-[#006d43] hover:bg-[#005a37] text-white font-bold text-sm transition-colors cursor-pointer shadow-sm"
            >
              {t.resetAll}
            </button>
          </div>
        ) : viewMode === 'swipe' ? (
          <div className="flex flex-col gap-3.5">
            {/* Swipe Controls Bar */}
            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <div className="relative flex-1 min-w-0">
                <div
                  ref={pillStripRef}
                  className="relative flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 pr-6"
                >
                  {places.map((p, idx) => {
                    const isActive = idx === activeIndex;
                    const label = p.isPlaceholder
                      ? `${t.slotLabel} #${p.pinNumber}`
                      : `#${p.pinNumber} ${p.name.split(' ')[0]}`;
                    return (
                      <button
                        key={p.id}
                        ref={(el) => {
                          pillRefs.current[idx] = el;
                        }}
                        type="button"
                        aria-current={isActive ? 'true' : undefined}
                        data-testid={`slot-pill-${p.id}`}
                        onClick={() => scrollToIndex(idx)}
                        className={`btn-tactile min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                          isActive
                            ? 'bg-[#1e1b19] text-white shadow-xs'
                            : p.isPlaceholder
                            ? 'bg-[#faf2ee] border border-dashed border-[#bccabe] text-[#525e55] hover:text-[#1e1b19]'
                            : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#eee7e3]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#fff8f5] to-transparent" />
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span
                  data-testid="swipe-counter"
                  className="text-xs font-bold text-[#525e55] tabular-nums px-1 whitespace-nowrap"
                >
                  {activeIndex + 1} / {places.length}
                </span>
                <button
                  type="button"
                  data-testid="swipe-prev-btn"
                  aria-label={t.prevAria}
                  disabled={activeIndex <= 0}
                  onClick={() => scrollToIndex(activeIndex - 1)}
                  className="btn-tactile w-11 h-11 rounded-full bg-white border border-[#e9e1dd] hover:border-[#007a4b] disabled:opacity-35 text-[#1e1b19] flex items-center justify-center shadow-xs cursor-pointer disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[20px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  data-testid="swipe-next-btn"
                  aria-label={t.nextAria}
                  disabled={activeIndex >= places.length - 1}
                  onClick={() => scrollToIndex(activeIndex + 1)}
                  className="btn-tactile w-11 h-11 rounded-full bg-white border border-[#e9e1dd] hover:border-[#007a4b] disabled:opacity-35 text-[#1e1b19] flex items-center justify-center shadow-xs cursor-pointer disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[20px]">chevron_right</span>
                </button>
              </div>
            </div>

            {/* Real-time 1:1 Carousel Browse Progress Track */}
            <div
              className="w-full h-1 rounded-full bg-[#eee7e3] overflow-hidden"
              aria-hidden="true"
            >
              <div
                ref={carouselProgressRef}
                data-testid="carousel-progress-bar"
                className="h-full w-full bg-[#007a4b] rounded-full origin-left will-change-transform"
                style={{ transform: 'scaleX(0.04)' }}
              />
            </div>

            {/* Horizontal Swipe Carousel (supports touch, touchpad, mouse wheel, mouse drag, & arrow keys) */}
            <div
              ref={trackRef}
              data-testid="swipe-carousel-track"
              onScroll={handleTrackScroll}
              onMouseDown={handleTrackMouseDown}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  scrollToIndex(activeIndex + 1);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  scrollToIndex(activeIndex - 1);
                }
              }}
              className={`relative flex gap-4 md:gap-5 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 md:mx-0 md:px-0 select-none ${
                isDragging
                  ? 'snap-none scroll-auto cursor-grabbing'
                  : 'snap-x snap-mandatory scroll-smooth cursor-grab'
              }`}
            >
              {places.map((place, idx) => renderPlaceCard(place, idx, true))}
            </div>

            <div className="hidden md:flex items-center justify-end gap-1.5 text-xs font-medium text-[#525e55]">
              <span aria-hidden="true" className="material-symbols-outlined text-[14px]">mouse</span>
              <span>{t.swipeHint}</span>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {places.map((place, idx) => renderPlaceCard(place, idx, false))}
          </div>
        )}
      </div>
    </section>
  );
}
