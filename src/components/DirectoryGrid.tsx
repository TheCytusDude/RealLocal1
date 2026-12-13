import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Command,
  Dices,
  Eye,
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
  pickRandomActivePlace,
  groupPlacesAlphabetically
} from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import {
  computeCardSpotlight,
  computeCardTilt,
  computeCarouselProgress,
  MOTION_CURVE_OUT_EXPO,
  SPRING_SNAPPY
} from '../utils/motion';
import { formatMacroInline, formatViewCount, resolvePlaceViews } from '../utils/views';
import { useFlashlightGroup } from '../utils/useFlashlightGroup';
import { selectStickyStackPlaces } from '../utils/stickyCardStack';
import { StickyCardStack } from './StickyCardStack';

const LOADED_IMAGE_URLS = new Set<string>();

function PlaceCardImage({
  src,
  alt,
  eager
}: {
  src: string;
  alt: string;
  eager: boolean;
}) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState<boolean>(() => LOADED_IMAGE_URLS.has(src));
  const [hidden, setHidden] = useState<boolean>(false);

  useEffect(() => {
    setHidden(false);
    if (LOADED_IMAGE_URLS.has(src) || (imgRef.current?.complete && imgRef.current.naturalWidth > 0)) {
      LOADED_IMAGE_URLS.add(src);
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (hidden) return null;

  return (
    <img
      ref={imgRef}
      key={src}
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      data-loaded={loaded ? 'true' : 'false'}
      className="img-reveal absolute inset-0 w-full h-full object-cover [@media(hover:hover)]:group-hover:scale-[1.03] transition-transform duration-200 ease-[var(--ease-out-expo)]"
      onLoad={() => {
        LOADED_IMAGE_URLS.add(src);
        setHidden(false);
        setLoaded(true);
      }}
      onError={() => setHidden(true)}
    />
  );
}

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
  placeViewsMap = {},
  isLoading = false,
  selectedPlaceId,
  onSelectPlace,
  onOpenPlaceDetail,
  onWriteReview,
  onOpenAddPlace: _onOpenAddPlace,
  onFillSlot,
  onOpenCommandPalette,
  onResetFilters
}: DirectoryGridProps) {
  const t = getTranslations(lang).directory;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [viewMode, setViewMode] = useState<'swipe' | 'grid' | 'az'>('swipe');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeAzLetter, setActiveAzLetter] = useState<string>('');

  const azGroups = useMemo(() => groupPlacesAlphabetically(places), [places]);

  useEffect(() => {
    if (azGroups.length > 0 && !azGroups.some((g) => g.letter === activeAzLetter)) {
      setActiveAzLetter(azGroups[0].letter);
    }
  }, [azGroups, activeAzLetter]);

  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardsContainerRef = useRef<HTMLDivElement | null>(null);
  const carouselProgressRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useFlashlightGroup(cardsContainerRef, !isLoading && places.length > 0);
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

  useEffect(() => {
    setActiveIndex(0);
    targetIndexRef.current = 0;
    wheelAccumRef.current = 0;
    if (trackRef.current) {
      trackRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
    requestAnimationFrame(syncCarouselProgress);
  }, [places.length, places[0]?.id, viewMode]);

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

  useEffect(() => {
    const track = trackRef.current;
    if (!track || viewMode !== 'swipe' || places.length <= 1) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
      if (e.deltaY === 0) return;

      const atStart = targetIndexRef.current <= 0 && track.scrollLeft <= 2;
      const atEnd =
        targetIndexRef.current >= places.length - 1 ||
        track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;

      if ((e.deltaY < 0 && atStart) || (e.deltaY > 0 && atEnd)) {
        wheelAccumRef.current = 0;
        return;
      }

      e.preventDefault();

      if (Math.abs(e.deltaY) >= 40) {
        wheelAccumRef.current = 0;
        scrollToIndex(targetIndexRef.current + (e.deltaY > 0 ? 1 : -1));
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

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { xPct, yPct } = computeCardSpotlight(e.clientX, e.clientY, rect);
    const { rotateX, rotateY } = computeCardTilt(e.clientX, e.clientY, rect, 3.0);
    e.currentTarget.style.setProperty('--spot-x', `${xPct}%`);
    e.currentTarget.style.setProperty('--spot-y', `${yPct}%`);
    e.currentTarget.style.setProperty('--tilt-x', `${rotateX}deg`);
    e.currentTarget.style.setProperty('--tilt-y', `${rotateY}deg`);
  };

  const handleCardPointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty('--tilt-x', '0deg');
    e.currentTarget.style.setProperty('--tilt-y', '0deg');
  };

  const renderPlaceCard = (place: Place, index: number, isCarouselCard: boolean) => {
    const cardWidthClass = isCarouselCard
      ? 'w-[84vw] max-w-[340px] sm:w-[325px] md:w-[345px] shrink-0 snap-center sm:snap-start'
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
            onFillSlot(place);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onFillSlot(place);
            }
          }}
          className={`${cardWidthClass} group bg-[#f2f5f3]/80 hover:bg-white rounded-2xl border border-dashed border-[#bccabe] hover:border-[#007a4b] p-5 flex flex-col justify-between gap-4 cursor-pointer min-h-[290px] transition-colors`}
        >
          <div className="flex items-center justify-between text-xs font-bold text-[#525e55]">
            <span className="text-[#006d43]">{place.zone}</span>
            <span className="tabular-nums">{t.slotLabel} #{place.pinNumber}</span>
          </div>

          <div className="py-3 flex flex-col items-center text-center gap-2">
            <span aria-hidden="true" className="material-symbols-outlined text-[28px] text-[#007a4b]">
              add_business
            </span>
            <h3 className="font-bold text-lg text-[#141a17] group-hover:text-[#006d43]">
              {t.openSlotTitle} #{place.pinNumber}
            </h3>
            <p className="text-xs text-[#525e55] max-w-[220px]">
              {t.openSlotHint.replace('{zone}', place.zone)}
            </p>
          </div>

          <button
            type="button"
            data-testid={`fill-placeholder-btn-${place.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onFillSlot(place);
            }}
            className="btn-tactile w-full min-h-[40px] px-3 py-2 rounded-xl bg-white group-hover:bg-[#007a4b] text-[#006d43] group-hover:text-white border border-[#dde5e0] group-hover:border-[#007a4b] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[16px]">add_circle</span>
            <span>{t.addPlaceAndFood}</span>
          </button>
        </div>
      );
    }

    const isSelected = place.id === selectedPlaceId;
    const priceInfo = formatPriceLevel(place.priceLevel);
    const isMustTry = isMustTryPlace(place.rating);
    const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
    const macroInline = formatMacroInline(place);
    const viewsCount = resolvePlaceViews(place, placeViewsMap);

    return (
      <motion.div
        key={place.id}
        initial={
          shouldReduceMotion || isCarouselCard || index >= 12
            ? false
            : { y: 8 }
        }
        animate={{ y: 0 }}
        transition={{
          duration: shouldReduceMotion || isCarouselCard || index >= 12 ? 0 : 0.18,
          delay:
            shouldReduceMotion || isCarouselCard || index >= 12
              ? 0
              : Math.min(index * 0.015, 0.09),
          ease: MOTION_CURVE_OUT_EXPO
        }}
        ref={(el) => {
          if (isCarouselCard) cardRefs.current[index] = el;
        }}
        tabIndex={0}
        data-testid={`place-card-${place.id}`}
        onPointerMove={handleCardPointerMove}
        onPointerLeave={handleCardPointerLeave}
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
        className={`${cardWidthClass} group card-interactive flashlight-card shadow-beautiful-md bg-white rounded-2xl overflow-hidden flex flex-col cursor-pointer border ${
          isSelected ? 'cc-border-gradient-active ring-2 ring-[#007a4b]/25' : 'border-[#dde5e0]'
        }`}
      >
        <span aria-hidden="true" className="flashlight-overlay" />
        {/* Clean Photo Header with Optical Inset Hairline */}
        <div className="photo-frame-inset relative w-full aspect-[16/10] overflow-hidden bg-[#eaf0ec] flex items-start justify-between p-2.5">
          <PlaceCardImage
            src={place.imageUrl}
            alt={place.imagePrompt || place.name}
            eager={index < 9}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141a17]/35 via-transparent to-[#141a17]/20 pointer-events-none" />

          <div className="relative z-10">
            {isMustTry && (
              <span
                data-testid={`must-try-badge-${place.id}`}
                className="cc-holo-badge inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-white font-bold text-[11px]"
              >
                {t.mustTry}
              </span>
            )}
          </div>
        </div>

        {/* Clean Card Body */}
        <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
          <div className="flex flex-col gap-1">
            {/* Meta: Zone · Price + Live Views */}
            <div className="flex items-center justify-between gap-2 text-xs text-[#525e55]">
              <div className="flex items-center gap-1.5 min-w-0 truncate font-semibold">
                <span className="truncate">{place.zone}</span>
                <span aria-hidden="true">·</span>
                <span
                  data-testid={`price-level-${place.id}`}
                  title={place.priceRange ? `${priceInfo.label}: ${place.priceRange}` : priceInfo.label}
                  className="font-bold text-[#006d43] tabular-nums truncate"
                >
                  {place.priceRange || priceInfo.symbols}
                </span>
              </div>
              <span
                data-testid={`place-views-${place.id}`}
                title={lang === 'vn' ? 'Lượt xem trực tiếp' : 'Live views'}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#45544c] tabular-nums shrink-0"
              >
                <Eye className="w-3.5 h-3.5 text-[#007a4b]" aria-hidden="true" />
                <span>{formatViewCount(viewsCount)}</span>
              </span>
            </div>

            {/* Name & Signature Food */}
            <h3 className="font-bold text-base sm:text-lg text-[#141a17] group-hover:text-[#005c36] transition-colors line-clamp-1">
              {place.name}
            </h3>

            <div
              data-testid={`place-food-name-${place.id}`}
              className="text-[#005c36] font-semibold text-xs line-clamp-1"
            >
              {extractCleanFoodName(place.featuredDish || place.vietnameseDish)}
            </div>

            <p className="text-xs text-[#45544c] flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#5c6d64]" aria-hidden="true" />
              <span className="truncate">{place.address}</span>
            </p>
          </div>

          {/* Concise Real-Time Food Macros Line */}
          {macroInline && (
            <div
              data-testid={`place-macros-${place.id}`}
              className="px-2.5 py-1.5 rounded-lg bg-[#f2f5f3] text-xs font-semibold text-[#334139] tabular-nums truncate"
            >
              {macroInline}
            </div>
          )}

          {/* Minimal Footer: Rating/Comments · Map · Review */}
          <div className="pt-2 border-t border-[#eaf0ec] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-[#007a4b] text-[#007a4b]" aria-hidden="true" />
              <span className="font-extrabold text-[#141a17]">{formatRating(place.rating)}</span>
              <span className="text-[#525e55]">({place.reviewsCount.toLocaleString()})</span>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`card-ggmap-link-${place.id}`}
                onClick={(e) => e.stopPropagation()}
                className="font-bold text-[#525e55] hover:text-[#006d43] inline-flex items-center gap-0.5"
              >
                <span>{t.mapLink}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>

              <button
                type="button"
                data-testid={`popout-info-btn-${place.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onWriteReview(place.id);
                }}
                className="font-bold text-[#006d43] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.reviewBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    );
  };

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
            {viewMode === 'swipe' && places.length > 1 && (
              <div className="hidden sm:flex items-center gap-1.5 mr-1">
                <span
                  data-testid="swipe-counter"
                  className="text-xs font-bold text-[#525e55] tabular-nums px-1"
                >
                  {activeIndex + 1} / {places.length}
                </span>
                <button
                  type="button"
                  data-testid="swipe-prev-btn"
                  aria-label={t.prevAria}
                  disabled={activeIndex <= 0}
                  onClick={() => scrollToIndex(activeIndex - 1)}
                  className="w-8 h-8 rounded-full bg-white border border-[#dde5e0] hover:border-[#007a4b] disabled:opacity-35 text-[#141a17] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[18px]">chevron_left</span>
                </button>
                <button
                  type="button"
                  data-testid="swipe-next-btn"
                  aria-label={t.nextAria}
                  disabled={activeIndex >= places.length - 1}
                  onClick={() => scrollToIndex(activeIndex + 1)}
                  className="w-8 h-8 rounded-full bg-white border border-[#dde5e0] hover:border-[#007a4b] disabled:opacity-35 text-[#141a17] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[18px]">chevron_right</span>
                </button>
              </div>
            )}

            {onOpenCommandPalette && (
              <button
                type="button"
                data-testid="open-command-palette-btn"
                onClick={onOpenCommandPalette}
                aria-label={`${t.commandPaletteBtn} (⌘K)`}
                title={`${t.commandPaletteBtn} (⌘K)`}
                className="btn-tactile min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#f2f5f3] text-[#141a17] border border-[#e3d9d3] font-bold text-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Command aria-hidden="true" className="w-3.5 h-3.5 text-[#006d43]" />
                <span>K</span>
              </button>
            )}

            {places.filter((p) => !p.isPlaceholder).length > 1 && (
              <button
                type="button"
                data-testid="pick-random-spot-btn"
                onClick={() => {
                  const chosen = pickRandomActivePlace(places, selectedPlaceId);
                  if (!chosen) return;
                  const idx = places.findIndex((p) => p.id === chosen.id);
                  if (idx >= 0 && viewMode === 'swipe') {
                    scrollToIndex(idx);
                  }
                  onSelectPlace(chosen.id, false);
                  onOpenPlaceDetail(chosen);
                }}
                aria-label={t.pickRandom}
                title={t.pickRandom}
                className="cc-plunger-btn min-h-[34px] px-2.5 sm:px-3 py-1 rounded-lg bg-[#24483a] hover:bg-[#173529] text-[#eff3f0] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Dices aria-hidden="true" className="w-3.5 h-3.5 text-[#ffb257]" />
                <span className="hidden sm:inline">{t.pickRandom}</span>
              </button>
            )}

            <div
              role="group"
              aria-label="Browse layout mode"
              className="cc-capsule-track inline-flex items-center p-0.5 rounded-lg bg-[#e4ebe6] border border-[#e3d9d3]"
            >
              <button
                type="button"
                data-testid="view-mode-swipe"
                aria-pressed={viewMode === 'swipe'}
                onClick={() => setViewMode('swipe')}
                className={`relative min-h-[32px] px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'swipe'
                    ? 'text-[#141a17]'
                    : 'text-[#525e55] hover:text-[#141a17]'
                }`}
              >
                {viewMode === 'swipe' && (
                  <motion.span
                    layoutId="directory-view-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">{t.swipeMode}</span>
              </button>
              <button
                type="button"
                data-testid="view-mode-grid"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className={`relative min-h-[32px] px-2.5 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'grid'
                    ? 'text-[#141a17]'
                    : 'text-[#525e55] hover:text-[#141a17]'
                }`}
              >
                {viewMode === 'grid' && (
                  <motion.span
                    layoutId="directory-view-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                  />
                )}
                <span className="relative z-10">{t.gridMode}</span>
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

        {/* Loading / Empty / Cards */}
        {isLoading ? (
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="w-[84vw] max-w-[340px] shrink-0 bg-white rounded-2xl overflow-hidden border border-[#e5ece7]"
              >
                <div className="w-full aspect-[16/10] bg-[#dde5e0] shimmer-surface" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-28 bg-[#dde5e0] rounded shimmer-surface" />
                  <div className="h-5 w-44 bg-[#dde5e0] rounded shimmer-surface" />
                  <div className="h-3 w-36 bg-[#eaf0ec] rounded shimmer-surface" />
                </div>
              </div>
            ))}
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
            {viewMode === 'swipe' ? (
              <motion.div
                key="directory-swipe-view"
                initial={shouldReduceMotion ? false : { y: 4 }}
                animate={{ y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: MOTION_CURVE_OUT_EXPO }}
                className="flex flex-col gap-3"
              >
                {/* Tactile Recessed Capsule Progress Rail */}
                <div className="cc-rail-track w-full" aria-hidden="true">
                  <div
                    ref={carouselProgressRef}
                    data-testid="carousel-progress-bar"
                    className="cc-rail-fill origin-left will-change-transform"
                    style={{ transform: 'scaleX(0.04)' }}
                  />
                </div>

                <div className="md:scroll-edge-fade-x">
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
                    className={`relative flex gap-4 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:pr-6 select-none ${
                      isDragging
                        ? 'snap-none scroll-auto cursor-grabbing'
                        : 'snap-x snap-mandatory scroll-smooth cursor-grab'
                    }`}
                  >
                    {places.map((place, idx) => renderPlaceCard(place, idx, true))}
                  </div>
                </div>
              </motion.div>
            ) : viewMode === 'grid' ? (
              <motion.div
                key="directory-grid-view"
                data-testid="directory-grid-view"
                initial={shouldReduceMotion ? false : { y: 4 }}
                animate={{ y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: MOTION_CURVE_OUT_EXPO }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
              >
                {places.map((place, idx) => renderPlaceCard(place, idx, false))}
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

        {/* Sticky Shrinking Card Stack Showcase (Top-Rated Filtered Spots) */}
        {!isLoading && selectStickyStackPlaces(places, 4).length > 0 && (
          <div className="mt-8 pt-7 border-t border-[#dde5e0] flex flex-col md:flex-row items-center md:items-center justify-between gap-6">
            <div className="max-w-md space-y-2.5 text-center md:text-left">
              <h3 className="font-extrabold text-lg sm:text-xl text-[#141a17] tracking-tight">
                {t.stackHeading}
              </h3>
              <p className="text-sm text-[#45544c] leading-relaxed">
                {t.stackSubtitle}
              </p>
            </div>

            <div className="shrink-0 flex justify-center w-full md:w-auto">
              <StickyCardStack
                places={places}
                heading={t.stackHeading}
                scrollAriaLabel={t.stackScrollAria}
                ctaLabel={t.stackCta}
                onSelectPlace={(place) => {
                  onSelectPlace(place.id, false);
                  onOpenPlaceDetail(place);
                }}
                onCtaClick={() => {
                  const chosen =
                    pickRandomActivePlace(places, selectedPlaceId) ||
                    places.find((p) => !p.isPlaceholder);
                  if (chosen) {
                    onSelectPlace(chosen.id, false);
                    onOpenPlaceDetail(chosen);
                  } else {
                    onResetFilters();
                  }
                }}
              />
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
