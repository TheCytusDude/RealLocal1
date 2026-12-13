import React, { useState, useEffect, useRef } from 'react';
import { Place, Review } from '../types';
import { ASSETS } from '../config/assets';

export type FilterCategory =
  | 'area'
  | 'establishmentType'
  | 'cuisines'
  | 'dietary'
  | 'dishes'
  | 'mealTypes'
  | 'minRating'
  | 'badges';

export interface FilterChip {
  id: string;
  label: string;
  category: FilterCategory;
  value: string | number;
}

export const FILTERS_CONFIG: FilterChip[] = [
  // Area (geo=27501570 Hoan Kiem)
  { id: 'area-all', label: 'All Hoàn Kiếm', category: 'area', value: 'all' },
  { id: 'area-oq', label: 'Old Quarter (Phố Cổ)', category: 'area', value: 'Old Quarter' },
  { id: 'area-lake', label: 'Lake Area (Hồ Gươm)', category: 'area', value: 'Lake Area' },
  { id: 'area-fq', label: 'French Quarter', category: 'area', value: 'French Quarter' },

  // Establishment type
  { id: 'est-street', label: 'Street Stalls', category: 'establishmentType', value: 'Street Stall' },
  { id: 'est-heritage', label: 'Heritage Diners', category: 'establishmentType', value: 'Heritage' },
  { id: 'est-cafe', label: 'Traditional Cafes', category: 'establishmentType', value: 'Cafe' },

  // Cuisines
  { id: 'cui-vn', label: 'Northern Vietnamese', category: 'cuisines', value: 'Vietnamese' },
  { id: 'cui-soup', label: 'Soups & Noodles', category: 'cuisines', value: 'Soups' },
  { id: 'cui-snack', label: 'Street Snacks', category: 'cuisines', value: 'Street Food' },
  { id: 'cui-drink', label: 'Heritage Drinks', category: 'cuisines', value: 'Cafe' },

  // Dietary
  { id: 'diet-veg', label: 'Vegetarian Friendly', category: 'dietary', value: 'Vegetarian Friendly' },
  { id: 'diet-halal', label: 'Halal', category: 'dietary', value: 'Halal' },

  // Dishes
  { id: 'dish-pho', label: 'Phở Bò', category: 'dishes', value: 'Phở' },
  { id: 'dish-eggcoffee', label: 'Cà Phê Trứng', category: 'dishes', value: 'Cà phê trứng' },
  { id: 'dish-chaca', label: 'Chả Cá Lã Vọng', category: 'dishes', value: 'Chả cá' },
  { id: 'dish-buncha', label: 'Bún Chả', category: 'dishes', value: 'Bún chả' },
  { id: 'dish-banhmi', label: 'Bánh Mì', category: 'dishes', value: 'Bánh mì' },
  { id: 'dish-nom', label: 'Nộm Bò Khô', category: 'dishes', value: 'Nộm bò khô' },

  // Meal types
  { id: 'meal-bf', label: 'Breakfast', category: 'mealTypes', value: 'Breakfast' },
  { id: 'meal-lunch', label: 'Lunch', category: 'mealTypes', value: 'Lunch' },
  { id: 'meal-dinner', label: 'Dinner', category: 'mealTypes', value: 'Dinner' },

  // Minimum traveler rating
  { id: 'rate-4', label: '4+ stars', category: 'minRating', value: 4.0 },

  // Badges
  { id: 'badge-tc', label: "Travelers' Choice", category: 'badges', value: "Travelers' Choice" },
  { id: 'badge-michelin', label: 'Michelin Bib Gourmand', category: 'badges', value: 'Michelin' },
  { id: 'badge-heritage', label: 'Heritage 50+ Years', category: 'badges', value: 'Heritage' }
];

export interface ActiveFiltersState {
  area: string;
  establishmentType: string;
  cuisines: string;
  dietary: string;
  dishes: string;
  mealTypes: string;
  minRating: number;
  badges: string;
}

export const INITIAL_FILTERS: ActiveFiltersState = {
  area: 'all',
  establishmentType: 'all',
  cuisines: 'all',
  dietary: 'all',
  dishes: 'all',
  mealTypes: 'all',
  minRating: 0,
  badges: 'all'
};

