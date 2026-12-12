import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, MapPin, Search, Star, X } from 'lucide-react';
import heroDuskBg from '../assets/images/hero_hoankiem_dusk_1796900377233.jpg';
import { Language, Place } from '../types';
import { extractCleanFoodName } from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { computeHeroScrollTransform, splitWordsForReveal } from '../utils/motion';
import { formatViewCount, LiveSyncSummary } from '../utils/views';

interface HeroSectionProps {
  lang: Language;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
  liveSummary: LiveSyncSummary;
  places?: Place[];
  onSelectSpot?: (placeId: string) => void;
}

const ANIMATED_SEARCH_PROMPTS: Array<{ query: string; en: string; vn: string }> = [
  { query: 'Phở', en: 'Phở Bát Đàn · 49 Bát Đàn', vn: 'Phở Gia Truyền Bát Đàn · 49 Bát Đàn' },
  { query: 'Cà phê trứng', en: 'Cà phê trứng Giảng · 39 Nguyễn Hữu Huân', vn: 'Cà phê trứng Giảng · Nguyễn Hữu Huân' },
  { query: 'Bún chả', en: 'Bún chả Đắc Kim · Hàng Mành', vn: 'Bún chả than hoa Hàng Mành' },
  { query: 'Bánh mì', en: 'Bánh mì 25 · 25 Hàng Cá', vn: 'Bánh mì 25 · Phố Hàng Cá' },
  { query: 'Đồ chay', en: 'Tiệm Chay Lá · Vegetarian Cuisine', vn: 'Tiệm Chay Lá · Đồ chay phố cổ' },
  { query: 'Halal', en: 'Halal Food Station & Kachi Kitchen', vn: 'Đồ ăn Halal (Hàng Cót & Hàng Đậu)' },
  { query: 'Ốc', en: 'Ốc Nóng Hà Trang · Đinh Liệt', vn: 'Ốc Nóng Hà Trang · Đinh Liệt' },
  { query: 'Bánh gối', en: 'Bánh gối Lý Quốc Sư · Nhà Thờ', vn: 'Bánh gối Lý Quốc Sư · Nhà Thờ' }
];

function useTypewriter(phrases: string[], active: boolean, reducedMotion: boolean): string {
  const [text, setText] = useState('');
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [phase, setPhase] = useState<'typing' | 'pausing' | 'erasing'>('typing');

  useEffect(() => {
    setText('');
    setPhraseIdx(0);
    setPhase('typing');
  }, [phrases]);

  useEffect(() => {
    if (!active || phrases.length === 0) return;
    if (reducedMotion) {
      setText(phrases[0] || '');
      return;
    }

    const current = phrases[phraseIdx % phrases.length] || '';
    let timeoutId = 0;

    if (phase === 'typing') {
      if (text.length < current.length) {
        timeoutId = window.setTimeout(() => {
          setText(current.slice(0, text.length + 1));
        }, 46);
      } else {
        timeoutId = window.setTimeout(() => setPhase('pausing'), 1700);
      }
    } else if (phase === 'pausing') {
      timeoutId = window.setTimeout(() => setPhase('erasing'), 400);
    } else {
      if (text.length > 0) {
        timeoutId = window.setTimeout(() => {
          setText(current.slice(0, text.length - 1));
        }, 22);
      } else {
        setPhraseIdx((prev) => (prev + 1) % phrases.length);
        setPhase('typing');
      }
    }

    return () => window.clearTimeout(timeoutId);
  }, [active, phrases, phraseIdx, phase, text, reducedMotion]);

  return text;
}

