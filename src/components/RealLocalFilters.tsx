import React from 'react';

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

/**
 * Single config array for chips from <filters>
 */
export const FILTER_CONFIG: FilterChip[] = [
  // 1. Area (Hoàn Kiếm)
  { id: 'area-all', label: 'All Hoàn Kiếm', category: 'area', value: 'all' },
  { id: 'area-oq', label: 'Old Quarter (Phố Cổ)', category: 'area', value: 'Old Quarter' },
  { id: 'area-lake', label: 'Hoàn Kiếm Lake', category: 'area', value: 'Lake Area' },
  { id: 'area-fq', label: 'French Quarter', category: 'area', value: 'French Quarter' },

  // 2. Establishment Type
  { id: 'est-all', label: 'All Places', category: 'establishmentType', value: 'all' },
  { id: 'est-street', label: 'Street Stall', category: 'establishmentType', value: 'Street Stall' },
  { id: 'est-heritage', label: 'Heritage Diner', category: 'establishmentType', value: 'Heritage' },
  { id: 'est-cafe', label: 'Cafe & Drinks', category: 'establishmentType', value: 'Cafe' },

  // 3. Cuisines
  { id: 'cui-all', label: 'All Cuisines', category: 'cuisines', value: 'all' },
  { id: 'cui-vn', label: 'Vietnamese Traditional', category: 'cuisines', value: 'Vietnamese' },
  { id: 'cui-soup', label: 'Soups & Noodles', category: 'cuisines', value: 'Soups' },
  { id: 'cui-street', label: 'Street Food', category: 'cuisines', value: 'Street Food' },

  // 4. Dietary
  { id: 'diet-all', label: 'Any Dietary', category: 'dietary', value: 'all' },
  { id: 'diet-veg', label: 'Vegetarian Friendly', category: 'dietary', value: 'Vegetarian Friendly' },
  { id: 'diet-halal', label: 'Halal', category: 'dietary', value: 'Halal' },

  // 5. Dishes
  { id: 'dish-all', label: 'All Dishes', category: 'dishes', value: 'all' },
  { id: 'dish-pho', label: 'Phở Bò', category: 'dishes', value: 'Phở' },
  { id: 'dish-coffee', label: 'Cà Phê Trứng', category: 'dishes', value: 'Cà phê trứng' },
  { id: 'dish-chaca', label: 'Chả Cá Lã Vọng', category: 'dishes', value: 'Chả cá' },
  { id: 'dish-buncha', label: 'Bún Chả', category: 'dishes', value: 'Bún chả' },
  { id: 'dish-banhmi', label: 'Bánh Mì', category: 'dishes', value: 'Bánh mì' },
  { id: 'dish-nom', label: 'Nộm Bò Khô', category: 'dishes', value: 'Nộm bò khô' },

  // 6. Meal Types
  { id: 'meal-all', label: 'All Meals', category: 'mealTypes', value: 'all' },
  { id: 'meal-bf', label: 'Breakfast', category: 'mealTypes', value: 'Breakfast' },
  { id: 'meal-lunch', label: 'Lunch', category: 'mealTypes', value: 'Lunch' },
  { id: 'meal-dinner', label: 'Dinner', category: 'mealTypes', value: 'Dinner' },

  // 7. Minimum Traveler Rating
  { id: 'rate-any', label: 'Any Rating', category: 'minRating', value: 0 },
  { id: 'rate-45', label: '★ 4.5 & up', category: 'minRating', value: 4.5 },
  { id: 'rate-40', label: '★ 4.0 & up', category: 'minRating', value: 4.0 },

  // 8. Badges
  { id: 'badge-all', label: 'All Badges', category: 'badges', value: 'all' },
  { id: 'badge-tc', label: "Travelers' Choice", category: 'badges', value: "Travelers' Choice" },
  { id: 'badge-michelin', label: 'Michelin / Heritage', category: 'badges', value: 'Heritage' }
];

interface RealLocalFiltersProps {
  activeFilters: ActiveFiltersState;
  onFilterChange: <K extends keyof ActiveFiltersState>(key: K, value: ActiveFiltersState[K]) => void;
  onResetFilters: () => void;
  selectedCategoryTab: FilterCategory | 'all';
  onSelectCategoryTab: (tab: FilterCategory | 'all') => void;
}

export function RealLocalFilters({
  activeFilters,
  onFilterChange,
  onResetFilters,
  selectedCategoryTab,
  onSelectCategoryTab
}: RealLocalFiltersProps) {
  const categoryTabs: { key: FilterCategory | 'all'; label: string }[] = [
    { key: 'all', label: 'All Filters' },
    { key: 'dishes', label: 'Dishes' },
    { key: 'cuisines', label: 'Cuisine' },
    { key: 'mealTypes', label: 'Meal' },
    { key: 'area', label: 'Area' },
    { key: 'minRating', label: 'Rating' },
    { key: 'dietary', label: 'Dietary' },
    { key: 'badges', label: 'Badges' }
  ];

  const visibleChips = selectedCategoryTab === 'all'
    ? FILTER_CONFIG
    : FILTER_CONFIG.filter((c) => c.category === selectedCategoryTab);

  const hasActiveFilters = Object.entries(activeFilters).some(([key, val]) => {
    if (key === 'minRating') return (val as number) > 0;
    return val !== 'all';
  });

  return (
    <section id="filters" className="w-full bg-white border-y border-gray-100 py-4 px-4 sm:px-8 lg:px-[120px] shadow-xs">
      <div className="max-w-7xl mx-auto flex flex-col gap-3">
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
                  className={`text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-full transition-all whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-black text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  style={{ fontFamily: "'Inter', sans-serif" }}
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
              className="text-xs font-semibold text-[#00aa6c] hover:underline whitespace-nowrap cursor-pointer shrink-0"
            >
              Reset filters
            </button>
          )}
        </div>

        {/* Chips row */}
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
                  onFilterChange(chip.category, chip.value as any);
                }}
                className={`text-xs font-medium px-3 py-1.5 rounded-full border transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#00aa6c] border-[#00aa6c] text-white shadow-sm'
                    : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                }`}
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                {isSelected && (
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                )}
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
