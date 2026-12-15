import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Eye,
  MapPin,
  ExternalLink,
  MessageSquarePlus,
  Pencil,
  PlusCircle,
  Star,
  Trash2,
  X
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
import {
  computeCardSpotlight,
  computeCardTilt,
  MOTION_CURVE_OUT_EXPO,
  SPRING_SNAPPY
} from '../utils/motion';
import { formatMacroInline, formatViewCount, resolvePlaceViews } from '../utils/views';
import { useFlashlightGroup } from '../utils/useFlashlightGroup';
import { LiquidGlassCirclePlayer, type DeckCarouselItem } from './ui/liquid-glass-circle-carousel';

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
  manageablePlaceIds?: Set<string>;
  isLoading?: boolean;
  selectedPlaceId: string;
  onSelectPlace: (placeId: string, shouldScrollToMacro?: boolean) => void;
  onOpenPlaceDetail: (place: Place) => void;
  onWriteReview: (placeId: string) => void;
  onEditPlace?: (place: Place) => void;
  onDeletePlace?: (placeId: string) => Promise<void> | void;
  onOpenAddPlace: () => void;
  onFillSlot: (place: Place) => void;
  onOpenCommandPalette?: () => void;
  onResetFilters: () => void;
}

export function DirectoryGrid({
  lang,
  places,
  placeViewsMap = {},
  manageablePlaceIds,
  isLoading = false,
  selectedPlaceId,
  onSelectPlace,
  onOpenPlaceDetail,
  onWriteReview,
  onEditPlace,
  onDeletePlace,
  onOpenAddPlace: _onOpenAddPlace,
  onFillSlot,
  onOpenCommandPalette: _onOpenCommandPalette,
  onResetFilters
}: DirectoryGridProps) {
  const t = getTranslations(lang).directory;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [viewMode, setViewMode] = useState<'swipe' | 'grid' | 'az'>('swipe');
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [activeAzLetter, setActiveAzLetter] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const azGroups = useMemo(() => groupPlacesAlphabetically(places), [places]);

  useEffect(() => {
    if (azGroups.length > 0 && !azGroups.some((g) => g.letter === activeAzLetter)) {
      setActiveAzLetter(azGroups[0].letter);
    }
  }, [azGroups, activeAzLetter]);

  const cardsContainerRef = useRef<HTMLDivElement | null>(null);

  useFlashlightGroup(cardsContainerRef, !isLoading && places.length > 0 && viewMode === 'grid');

  useEffect(() => {
    setActiveIndex(0);
  }, [places.length, places[0]?.id, viewMode]);

  const swipeDeckItems = useMemo<DeckCarouselItem[]>(() => {
    return places.map((place) => {
      if (place.isPlaceholder) {
        return {
          id: place.id,
          src: '',
          title: `${t.openSlotTitle} #${place.pinNumber}`,
          alt: `${t.openSlotTitle} #${place.pinNumber} · ${place.zone}`,
          credit: place.zone,
          meta: t.openSlotHint.replace('{zone}', place.zone),
          badge: `${t.slotLabel} #${place.pinNumber}`,
          badgeVariant: 'open-slot',
          isPlaceholder: true,
          testId: `place-card-${place.id}`
        };
      }

      const dishName = extractCleanFoodName(place.featuredDish || place.vietnameseDish);
      const priceLabel = place.priceRange || formatPriceLevel(place.priceLevel).symbols;
      const viewsCount = resolvePlaceViews(place, placeViewsMap);
      return {
        id: place.id,
        src: place.imageUrl,
        title: place.name,
        alt: place.imagePrompt || place.name,
        credit: `${dishName} · ${place.zone}`,
        meta: `★ ${formatRating(place.rating)} (${place.reviewsCount.toLocaleString()}) · ${priceLabel} · ${formatViewCount(viewsCount)}`,
        badge: isMustTryPlace(place.rating) ? t.mustTry : undefined,
        badgeVariant: isMustTryPlace(place.rating) ? 'must-try' : 'default',
        testId: `place-card-${place.id}`
      };
    });
  }, [places, placeViewsMap, t]);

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

  const handleConfirmDeleteCard = async (placeId: string) => {
    if (!onDeletePlace || deletingId) return;
    setDeletingId(placeId);
    try {
      await onDeletePlace(placeId);
      setConfirmDeleteId(null);
    } catch {
      // Toast handled by caller
    } finally {
      setDeletingId(null);
    }
  };

  const renderPlaceCard = (place: Place, index: number, isCarouselCard: boolean) => {
    const cardWidthClass = 'w-full';
    const isRingCenterCard = !isCarouselCard;
    const isRingHidden = false;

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
            onFillSlot(place);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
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

          {manageablePlaceIds?.has(place.id) && (onEditPlace || onDeletePlace) && (
            <div
              className="relative z-10 flex items-center gap-1 ml-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {confirmDeleteId === place.id && onDeletePlace ? (
                <div className="flex items-center gap-1 bg-[#141a17]/90 backdrop-blur-sm p-1 rounded-xl border border-white/20 shadow-sm">
                  <button
                    type="button"
                    tabIndex={isRingHidden ? -1 : 0}
                    data-testid={`confirm-delete-place-btn-${place.id}`}
                    disabled={deletingId === place.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleConfirmDeleteCard(place.id);
                    }}
                    className="min-h-[28px] px-2.5 py-1 rounded-lg bg-[#ba1a1a] hover:bg-[#93000a] text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>{t.confirmDeleteSpot}</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={isRingHidden ? -1 : 0}
                    data-testid={`cancel-delete-place-btn-${place.id}`}
                    disabled={deletingId === place.id}
                    aria-label={t.cancelDeleteSpot}
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmDeleteId(null);
                    }}
                    className="min-h-[28px] w-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <>
                  {onEditPlace && (
                    <button
                      type="button"
                      tabIndex={isRingHidden ? -1 : 0}
                      data-testid={`edit-place-btn-${place.id}`}
                      aria-label={`${t.editAria} ${place.name}`}
                      title={t.editAria}
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditPlace(place);
                      }}
                      className="w-7 h-7 rounded-lg bg-white/92 hover:bg-white text-[#141a17] border border-[#dde5e0]/80 shadow-xs flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {onDeletePlace && (
                    <button
                      type="button"
                      tabIndex={isRingHidden ? -1 : 0}
                      data-testid={`delete-place-btn-${place.id}`}
                      aria-label={`${t.deleteSpot} ${place.name}`}
                      title={t.deleteSpot}
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDeleteId(place.id);
                      }}
                      className="min-h-[28px] px-2 py-1 rounded-lg bg-white/95 hover:bg-[#ffdad6] text-[#93000a] border border-[#ffdad6] shadow-xs text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>{t.deleteSpot}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}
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
                    data-testid="carousel-progress-bar"
                    className="cc-rail-fill origin-left transition-transform duration-300 ease-[var(--ease-out-expo)]"
                    style={{
                      transform: `scaleX(${
                        places.length <= 1
                          ? 1
                          : Math.max(1 / places.length, Math.min(1, (activeIndex + 1) / places.length))
                      })`
                    }}
                  />
                </div>

                {/* Liquid Glass Circle Carousel Stage */}
                <LiquidGlassCirclePlayer
                  images={swipeDeckItems}
                  label={t.heading}
                  presentation="browse"
                  autoPlay={false}
                  wheelNavigation="horizontal"
                  duration={Math.max(14, places.length * 1.1)}
                  sceneTestId="swipe-carousel-track"
                  prevTestId="swipe-prev-btn"
                  nextTestId="swipe-next-btn"
                  countTestId="swipe-counter"
                  prevLabel={t.prevAria}
                  nextLabel={t.nextAria}
                  playLabel={lang === 'vn' ? 'Tự động xoay vòng' : 'Play tour'}
                  pauseLabel={lang === 'vn' ? 'Tạm dừng xoay' : 'Pause tour'}
                  replayLabel={lang === 'vn' ? 'Xoay lại từ đầu' : 'Replay tour'}
                  emptySlotLabel={t.slotLabel}
                  className="rounded-2xl border border-[#24483a]/30 shadow-beautiful-lg"
                  style={
                    {
                      '--lgcircle-dc-field': '#0a1f19',
                      '--lgcircle-dc-floor': '#1e4b3a',
                      '--lgcircle-dc-ink': '#f2f9f7',
                      '--lgcircle-dc-muted': '#b5d0c5',
                      '--lgcircle-dc-focus': '#9bf0bc',
                      '--lgcircle-dc-stage-height': 'clamp(280px, 40vw, 450px)'
                    } as CSSProperties
                  }
                  onActiveChange={(idx) => setActiveIndex(idx)}
                  onCardClick={(_idx, item) => {
                    const target = places.find((p) => p.id === item.id);
                    if (!target) return;
                    if (target.isPlaceholder) {
                      onFillSlot(target);
                    } else {
                      onSelectPlace(target.id, false);
                      onOpenPlaceDetail(target);
                    }
                  }}
                  renderCardFooter={(item, _idx, isActive) => {
                    if (!item.badge || item.isPlaceholder) return null;
                    return (
                      <span
                        className={`pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide text-white transition-opacity ${
                          isActive ? 'opacity-100' : 'opacity-75'
                        } cc-holo-badge`}
                      >
                        {item.badge}
                      </span>
                    );
                  }}
                  renderCaptionActions={(item) => {
                    const spot = places.find((p) => p.id === item?.id);
                    if (!spot) return null;

                    if (spot.isPlaceholder) {
                      return (
                        <button
                          type="button"
                          data-testid={`fill-placeholder-btn-${spot.id}`}
                          onClick={() => onFillSlot(spot)}
                          className="btn-tactile min-h-[34px] px-3 py-1.5 rounded-xl bg-[#007a4b] hover:bg-[#00aa6c] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.addPlaceAndFood}</span>
                        </button>
                      );
                    }

                    const googleMapsUrl = buildGoogleMapsPlaceUrl(spot);
                    const isManageable = Boolean(manageablePlaceIds?.has(spot.id) && (onEditPlace || onDeletePlace));

                    return (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPlace(spot.id, false);
                            onOpenPlaceDetail(spot);
                          }}
                          className="btn-tactile min-h-[34px] px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer backdrop-blur-sm"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#9bf0bc]" aria-hidden="true" />
                          <span>{t.detailsAndMacros}</span>
                        </button>

                        <a
                          href={googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`card-ggmap-link-${spot.id}`}
                          className="min-h-[34px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#d8ebe3] border border-white/15 font-semibold text-xs inline-flex items-center gap-1 transition-colors"
                        >
                          <span>{t.mapLink}</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>

                        <button
                          type="button"
                          data-testid={`popout-info-btn-${spot.id}`}
                          onClick={() => onWriteReview(spot.id)}
                          className="min-h-[34px] px-3 py-1.5 rounded-xl bg-[#007a4b]/85 hover:bg-[#00aa6c] text-white border border-[#9bf0bc]/25 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.reviewBtn}</span>
                        </button>

                        {isManageable && (
                          confirmDeleteId === spot.id && onDeletePlace ? (
                            <div className="inline-flex items-center gap-1 bg-black/50 p-1 rounded-xl border border-white/20">
                              <button
                                type="button"
                                data-testid={`confirm-delete-place-btn-${spot.id}`}
                                disabled={deletingId === spot.id}
                                onClick={() => void handleConfirmDeleteCard(spot.id)}
                                className="min-h-[28px] px-2.5 py-1 rounded-lg bg-[#ba1a1a] hover:bg-[#93000a] text-white font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                                <span>{t.confirmDeleteSpot}</span>
                              </button>
                              <button
                                type="button"
                                data-testid={`cancel-delete-place-btn-${spot.id}`}
                                disabled={deletingId === spot.id}
                                aria-label={t.cancelDeleteSpot}
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[28px] w-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {onEditPlace && (
                                <button
                                  type="button"
                                  data-testid={`edit-place-btn-${spot.id}`}
                                  aria-label={`${t.editAria} ${spot.name}`}
                                  title={t.editAria}
                                  onClick={() => onEditPlace(spot)}
                                  className="min-h-[34px] w-[34px] rounded-xl bg-white/12 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                              {onDeletePlace && (
                                <button
                                  type="button"
                                  data-testid={`delete-place-btn-${spot.id}`}
                                  aria-label={`${t.deleteSpot} ${spot.name}`}
                                  title={t.deleteSpot}
                                  onClick={() => setConfirmDeleteId(spot.id)}
                                  className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#ba1a1a]/85 hover:bg-[#93000a] text-white border border-white/15 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                  <span>{t.deleteSpot}</span>
                                </button>
                              )}
                            </div>
                          )
                        )}
                      </>
                    );
                  }}
                />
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
                                  {manageablePlaceIds?.has(place.id) && onDeletePlace && (
                                    confirmDeleteId === place.id ? (
                                      <div
                                        className="flex items-center gap-1"
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <button
                                          type="button"
                                          data-testid={`confirm-delete-place-btn-${place.id}`}
                                          disabled={deletingId === place.id}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            void handleConfirmDeleteCard(place.id);
                                          }}
                                          className="px-2 py-1 rounded-md bg-[#ba1a1a] text-white font-bold text-[11px] cursor-pointer"
                                        >
                                          {t.confirmDeleteSpot}
                                        </button>
                                        <button
                                          type="button"
                                          data-testid={`cancel-delete-place-btn-${place.id}`}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setConfirmDeleteId(null);
                                          }}
                                          className="px-2 py-1 rounded-md bg-[#eaf0ec] text-[#141a17] font-bold text-[11px] cursor-pointer"
                                        >
                                          {t.cancelDeleteSpot}
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        data-testid={`delete-place-btn-${place.id}`}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setConfirmDeleteId(place.id);
                                        }}
                                        className="font-bold text-[#ba1a1a] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Trash2 aria-hidden="true" className="w-3.5 h-3.5" />
                                        <span>{t.deleteSpot}</span>
                                      </button>
                                    )
                                  )}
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
