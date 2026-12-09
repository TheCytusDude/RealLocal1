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

const HERO_HANOI_IMAGES = [
  {
    src: '/assets/aistudio/_nh_8e18f9a0.png',
    alt: 'Cầu Thê Húc & Đền Ngọc Sơn, Hoàn Kiếm, Hà Nội',
    altEn: 'The Huc Red Bridge and Ngoc Son Temple, Hoan Kiem Lake, Hanoi'
  },
  {
    src: '/assets/aistudio/_nh_f7fa409e.png',
    alt: 'Hà Nội Phố Cổ, Nhà Thờ Lớn & Tháp Rùa Hoàn Kiếm',
    altEn: 'Hanoi Old Quarter, St. Joseph Cathedral, and Turtle Tower collage'
  },
  {
    src: '/assets/aistudio/_nh_0582dd8a.png',
    alt: 'Quán cà phê 84 Phố Hàng Quạt, Hoàn Kiếm, Hà Nội',
    altEn: 'Heritage Cafe 84 on Hang Quat Street, Hoan Kiem, Hanoi'
  }
];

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
    <section className="w-full bg-[#fff8f5] border-b border-[#e9e1dd] py-6 md:py-9">
      <div className="max-w-7xl mx-auto px-4 md:px-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Editorial Controls */}
        <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left gap-3.5">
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
            className="flex flex-wrap items-center justify-center lg:justify-start gap-x-3 gap-y-1 text-xs font-semibold text-[#525e55] pt-1 tabular-nums"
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

        {/* Right Editorial Hanoi Gallery (3 User-Supplied Portrait Photos) */}
        <div
          data-testid="hero-hanoi-gallery"
          className="lg:col-span-6 grid grid-cols-3 gap-2.5 sm:gap-3"
        >
          {HERO_HANOI_IMAGES.map((photo, idx) => (
            <div
              key={photo.src}
              className="aspect-[3/4] rounded-2xl overflow-hidden border border-[#e9e1dd] bg-[#f4ece8] shadow-xs"
            >
              <img
                src={photo.src}
                alt={lang === 'vn' ? photo.alt : photo.altEn}
                data-testid={`hero-gallery-img-${idx}`}
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 ease-out hover:scale-[1.03]"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
