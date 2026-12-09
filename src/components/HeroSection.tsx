import { useEffect, useRef, useState } from 'react';
import { Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { computeParallaxOffset } from '../utils/motion';
import { WebGLFluidBackground } from './WebGLFluidBackground';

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
  onClearSearch
}: HeroSectionProps) {
  const t = getTranslations(lang).hero;
  const parallaxBgRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(() => searchQuery.length > 0);

  const showSearch = isSearchOpen || searchQuery.length > 0;

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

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

  const handleScrollToGrid = (e: React.MouseEvent | React.FormEvent) => {
    e.preventDefault();
    document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleToggleSearch = () => {
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
      focusTimerRef.current = null;
    }

    if (showSearch) {
      if (searchQuery) {
        onClearSearch();
      }
      setIsSearchOpen(false);
      inputRef.current?.blur();
    } else {
      setIsSearchOpen(true);
      focusTimerRef.current = window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
        focusTimerRef.current = null;
      }, 120);
    }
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

  const headerT = getTranslations(lang).header;

  return (
    <section className="relative w-full bg-gradient-to-b from-[#faf2ee] via-[#fff8f5] to-[#fff8f5] overflow-hidden py-8 md:py-12">
      {/* Interactive WebGL Fluid Background (tkabalin/WebGL-Fluid-Background adapted to ivory/botanical palette) */}
      <WebGLFluidBackground className="absolute inset-0 w-full h-full z-0" />

      {/* Subtle Real-Time Parallax Ambient Depth */}
      <div
        ref={parallaxBgRef}
        data-testid="hero-parallax-layer"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-12 h-72 flex justify-center will-change-transform z-0"
      >
        <div className="w-[680px] h-full rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,170,108,0.09)_0%,rgba(250,242,238,0)_70%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
        {/* Clean Unboxed Regional Marker (moved out of Top Bar) */}
        <p className="hero-stagger-1 text-xs font-bold tracking-wide text-[#006d43] mb-2">
          {headerT.edition}
        </p>

        {/* Hero Title with Botanical Keyword Highlight */}
        <h1 className="hero-stagger-1 font-extrabold text-3xl sm:text-4xl md:text-5xl text-[#1e1b19] tracking-tight max-w-3xl mb-3 leading-tight">
          {renderHighlightedTitle()}
        </h1>

        {/* Hero Subtitle */}
        <p className="hero-stagger-2 text-[#3d4a41] text-sm md:text-base max-w-xl mb-6">
          {t.subtitle}
        </p>

        {/* Bedimcode-Adapted Expandable Animated Search Bar */}
        <div className="hero-stagger-3 w-full flex flex-col items-center gap-4">
          <form
            onSubmit={handleScrollToGrid}
            data-testid="hero-search-bar"
            className={`bedim-search ${showSearch ? 'show-search' : ''}`}
          >
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                if (!isSearchOpen) setIsSearchOpen(true);
                onSearchChange(e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (searchQuery) onClearSearch();
                  setIsSearchOpen(false);
                  inputRef.current?.blur();
                }
              }}
              placeholder={t.searchPlaceholder}
              className="bedim-search__input"
              aria-label={t.searchAria}
              tabIndex={showSearch ? 0 : -1}
            />
            <button
              type="button"
              onClick={handleToggleSearch}
              data-testid="hero-search-toggle"
              aria-expanded={showSearch}
              aria-label={showSearch ? t.clearSearchAria : t.searchAria}
              className="bedim-search__button"
            >
              <span aria-hidden="true" className="material-symbols-outlined bedim-search__icon">
                search
              </span>
              <span aria-hidden="true" className="material-symbols-outlined bedim-search__close">
                close
              </span>
            </button>
          </form>

          <a
            href="#directory-grid"
            onClick={handleScrollToGrid}
            data-testid="hero-find-spot-cta"
            className="btn-tactile cta-primary-accent group/cta px-6 py-2.5 rounded-full bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm whitespace-nowrap"
          >
            <span>{t.findSpot}</span>
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] transition-transform duration-150 group-hover/cta:translate-y-0.5"
            >
              arrow_downward
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