export function HeroSection({
  lang,
  searchQuery,
  onSearchChange,
  onClearSearch,
  liveSummary,
  places = [],
  onSelectSpot
}: HeroSectionProps) {
  const t = getTranslations(lang).hero;
  const shouldReduceMotion = Boolean(useReducedMotion());

  const [isFocused, setIsFocused] = useState(false);
  const [isTypingActive, setIsTypingActive] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const searchWrapperRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const pointerFrameRef = useRef<number>(0);

  const featuredPlaces = useMemo(
    () => places.filter((p) => !p.isPlaceholder && Boolean(p.imageUrl)).slice(0, 6),
    [places]
  );

  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    if (featuredPlaces.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % featuredPlaces.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [featuredPlaces.length]);

  const typewriterPhrases = useMemo(
    () => ANIMATED_SEARCH_PROMPTS.map((item) => (lang === 'vn' ? item.vn : item.en)),
    [lang]
  );

  const ghostText = useTypewriter(
    typewriterPhrases,
    searchQuery.length === 0,
    shouldReduceMotion
  );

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

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
      if (pointerFrameRef.current) window.cancelAnimationFrame(pointerFrameRef.current);
    };
  }, []);

  // Scroll-triggered bounded depth parallax on hero backdrop
  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (shouldReduceMotion) {
      node.style.setProperty('--sy', '0px');
      node.style.setProperty('--sscale', '1.03');
      return;
    }

    let rafId = 0;
    const syncParallax = () => {
      rafId = 0;
      const { translateY, scale } = computeHeroScrollTransform(window.scrollY, {
        factor: 0.12,
        maxTranslatePx: 44,
        baseScale: 1.03,
        maxScale: 1.075
      });
      node.style.setProperty('--sy', `${translateY}px`);
      node.style.setProperty('--sscale', String(scale));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(syncParallax);
      }
    };

    syncParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [shouldReduceMotion]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (shouldReduceMotion || e.pointerType === 'touch') return;
    const node = sectionRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;

    if (pointerFrameRef.current) {
      window.cancelAnimationFrame(pointerFrameRef.current);
    }
    pointerFrameRef.current = window.requestAnimationFrame(() => {
      node.style.setProperty('--px', nx.toFixed(3));
      node.style.setProperty('--py', ny.toFixed(3));
    });
  };

  const handlePointerLeave = () => {
    const node = sectionRef.current;
    if (!node) return;
    node.style.setProperty('--px', '0');
    node.style.setProperty('--py', '0');
  };

  const liveMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const activeSpots = places.filter((p) => !p.isPlaceholder);
    if (!q) {
      return activeSpots.slice(0, 5);
    }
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

  const handleSearchInput = (val: string) => {
    onSearchChange(val);
    setIsTypingActive(true);
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      setIsTypingActive(false);
    }, 1100);
  };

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

  const activeHeroPlace =
    featuredPlaces.length > 0 ? featuredPlaces[activeSlide % featuredPlaces.length] : undefined;

  const marqueeSpots = useMemo(() => {
    const active = places.filter((p) => !p.isPlaceholder && Boolean(p.name.trim()));
    return active.slice(0, 10);
  }, [places]);

  return (
    <section
      ref={sectionRef}
      data-testid="hero-section"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="hz-hero w-full min-h-[580px] sm:min-h-[640px] lg:min-h-[680px] flex flex-col justify-between pt-24 pb-0 sm:pt-28 border-b border-[#1e382c]/20"
    >
      {/* Clipped Atmospheric Backdrop Layer (never clips dropdown!) */}
      <div className="hz-bg" aria-hidden="true">
        <img
          src={heroDuskBg}
          alt={
            lang === 'vn'
              ? 'Phố ẩm thực Hoàn Kiếm lúc hoàng hôn'
              : 'Hoàn Kiếm Old Quarter lantern alley at dusk'
          }
          data-testid="hero-backdrop-img"
          decoding="async"
          referrerPolicy="no-referrer"
          className="hz-photo"
        />
        <div className="hz-rays" />
        <div className="hz-grid" data-typing={isTypingActive ? 'true' : 'false'} />
        <div className="hz-shade" />
      </div>

      {/* Centered Editorial Copy + Horizon Frosted Search Panel */}
      <div className="relative z-20 max-w-3xl w-full mx-auto my-auto px-4 md:px-6 pb-8 pt-2 flex flex-col items-center text-center gap-4">
        <p className="hz-eyebrow hero-stagger-1 text-[11px] sm:text-xs font-medium uppercase text-[#ffb257]">
          {t.zoneEyebrow}
        </p>

        <h1
          aria-label={t.title}
          className="font-extrabold text-3xl sm:text-5xl md:text-[56px] text-[#f6f1ea] tracking-tight leading-[1.06] max-w-2xl"
        >
          {shouldReduceMotion ? (
            t.title
          ) : (
            <span key={lang} aria-hidden="true">
              {splitWordsForReveal(t.title).map((word, wordIdx, words) => (
                <span key={`${lang}-${wordIdx}`} className="word-reveal-mask">
                  <span
                    className="word-reveal-word"
                    style={{ '--word-index': wordIdx } as React.CSSProperties}
                  >
                    {word}
                  </span>
                  {wordIdx < words.length - 1 ? '\u00A0' : ''}
                </span>
              ))}
            </span>
          )}
        </h1>

        <p className="hero-stagger-3 text-[#d8cfc4] text-sm sm:text-base max-w-xl leading-relaxed">
          {t.subtitle}
        </p>

        {/* Horizon Animated Search Bar */}
        <form
          ref={searchWrapperRef}
          onSubmit={handleSubmit}
          data-testid="hero-search-bar"
          className="hero-stagger-4 relative w-full max-w-2xl mt-2"
        >
          <div
            data-focused={isFocused ? 'true' : 'false'}
            className="hz-panel shadow-beautiful-lg p-2 sm:p-2.5"
          >
            {/* 4 Corner Brackets */}
            <span aria-hidden="true" className="hz-c hz-c1" />
            <span aria-hidden="true" className="hz-c hz-c2" />
            <span aria-hidden="true" className="hz-c hz-c3" />
            <span aria-hidden="true" className="hz-c hz-c4" />

            {/* Input Row */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 min-w-0 flex items-center">
                <Search
                  aria-hidden="true"
                  className={`w-4 h-4 sm:w-[18px] sm:h-[18px] absolute left-3 z-20 pointer-events-none transition-colors duration-200 ${
                    isFocused ? 'text-[#ffb257]' : 'text-[#c2b9ae]'
                  }`}
                />

                {/* Smooth Typewriter Ghost Placeholder (when empty) */}
                {searchQuery.length === 0 && (
                  <div
                    aria-hidden="true"
                    onClick={() => inputRef.current?.focus()}
                    className="hz-ghost absolute inset-y-0 left-9 sm:left-10 right-8 flex items-center text-left text-sm sm:text-base text-[#c2b9ae]/80 pointer-events-none select-none overflow-hidden whitespace-nowrap"
                  >
                    <span className="truncate">{ghostText || t.searchPlaceholder}</span>
                    {!shouldReduceMotion && <span className="hz-cursor shrink-0" />}
                  </div>
                )}

                <input
                  ref={inputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setIsFocused(true)}
                  onChange={(e) => handleSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      if (searchQuery) {
                        onClearSearch();
                      }
                      setIsFocused(false);
                    }
                  }}
                  placeholder=""
                  aria-label={t.searchAria}
                  aria-expanded={isFocused}
                  data-testid="hero-search-input"
                  className="relative z-10 w-full min-w-0 h-11 sm:h-12 pl-9 sm:pl-10 pr-9 bg-transparent text-sm sm:text-base text-[#f6f1ea] focus:outline-none focus-visible:outline-none"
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
                      className="absolute right-1 z-20 w-8 h-8 rounded-lg text-[#c2b9ae] hover:text-[#f6f1ea] hover:bg-white/10 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              <button
                type="submit"
                className="hz-go cc-plunger-btn cc-plunger-amber h-11 sm:h-12 px-4 sm:px-5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <span>{t.findSpot}</span>
                <ArrowRight aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            {/* Subtle Dish Shortcut Strip inside Panel */}
            <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="hz-eyebrow text-[10px] uppercase text-[#c2b9ae] mr-0.5">
                  {t.quickHintLabel}
                </span>
                {ANIMATED_SEARCH_PROMPTS.slice(0, 6).map((item, idx) => (
                  <button
                    key={item.query}
                    type="button"
                    data-testid={idx === 0 ? 'hero-animated-prompt' : undefined}
                    onClick={() => handleApplyQuickPrompt(item.query)}
                    className="px-2.5 py-1 rounded-md bg-white/8 hover:bg-[#ffb257]/20 border border-white/12 hover:border-[#ffb257]/55 text-[#f6f1ea] hover:text-[#ffb257] text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    {item.query}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Smooth Non-Clipped Live Suggestions Dropdown */}
          <AnimatePresence>
            {isFocused && (
              <motion.div
                key="hero-search-suggestions"
                data-testid="hero-search-suggestions"
                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 rounded-2xl bg-[#fffdf8] text-[#1e1b19] border border-[#e2dcd1] shadow-beautiful-lg p-2.5 text-left"
              >
                <div className="flex items-center justify-between px-2 pb-1.5 border-b border-[#efe9df]">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5a7165]">
                    {searchQuery.trim() ? t.suggestionsLabel : t.popularSearchesLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsFocused(false)}
                    aria-label={t.clearSearchAria}
                    className="text-[11px] font-bold text-[#5a7165] hover:text-[#1e1b19] px-1.5 py-0.5 rounded cursor-pointer"
                  >
                    ESC
                  </button>
                </div>

                <div className="mt-1 flex flex-col divide-y divide-[#efe9df]">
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
                        className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-xl hover:bg-[#f5f4ec] text-left transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs sm:text-sm font-bold text-[#1e382c] truncate">
                            {spot.name}
                          </div>
                          <div className="text-[11px] text-[#5a7165] truncate">
                            {extractCleanFoodName(spot.featuredDish)} · {spot.zone}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#24483a] tabular-nums">
                            <Star aria-hidden="true" className="w-3 h-3 fill-[#24483a] text-[#24483a]" />
                            {spot.rating.toFixed(1)}
                          </span>
                          <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 text-[#5a7165]" />
                        </div>
                      </button>
                    ))
                  ) : (
                    <div className="px-2.5 py-3 text-xs font-semibold text-[#5a7165] text-center">
                      {t.noSearchMatches}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Compact 5-Stream Real-Time Data Strip */}
        <div
          data-testid="live-sync-summary"
          className="flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1 text-xs font-semibold text-[#e6dfd6] pt-2 tabular-nums"
        >
          <span className="inline-flex items-center gap-1.5 text-[#9bf0bc] font-bold">
            <MapPin aria-hidden="true" className="w-3.5 h-3.5 text-[#ffb257]" />
            <span>
              {liveSummary.placesCount} {t.placesLabel}
            </span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-white/30">
            ·
          </span>
          <span>
            {liveSummary.pricedPlacesCount}{' '}
            {lang === 'vn' ? 'Giá trực tiếp' : 'Live Prices'}
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-white/30">
            ·
          </span>
          <span>
            {liveSummary.commentsCount} {lang === 'vn' ? 'Bình luận' : 'Comments'}
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-white/30">
            ·
          </span>
          <span data-testid="hero-total-views">
            {formatViewCount(liveSummary.totalViews)}{' '}
            {lang === 'vn' ? 'Lượt xem' : 'Views'}
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-white/30">
            ·
          </span>
          <span>
            {liveSummary.macroPlacesCount}{' '}
            {lang === 'vn' ? 'Macro món ăn' : 'Food Macros'}
          </span>
        </div>
      </div>

      {/* Pinned Editorial Street & Zone Marquee Ribbon (pauses on hover, disabled under reduced-motion) */}
      {marqueeSpots.length > 0 ? (
        <div
          data-testid="hero-culinary-marquee"
          className="relative z-10 w-full border-t border-white/10 bg-[#141110]/70 backdrop-blur-sm py-2.5"
        >
          <div className="marquee-viewport max-w-7xl mx-auto px-4">
            <div className={`marquee-track items-center gap-6 ${shouldReduceMotion ? 'flex-wrap justify-center !w-full !transform-none' : ''}`}>
              {marqueeSpots.map((spot) => (
                <button
                  key={`m1-${spot.id}`}
                  type="button"
                  onClick={() => onSelectSpot?.(spot.id)}
                  className="inline-flex items-center gap-2 text-xs text-[#e6dfd6] hover:text-[#ffb257] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="font-bold text-[#f6f1ea]">{spot.name}</span>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span className="text-[#c2b9ae]">{extractCleanFoodName(spot.featuredDish)}</span>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span className="text-[#9bf0bc] font-semibold">{spot.zone}</span>
                </button>
              ))}
              {!shouldReduceMotion &&
                marqueeSpots.map((spot) => (
                  <button
                    key={`m2-${spot.id}`}
                    type="button"
                    tabIndex={-1}
                    aria-hidden="true"
                    onClick={() => onSelectSpot?.(spot.id)}
                    className="inline-flex items-center gap-2 text-xs text-[#e6dfd6] hover:text-[#ffb257] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="font-bold text-[#f6f1ea]">{spot.name}</span>
                    <span className="text-white/30">·</span>
                    <span className="text-[#c2b9ae]">{extractCleanFoodName(spot.featuredDish)}</span>
                    <span className="text-white/30">·</span>
                    <span className="text-[#9bf0bc] font-semibold">{spot.zone}</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      ) : (
        activeHeroPlace && (
          <div className="hidden sm:flex relative z-10 justify-end pb-4 pr-6 items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectSpot?.(activeHeroPlace.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1b1816]/75 hover:bg-[#1b1816]/90 backdrop-blur-sm border border-white/15 text-[11px] font-semibold text-[#f6f1ea] transition-colors cursor-pointer"
            >
              <MapPin className="w-3 h-3 text-[#ffb257]" aria-hidden="true" />
              <span className="max-w-[200px] truncate">{activeHeroPlace.name}</span>
            </button>
          </div>
        )
      )}
    </section>
  );
}
