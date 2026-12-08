import { Search, X } from 'lucide-react';
import { Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { formatViewCount, LiveSyncSummary } from '../utils/views';

interface HeroSectionProps {
  lang: Language;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
  liveSummary: LiveSyncSummary;
}

export function HeroSection({
  lang,
  searchQuery,
  onSearchChange,
  onClearSearch,
  liveSummary
}: HeroSectionProps) {
  const t = getTranslations(lang).hero;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="w-full bg-[#fff8f5] border-b border-[#e9e1dd] py-6 md:py-8">
      <div className="max-w-4xl mx-auto px-4 md:px-6 flex flex-col items-center text-center gap-3">
        <h1 className="font-extrabold text-2xl sm:text-3xl md:text-4xl text-[#1e1b19] tracking-tight leading-tight">
          {t.title}
        </h1>

        <p className="text-[#525e55] text-xs sm:text-sm max-w-xl">
          {t.subtitle}
        </p>

        {/* Clean, Always-Ready Search Input */}
        <form
          onSubmit={handleSubmit}
          data-testid="hero-search-bar"
          className="w-full max-w-md relative mt-1"
        >
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#006d43] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && searchQuery) {
                onClearSearch();
              }
            }}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchAria}
            data-testid="hero-search-input"
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-[#e9e1dd] text-sm text-[#1e1b19] placeholder:text-[#768279] focus:outline-none focus:border-[#007a4b] shadow-2xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={onClearSearch}
              aria-label={t.clearSearchAria}
              data-testid="hero-search-clear"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#525e55] hover:bg-[#f4ece8] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </form>

        {/* Compact 5-Stream Real-Time Data Strip */}
        <div
          data-testid="live-sync-summary"
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-[#525e55] pt-1 tabular-nums"
        >
          <span className="inline-flex items-center gap-1.5 text-[#006d43] font-bold">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#00aa6c] animate-pulse" />
            <span>{liveSummary.placesCount} {t.placesLabel}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {liveSummary.pricedPlacesCount}{' '}
            {lang === 'vn' ? 'Giá trực tiếp' : 'Live Prices'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {liveSummary.commentsCount}{' '}
            {lang === 'vn' ? 'Bình luận' : 'Comments'}
          </span>
          <span aria-hidden="true">·</span>
          <span data-testid="hero-total-views">
            {formatViewCount(liveSummary.totalViews)}{' '}
            {lang === 'vn' ? 'Lượt xem' : 'Views'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {liveSummary.macroPlacesCount}{' '}
            {lang === 'vn' ? 'Macro món ăn' : 'Food Macros'}
          </span>
        </div>
      </div>
    </section>
  );
}
