import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpDown,
  ChevronDown,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  Star,
  X
} from 'lucide-react';
import {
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
  translateZoneLabel,
  formatZoneOptionLabel,
  toSentenceCaseLabel
} from '../utils/i18n';
import { MOTION_CURVE_OUT_EXPO, SPRING_CRITICALLY_DAMPED } from '../utils/motion';

interface FilterBarProps {
  lang: Language;
  filters: FilterState;
  places?: Place[];
  dishOptions?: Array<{ label: string; val: string }>;
  totalCount: number;
  filledCount: number;
  openSlotCount: number;
  matchingCount: number;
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
  const drawerActiveCount = advancedActiveCount + (filters.zone !== 'all' ? 1 : 0);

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
      label: `${t.zoneChipPrefix}: ${translateZoneLabel(filters.zone, lang)}`,
      onClear: () => handleZoneChange('all')
    });
  }
  if (filters.meal) {
    activePills.push({
      key: 'meal',
      label: toSentenceCaseLabel(translateMealLabel(filters.meal, lang), lang),
      onClear: () => onFilterChange({ ...filters, meal: null })
    });
  }
  if (filters.cuisine) {
    activePills.push({
      key: 'cuisine',
      label: toSentenceCaseLabel(translateCuisineLabel(filters.cuisine, lang), lang),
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
      label: toSentenceCaseLabel(translateDietaryLabel(filters.dietary, lang), lang),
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
      className="w-full bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-3 flex flex-col gap-2.5">
        {/* Status segmented control shown ONLY when blank/open slots exist */}
        {openSlotCount > 0 && (
          <div
            role="group"
            aria-label={lang === 'vn' ? 'Lọc theo trạng thái quán' : 'Filter by spot status'}
            className="cc-capsule-track grid grid-cols-3 sm:inline-flex w-fit p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] gap-1 shrink-0"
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
                  className={`relative btn-tactile rl-btn-sm rounded-lg whitespace-nowrap flex items-baseline justify-center gap-1.5 cursor-pointer tabular-nums ${
                    isActive
                      ? 'text-[var(--brand-on-primary)] font-semibold'
                      : 'text-[var(--ink-body)] font-normal hover:text-[var(--ink-primary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="status-filter-pill"
                      transition={shouldReduceMotion ? { duration: 0 } : SPRING_CRITICALLY_DAMPED}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-[var(--brand-primary)] shadow-layered-sm"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                  <span
                    className={`relative z-10 text-xs font-normal ${
                      isActive ? 'text-[var(--brand-on-primary)]/90' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {opt.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Single Unified Toolbar: Segmented Toggle Group + Sort (labeled) + Filters */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div
            data-testid="quick-food-strip"
            role="group"
            aria-label={t.signatureDish}
            className="apple-scroll-snap-x relative scroll-edge-fade-x w-full md:flex-1 md:min-w-0 overflow-x-auto no-scrollbar pr-4 pb-0.5"
          >
            <div className="inline-flex items-center p-1 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] gap-0.5">
              <button
                type="button"
                data-testid="quick-food-all"
                aria-pressed={!hasFoodFilter}
                onClick={handleClearFoodFilters}
                className={`btn-tactile rl-btn-sm shrink-0 rounded-full whitespace-nowrap cursor-pointer transition-colors ${
                  !hasFoodFilter
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                    : 'text-[var(--ink-body)] font-normal hover:text-[var(--ink-primary)]'
                }`}
              >
                {lang === 'vn' ? 'Tất cả' : 'All'}
              </button>

              {(
                [
                  { val: 'Phở', en: 'Phở', vn: 'Phở' },
                  { val: 'Bún chả', en: 'Bún chả', vn: 'Bún chả' },
                  { val: 'Cà phê trứng', en: 'Egg coffee', vn: 'Cà phê trứng' }
                ] as const
              ).map((item) => {
                const isActive = filters.dish === item.val;
                return (
                  <button
                    key={item.val}
                    type="button"
                    data-testid={`quick-dish-${item.val}`}
                    aria-pressed={isActive}
                    onClick={() => handleDishToggle(item.val)}
                    className={`btn-tactile rl-btn-sm shrink-0 rounded-full whitespace-nowrap cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                        : 'text-[var(--ink-body)] font-normal hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {lang === 'vn' ? item.vn : item.en}
                  </button>
                );
              })}

              <button
                type="button"
                data-testid="quick-dietary-Vegetarian Friendly"
                aria-pressed={filters.dietary === 'Vegetarian Friendly'}
                onClick={() => handleDietaryToggle('Vegetarian Friendly')}
                className={`btn-tactile rl-btn-sm shrink-0 rounded-full whitespace-nowrap cursor-pointer transition-colors ${
                  filters.dietary === 'Vegetarian Friendly'
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                    : 'text-[var(--ink-body)] font-normal hover:text-[var(--ink-primary)]'
                }`}
              >
                {lang === 'vn' ? 'Chay' : 'Vegetarian'}
              </button>
            </div>
          </div>

          {/* Right: Labeled Sort + Filters + Reset */}
          <div className="flex items-end justify-between md:justify-end gap-2 w-full md:w-auto shrink-0">
            <div className="flex flex-col gap-1 flex-1 md:flex-none min-w-0">
              <label
                htmlFor="directory-sort-select"
                className="text-xs font-medium text-[var(--ink-muted)] leading-none pl-1"
              >
                {lang === 'vn' ? 'Sắp xếp' : 'Sort by'}
              </label>
              <div className="relative flex items-center gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-full px-3 min-h-[36px] focus-within:border-[var(--brand-primary)]">
                <ArrowUpDown aria-hidden="true" className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                <select
                  id="directory-sort-select"
                  data-testid="sort-select"
                  value={filters.sortBy ?? 'default'}
                  onChange={(e) => handleSortChange(e.target.value as SortOption)}
                  className="w-full md:w-auto bg-transparent text-xs font-normal text-[var(--ink-primary)] focus:outline-none cursor-pointer py-1 truncate"
                >
                  <option value="default">{lang === 'vn' ? 'Nổi bật' : 'Featured'}</option>
                  <option value="rating-desc">{t.sortRating}</option>
                  <option value="reviews-desc">{t.sortReviews}</option>
                  <option value="price-asc">{t.sortPrice}</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              data-testid="more-filters-btn"
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen((prev) => !prev)}
              className={`btn-tactile rl-btn-md rounded-full border flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0 transition-colors ${
                drawerOpen || drawerActiveCount > 0
                  ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] font-semibold'
                  : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--ink-primary)] font-normal hover:bg-[var(--border-subtle)]'
              }`}
            >
              <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{lang === 'vn' ? 'Bộ lọc' : 'Filters'}</span>
              {drawerActiveCount > 0 && (
                <span
                  data-testid="filters-count-badge"
                  className="px-1.5 py-0.5 rounded-full bg-[var(--brand-primary)] text-[var(--brand-on-primary)] text-[11px] font-semibold tabular-nums leading-none"
                >
                  {drawerActiveCount}
                </span>
              )}
              <ChevronDown
                aria-hidden="true"
                className={`w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  drawerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {activeCount > 0 && (
              <button
                type="button"
                data-testid="clear-filters-btn"
                aria-label={t.clear}
                onClick={onResetFilters}
                className="btn-tactile rl-btn-md rounded-full text-[var(--brand-accent)] hover:bg-[var(--brand-soft-bg)] font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.clear}</span>
              </button>
            )}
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
              <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-normal text-[var(--ink-muted)] mr-1 tabular-nums">
                    {matchingCount} {matchingCount === 1 ? t.resultSingular : t.resultPlural}:
                  </span>
                  {activePills.map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      aria-label={`${lang === 'vn' ? 'Bỏ lọc' : 'Remove filter'}: ${pill.label}`}
                      onClick={pill.onClear}
                      className="btn-tactile rl-btn-sm inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft-bg)] text-[var(--brand-soft-ink)] border border-[var(--brand-soft-border)] hover:bg-[var(--brand-soft-bg-hover)] font-medium whitespace-nowrap cursor-pointer"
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
              <div className="pt-4 pb-2 border-t border-[var(--border-subtle)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Column 1: Zone, Signature Dishes & Meal Periods */}
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <label htmlFor="zone-filter-select" className="text-xs font-semibold text-[var(--ink-primary)]">
                    {t.zoneChipPrefix}
                  </label>
                  <div className="relative flex items-center gap-2 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-full px-3.5 min-h-[38px] focus-within:border-[var(--brand-primary)]">
                    <MapPin aria-hidden="true" className="w-3.5 h-3.5 text-[var(--brand-primary)] shrink-0" />
                    <select
                      id="zone-filter-select"
                      data-testid="zone-filter-select"
                      value={filters.zone}
                      onChange={(e) => handleZoneChange(e.target.value as 'all' | Zone)}
                      className="w-full bg-transparent text-xs font-normal text-[var(--ink-primary)] focus:outline-none cursor-pointer py-1"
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

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">{t.signatureDish}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {dishOptions.map((d) => (
                      <button
                        key={d.val}
                        type="button"
                        data-testid={`dish-filter-${d.val}`}
                        aria-pressed={filters.dish === d.val}
                        onClick={() => handleDishToggle(d.val)}
                        className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap cursor-pointer ${
                          filters.dish === d.val
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
                        }`}
                      >
                        {toSentenceCaseLabel(d.label, lang)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">{t.mealPeriodsGroup}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {MEAL_OPTIONS.map((meal) => (
                      <button
                        key={meal}
                        type="button"
                        data-testid={`meal-filter-${meal}`}
                        aria-pressed={filters.meal === meal}
                        onClick={() => handleMealToggle(meal)}
                        className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap cursor-pointer ${
                          filters.meal === meal
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
                        }`}
                      >
                        {toSentenceCaseLabel(translateMealLabel(meal, lang), lang)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Column 2: Expanded Cuisines & Dietary */}
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">{t.cuisineGroup}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CUISINE_OPTIONS.map((cuisine) => (
                      <button
                        key={cuisine}
                        type="button"
                        data-testid={`cuisine-filter-${cuisine}`}
                        aria-pressed={filters.cuisine === cuisine}
                        onClick={() => handleCuisineToggle(cuisine)}
                        className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap cursor-pointer ${
                          filters.cuisine === cuisine
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
                        }`}
                      >
                        {toSentenceCaseLabel(translateCuisineLabel(cuisine, lang), lang)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">{t.dietary}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {DIETARY_OPTIONS.map((dietary) => (
                      <button
                        key={dietary}
                        type="button"
                        data-testid={`dietary-filter-${dietary}`}
                        aria-pressed={filters.dietary === dietary}
                        onClick={() => handleDietaryToggle(dietary)}
                        className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap cursor-pointer ${
                          filters.dietary === dietary
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
                        }`}
                      >
                        {toSentenceCaseLabel(translateDietaryLabel(dietary, lang), lang)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Column 3: Real-Time Price Budget, Food Macros & Rating/Badges */}
              <div className="flex flex-col gap-6">
                {/* Price Tier + Real-Time VND Budget Cap */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--ink-primary)]">{t.priceBudget}</span>
                    <span className="text-xs font-normal text-[var(--brand-accent)] tabular-nums">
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
                        className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap cursor-pointer ${
                          filters.priceLevel === level
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
                        }`}
                      >
                        {getPriceLabel(level)}
                      </button>
                    ))}
                  </div>

                  {/* Quick VND Caps + Labeled Precision Slider */}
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
                          className={`btn-tactile rl-btn-sm rounded-lg tabular-nums cursor-pointer ${
                            active
                              ? 'bg-[var(--slate-900)] text-[#edf2f9] font-semibold'
                              : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          ≤ {formatVndCompact(cap, lang)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-col gap-1 pt-1">
                    <label htmlFor="budget-cap-slider" className="text-xs font-medium text-[var(--ink-muted)]">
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
                      className="w-full accent-[var(--brand-primary)] cursor-pointer h-1.5"
                    />
                  </div>
                </div>

                {/* Expanded Food Macros + Precision Calorie / Protein Sliders */}
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">{t.macroFocus}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {MACRO_FOCUS_OPTIONS.map((focus) => (
                      <button
                        key={focus}
                        type="button"
                        data-testid={`macro-filter-${focus}`}
                        aria-pressed={filters.macroFocus === focus}
                        onClick={() => handleMacroToggle(focus)}
                        className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap cursor-pointer ${
                          filters.macroFocus === focus
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
                        }`}
                      >
                        {getMacroLabel(focus)}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between text-xs gap-1">
                        <label htmlFor="max-calories-slider" className="font-medium text-[var(--ink-muted)]">
                          {t.maxCaloriesLabel}
                        </label>
                        <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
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
                        className="w-full accent-[var(--brand-primary)] cursor-pointer h-1.5"
                      />
                    </div>

                    <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between text-xs gap-1">
                        <label htmlFor="min-protein-slider" className="font-medium text-[var(--ink-muted)]">
                          {t.minProteinLabel}
                        </label>
                        <span className="font-semibold text-[var(--brand-accent)] tabular-nums">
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
                        className="w-full accent-[var(--brand-primary)] cursor-pointer h-1.5"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-semibold text-[var(--ink-primary)]">{t.ratingAndPick}</span>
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
                        className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap cursor-pointer tabular-nums ${
                          filters.minRating === rOpt.val
                            ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                            : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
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
                          className={`btn-tactile rl-btn-sm rounded-lg whitespace-nowrap inline-flex items-center gap-1 cursor-pointer ${
                            isActive
                              ? isTravelers
                                ? 'bg-[var(--amber-accent-ink)] text-[#fbf6ee] font-semibold shadow-layered-sm'
                                : 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] font-semibold shadow-layered-sm'
                              : isTravelers
                              ? 'bg-[var(--amber-chip-bg)] text-[var(--amber-soft-ink)] border border-[var(--amber-soft-border)] font-normal hover:opacity-90'
                              : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] font-normal hover:bg-[var(--border-subtle)]'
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
