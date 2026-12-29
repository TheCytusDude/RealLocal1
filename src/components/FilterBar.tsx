import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpDown,
  ChevronDown,
  Flame,
  MapPin,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Utensils,
  Wallet,
  X
} from 'lucide-react';
import {
  DailySyncSnapshot,
  FilterState,
  Place,
  Zone,
  MealType,
  SortOption,
  SlotStatusFilter,
  Language,
  PriceLevel,
  MacroFocusFilter
} from '../types';
import {
  ALL_ZONES,
  BASE_SIGNATURE_DISHES,
  countActiveFilters
} from '../utils/directory';
import {
  formatVndCompact,
  getTranslations,
  translateMealLabel,
  translateCuisineLabel,
  translateDietaryLabel,
  formatZoneOptionLabel
} from '../utils/i18n';
import { MOTION_CURVE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motion';

interface FilterBarProps {
  lang: Language;
  filters: FilterState;
  places?: Place[];
  dishOptions?: Array<{ label: string; val: string }>;
  totalCount: number;
  filledCount: number;
  openSlotCount: number;
  matchingCount: number;
  dailySync?: DailySyncSnapshot | null;
  dailySyncLoading?: boolean;
  onRefreshDailySync?: () => void;
  onFilterChange: (filters: FilterState) => void;
  onResetFilters: () => void;
}

const MEAL_OPTIONS: MealType[] = ['Breakfast', 'Lunch', 'Dinner'];
const CUISINE_OPTIONS = [
  'Vietnamese',
  'Street Food',
  'Cafe',
  'Soups',
  'Dessert',
  'Specialty',
  'Snacks',
  'Seafood',
  'Bakery',
  'Indian',
  'Asian',
  'Fine Dining',
  'Healthy',
  'Heritage Beverage'
];
const DIETARY_OPTIONS = [
  'Vegetarian Friendly',
  'Vegan Options',
  'Halal',
  'Gluten Free Options'
];
const BADGE_OPTIONS = [
  "Travelers' Choice",
  'Local Favorite',
  'Heritage Legend',
  'Best of the Best',
  'Lake Legend'
];
const PRICE_LEVELS: PriceLevel[] = [1, 2, 3];
const QUICK_BUDGET_CAPS: number[] = [40000, 60000, 100000, 200000];
const MACRO_FOCUS_OPTIONS: MacroFocusFilter[] = [
  'light-kcal',
  'high-protein',
  'low-carb',
  'balanced',
  'hearty-feast'
];

export function FilterBar({
  lang,
  filters,
  dishOptions = BASE_SIGNATURE_DISHES,
  totalCount,
  filledCount,
  openSlotCount,
  matchingCount,
  dailySync,
  dailySyncLoading = false,
  onRefreshDailySync,
  onFilterChange,
  onResetFilters
}: FilterBarProps) {
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const bundle = getTranslations(lang);
  const t = bundle.filters;
  const activeCount = countActiveFilters(filters);
  const currentStatus: SlotStatusFilter = filters.status ?? 'all';

  const advancedActiveCount =
    (filters.meal ? 1 : 0) +
    (filters.cuisine ? 1 : 0) +
    (filters.dietary ? 1 : 0) +
    (filters.priceLevel != null ? 1 : 0) +
    (typeof filters.maxPriceVnd === 'number' && filters.maxPriceVnd > 0 ? 1 : 0) +
    (filters.macroFocus != null ? 1 : 0) +
    (typeof filters.maxCalories === 'number' && filters.maxCalories > 0 ? 1 : 0) +
    (typeof filters.minProtein === 'number' && filters.minProtein > 0 ? 1 : 0) +
    (filters.minRating > 0 ? 1 : 0) +
    (filters.dish ? 1 : 0) +
    (filters.badge ? 1 : 0);

  const hasFoodFilter = advancedActiveCount > 0;

  const getPriceLabel = (level: PriceLevel): string => {
    if (level === 1) return t.priceLevel1;
    if (level === 2) return t.priceLevel2;
    return t.priceLevel3;
  };

  const getMacroLabel = (focus: MacroFocusFilter): string => {
    if (focus === 'light-kcal') return t.macroLight;
    if (focus === 'high-protein') return t.macroHighProtein;
    if (focus === 'low-carb') return t.macroLowCarb;
    if (focus === 'balanced') return t.macroBalanced;
    return t.macroHearty;
  };

  const getBadgeLabel = (badge: string): string => {
    if (badge === "Travelers' Choice") return t.travelersChoice;
    if (badge === 'Local Favorite') return t.badgeLocalFavorite;
    if (badge === 'Heritage Legend') return t.badgeHeritageLegend;
    if (badge === 'Best of the Best') return t.badgeBestOfBest;
    if (badge === 'Lake Legend') return t.badgeLakeLegend;
    return badge;
  };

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

  const handlePriceToggle = (priceLevel: PriceLevel) => {
    onFilterChange({
      ...filters,
      priceLevel: filters.priceLevel === priceLevel ? null : priceLevel
    });
  };

  const handleMacroToggle = (macroFocus: MacroFocusFilter) => {
    onFilterChange({
      ...filters,
      macroFocus: filters.macroFocus === macroFocus ? null : macroFocus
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

  const handleClearFoodFilters = () => {
    onFilterChange({
      ...filters,
      meal: null,
      cuisine: null,
      dietary: null,
      priceLevel: null,
      maxPriceVnd: null,
      macroFocus: null,
      maxCalories: null,
      minProtein: null,
      minRating: 0,
      dish: null,
      badge: null
    });
  };

  const ratingOptions = [
    { label: t.anyRating, val: 0 },
    { label: '3.9+ ★', val: 3.9 },
    { label: '4.3+ ★', val: 4.3 },
    { label: '4.5+ ★', val: 4.5 },
    { label: t.rating48MustTry, val: 4.8 }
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
  if (filters.priceLevel != null) {
    activePills.push({
      key: 'priceLevel',
      label: getPriceLabel(filters.priceLevel),
      onClear: () => onFilterChange({ ...filters, priceLevel: null })
    });
  }
  if (typeof filters.maxPriceVnd === 'number' && filters.maxPriceVnd > 0) {
    activePills.push({
      key: 'maxPriceVnd',
      label: `≤ ${formatVndCompact(filters.maxPriceVnd, lang)}`,
      onClear: () => onFilterChange({ ...filters, maxPriceVnd: null })
    });
  }
  if (filters.macroFocus) {
    activePills.push({
      key: 'macroFocus',
      label: getMacroLabel(filters.macroFocus),
      onClear: () => onFilterChange({ ...filters, macroFocus: null })
    });
  }
  if (typeof filters.maxCalories === 'number' && filters.maxCalories > 0) {
    activePills.push({
      key: 'maxCalories',
      label: `≤ ${filters.maxCalories} kcal`,
      onClear: () => onFilterChange({ ...filters, maxCalories: null })
    });
  }
  if (typeof filters.minProtein === 'number' && filters.minProtein > 0) {
    activePills.push({
      key: 'minProtein',
      label: `${lang === 'vn' ? 'Đạm' : 'Protein'} ≥ ${filters.minProtein}g`,
      onClear: () => onFilterChange({ ...filters, minProtein: null })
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
      label: getBadgeLabel(filters.badge),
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
      className="w-full bg-white border-b border-[#dde5e0]"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-2.5 flex flex-col gap-2.5">
        {/* Primary Filter Row */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
          {/* Status Segmented Control */}
          <div
            role="group"
            aria-label="Filter by spot status"
            className="cc-capsule-track grid grid-cols-3 sm:inline-flex p-1 rounded-xl bg-[#f3eae5] border border-[#e3d9d3] gap-1 shrink-0"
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
                  className={`relative btn-tactile min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer tabular-nums ${
                    isActive
                      ? 'text-white'
                      : 'text-[#3d4a41] hover:text-[#141a17] hover:bg-white/70'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="status-filter-pill"
                      transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[#006d43] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                  <span
                    className={`relative z-10 text-[11px] font-semibold ${
                      isActive ? 'text-white/90' : 'text-[#525e55]'
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort Dropdown + More Filters Button */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-2 flex-1 lg:justify-end">
            <div className="min-w-0 flex items-center gap-1.5 bg-[#f2f5f3] border border-[#dde5e0] rounded-xl px-3 min-h-[44px] focus-within:border-[#007a4b]">
              <ArrowUpDown aria-hidden="true" className="w-4 h-4 text-[#006d43] shrink-0" />
              <label htmlFor="directory-sort-select" className="sr-only">
                {t.sortFeatured}
              </label>
              <select
                id="directory-sort-select"
                aria-label={t.sortFeatured}
                data-testid="sort-select"
                value={filters.sortBy ?? 'default'}
                onChange={(e) => handleSortChange(e.target.value as SortOption)}
                className="w-full bg-transparent text-xs sm:text-sm font-bold text-[#141a17] focus:outline-none cursor-pointer py-2"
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
                  : 'bg-white border-[#dde5e0] text-[#141a17] hover:bg-[#f2f5f3]'
              }`}
            >
              <SlidersHorizontal aria-hidden="true" className="w-4 h-4" />
              <span>{t.moreFilters}</span>
              {advancedActiveCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-[#006d43] text-white text-[11px] font-extrabold tabular-nums">
                  {advancedActiveCount}
                </span>
              )}
              <ChevronDown
                aria-hidden="true"
                className={`w-4 h-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  drawerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {activeCount > 0 && (
              <button
                type="button"
                data-testid="clear-filters-btn"
                onClick={onResetFilters}
                className="btn-tactile col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#006d43] hover:bg-[#f2f5f3] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
                <span>
                  {t.clear} ({activeCount})
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Instant Food Quick-Filter Strip */}
        <div
          data-testid="quick-food-strip"
          role="group"
          aria-label={t.signatureDish}
          className="relative scroll-edge-fade-x flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 pb-0.5 pr-7"
        >
          <button
            type="button"
            data-testid="quick-food-all"
            aria-pressed={!hasFoodFilter}
            onClick={handleClearFoodFilters}
            className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer ${
              !hasFoodFilter
                ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                : 'bg-[#f2f5f3] border-[#dde5e0] text-[#3d4a41] hover:bg-[#e5ece7]'
            }`}
          >
            <Utensils aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{t.quickFoodAll}</span>
          </button>

          {(['Phở', 'Bún chả', 'Bánh mì', 'Cà phê trứng', 'Nộm'] as const).map((dish) => {
            const isActive = filters.dish === dish;
            return (
              <button
                key={dish}
                type="button"
                data-testid={`quick-dish-${dish}`}
                aria-pressed={isActive}
                onClick={() => handleDishToggle(dish)}
                className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                    : 'bg-white border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
                }`}
              >
                {dish}
              </button>
            );
          })}

          <span aria-hidden="true" className="h-4 w-px bg-[#dde5e0] mx-0.5 shrink-0" />

          {(['Seafood', 'Dessert', 'Bakery', 'Healthy'] as const).map((cuisine) => {
            const isActive = filters.cuisine === cuisine;
            return (
              <button
                key={cuisine}
                type="button"
                data-testid={`quick-cuisine-${cuisine}`}
                aria-pressed={isActive}
                onClick={() => handleCuisineToggle(cuisine)}
                className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                    : 'bg-white border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
                }`}
              >
                {translateCuisineLabel(cuisine, lang)}
              </button>
            );
          })}

          {(['Vegetarian Friendly', 'Halal'] as const).map((dietary) => {
            const isActive = filters.dietary === dietary;
            return (
              <button
                key={dietary}
                type="button"
                data-testid={`quick-dietary-${dietary}`}
                aria-pressed={isActive}
                onClick={() => handleDietaryToggle(dietary)}
                className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                    : 'bg-white border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
                }`}
              >
                {translateDietaryLabel(dietary, lang)}
              </button>
            );
          })}

          <span aria-hidden="true" className="h-4 w-px bg-[#dde5e0] mx-0.5 shrink-0" />

          <button
            type="button"
            data-testid="quick-price-1"
            aria-pressed={filters.priceLevel === 1}
            onClick={() => handlePriceToggle(1)}
            className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
              filters.priceLevel === 1
                ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                : 'bg-white border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
            }`}
          >
            <Wallet aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{t.priceLevel1}</span>
          </button>

          <button
            type="button"
            data-testid="quick-macro-high-protein"
            aria-pressed={filters.macroFocus === 'high-protein'}
            onClick={() => handleMacroToggle('high-protein')}
            className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
              filters.macroFocus === 'high-protein'
                ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                : 'bg-white border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
            }`}
          >
            <Flame aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{t.macroHighProtein}</span>
          </button>

          <button
            type="button"
            data-testid="quick-macro-light-kcal"
            aria-pressed={filters.macroFocus === 'light-kcal'}
            onClick={() => handleMacroToggle('light-kcal')}
            className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
              filters.macroFocus === 'light-kcal'
                ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                : 'bg-white border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
            }`}
          >
            <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{t.macroLight}</span>
          </button>

          <button
            type="button"
            data-testid="quick-macro-low-carb"
            aria-pressed={filters.macroFocus === 'low-carb'}
            onClick={() => handleMacroToggle('low-carb')}
            className={`btn-tactile shrink-0 min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap cursor-pointer ${
              filters.macroFocus === 'low-carb'
                ? 'bg-[#006d43] border-[#006d43] text-white shadow-xs'
                : 'bg-white border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
            }`}
          >
            {t.macroLowCarb}
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#dde5e0] mx-0.5 shrink-0" />

          {/* Compact Zone Selector integrated into the slim strip */}
          <div className="relative shrink-0 flex items-center gap-1.5 bg-[#f2f5f3] border border-[#dde5e0] rounded-lg px-2.5 min-h-[34px] focus-within:border-[#007a4b]">
            <MapPin aria-hidden="true" className="w-3.5 h-3.5 text-[#006d43] shrink-0" />
            <label htmlFor="zone-filter-select" className="sr-only">
              {t.allZones}
            </label>
            <select
              id="zone-filter-select"
              data-testid="zone-filter-select"
              aria-label={t.allZones}
              value={filters.zone}
              onChange={(e) => handleZoneChange(e.target.value as 'all' | Zone)}
              className="bg-transparent text-xs font-bold text-[#141a17] focus:outline-none cursor-pointer py-1"
            >
              <option value="all">{t.allZones}</option>
              {ALL_ZONES.map((z) => (
                <option key={z.value} value={z.value}>
                  {formatZoneOptionLabel(z, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Filter Summary Strip */}
        <AnimatePresence initial={false}>
          {activePills.length > 0 && (
            <motion.div
              key="active-filters-summary"
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: MOTION_CURVE_OUT_EXPO }}
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap pt-1.5 border-t border-[#eaf0ec]">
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
                      <X aria-hidden="true" className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable Secondary Food Filter Drawer */}
        <AnimatePresence initial={false}>
          {drawerOpen && (
            <motion.div
              key="filter-drawer"
              data-testid="filter-drawer"
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, height: 0, y: -6 }}
              animate={{ opacity: 1, height: 'auto', y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, height: 0, y: -6 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: MOTION_CURVE_OUT_EXPO }}
              className="overflow-hidden"
            >
              <div className="pt-3 pb-1 border-t border-[#e5ece7] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {/* Column 1: Signature Dishes & Meal Periods */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#525e55]">{t.signatureDish}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {dishOptions.map((d) => (
                      <button
                        key={d.val}
                        type="button"
                        data-testid={`dish-filter-${d.val}`}
                        aria-pressed={filters.dish === d.val}
                        onClick={() => handleDishToggle(d.val)}
                        className={`btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          filters.dish === d.val
                            ? 'bg-[#006d43] text-white shadow-xs'
                            : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#525e55]">{t.mealPeriodsGroup}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {MEAL_OPTIONS.map((meal) => (
                      <button
                        key={meal}
                        type="button"
                        data-testid={`meal-filter-${meal}`}
                        aria-pressed={filters.meal === meal}
                        onClick={() => handleMealToggle(meal)}
                        className={`btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          filters.meal === meal
                            ? 'bg-[#006d43] text-white shadow-xs'
                            : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                        }`}
                      >
                        {translateMealLabel(meal, lang)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Column 2: Expanded Cuisines & Dietary */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#525e55]">{t.cuisineGroup}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CUISINE_OPTIONS.map((cuisine) => (
                      <button
                        key={cuisine}
                        type="button"
                        data-testid={`cuisine-filter-${cuisine}`}
                        aria-pressed={filters.cuisine === cuisine}
                        onClick={() => handleCuisineToggle(cuisine)}
                        className={`btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          filters.cuisine === cuisine
                            ? 'bg-[#006d43] text-white shadow-xs'
                            : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                        }`}
                      >
                        {translateCuisineLabel(cuisine, lang)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#525e55]">{t.dietary}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {DIETARY_OPTIONS.map((dietary) => (
                      <button
                        key={dietary}
                        type="button"
                        data-testid={`dietary-filter-${dietary}`}
                        aria-pressed={filters.dietary === dietary}
                        onClick={() => handleDietaryToggle(dietary)}
                        className={`btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          filters.dietary === dietary
                            ? 'bg-[#006d43] text-white shadow-xs'
                            : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                        }`}
                      >
                        {translateDietaryLabel(dietary, lang)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Column 3: Real-Time Price Budget, Food Macros (Daily Firecrawl Sync) & Rating/Badges */}
              <div className="flex flex-col gap-4">
                {/* Daily Live Sync Status Header */}
                <div
                  data-testid="daily-sync-status-bar"
                  className="p-2.5 rounded-xl bg-[#eef8f3] border border-[#cde7da] flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[#006d43] truncate">
                      {dailySync?.engine === 'firecrawl' ? t.dailySyncFirecrawl : t.dailySyncBadge}
                    </div>
                    <div className="text-[#45544c] tabular-nums truncate">
                      {dailySync?.date
                        ? `${dailySync.date}${
                            dailySync.updatedCount > 0
                              ? lang === 'vn'
                                ? ` · ${dailySync.updatedCount} quán cập nhật`
                                : ` · ${dailySync.updatedCount} live updates`
                              : ''
                          }`
                        : lang === 'vn'
                        ? 'Đồng bộ giá & macro hằng ngày'
                        : 'Daily verified VND & macro data'}
                    </div>
                  </div>
                  {onRefreshDailySync && (
                    <button
                      type="button"
                      disabled={dailySyncLoading}
                      onClick={onRefreshDailySync}
                      data-testid="daily-sync-refresh-btn"
                      className="btn-tactile shrink-0 min-h-[30px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#e6f4ee] border border-[#cde7da] text-[#006d43] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        aria-hidden="true"
                        className={`w-3 h-3 ${dailySyncLoading ? 'animate-spin' : ''}`}
                      />
                      <span>{dailySyncLoading ? t.dailySyncRefreshing : t.dailySyncRefreshBtn}</span>
                    </button>
                  )}
                </div>

                {/* Price Tier + Real-Time VND Budget Cap */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#525e55]">{t.priceBudget}</span>
                    <span className="text-[11px] font-extrabold text-[#006d43] tabular-nums">
                      {typeof filters.maxPriceVnd === 'number' && filters.maxPriceVnd > 0
                        ? `≤ ${formatVndCompact(filters.maxPriceVnd, lang)}`
                        : t.maxBudgetAny}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PRICE_LEVELS.map((level) => (
                      <button
                        key={level}
                        type="button"
                        data-testid={`price-filter-${level}`}
                        aria-pressed={filters.priceLevel === level}
                        onClick={() => handlePriceToggle(level)}
                        className={`btn-tactile min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          filters.priceLevel === level
                            ? 'bg-[#006d43] text-white shadow-xs'
                            : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                        }`}
                      >
                        {getPriceLabel(level)}
                      </button>
                    ))}
                  </div>

                  {/* Quick VND Caps + Precision Slider */}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {QUICK_BUDGET_CAPS.map((cap) => {
                      const active = filters.maxPriceVnd === cap;
                      return (
                        <button
                          key={cap}
                          type="button"
                          data-testid={`budget-cap-${cap}`}
                          aria-pressed={active}
                          onClick={() =>
                            onFilterChange({
                              ...filters,
                              maxPriceVnd: active ? null : cap
                            })
                          }
                          className={`btn-tactile min-h-[30px] px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer ${
                            active
                              ? 'bg-[#141a17] text-white'
                              : 'bg-white border border-[#dde5e0] text-[#3d4a41] hover:bg-[#f2f5f3]'
                          }`}
                        >
                          ≤ {formatVndCompact(cap, lang)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <label htmlFor="budget-cap-slider" className="sr-only">
                      {t.maxBudgetLabel}
                    </label>
                    <input
                      id="budget-cap-slider"
                      data-testid="budget-cap-slider"
                      type="range"
                      min={20000}
                      max={300000}
                      step={10000}
                      value={filters.maxPriceVnd ?? 300000}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onFilterChange({
                          ...filters,
                          maxPriceVnd: val >= 300000 ? null : val
                        });
                      }}
                      className="flex-1 accent-[#006d43] cursor-pointer h-1.5"
                    />
                  </div>
                </div>

                {/* Expanded Food Macros + Precision Calorie / Protein Sliders */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#525e55]">{t.macroFocus}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {MACRO_FOCUS_OPTIONS.map((focus) => (
                      <button
                        key={focus}
                        type="button"
                        data-testid={`macro-filter-${focus}`}
                        aria-pressed={filters.macroFocus === focus}
                        onClick={() => handleMacroToggle(focus)}
                        className={`btn-tactile min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                          filters.macroFocus === focus
                            ? 'bg-[#006d43] text-white shadow-xs'
                            : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                        }`}
                      >
                        {getMacroLabel(focus)}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-2 rounded-xl bg-[#f2f5f3] border border-[#dde5e0] flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <label htmlFor="max-calories-slider" className="font-bold text-[#525e55]">
                          {t.maxCaloriesLabel}
                        </label>
                        <span className="font-extrabold text-[#141a17] tabular-nums">
                          {filters.maxCalories ? `≤ ${filters.maxCalories}` : '∞'}
                        </span>
                      </div>
                      <input
                        id="max-calories-slider"
                        data-testid="max-calories-slider"
                        type="range"
                        min={200}
                        max={800}
                        step={50}
                        value={filters.maxCalories ?? 800}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onFilterChange({
                            ...filters,
                            maxCalories: val >= 800 ? null : val
                          });
                        }}
                        className="w-full accent-[#006d43] cursor-pointer h-1.5"
                      />
                    </div>

                    <div className="p-2 rounded-xl bg-[#f2f5f3] border border-[#dde5e0] flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <label htmlFor="min-protein-slider" className="font-bold text-[#525e55]">
                          {t.minProteinLabel}
                        </label>
                        <span className="font-extrabold text-[#006d43] tabular-nums">
                          {filters.minProtein ? `≥ ${filters.minProtein}g` : '0g+'}
                        </span>
                      </div>
                      <input
                        id="min-protein-slider"
                        data-testid="min-protein-slider"
                        type="range"
                        min={0}
                        max={40}
                        step={5}
                        value={filters.minProtein ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onFilterChange({
                            ...filters,
                            minProtein: val <= 0 ? null : val
                          });
                        }}
                        className="w-full accent-[#006d43] cursor-pointer h-1.5"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-bold text-[#525e55]">{t.ratingAndPick}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {ratingOptions.map((rOpt) => (
                      <button
                        key={rOpt.val}
                        type="button"
                        data-testid={`rating-filter-${rOpt.val}`}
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
                        className={`btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer tabular-nums ${
                          filters.minRating === rOpt.val
                            ? 'bg-[#006d43] text-white shadow-xs'
                            : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                        }`}
                      >
                        {rOpt.label}
                      </button>
                    ))}
                    {BADGE_OPTIONS.map((badge) => {
                      const isTravelers = badge === "Travelers' Choice";
                      const isActive = filters.badge === badge;
                      return (
                        <button
                          key={badge}
                          type="button"
                          data-testid={`badge-filter-${badge}`}
                          aria-pressed={isActive}
                          onClick={() => handleBadgeToggle(badge)}
                          className={`btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
                            isActive
                              ? isTravelers
                                ? 'bg-[#855300] text-white shadow-xs'
                                : 'bg-[#006d43] text-white shadow-xs'
                              : isTravelers
                              ? 'bg-[#ffddb8] text-[#2a1700] hover:bg-[#ffb95f]'
                              : 'bg-[#f2f5f3] text-[#3d4a41] hover:bg-[#e5ece7]'
                          }`}
                        >
                          {isTravelers && <Star aria-hidden="true" className="w-3.5 h-3.5" />}
                          <span>{getBadgeLabel(badge)}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
