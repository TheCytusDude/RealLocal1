import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, MapPinPlus, Search, Star, X } from 'lucide-react';
import heroDuskBg from '../assets/images/hero_hoankiem_dusk.webp';
import { Language, Place } from '../types';
import { extractCleanFoodName } from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { LiveSyncSummary } from '../utils/views';

interface HeroSectionProps {
  lang: Language;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
  liveSummary?: LiveSyncSummary;
  places?: Place[];
  onSelectSpot?: (placeId: string) => void;
  onOpenAddPlace?: () => void;
}

const QUICK_PROMPTS: Array<{ query: string; labelEn: string; labelVn: string }> = [
  { query: 'Phở', labelEn: 'Phở', labelVn: 'Phở' },
  { query: 'Bún chả', labelEn: 'Bún chả', labelVn: 'Bún chả' },
  { query: 'Cà phê trứng', labelEn: 'Egg coffee', labelVn: 'Cà phê trứng' },
  { query: 'Bánh gối', labelEn: 'Bánh gối', labelVn: 'Bánh gối' },
  { query: 'Ốc', labelEn: 'Snails', labelVn: 'Ốc nóng' }
];

export function HeroSection({
  lang,
  searchQuery,
  onSearchChange,
  onClearSearch,
  places = [],
  onSelectSpot,
  onOpenAddPlace
}: HeroSectionProps) {
  const t = getTranslations(lang).hero;
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [isFocused, setIsFocused] = useState(false);
  const searchWrapperRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isFocused) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(e.target as Node)
      ) {
        setIsFocused(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isFocused]);

  const activeSpotCount = useMemo(
    () => places.filter((p) => !p.isPlaceholder).length,
    [places]
  );

  const liveMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeSpots = places.filter((p) => !p.isPlaceholder);
    if (!q) return activeSpots.slice(0, 5);
    return activeSpots
      .filter((p) => {
        const name = p.name.toLowerCase();
        const dish = (p.vietnameseDish || p.featuredDish || '').toLowerCase();
        const zone = p.zone.toLowerCase();
        const addr = p.address.toLowerCase();
        const cuisines = p.cuisines.join(' ').toLowerCase();
        return (
          name.includes(q) ||
          dish.includes(q) ||
          zone.includes(q) ||
          addr.includes(q) ||
          cuisines.includes(q)
        );
      })
      .slice(0, 5);
  }, [places, searchQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsFocused(false);
    document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleApplyQuickPrompt = (query: string) => {
    onSearchChange(query);
    setIsFocused(false);
    document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  const minimalSubtitle =
    lang === 'vn'
      ? `${activeSpotCount || 45} quán bản địa quanh Hồ Hoàn Kiếm & Nhà Thờ Lớn — giá, macro và đánh giá thực tế.`
      : `${activeSpotCount || 45} local spots around Hoàn Kiếm Lake & St. Joseph’s Cathedral — real prices, macros & reviews.`;

  return (
    <section
      data-testid="hero-section"
      className="relative w-full min-h-[320px] sm:min-h-[410px] flex items-center justify-center pt-20 pb-8 sm:pt-28 sm:pb-14 px-4 md:px-6 bg-[#141a17]"
    >
      {/* Calm atmospheric backdrop with simple gradient scrim */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <img
          src={heroDuskBg}
          alt={
            lang === 'vn'
              ? 'Phố ẩm thực Hoàn Kiếm lúc hoàng hôn'
              : 'Hoàn Kiếm Old Quarter at dusk'
          }
          data-testid="hero-backdrop-img"
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.01]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16, 24, 20, 0.56) 0%, rgba(16, 24, 20, 0.72) 100%)'
          }}
        />
      </div>

      {/* Minimal Centered Editorial Stack */}
      <div className="relative z-20 max-w-2xl w-full mx-auto flex flex-col items-center text-center">
        <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#d5e0d9] mb-3">
          {lang === 'vn' ? 'Hoàn Kiếm · Nhà Thờ Lớn' : 'Hoàn Kiếm · Cathedral Quarter'}
        </p>

        <h1 className="font-extrabold text-3xl sm:text-5xl text-[#f8faf9] tracking-[-0.025em] leading-[1.08] max-w-xl">
          {t.title}
        </h1>

        <p className="mt-3 text-sm sm:text-[15px] text-[#dce4df] max-w-lg leading-relaxed">
          {minimalSubtitle}
        </p>

        {/* Search Pill + Inline Add Spot Button */}
        <div className="relative w-full max-w-2xl mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <form
          ref={searchWrapperRef}
          onSubmit={handleSubmit}
          data-testid="hero-search-bar"
          className="relative flex-1 min-w-0"
        >
          <div
            className={`flex items-center gap-1.5 rounded-full bg-white p-1.5 pl-4 shadow-[0_12px_36px_-12px_rgba(0,0,0,0.45)] border transition-colors ${
              isFocused ? 'border-[#007a4b] ring-2 ring-[#007a4b]/25' : 'border-white/80'
            }`}
          >
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#525e55] shrink-0"
            />

            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setIsFocused(true)}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing) return;
                if (e.key === 'Escape') {
                  if (searchQuery) onClearSearch();
                  setIsFocused(false);
                }
              }}
              placeholder={
                lang === 'vn'
                  ? 'Tìm món ăn hoặc tên quán...'
                  : 'Search dishes or spots...'
              }
              aria-label={t.searchAria}
              aria-expanded={isFocused}
              data-testid="hero-search-input"
              className="flex-1 min-w-0 h-11 sm:h-10 bg-transparent text-base sm:text-sm text-[#141a17] placeholder:text-[#66736b] focus:outline-none"
            />

            <AnimatePresence>
              {searchQuery && (
                <motion.button
                  key="hero-search-clear-btn"
                  type="button"
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                  transition={{ duration: 0.14 }}
                  onClick={onClearSearch}
                  aria-label={t.clearSearchAria}
                  data-testid="hero-search-clear"
                  className="w-8 h-8 rounded-full text-[#525e55] hover:text-[#141a17] hover:bg-[#eff3f0] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </motion.button>
              )}
            </AnimatePresence>

            <button
              type="submit"
              className="h-10 px-4 sm:px-5 rounded-full bg-[#006d43] hover:bg-[#005736] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
            >
              <span>{t.findSpot}</span>
              <ArrowRight aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Clean Live Suggestions Dropdown */}
          <AnimatePresence>
            {isFocused && (
              <motion.div
                key="hero-search-suggestions"
                data-testid="hero-search-suggestions"
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
                className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 rounded-2xl bg-white text-[#141a17] border border-[#dde5e0] shadow-xl p-2 text-left"
              >
                <div className="flex items-center justify-between px-2.5 pb-1.5 border-b border-[#edf1ee]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#525e55]">
                    {searchQuery.trim() ? t.suggestionsLabel : t.popularSearchesLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsFocused(false)}
                    className="text-[11px] font-semibold text-[#525e55] hover:text-[#141a17] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    ESC
                  </button>
                </div>

                <div className="mt-1 flex flex-col">
                  {liveMatches.length > 0 ? (
                    liveMatches.map((spot) => (
                      <button
                        key={spot.id}
                        type="button"
                        data-testid={`hero-suggestion-${spot.id}`}
                        onClick={() => {
                          setIsFocused(false);
                          if (onSelectSpot) {
                            onSelectSpot(spot.id);
                          } else {
                            handleApplyQuickPrompt(spot.name);
                          }
                        }}
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#f2f5f3] text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[#141a17] truncate">
                            {spot.name}
                          </div>
                          <div className="text-xs text-[#525e55] truncate">
                            {extractCleanFoodName(spot.featuredDish)} · {spot.zone}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#006d43] tabular-nums">
                            <Star aria-hidden="true" className="w-3 h-3 fill-[#006d43] text-[#006d43]" />
                            {spot.rating.toFixed(1)}
                          </span>
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-[#525e55]" />
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="px-2.5 py-3 text-xs text-[#525e55] text-center">
                      {t.noSearchMatches}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {onOpenAddPlace && (
          <button
            type="button"
            data-testid="hero-add-spot-btn"
            onClick={onOpenAddPlace}
            className="h-[52px] sm:h-[54px] px-4 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/30 backdrop-blur-sm text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
          >
            <MapPinPlus aria-hidden="true" className="w-4 h-4 shrink-0" />
            <span>{lang === 'vn' ? 'Thêm quán' : 'Add Spot'}</span>
          </button>
        )}
        </div>

        {/* Quiet Quick-Dish Pills (single-row swipe on mobile) */}
        <div className="mt-4 w-full flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap sm:justify-center pb-0.5">
          {QUICK_PROMPTS.map((item, idx) => (
            <button
              key={item.query}
              type="button"
              data-testid={idx === 0 ? 'hero-animated-prompt' : undefined}
              onClick={() => handleApplyQuickPrompt(item.query)}
              className="shrink-0 whitespace-nowrap px-3 py-1.5 sm:py-1 rounded-full bg-white/12 hover:bg-white/22 border border-white/20 text-[#f8faf9] text-xs font-medium backdrop-blur-xs transition-colors cursor-pointer"
            >
              {lang === 'vn' ? item.labelVn : item.labelEn}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
