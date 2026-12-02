import { useState } from 'react';
import { FilterState, Zone, MealType, SortOption, SlotStatusFilter, Language } from '../types';
import { ALL_ZONES, countActiveFilters } from '../utils/directory';
import {
  getTranslations,
  translateMealLabel,
  translateCuisineLabel,
  translateDietaryLabel,
  formatZoneOptionLabel
} from '../utils/i18n';

interface FilterBarProps {
  lang: Language;
  filters: FilterState;
  totalCount: number;
  filledCount: number;
  openSlotCount: number;
  matchingCount: number;
  onFilterChange: (filters: FilterState) => void;
  onResetFilters: () => void;
}

const DISH_OPTIONS = [
  { label: 'Phở', val: 'Phở' },
  { label: 'Bún chả', val: 'Bún chả' },
  { label: 'Nem cua bể', val: 'Nem cua bể' },
  { label: 'Bánh mì', val: 'Bánh mì' },
  { label: 'Cà phê trứng', val: 'Cà phê trứng' },
  { label: 'Chả cá', val: 'Chả cá' },
  { label: 'Nộm', val: 'Nộm' }
];

const MEAL_OPTIONS: MealType[] = ['Breakfast', 'Lunch', 'Dinner'];
const CUISINE_OPTIONS = ['Vietnamese', 'Street Food', 'Cafe', 'Soups'];
const DIETARY_OPTIONS = ['Vegetarian Friendly', 'Halal', 'Gluten Free Options'];

