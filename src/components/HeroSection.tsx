import { useEffect, useRef } from 'react';
import { Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { computeParallaxOffset } from '../utils/motion';

interface HeroSectionProps {
  lang: Language;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
  stallCount: number;
  openSlotCount?: number;
}

export function HeroSection({
  lang,
  searchQuery,
  onSearchChange,
  onClearSearch,
  stallCount,
  openSlotCount = 0
}: HeroSectionProps) {
  const t = getTranslations(lang).hero;
  const parallaxBgRef = useRef<HTMLDivElement | null>(null);

  // Real-time 1:1 scroll parallax on ambient hero backdrop (compositor transform only)
  useEffect(() => {
    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      if (!parallaxBgRef.current) return;
      const offset = computeParallaxOffset(window.scrollY, 0.14, 42);
      parallaxBgRef.current.style.transform = `translate3d(0, ${offset}px, 0)`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleScrollToGrid = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Highlight the focal geographic keyword while preserving exact wording
  const renderHighlightedTitle = () => {
    const keyword = lang === 'vn' ? 'Ẩm Thực Hoàn Kiếm' : 'Hoàn Kiếm';
    const idx = t.title.indexOf(keyword);
    if (idx === -1) return t.title;
    const before = t.title.slice(0, idx);
    const match = t.title.slice(idx, idx + keyword.length);
    const after = t.title.slice(idx + keyword.length);

    return (
      <>
        {before}
        <span className="relative inline-block text-[#006d43]">
          <span className="relative z-10">{match}</span>
          <svg
            aria-hidden="true"
            data-testid="hero-accent-underline"
            viewBox="0 0 260 14"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -bottom-1 left-0 w-full h-[10px] sm:h-[12px]"
          >
            <path
              key={lang}
              d="M3 10.5C68 3.5 186 2.5 257 8.5"
              fill="none"
              stroke="#00aa6c"
              strokeWidth="4.5"
              strokeLinecap="round"
              className="hero-accent-path"
            />
          </svg>
        </span>
        {after}
      </>
    );
  };

  return (
    <section className="relative w-full bg-gradient-to-b from-[#faf2ee] via-[#fff8f5] to-[#fff8f5] overflow-hidden py-8 md:py-12">
      {/* Subtle Real-Time Parallax Ambient Depth */}
      <div
        ref={parallaxBgRef}
        data-testid="hero-parallax-layer"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-12 h-72 flex justify-center will-change-transform"
      >
        <div className="w-[680px] h-full rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,170,108,0.09)_0%,rgba(250,242,238,0)_70%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
        {/* Hero Title with Botanical Keyword Highlight */}
        <h1 className="hero-stagger-1 font-extrabold text-3xl sm:text-4xl md:text-5xl text-[#1e1b19] tracking-tight max-w-3xl mb-3 leading-tight">
          {renderHighlightedTitle()}
        </h1>

        {/* Hero Subtitle */}
        <p className="hero-stagger-2 text-[#3d4a41] text-sm md:text-base max-w-xl mb-6">
          {t.subtitle}
        </p>

        {/* Live Search Box with Focus Elevation & Primary CTA */}
        <div className="hero-stagger-3 w-full max-w-2xl bg-white rounded-2xl shadow-md border border-[#e9e1dd] focus-within:border-[#00aa6c] focus-within:shadow-[0_14px_30px_-14px_rgba(0,109,67,0.28)] focus-within:-translate-y-0.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] p-2 flex flex-col sm:flex-row items-center gap-2">
          <div className="flex items-center gap-3 w-full px-3 py-2 flex-1">
            <span className="material-symbols-outlined text-[#6d7a70] transition-colors">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full bg-transparent text-sm md:text-base text-[#1e1b19] placeholder:text-[#6d7a70] focus:outline-none"
              aria-label={t.searchAria}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                className="btn-tactile text-[#6d7a70] hover:text-[#1e1b19] p-1 cursor-pointer"
                aria-label={t.clearSearchAria}
              >
                <span className="material-symbols-outlined text-[20px]">cancel</span>
              </button>
            )}
          </div>
          <a
            href="#directory-grid"
            onClick={handleScrollToGrid}
            data-testid="hero-find-spot-cta"
            className="btn-tactile cta-primary-accent group/cta w-full sm:w-auto px-6 py-3 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-sm"
          >
            <span>{t.findSpot}</span>
            <span className="material-symbols-outlined text-[18px] transition-transform duration-200 group-hover/cta:translate-y-0.5">
              arrow_downward
            </span>
          </a>
        </div>

        {/* Quick Metrics Ribbon */}
        <div className="hero-stagger-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 mt-6 text-[#3d4a41] text-xs sm:text-sm font-semibold tabular-nums">
          <span>
            {stallCount} {t.placesLabel}
            {openSlotCount > 0 ? ` · ${openSlotCount} ${t.openSlotsLabel}` : ''}
          </span>
          <span className="text-[#bccabe]">•</span>
          <span>{t.zonesLabel}</span>
          <span className="text-[#bccabe]">•</span>
          <span>{t.liveReviewsLabel}</span>
        </div>
      </div>
    </section>
  );
}

