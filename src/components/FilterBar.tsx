import { FilterState, Zone, MealType, SortOption } from '../types';
import { countActiveFilters } from '../utils/directory';

interface FilterBarProps {
  filters: FilterState;
  onFilterChange: (filters: FilterState) => void;
  onResetFilters: () => void;
}

export function FilterBar({ filters, onFilterChange, onResetFilters }: FilterBarProps) {
  const activeCount = countActiveFilters(filters);

  const handleZoneSelect = (zone: 'all' | Zone) => {
    onFilterChange({ ...filters, zone });
  };

  const handleMealToggle = (meal: MealType) => {
    onFilterChange({
      ...filters,
      meal: filters.meal === meal ? null : meal
    });
  };

  const handleCuisineToggle = (cuisine: string) => {
    onFilterChange({
      ...filters,
      cuisine: filters.cuisine === cuisine ? null : cuisine
    });
  };

  const handleDietaryToggle = (dietary: string) => {
    onFilterChange({
      ...filters,
      dietary: filters.dietary === dietary ? null : dietary
    });
  };

  const handleDishToggle = (dish: string) => {
    onFilterChange({
      ...filters,
      dish: filters.dish === dish ? null : dish
    });
  };

  const handleBadgeToggle = (badge: string) => {
    onFilterChange({
      ...filters,
      badge: filters.badge === badge ? null : badge
    });
  };

  const handleSortChange = (sortBy: SortOption) => {
    onFilterChange({
      ...filters,
      sortBy
    });
  };

  return (
    <section
      id="filter-section"
      className="md:sticky md:top-16 z-30 w-full bg-white/95 backdrop-blur-md shadow-xs border-b border-[#eee7e3]"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-2.5 flex flex-col gap-2">
        {/* Top Filter Meta Stripe */}
        <div className="flex items-center justify-between gap-2.5 md:gap-4 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1 w-full lg:w-auto">
            {/* Establishment Type Pill */}
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#00aa6c]/15 text-[#006d43] font-bold text-xs shrink-0 border border-[#00aa6c]/30">
              <span className="material-symbols-outlined text-[14px]">restaurant</span>
              Restaurants
            </span>

            {/* Food Zone Selectors */}
            <button
              type="button"
              onClick={() => handleZoneSelect('all')}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.zone === 'all'
                  ? 'bg-[#006d43] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              All Zones
            </button>
            <button
              type="button"
              onClick={() => handleZoneSelect('Old Quarter')}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.zone === 'Old Quarter'
                  ? 'bg-[#006d43] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              Phố Cổ (Old Quarter)
            </button>
            <button
              type="button"
              onClick={() => handleZoneSelect('Lake Area')}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.zone === 'Lake Area'
                  ? 'bg-[#006d43] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              Lake Area (Bờ Hồ)
            </button>
            <button
              type="button"
              onClick={() => handleZoneSelect('French Quarter')}
              className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.zone === 'French Quarter'
                  ? 'bg-[#006d43] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              French Quarter
            </button>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full lg:w-auto lg:ml-auto flex-wrap">
            {/* Sorting Dropdown */}
            <div className="flex items-center gap-1.5 bg-[#f4ece8] px-3 py-1 rounded-full border border-[#e9e1dd]">
              <span className="material-symbols-outlined text-[15px] text-[#006d43]">sort</span>
              <label
                htmlFor="directory-sort-select"
                className="text-xs font-bold text-[#6d7a70] shrink-0"
              >
                Sort by:
              </label>
              <select
                id="directory-sort-select"
                aria-label="Sort directory by"
                data-testid="sort-select"
                value={filters.sortBy ?? 'default'}
                onChange={(e) => handleSortChange(e.target.value as SortOption)}
                className="bg-transparent text-xs font-extrabold text-[#1e1b19] focus:outline-none cursor-pointer pr-1"
              >
                <option value="default">Featured Order</option>
                <option value="rating-desc">Highest Rating</option>
                <option value="reviews-desc">Most Reviewed</option>
                <option value="price-asc">Price: Low to High</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full bg-[#aaefc7] text-[#2c6e4f] font-bold text-xs whitespace-nowrap">
                {activeCount} {activeCount === 1 ? 'filter active' : 'filters active'}
              </span>
              <button
                type="button"
                onClick={onResetFilters}
                className="font-bold text-xs text-[#006d43] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[14px]">restart_alt</span>
                Clear all
              </button>
            </div>
          </div>
        </div>

        {/* Second Filter Stripe: Meal Types, Cuisines, Dietary, Dishes & Badges */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
          {/* Meal Type Chips */}
          <span className="text-xs font-bold text-[#6d7a70] uppercase tracking-wider shrink-0 mr-1">
            Meal:
          </span>
          {(['Breakfast', 'Lunch', 'Dinner'] as MealType[]).map((meal) => (
            <button
              key={meal}
              type="button"
              onClick={() => handleMealToggle(meal)}
              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.meal === meal
                  ? 'bg-[#00aa6c] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#eee7e3]'
              }`}
            >
              {meal}
            </button>
          ))}

          <span className="text-[#bccabe] mx-1">|</span>

          {/* Cuisines Chips */}
          <span className="text-xs font-bold text-[#6d7a70] uppercase tracking-wider shrink-0 mr-1">
            Cuisine:
          </span>
          {['Vietnamese', 'Street Food', 'Cafe', 'Soups'].map((cuisine) => (
            <button
              key={cuisine}
              type="button"
              onClick={() => handleCuisineToggle(cuisine)}
              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.cuisine === cuisine
                  ? 'bg-[#00aa6c] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#eee7e3]'
              }`}
            >
              {cuisine}
            </button>
          ))}

          <span className="text-[#bccabe] mx-1">|</span>

          {/* Dietary Chips */}
          <span className="text-xs font-bold text-[#6d7a70] uppercase tracking-wider shrink-0 mr-1">
            Dietary:
          </span>
          {['Vegetarian Friendly', 'Halal', 'Gluten Free Options'].map((dietary) => (
            <button
              key={dietary}
              type="button"
              onClick={() => handleDietaryToggle(dietary)}
              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.dietary === dietary
                  ? 'bg-[#00aa6c] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#eee7e3]'
              }`}
            >
              {dietary}
            </button>
          ))}

          <span className="text-[#bccabe] mx-1">|</span>

          {/* Rating Filter (0.0 to 5.0) */}
          <span className="text-xs font-bold text-[#6d7a70] uppercase tracking-wider shrink-0 mr-1">
            Rating (0.0–5.0):
          </span>
          {[
            { label: 'All (0.0–5.0)', val: 0 },
            { label: '3.9+ ★', val: 3.9 },
            { label: '4.3+ ★', val: 4.3 },
            { label: '4.5+ ★', val: 4.5 }
          ].map((rOpt) => (
            <button
              key={rOpt.label}
              type="button"
              onClick={() =>
                onFilterChange({
                  ...filters,
                  minRating:
                    rOpt.val === 0
                      ? 0
                      : filters.minRating === rOpt.val
                      ? 0
                      : rOpt.val
                })
              }
              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.minRating === rOpt.val
                  ? 'bg-[#00aa6c] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#eee7e3]'
              }`}
            >
              {rOpt.label}
            </button>
          ))}

          <span className="text-[#bccabe] mx-1">|</span>

          {/* Specific Iconic Dishes */}
          <span className="text-xs font-bold text-[#6d7a70] uppercase tracking-wider shrink-0 mr-1">
            Dishes:
          </span>
          {[
            { label: 'Phở', val: 'Phở' },
            { label: 'Bún chả', val: 'Bún chả' },
            { label: 'Nem cua bể', val: 'Nem cua bể' },
            { label: 'Bánh mì', val: 'Bánh mì' },
            { label: 'Cà phê trứng', val: 'Cà phê trứng' },
            { label: 'Chả cá', val: 'Chả cá' },
            { label: 'Nộm', val: 'Nộm' }
          ].map((d) => (
            <button
              key={d.val}
              type="button"
              onClick={() => handleDishToggle(d.val)}
              className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                filters.dish === d.val
                  ? 'bg-[#00aa6c] text-white shadow-xs'
                  : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#eee7e3]'
              }`}
            >
              {d.label}
            </button>
          ))}

          <span className="text-[#bccabe] mx-1">|</span>

          {/* Travelers' Choice Badge Filter */}
          <button
            type="button"
            onClick={() => handleBadgeToggle("Travelers' Choice")}
            className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 flex items-center gap-1 transition-colors cursor-pointer ${
              filters.badge === "Travelers' Choice"
                ? 'bg-[#cf8400] text-white shadow-xs'
                : 'bg-[#ffddb8] text-[#2a1700] hover:bg-[#ffb95f]'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">stars</span>
            Travelers&apos; Choice
          </button>
        </div>
      </div>
    </section>
  );
}