export function FilterBar({
  lang,
  filters,
  totalCount,
  filledCount,
  openSlotCount,
  matchingCount,
  onFilterChange,
  onResetFilters
}: FilterBarProps) {
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const t = getTranslations(lang).filters;
  const activeCount = countActiveFilters(filters);
  const currentStatus: SlotStatusFilter = filters.status ?? 'all';

  const advancedActiveCount =
    (filters.meal ? 1 : 0) +
    (filters.cuisine ? 1 : 0) +
    (filters.dietary ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.dish ? 1 : 0) +
    (filters.badge ? 1 : 0);

  const handleStatusChange = (status: SlotStatusFilter) => {
    onFilterChange({ ...filters, status });
  };

  const handleZoneChange = (zone: 'all' | Zone) => {
    onFilterChange({ ...filters, zone });
  };

  const handleSortChange = (sortBy: SortOption) => {
    onFilterChange({ ...filters, sortBy });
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

  const ratingOptions = [
    { label: t.anyRating, val: 0 },
    { label: '3.9+ ★', val: 3.9 },
    { label: '4.3+ ★', val: 4.3 },
    { label: '4.5+ ★', val: 4.5 }
  ];

  // Build removable active filter pills for quick clearing
  const activePills: { key: string; label: string; onClear: () => void }[] = [];
  if (currentStatus !== 'all') {
    activePills.push({
      key: 'status',
      label: currentStatus === 'filled' ? t.placesOnlyChip : t.openSlotsOnlyChip,
      onClear: () => handleStatusChange('all')
    });
  }
  if (filters.zone !== 'all') {
    activePills.push({
      key: 'zone',
      label: `${t.zoneChipPrefix}: ${filters.zone}`,
      onClear: () => handleZoneChange('all')
    });
  }
  if (filters.meal) {
    activePills.push({
      key: 'meal',
      label: translateMealLabel(filters.meal, lang),
      onClear: () => onFilterChange({ ...filters, meal: null })
    });
  }
  if (filters.cuisine) {
    activePills.push({
      key: 'cuisine',
      label: translateCuisineLabel(filters.cuisine, lang),
      onClear: () => onFilterChange({ ...filters, cuisine: null })
    });
  }
  if (filters.dish) {
    activePills.push({
      key: 'dish',
      label: filters.dish,
      onClear: () => onFilterChange({ ...filters, dish: null })
    });
  }
  if (filters.minRating > 0) {
    activePills.push({
      key: 'rating',
      label: `${filters.minRating}+ ★`,
      onClear: () => onFilterChange({ ...filters, minRating: 0 })
    });
  }
  if (filters.dietary) {
    activePills.push({
      key: 'dietary',
      label: translateDietaryLabel(filters.dietary, lang),
      onClear: () => onFilterChange({ ...filters, dietary: null })
    });
  }
  if (filters.badge) {
    activePills.push({
      key: 'badge',
      label: filters.badge,
      onClear: () => onFilterChange({ ...filters, badge: null })
    });
  }
  if (filters.searchQuery.trim() !== '') {
    activePills.push({
      key: 'search',
      label: `"${filters.searchQuery.trim()}"`,
      onClear: () => onFilterChange({ ...filters, searchQuery: '' })
    });
  }

  return (
    <section
      id="filter-section"
      className="w-full bg-white border-y border-[#e9e1dd] shadow-[0_1px_6px_rgba(30,27,25,0.03)]"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3.5 flex flex-col gap-3">
        {/* Primary Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          {/* Status Segmented Control */}
          <div
            role="group"
            aria-label="Filter by spot status"
            className="grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] gap-1 shrink-0"
          >
            {(
              [
                { value: 'all', label: t.all, count: totalCount },
                { value: 'filled', label: t.places, count: filledCount },
                { value: 'open', label: t.openSlots, count: openSlotCount }
              ] as { value: SlotStatusFilter; label: string; count: number }[]
            ).map((opt) => {
              const isActive = currentStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  data-testid={`status-filter-${opt.value}`}
                  aria-pressed={isActive}
                  onClick={() => handleStatusChange(opt.value)}
                  className={`btn-tactile min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
                    isActive
                      ? 'bg-[#006d43] text-white shadow-xs'
                      : 'text-[#3d4a41] hover:text-[#1e1b19] hover:bg-white/70'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      isActive ? 'text-white/90' : 'text-[#525e55]'
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Zone Dropdown + Sort Dropdown + More Filters Button */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-2 flex-1 lg:justify-end">
            <div className="col-span-2 sm:col-span-1 sm:min-w-[210px] flex items-center gap-2 bg-[#faf2ee] border border-[#e9e1dd] rounded-xl px-3 min-h-[44px] focus-within:border-[#007a4b]">
              <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-[#006d43] shrink-0">
                location_on
              </span>
              <label htmlFor="zone-filter-select" className="sr-only">
                {t.allZones}
              </label>
              <select
                id="zone-filter-select"
                data-testid="zone-filter-select"
                aria-label={t.allZones}
                value={filters.zone}
                onChange={(e) => handleZoneChange(e.target.value as 'all' | Zone)}
                className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#1e1b19] focus:outline-none cursor-pointer py-2"
              >
                <option value="all">{t.allZones}</option>
                {ALL_ZONES.map((z) => (
                  <option key={z.value} value={z.value}>
                    {formatZoneOptionLabel(z, lang)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5 bg-[#faf2ee] border border-[#e9e1dd] rounded-xl px-3 min-h-[44px] focus-within:border-[#007a4b]">
              <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-[#006d43] shrink-0">
                swap_vert
              </span>
              <label htmlFor="directory-sort-select" className="sr-only">
                {t.sortFeatured}
              </label>
              <select
                id="directory-sort-select"
                aria-label={t.sortFeatured}
                data-testid="sort-select"
                value={filters.sortBy ?? 'default'}
                onChange={(e) => handleSortChange(e.target.value as SortOption)}
                className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#1e1b19] focus:outline-none cursor-pointer py-2"
              >
                <option value="default">{t.sortFeatured}</option>
                <option value="rating-desc">{t.sortRating}</option>
                <option value="reviews-desc">{t.sortReviews}</option>
                <option value="price-asc">{t.sortPrice}</option>
              </select>
            </div>

            <button
              type="button"
              data-testid="more-filters-btn"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((prev) => !prev)}
              className={`btn-tactile min-h-[44px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                drawerOpen || advancedActiveCount > 0
                  ? 'bg-[#007a4b]/10 border-[#007a4b] text-[#006d43]'
                  : 'bg-white border-[#e9e1dd] text-[#1e1b19] hover:bg-[#faf2ee]'
              }`}
            >
              <span aria-hidden="true" className="material-symbols-outlined text-[18px]">tune</span>
              <span>{t.moreFilters}</span>
              {advancedActiveCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#006d43] text-white text-[11px] font-extrabold tabular-nums">
                  {advancedActiveCount}
                </span>
              )}
              <span
                aria-hidden="true"
                className={`material-symbols-outlined text-[18px] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  drawerOpen ? 'rotate-180' : ''
                }`}
              >
                expand_more
              </span>
            </button>

            {activeCount > 0 && (
              <button
                type="button"
                data-testid="clear-filters-btn"
                onClick={onResetFilters}
                className="btn-tactile col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#006d43] hover:bg-[#faf2ee] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span aria-hidden="true" className="material-symbols-outlined text-[16px]">restart_alt</span>
                <span>
                  {t.clear} ({activeCount})
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Active Filter Summary Strip */}
        {activePills.length > 0 && (
          <div className="drawer-enter flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-[#f4ece8]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-bold text-[#525e55] mr-1 tabular-nums">
                {matchingCount} {matchingCount === 1 ? t.resultSingular : t.resultPlural}:
              </span>
              {activePills.map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={pill.onClear}
                  className="btn-tactile inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#e8f6ef] text-[#006d43] hover:bg-[#d5efe2] text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  <span>{pill.label}</span>
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px]">close</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Expandable Secondary Filter Drawer */}
        {drawerOpen && (
          <div
            data-testid="filter-drawer"
            className="drawer-enter pt-3 border-t border-[#eee7e3] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {/* Dish Filter Group */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#525e55]">
                {t.signatureDish}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DISH_OPTIONS.map((d) => (
                  <button
                    key={d.val}
                    type="button"
                    aria-pressed={filters.dish === d.val}
                    onClick={() => handleDishToggle(d.val)}
                    className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      filters.dish === d.val
                        ? 'bg-[#006d43] text-white shadow-xs'
                        : 'bg-[#faf2ee] text-[#3d4a41] hover:bg-[#eee7e3]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Meal & Cuisine Group */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#525e55]">
                {t.mealAndCuisine}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {MEAL_OPTIONS.map((meal) => (
                  <button
                    key={meal}
                    type="button"
                    aria-pressed={filters.meal === meal}
                    onClick={() => handleMealToggle(meal)}
                    className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      filters.meal === meal
                        ? 'bg-[#006d43] text-white shadow-xs'
                        : 'bg-[#faf2ee] text-[#3d4a41] hover:bg-[#eee7e3]'
                    }`}
                  >
                    {translateMealLabel(meal, lang)}
                  </button>
                ))}
                {CUISINE_OPTIONS.map((cuisine) => (
                  <button
                    key={cuisine}
                    type="button"
                    aria-pressed={filters.cuisine === cuisine}
                    onClick={() => handleCuisineToggle(cuisine)}
                    className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      filters.cuisine === cuisine
                        ? 'bg-[#006d43] text-white shadow-xs'
                        : 'bg-[#faf2ee] text-[#3d4a41] hover:bg-[#eee7e3]'
                    }`}
                  >
                    {translateCuisineLabel(cuisine, lang)}
                  </button>
                ))}
              </div>
            </div>

            {/* Rating & Highlights Group */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#525e55]">
                {t.ratingAndPick}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {ratingOptions.map((rOpt) => (
                  <button
                    key={rOpt.label}
                    type="button"
                    aria-pressed={filters.minRating === rOpt.val}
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
                    className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer tabular-nums ${
                      filters.minRating === rOpt.val
                        ? 'bg-[#006d43] text-white shadow-xs'
                        : 'bg-[#faf2ee] text-[#3d4a41] hover:bg-[#eee7e3]'
                    }`}
                  >
                    {rOpt.label}
                  </button>
                ))}
                <button
                  type="button"
                  aria-pressed={filters.badge === "Travelers' Choice"}
                  onClick={() => handleBadgeToggle("Travelers' Choice")}
                  className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                    filters.badge === "Travelers' Choice"
                      ? 'bg-[#855300] text-white shadow-xs'
                      : 'bg-[#ffddb8] text-[#2a1700] hover:bg-[#ffb95f]'
                  }`}
                >
                  <span aria-hidden="true" className="material-symbols-outlined text-[15px]">stars</span>
                  <span>{t.travelersChoice}</span>
                </button>
              </div>
            </div>

            {/* Dietary Group */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#525e55]">
                {t.dietary}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DIETARY_OPTIONS.map((dietary) => (
                  <button
                    key={dietary}
                    type="button"
                    aria-pressed={filters.dietary === dietary}
                    onClick={() => handleDietaryToggle(dietary)}
                    className={`btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                      filters.dietary === dietary
                        ? 'bg-[#006d43] text-white shadow-xs'
                        : 'bg-[#faf2ee] text-[#3d4a41] hover:bg-[#eee7e3]'
                    }`}
                  >
                    {translateDietaryLabel(dietary, lang)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
