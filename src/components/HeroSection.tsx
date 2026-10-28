interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
  stallCount: number;
}

export function HeroSection({
  searchQuery,
  onSearchChange,
  onClearSearch,
  stallCount
}: HeroSectionProps) {
  const handleScrollToGrid = (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative w-full bg-gradient-to-b from-[#faf2ee] via-[#fff8f5] to-[#fff8f5] overflow-hidden py-10 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 flex flex-col items-center text-center">
        {/* Anti-paid placement badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#aaefc7] text-[#2c6e4f] font-bold text-xs tracking-wider uppercase mb-4 shadow-xs">
          <span className="material-symbols-outlined text-[16px]">verified</span>
          Bảo Chứng Ẩm Thực Phố Cổ • No Paid Placements
        </div>

        {/* Hero Title */}
        <h1 className="font-extrabold text-3xl sm:text-4xl md:text-5xl text-[#1e1b19] tracking-tight max-w-4xl mb-4 leading-tight">
          Authentic Hoàn Kiếm food, verified by Hanoi locals &amp; seasoned diners.
        </h1>

        {/* Hero Subtitle */}
        <p className="text-[#3d4a41] text-base md:text-lg max-w-2xl mb-8 leading-relaxed">
          Bypass tourist traps across the 36 guild streets. Direct ratings split by generational Hanoi neighborhood residents versus worldwide travelers.
        </p>

        {/* Live Search Box */}
        <div className="w-full max-w-3xl bg-white rounded-2xl shadow-md border border-[#e9e1dd] p-2 flex flex-col sm:flex-row items-center gap-2">
          <div className="flex items-center gap-3 w-full px-3 py-2 flex-1">
            <span className="material-symbols-outlined text-[#6d7a70]">search</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search dish (e.g., Phở, Bún chả), spot name, or street (Hàng Mành, Bát Đàn)..."
              className="w-full bg-transparent text-sm md:text-base text-[#1e1b19] placeholder:text-[#6d7a70] focus:outline-none"
              aria-label="Search culinary stalls"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={onClearSearch}
                className="text-[#6d7a70] hover:text-[#1e1b19] transition-colors p-1"
                aria-label="Clear search text"
              >
                <span className="material-symbols-outlined text-[20px]">cancel</span>
              </button>
            )}
          </div>
          <a
            href="#directory-grid"
            onClick={handleScrollToGrid}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow-sm"
          >
            <span>Find Spot</span>
            <span className="material-symbols-outlined text-[18px]">arrow_downward</span>
          </a>
        </div>

        {/* Quick Metrics Ribbon */}
        <div className="flex flex-wrap items-center justify-center gap-6 mt-8 text-[#3d4a41] text-xs sm:text-sm font-medium">
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#00aa6c]"></span>
            {stallCount} Legacy Heritage Stalls Indexed
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#cf8400]"></span>
            3 Food Zones (Phố Cổ, Hồ Gươm, French Qtr)
          </span>
          <span className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#276a4b]"></span>
            100% Street-Level Tested
          </span>
        </div>
      </div>
    </section>
  );
}