interface DishesGalleryProps {
  places: Place[];
  reviews: Review[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  onWriteReview: (placeId: string) => void;
  activeFilters: ActiveFiltersState;
  onFilterChange: <K extends keyof ActiveFiltersState>(key: K, value: ActiveFiltersState[K]) => void;
  onResetFilters: () => void;
  selectedCategoryTab: FilterCategory | 'all';
  onSelectCategoryTab: (tab: FilterCategory | 'all') => void;
  isLoading?: boolean;
}

export function DishesGallery({
  places,
  reviews,
  selectedPlaceId,
  onSelectPlace,
  onWriteReview,
  activeFilters,
  onFilterChange,
  onResetFilters,
  selectedCategoryTab,
  onSelectCategoryTab,
  isLoading = false
}: DishesGalleryProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [isInView, setIsInView] = useState(false);
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});

  // Slide-out mist observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
        }
      },
      { threshold: 0.15 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const handleCardClick = (placeId: string) => {
    onSelectPlace(placeId);
    setFlippedCards((prev) => ({
      ...prev,
      [placeId]: !prev[placeId]
    }));
  };

  const handleKeyDown = (e: React.KeyboardEvent, placeId: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleCardClick(placeId);
    }
  };

  const categoryTabs: { key: FilterCategory | 'all'; label: string }[] = [
    { key: 'all', label: 'All Chips' },
    { key: 'dishes', label: 'Dishes' },
    { key: 'cuisines', label: 'Cuisine' },
    { key: 'mealTypes', label: 'Meal' },
    { key: 'area', label: 'Area' },
    { key: 'minRating', label: 'Rating' },
    { key: 'establishmentType', label: 'Type' },
    { key: 'dietary', label: 'Dietary' },
    { key: 'badges', label: 'Badges' }
  ];

  const visibleChips =
    selectedCategoryTab === 'all'
      ? FILTERS_CONFIG
      : FILTERS_CONFIG.filter((c) => c.category === selectedCategoryTab);

  const hasActiveFilters = Object.entries(activeFilters).some(([key, val]) => {
    if (key === 'minRating') return (val as number) > 0;
    return val !== 'all';
  });

  return (
    <section
      id="dishes"
      ref={sectionRef}
      className="relative z-10 w-full min-h-screen py-24 px-4 sm:px-8 lg:px-16 overflow-hidden"
    >
      {/* 
        Mist SVG clouds that slide out when chapter enters viewport:
        .gallery-mist--left and .gallery-mist--right
      */}
      <div
        className={`gallery-mist--left absolute top-12 left-0 w-80 h-80 pointer-events-none z-0 opacity-40 transition-all ${
          isInView ? 'translate-x-0 opacity-40' : 'gallery-mist--hidden-left'
        }`}
      >
        <svg viewBox="0 0 200 200" className="w-full h-full fill-[#8fa28c]/25 blur-2xl">
          <circle cx="80" cy="80" r="70" />
          <circle cx="120" cy="110" r="60" />
        </svg>
      </div>

      <div
        className={`gallery-mist--right absolute bottom-16 right-0 w-80 h-80 pointer-events-none z-0 opacity-40 transition-all ${
          isInView ? 'translate-x-0 opacity-40' : 'gallery-mist--hidden-right'
        }`}
      >
        <svg viewBox="0 0 200 200" className="w-full h-full fill-[#f5f0e4]/30 blur-2xl">
          <circle cx="110" cy="90" r="75" />
          <circle cx="70" cy="120" r="55" />
        </svg>
      </div>

      {/* Solid/Blurred Ivory Panel Container for pristine readability */}
      <div className="relative z-10 max-w-7xl mx-auto p-6 sm:p-10 lg:p-12 rounded-3xl bg-[#f5f0e4]/95 backdrop-blur-xl border border-[#8fa28c]/30 shadow-xl text-[#13201d] flex flex-col gap-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#8fa28c]/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-serif uppercase tracking-widest text-[#8fa28c] font-semibold mb-1">
              <span>Chapter II</span>
              <span>•</span>
              <span>Heritage Tastes</span>
            </div>
            <h2
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#13201d]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Famous dishes around Hoàn Kiếm
            </h2>
            <p
              className="text-sm sm:text-base text-[#13201d]/75 mt-1.5 max-w-2xl font-normal leading-relaxed"
              style={{ fontFamily: "var(--font-body)" }}
            >
              Bypass tourist traps across the 36 guild streets. Direct ratings split by generational Hanoi neighborhood residents versus worldwide travelers.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto font-sans">
            <span className="text-xs font-semibold px-3 py-1.5 rounded-full bg-[#13201d] text-[#f5f0e4]">
              {places.length} {places.length === 1 ? 'place' : 'places'} indexed
            </span>
          </div>
        </div>

        {/* Filter Bar with Category Tabs and Chips from single config array */}
        <div className="flex flex-col gap-3 font-sans">
          {/* Category Tabs */}
          <div className="flex items-center justify-between gap-3 overflow-x-auto no-scrollbar pb-1">
            <div className="flex items-center gap-2">
              {categoryTabs.map((tab) => {
                const isSelected = selectedCategoryTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => onSelectCategoryTab(tab.key)}
                    className={`text-xs font-semibold px-3.5 py-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap hover-inset-border ${
                      isSelected
                        ? 'bg-[#13201d] text-[#f5f0e4]'
                        : 'bg-[#13201d]/10 text-[#13201d] hover:bg-[#13201d]/15'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-bold text-[#8fa28c] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Chips Row */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {visibleChips.map((chip) => {
              const isSelected =
                chip.category === 'minRating'
                  ? activeFilters.minRating === chip.value
                  : activeFilters[chip.category] === chip.value;

              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    const nextVal = isSelected ? (chip.category === 'minRating' ? 0 : 'all') : chip.value;
                    onFilterChange(chip.category, nextVal as any);
                  }}
                  className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 hover-inset-border ${
                    isSelected
                      ? 'bg-[#8fa28c] text-[#13201d] font-bold border-[#8fa28c]'
                      : 'bg-white/80 border-[#8fa28c]/30 text-[#13201d] hover:bg-white'
                  }`}
                >
                  {isSelected && (
                    <svg className="w-3 h-3 text-[#13201d]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Gallery Results: Desktop flex container / mobile stacked */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-black/5 shimmer-surface" />
            ))}
          </div>
        ) : places.length === 0 ? (
          /* Empty State: "Be the first to add a review", never fake data */
          <div className="flex flex-col items-center justify-center p-14 text-center rounded-2xl bg-white/70 border border-dashed border-[#8fa28c]/40">
            <span className="w-12 h-12 rounded-full border border-[#8fa28c] flex items-center justify-center font-serif text-lg font-bold text-[#8fa28c] mb-3">
              R
            </span>
            <h3
              className="text-xl font-bold text-[#13201d]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              Be the first to add a review
            </h3>
            <p
              className="text-sm text-[#13201d]/70 max-w-sm mt-1 mb-5"
              style={{ fontFamily: "var(--font-body)" }}
            >
              No culinary establishments match your active filters. Reset filters or contribute the first verified note.
            </p>
            <div className="flex items-center gap-3 font-sans">
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 rounded-xl bg-[#13201d] text-[#f5f0e4] text-xs font-semibold hover-inset-border cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          </div>
        ) : (
          /* 
            Desktop Flex Gallery: Hovered item grows to flex 2.15, others shrink to 0.78
            Below 820px: stacks vertically (no hover expand)
          */
          <div className="w-full flex flex-col md:flex-row gap-4 gallery-flex-container overflow-hidden pt-2">
            {places.map((place) => {
              const isSelected = place.id === selectedPlaceId;
              const isFlipped = !!flippedCards[place.id];
              const placeReviews = reviews.filter((r) => r.placeId === place.id);
              const latestReview = placeReviews[0]?.comment || (placeReviews[0] as any)?.text || place.topQuote || 'Generational recipe prepared daily with fragrant heritage spices.';
              const rating = typeof place.rating === 'number' ? place.rating : (place.avgRating || 0);
              const reviewCount = place.reviewsCount ?? place.reviewCount ?? placeReviews.length;

              return (
                <div
                  key={place.id}
                  className="gallery-flex-item flex-1 min-w-0 h-[380px] sm:h-[420px] transition-all duration-500 ease-out gallery-perspective"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-pressed={isFlipped}
                    aria-label={`Toggle details for ${place.name}: ${place.featuredDish || (place as any).dish}`}
                    onClick={() => handleCardClick(place.id)}
                    onKeyDown={(e) => handleKeyDown(e, place.id)}
                    className="gallery-card w-full h-full text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8fa28c] rounded-2xl block select-none"
                  >
                    <div
                      className={`gallery-card-inner ${
                        isFlipped ? 'is-flipped' : ''
                      }`}
                    >
                      {/* 
                        FRONT: photo (or pine gradient if missing), dish, place
                      */}
                      <div
                        className={`gallery-card-front overflow-hidden border p-5 flex flex-col justify-between shadow-sm hover-inset-border ${
                          isSelected
                            ? 'border-[#8fa28c] ring-2 ring-[#8fa28c]/30'
                            : 'border-[#8fa28c]/30'
                        }`}
                        style={{
                          backgroundImage: place.imageUrl || (place as any).photoUrl
                            ? `linear-gradient(180deg, rgba(19,32,29,0.2) 0%, rgba(19,32,29,0.85) 100%), url(${place.imageUrl || (place as any).photoUrl})`
                            : ASSETS.pineGradientFallback,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center'
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <span className="px-2.5 py-1 rounded-full bg-[#13201d]/85 text-[#f5f0e4] text-[11px] font-sans font-semibold tracking-wider">
                            {place.zone}
                          </span>
                          <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-[#8fa28c] text-[#13201d]">
                            Click to flip
                          </span>
                        </div>

                        <div className="text-[#f5f0e4]">
                          {/* Dish Name: Vietnamese with full diacritics, NEVER WindSong */}
                          <div
                            className="text-xs uppercase font-semibold tracking-wider text-[#8fa28c] line-clamp-1"
                            style={{ fontFamily: "var(--font-ui)" }}
                          >
                            {place.featuredDish || (place as any).dish}
                          </div>
                          <h3
                            className="text-xl sm:text-2xl font-bold text-[#f5f0e4] mt-0.5 leading-snug line-clamp-1"
                            style={{ fontFamily: "var(--font-serif)" }}
                          >
                            {place.name}
                          </h3>
                          <p
                            className="text-xs text-[#f5f0e4]/80 mt-1 line-clamp-1"
                            style={{ fontFamily: "var(--font-body)" }}
                          >
                            {place.address}
                          </p>
                        </div>
                      </div>

                      {/* 
                        BACK: average rating bubble, review count and latest review snippet
                      */}
                      <div
                        className="gallery-card-back bg-[#13201d] text-[#f5f0e4] border border-[#8fa28c]/40 p-6 rounded-2xl flex flex-col justify-between shadow-xl"
                      >
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between border-b border-[#8fa28c]/20 pb-3">
                            <span
                              className="text-sm font-bold text-[#f5f0e4] truncate max-w-[160px]"
                              style={{ fontFamily: "var(--font-serif)" }}
                            >
                              {place.name}
                            </span>
                            <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-[#8fa28c] text-[#13201d]">
                              Back
                            </span>
                          </div>

                          {/* TripAdvisor-style rating bubble */}
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((bubble) => (
                                <span
                                  key={bubble}
                                  className={`w-3 h-3 rounded-full ${
                                    bubble <= Math.round(rating)
                                      ? 'bg-[#8fa28c]'
                                      : 'bg-[#f5f0e4]/20'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-xs font-bold font-sans text-[#f5f0e4]">
                              {rating > 0 ? rating.toFixed(1) : 'New'} / 5.0
                            </span>
                            <span className="text-xs text-[#f5f0e4]/60 font-sans">
                              ({reviewCount} reviews)
                            </span>
                          </div>

                          {/* Latest review snippet */}
                          <div className="mt-2">
                            <span className="text-[10px] uppercase font-sans tracking-widest text-[#8fa28c] font-semibold">
                              Latest Review
                            </span>
                            <p
                              className="text-xs text-[#f5f0e4]/85 italic line-clamp-4 mt-1 leading-relaxed"
                              style={{ fontFamily: "var(--font-body)" }}
                            >
                              &ldquo;{latestReview}&rdquo;
                            </p>
                          </div>
                        </div>

                        {/* Actions on card back */}
                        <div className="flex items-center gap-2 pt-3 border-t border-[#8fa28c]/20 font-sans">
                          <a
                            href="#map"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectPlace(place.id);
                              document.getElementById('map')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                            className="flex-1 py-1.5 text-center text-xs font-semibold rounded-lg bg-[#f5f0e4]/15 hover:bg-[#f5f0e4]/25 text-[#f5f0e4] transition-colors"
                          >
                            Locate
                          </a>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onWriteReview(place.id);
                            }}
                            className="flex-1 py-1.5 text-center text-xs font-semibold rounded-lg bg-[#8fa28c] text-[#13201d] transition-colors hover:scale-[1.02]"
                          >
                            Review
                          </button>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}
