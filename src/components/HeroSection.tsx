import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDown, ArrowRight, ArrowUpRight, MapPinPlus, Search, Star, X } from 'lucide-react';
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

  const spotCountLabel = activeSpotCount || 45;
  const minimalSubtitle =
    lang === 'vn'
      ? `${spotCountLabel} quán bản địa quanh Hồ Hoàn Kiếm và Nhà Thờ Lớn — giá thực tế, macro món ăn và đánh giá trung thực từ cộng đồng.`
      : `${spotCountLabel} local spots around Hoàn Kiếm Lake and St. Joseph’s Cathedral — real prices, dish macros, and honest community reviews.`;

  return (
    <section
      data-testid="hero-section"
      className="relative w-full min-h-[380px] sm:min-h-[460px] flex items-center pt-24 pb-10 sm:pt-32 sm:pb-16 px-4 md:px-6 bg-[#0e141f]"
    >
      {/* Calm atmospheric backdrop with blue-slate gradient scrim */}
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
              'linear-gradient(105deg, rgba(14, 20, 31, 0.86) 0%, rgba(14, 20, 31, 0.72) 55%, rgba(14, 20, 31, 0.56) 100%)'
          }}
        />
      </div>

      {/* Left-Aligned Editorial Stack (Rules 1, 3, 6, 15, 18, 20) */}
      <div className="relative z-20 max-w-6xl w-full mx-auto">
        <div className="max-w-2xl flex flex-col items-start text-left">
          <p className="text-xs font-normal tracking-[0.06em] text-[#c7d4e6] mb-3">
            {lang === 'vn' ? 'Hoàn Kiếm · Nhà Thờ Lớn' : 'Hoàn Kiếm · Cathedral Quarter'}
          </p>

          <h1 className="font-extrabold text-3xl sm:text-5xl md:text-[54px] text-[#f0f4fa] tracking-[-0.025em] leading-[1.08]">
            {t.title}
          </h1>

          <p className="mt-4 text-[15px] sm:text-base font-normal text-[#d4dfed] max-w-[54ch] leading-relaxed">
            {minimalSubtitle}
          </p>

          {/* Oversized Primary Landing CTA + Subordinate Secondary Button (Rules 2, 13, 14, 20) */}
          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              data-testid="hero-explore-cta-btn"
              onClick={() =>
                document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="btn-tactile rl-btn-hero min-h-[60px] sm:min-h-[66px] px-9 sm:px-12 rounded-full bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-bold shadow-layered-lg inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <span>
                {lang === 'vn'
                  ? `Khám phá ${spotCountLabel} quán`
                  : `Explore ${spotCountLabel} spots`}
              </span>
              <ArrowDown aria-hidden="true" className="w-5 h-5 shrink-0" />
            </button>

            {onOpenAddPlace && (
              <button
                type="button"
                data-testid="hero-add-spot-btn"
                onClick={onOpenAddPlace}
                className="btn-tactile rl-btn-lg rounded-full bg-[#1a2332]/75 hover:bg-[#233045]/90 text-[#e8eef7] border border-[#c7d4e6]/30 backdrop-blur-sm font-medium inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
              >
                <MapPinPlus aria-hidden="true" className="w-4 h-4 shrink-0" />
                <span>{lang === 'vn' ? 'Thêm quán' : 'Add a spot'}</span>
              </button>
            )}
          </div>

          {/* Search Form with Visible Label Above Field (Rules 7, 11, 13, 14, 19) */}
          <form
            ref={searchWrapperRef}
            onSubmit={handleSubmit}
            data-testid="hero-search-bar"
            className="relative w-full max-w-xl mt-7 flex flex-col gap-2"
          >
            <label
              htmlFor="hero-search-input"
              className="text-xs sm:text-[13px] font-medium text-[#dbe4f0]"
            >
              {lang === 'vn'
                ? 'Tìm món ăn, quán hoặc tên phố'
                : 'Search dishes, stalls, or streets'}
            </label>

            <div
              className={`flex items-center gap-2 rounded-full bg-[var(--bg-surface)] p-1.5 pl-4 shadow-layered-lg border transition-colors ${
                isFocused
                  ? 'border-[var(--brand-accent)] ring-2 ring-[var(--brand-accent)]/25'
                  : 'border-[var(--border-subtle)]'
              }`}
            >
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-[var(--ink-muted)] shrink-0"
              />

              <input
                ref={inputRef}
                id="hero-search-input"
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
                    ? 'Ví dụ: Phở bò, Bún chả…'
                    : 'e.g. Phở bò, egg coffee…'
                }
                aria-expanded={isFocused}
                data-testid="hero-search-input"
                className="flex-1 min-w-0 h-10 bg-transparent text-base sm:text-sm font-normal text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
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
                    className="w-8 h-8 rounded-full text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </motion.button>
                )}
              </AnimatePresence>

              <button
                type="submit"
                className="rl-btn-md rounded-full bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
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
                  className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 rounded-2xl bg-[var(--bg-surface)] text-[var(--ink-body)] border border-[var(--border-subtle)] shadow-layered-lg p-2.5 text-left"
                >
                  <div className="flex items-center justify-between px-2.5 pb-2 border-b border-[var(--border-subtle)]">
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      {searchQuery.trim() ? t.suggestionsLabel : t.popularSearchesLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsFocused(false)}
                      aria-label="Close suggestions"
                      className="rl-btn-sm rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] font-medium cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <div className="mt-1.5 flex flex-col">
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
                          className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-subtle)] text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                            <div className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                              {spot.name}
                            </div>
                            <div className="text-xs font-normal text-[var(--ink-muted)] truncate">
                              {extractCleanFoodName(spot.featuredDish)} · {spot.zone}
                            </div>
                          </div>
                          <div className="flex items-baseline gap-1.5 shrink-0">
                            <span className="inline-flex items-baseline gap-1 text-xs font-semibold text-[var(--brand-accent)] tabular-nums">
                              <Star aria-hidden="true" className="w-3 h-3 fill-[var(--brand-accent)] text-[var(--brand-accent)] self-center" />
                              {spot.rating.toFixed(1)}
                            </span>
                            <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-[var(--ink-muted)] self-center" />
                          </div>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-4 text-left flex flex-col items-start gap-3">
                        <p className="text-sm font-normal text-[var(--ink-body)]">
                          {t.noSearchMatches}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onClearSearch();
                              inputRef.current?.focus();
                            }}
                            className="rl-btn-sm rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-[var(--ink-primary)] font-medium cursor-pointer"
                          >
                            {lang === 'vn' ? 'Xóa tìm kiếm' : 'Clear search'}
                          </button>
                          {onOpenAddPlace && (
                            <button
                              type="button"
                              onClick={() => {
                                setIsFocused(false);
                                onOpenAddPlace();
                              }}
                              className="rl-btn-sm rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer"
                            >
                              {lang === 'vn' ? 'Thêm quán' : 'Add a spot'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          {/* Quiet Quick-Dish Pills (single-row swipe on mobile) */}
          <div className="mt-4 w-full flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-0.5">
            {QUICK_PROMPTS.map((item, idx) => (
              <button
                key={item.query}
                type="button"
                data-testid={idx === 0 ? 'hero-animated-prompt' : undefined}
                onClick={() => handleApplyQuickPrompt(item.query)}
                className="rl-btn-sm shrink-0 whitespace-nowrap rounded-full bg-[#1a2332]/70 hover:bg-[#243248]/85 border border-[#c7d4e6]/25 text-[#e6edf7] font-normal backdrop-blur-xs transition-colors cursor-pointer"
              >
                {lang === 'vn' ? item.labelVn : item.labelEn}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
