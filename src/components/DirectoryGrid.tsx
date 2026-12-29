import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Map as MapIcon,
  MapPin,
  ExternalLink,
  MessageSquarePlus,
  PlusCircle,
  Star
} from 'lucide-react';
import { TripadvisorOsmMap } from './TripadvisorOsmMap';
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
import {
  computeCardSpotlight,
  computeCardTilt,
  computeCurvedRingCardStyle,
  computeShortestRingDelta,
  wrapRingIndex,
  MOTION_CURVE_OUT_EXPO,
  SPRING_SNAPPY
} from '../utils/motion';
import { formatMacroInline, formatViewCount, resolvePlaceViews } from '../utils/views';
import { useFlashlightGroup } from '../utils/useFlashlightGroup';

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
  onOpenCommandPalette: _onOpenCommandPalette,
  onResetFilters
}: DirectoryGridProps) {
  const t = getTranslations(lang).directory;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [viewMode, setViewMode] = useState<'map' | 'az'>('map');
  const [hoveredMapPlaceId, setHoveredMapPlaceId] = useState<string | null>(null);
  const [mobileMapPane, setMobileMapPane] = useState<'map' | 'list'>('map');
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
  const ringSlotRefs = useRef<(HTMLDivElement | null)[]>([]);

  useFlashlightGroup(cardsContainerRef, !isLoading && places.length > 0);

  const targetVirtualRef = useRef<number>(0);
  const currentVirtualRef = useRef<number>(0);
  const ringRafRef = useRef<number | null>(null);
  const wheelAccumRef = useRef<number>(0);
  const wheelCooldownUntilRef = useRef<number>(0);
  const dragStateRef = useRef<{
    pointerDown: boolean;
    dragging: boolean;
    startX: number;
    startY: number;
    startVirtual: number;
    lastX: number;
    lastTime: number;
    velocityX: number;
  }>({
    pointerDown: false,
    dragging: false,
    startX: 0,
    startY: 0,
    startVirtual: 0,
    lastX: 0,
    lastTime: 0,
    velocityX: 0
  });
  const suppressCardClickRef = useRef<boolean>(false);

  const getRingViewportConfig = () => {
    if (typeof window === 'undefined') {
      return { radiusPx: 840, angleStepDeg: 23, maxVisibleArc: 3.35, dragStepPx: 220 };
    }
    const w = window.innerWidth;
    if (w < 640) {
      return { radiusPx: 500, angleStepDeg: 26, maxVisibleArc: 2.35, dragStepPx: 170 };
    }
    if (w < 1024) {
      return { radiusPx: 700, angleStepDeg: 24, maxVisibleArc: 2.9, dragStepPx: 200 };
    }
    return { radiusPx: 840, angleStepDeg: 23, maxVisibleArc: 3.35, dragStepPx: 225 };
  };

  const applyRingTransforms = (floatIdx: number) => {
    const total = places.length;
    const bar = carouselProgressRef.current;
    if (bar) {
      if (total <= 1) {
        bar.style.transform = 'scaleX(1)';
      } else {
        const wrappedIdx = wrapRingIndex(Math.round(floatIdx), total);
        const ratio = (wrappedIdx + 1) / total;
        bar.style.transform = `scaleX(${Math.max(1 / total, Math.min(1, ratio))})`;
      }
    }

    if (total === 0 || !trackRef.current) return;
    const ringCfg = getRingViewportConfig();

    for (let i = 0; i < total; i += 1) {
      const slot = ringSlotRefs.current[i];
      if (!slot) continue;
      const delta = computeShortestRingDelta(i, floatIdx, total);
      const style = computeCurvedRingCardStyle(delta, ringCfg);

      slot.style.transform = `translate3d(calc(-50% + ${style.xPx}px), -50%, ${style.zPx}px) rotateY(${style.rotateYDeg}deg) scale(${style.scale})`;
      slot.style.opacity = String(style.opacity);
      slot.style.zIndex = String(style.zIndex);
      slot.style.visibility = style.isVisible ? 'visible' : 'hidden';
      slot.style.pointerEvents = style.isVisible ? 'auto' : 'none';
      slot.dataset.ringCenter = style.isCenter ? 'true' : 'false';
    }
  };

  const stopRingAnimation = () => {
    if (ringRafRef.current !== null) {
      cancelAnimationFrame(ringRafRef.current);
      ringRafRef.current = null;
    }
  };

  const startRingAnimation = () => {
    if (ringRafRef.current !== null) return;
    const step = () => {
      const diff = targetVirtualRef.current - currentVirtualRef.current;
      if (shouldReduceMotion || Math.abs(diff) < 0.002) {
        currentVirtualRef.current = targetVirtualRef.current;
        applyRingTransforms(currentVirtualRef.current);
        ringRafRef.current = null;
        return;
      }
      currentVirtualRef.current += diff * 0.19;
      applyRingTransforms(currentVirtualRef.current);
      ringRafRef.current = requestAnimationFrame(step);
    };
    ringRafRef.current = requestAnimationFrame(step);
  };

  useLayoutEffect(() => {
    stopRingAnimation();
    setActiveIndex(0);
    targetVirtualRef.current = 0;
    currentVirtualRef.current = 0;
    wheelAccumRef.current = 0;
    applyRingTransforms(0);
  }, [places.length, places[0]?.id, viewMode]);

  useEffect(() => {
    const handleResize = () => {
      applyRingTransforms(currentVirtualRef.current);
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      stopRingAnimation();
    };
  }, [places.length, viewMode]);

  const rotateToVirtualStep = (nextVirtual: number) => {
    const total = places.length;
    if (total === 0) return;
    const resolvedVirtual =
      total <= 4 ? Math.max(0, Math.min(total - 1, Math.round(nextVirtual))) : Math.round(nextVirtual);
    targetVirtualRef.current = resolvedVirtual;
    const wrapped = wrapRingIndex(resolvedVirtual, total);
    setActiveIndex(wrapped);

    if (shouldReduceMotion) {
      stopRingAnimation();
      currentVirtualRef.current = resolvedVirtual;
      applyRingTransforms(resolvedVirtual);
    } else {
      startRingAnimation();
    }
  };

  const stepRingBy = (stepDelta: number) => {
    rotateToVirtualStep(targetVirtualRef.current + stepDelta);
  };

  const rotateToCardIndex = (cardIndex: number) => {
    const total = places.length;
    if (total === 0) return;
    const delta = computeShortestRingDelta(cardIndex, currentVirtualRef.current, total);
    rotateToVirtualStep(currentVirtualRef.current + delta);
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track || places.length <= 1) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 3) return;
      e.preventDefault();

      const now = Date.now();
      if (now < wheelCooldownUntilRef.current) return;

      wheelAccumRef.current += e.deltaX;
      if (Math.abs(wheelAccumRef.current) >= 42) {
        const dir = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelCooldownUntilRef.current = now + 140;
        stepRingBy(dir);
      }
    };

    track.addEventListener('wheel', handleWheel, { passive: false });
    return () => track.removeEventListener('wheel', handleWheel);
  }, [viewMode, places.length, shouldReduceMotion]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const state = dragStateRef.current;
      if (!state.pointerDown || true) return;

      const dx = e.clientX - state.startX;
      const dy = e.clientY - state.startY;
      if (!state.dragging) {
        if (Math.abs(dx) > 7 && Math.abs(dx) >= Math.abs(dy)) {
          state.dragging = true;
          suppressCardClickRef.current = true;
          stopRingAnimation();
          setIsDragging(true);
        } else if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
          state.pointerDown = false;
          return;
        }
      }

      if (state.dragging) {
        const { dragStepPx } = getRingViewportConfig();
        const now = performance.now();
        const dt = Math.max(8, now - state.lastTime);
        state.velocityX = (e.clientX - state.lastX) / dt;
        state.lastX = e.clientX;
        state.lastTime = now;

        let nextFloat = state.startVirtual - dx / dragStepPx;
        if (places.length <= 4) {
          nextFloat = Math.max(-0.35, Math.min(places.length - 0.65, nextFloat));
        }
        currentVirtualRef.current = nextFloat;
        targetVirtualRef.current = nextFloat;
        applyRingTransforms(nextFloat);

        const liveWrapped = wrapRingIndex(Math.round(nextFloat), places.length);
        setActiveIndex((prev) => (prev === liveWrapped ? prev : liveWrapped));
      }
    };

    const handlePointerUp = () => {
      const state = dragStateRef.current;
      if (!state.pointerDown) return;

      const wasDragging = state.dragging;
      state.pointerDown = false;
      state.dragging = false;
      setIsDragging(false);

      if (wasDragging && places.length > 0) {
        const flingOffset =
          Math.abs(state.velocityX) > 0.35 ? (state.velocityX < 0 ? 0.45 : -0.45) : 0;
        const snapped = Math.round(currentVirtualRef.current + flingOffset);
        rotateToVirtualStep(snapped);
        setTimeout(() => {
          suppressCardClickRef.current = false;
        }, 90);
      } else {
        suppressCardClickRef.current = false;
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [places.length, viewMode, shouldReduceMotion]);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || true || places.length <= 1) return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('a, button[data-testid^="popout-info-btn"], button[data-testid^="fill-placeholder-btn"]')) {
      return;
    }
    dragStateRef.current = {
      pointerDown: true,
      dragging: false,
      startX: e.clientX,
      startY: e.clientY,
      startVirtual: currentVirtualRef.current,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocityX: 0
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
    const cardWidthClass = isCarouselCard ? 'w-[264px] sm:w-[308px] md:w-[324px]' : 'w-full';
    const isRingCenterCard = !isCarouselCard || index === activeIndex;
    const ringDelta = isCarouselCard
      ? Math.abs(computeShortestRingDelta(index, activeIndex, places.length))
      : 0;
    const isRingHidden = isCarouselCard && ringDelta > 3.35;

    if (place.isPlaceholder) {
      return (
        <div
          key={place.id}
          tabIndex={isRingHidden ? -1 : 0}
          aria-hidden={isRingHidden || undefined}
          role="button"
          aria-label={`${t.openSlotTitle} #${place.pinNumber} · ${place.zone}`}
          data-testid={`place-card-${place.id}`}
          onClick={() => {
            if (suppressCardClickRef.current) return;
            if (isCarouselCard && !isRingCenterCard) {
              rotateToCardIndex(index);
              return;
            }
            onFillSlot(place);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (isCarouselCard && !isRingCenterCard) {
                rotateToCardIndex(index);
                return;
              }
              onFillSlot(place);
            }
          }}
          className={`${cardWidthClass} group bg-[#f2f5f3]/95 hover:bg-white rounded-2xl border border-dashed border-[#bccabe] hover:border-[#007a4b] p-5 flex flex-col justify-between gap-4 cursor-pointer min-h-[290px] transition-colors ${
            isRingCenterCard ? 'shadow-beautiful-lg' : 'shadow-beautiful-sm'
          }`}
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
            tabIndex={isRingHidden ? -1 : 0}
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
        tabIndex={isRingHidden ? -1 : 0}
        aria-hidden={isRingHidden || undefined}
        data-testid={`place-card-${place.id}`}
        onPointerMove={isRingCenterCard ? handleCardPointerMove : undefined}
        onPointerLeave={isRingCenterCard ? handleCardPointerLeave : undefined}
        onClick={() => {
          if (suppressCardClickRef.current) return;
          if (isCarouselCard && !isRingCenterCard) {
            rotateToCardIndex(index);
            return;
          }
          onSelectPlace(place.id, false);
          onOpenPlaceDetail(place);
        }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isCarouselCard && !isRingCenterCard) {
              rotateToCardIndex(index);
              return;
            }
            onSelectPlace(place.id, false);
            onOpenPlaceDetail(place);
          }
        }}
        className={`${cardWidthClass} group card-interactive flashlight-card bg-white rounded-2xl overflow-hidden flex flex-col cursor-pointer border ${
          isRingCenterCard ? 'shadow-beautiful-lg' : 'shadow-beautiful-md'
        } ${
          isSelected
            ? 'cc-border-gradient-active ring-2 ring-[#007a4b]/25'
            : isCarouselCard && isRingCenterCard
            ? 'border-[#007a4b]/40'
            : 'border-[#dde5e0]'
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
            {viewMode === 'map' ? (
              <motion.div
                key="directory-map-view"
                data-testid="directory-map-view"
                initial={shouldReduceMotion ? false : { y: 4 }}
                animate={{ y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: MOTION_CURVE_OUT_EXPO }}
                className="flex flex-col gap-3"
              >
                {/* Mobile List / Map Switcher (sticky thumb bar) */}
                <div className="sticky top-[62px] z-20 flex lg:hidden items-center justify-between gap-2 bg-white/95 backdrop-blur-md border border-[#dde5e0] rounded-xl p-1 shadow-xs">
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
                    {places.map((place) => {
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
                          className={`w-full rounded-xl p-2.5 border transition-all cursor-pointer flex gap-3 ${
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
                              loading="lazy"
                              decoding="async"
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
                                    ({reviewTotal.toLocaleString()})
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
                            </div>

                            <div className="flex items-center justify-between gap-2 mt-1.5">
                              <span className="text-[11px] font-semibold text-[#525e55] truncate">
                                {priceInfo ? priceInfo.symbols : ''} · {place.address.split(',')[0]}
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

                  {/* Right: Sticky OpenStreetMap / Mapbox Vector Map */}
                  <div
                    className={`${
                      mobileMapPane === 'map' ? 'block' : 'hidden lg:block'
                    } lg:col-span-7 lg:sticky lg:top-[82px]`}
                  >
                    <TripadvisorOsmMap
                      lang={lang}
                      places={places}
                      selectedPlaceId={selectedPlaceId}
                      hoveredPlaceId={hoveredMapPlaceId}
                      onSelectPlace={(id) => onSelectPlace(id)}
                      onHoverPlace={(id) => setHoveredMapPlaceId(id)}
                      onOpenPlaceDetail={onOpenPlaceDetail}
                      onWriteReview={onWriteReview}
                    />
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

      </div>
    </section>
  );
}
