import { useState, useMemo, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import {
  Place,
  MacroLogEntry,
  PortionMultiplier,
  MealType
} from '../types';
import {
  MACRO_GOAL_PRESETS,
  CANONICAL_DISH_MACROS,
  getPlaceMacroProfile,
  getPlaceMacroProfiles,
  resolveEntryMacroProfile,
  computeEntryMacros,
  calculateDailyMacroTotals,
  calculateGoalProgress,
  buildCrawlTrayChartData,
  CrawlTrayChartItem,
  formatRating
} from '../utils/directory';

interface MacroTrackerSectionProps {
  places: Place[];
  selectedPlaceId: string;
  selectedProfileId?: string;
  macroEntries: MacroLogEntry[];
  onSelectPlace: (placeId: string, profileId?: string) => void;
  onOpenPlaceDetail: (place: Place) => void;
  onAddMacroEntry: (entry: Omit<MacroLogEntry, 'id'>) => void;
  onUpdateMacroEntryPortion: (entryId: string, portion: PortionMultiplier) => void;
  onRemoveMacroEntry: (entryId: string) => void;
  onClearMacroEntries: () => void;
  onLoadSampleCrawl: () => void;
}

type CrawlChartMode = 'all' | 'macros' | 'kcal-split';

interface CustomChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    payload?: CrawlTrayChartItem;
  }>;
}

function CrawlTrayBarTooltip({ active, payload }: CustomChartTooltipProps) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) {
    return null;
  }

  const item = payload[0].payload;

  return (
    <div className="bg-white/98 backdrop-blur-xs p-3.5 rounded-2xl border border-[#e9e1dd] shadow-lg text-xs max-w-[280px] tabular-nums">
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#006d43]">
          {item.mealSlot} · {item.portion}x {item.vddCode ? `· ${item.vddCode}` : ''}
        </span>
        <span className="font-extrabold text-xs text-[#1e1b19]">
          {item.calories} kcal
        </span>
      </div>
      <div className="font-extrabold text-sm text-[#1e1b19] leading-snug">
        {item.placeName}
      </div>
      <div className="text-[11px] text-[#3d4a41] mt-0.5 line-clamp-2">
        {item.dishName}
      </div>

      {item.modifierLabels.length > 0 && (
        <div className="mt-1.5 pt-1.5 border-t border-[#f4ece8] text-[10px] text-[#006d43] font-semibold">
          Modifiers: {item.modifierLabels.join(', ')}
        </div>
      )}

      <div className="mt-2 pt-2 border-t border-[#f4ece8] space-y-1">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[#3d4a41] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#00aa6c] inline-block" />
            Total Energy
          </span>
          <span className="font-extrabold text-[#1e1b19]">{item.calories} kcal</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[#006d43] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#006d43] inline-block" />
            Protein
          </span>
          <span className="font-bold text-[#1e1b19]">
            {item.protein}g <span className="text-[#6d7a70] font-normal">({item.proteinKcal} kcal)</span>
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[#855300] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#cf8400] inline-block" />
            Net Carbs
          </span>
          <span className="font-bold text-[#1e1b19]">
            {item.carbs}g <span className="text-[#6d7a70] font-normal">({item.carbsKcal} kcal)</span>
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[#3d4a41] font-semibold">
            <span className="w-2 h-2 rounded-full bg-[#3d4a41] inline-block" />
            Total Fat
          </span>
          <span className="font-bold text-[#1e1b19]">
            {item.fat}g <span className="text-[#6d7a70] font-normal">({item.fatKcal} kcal)</span>
          </span>
        </div>
      </div>
    </div>
  );
}

const PORTION_OPTIONS: Array<{ value: PortionMultiplier; label: string; desc: string }> = [
  { value: 0.5, label: '0.5x Tasting', desc: 'Shared bowl / half portion' },
  { value: 1, label: '1x Standard (VDD)', desc: 'Official VDD 1x serving' },
  { value: 1.5, label: '1.5x Hearty', desc: 'Extra meat & noodles' }
];

const MEAL_SLOTS: MealType[] = ['Breakfast', 'Lunch', 'Dinner'];

export function MacroTrackerSection({
  places,
  selectedPlaceId,
  selectedProfileId,
  macroEntries,
  onSelectPlace,
  onOpenPlaceDetail,
  onAddMacroEntry,
  onUpdateMacroEntryPortion,
  onRemoveMacroEntry,
  onClearMacroEntries,
  onLoadSampleCrawl
}: MacroTrackerSectionProps) {
  const [selectedGoalId, setSelectedGoalId] = useState<string>(MACRO_GOAL_PRESETS[0].id);
  const [portion, setPortion] = useState<PortionMultiplier>(1);
  const [mealSlot, setMealSlot] = useState<MealType>('Lunch');
  const [selectedModifiers, setSelectedModifiers] = useState<Record<string, string[]>>({});
  const [chartMode, setChartMode] = useState<CrawlChartMode>('all');
  const [activeProfileId, setActiveProfileId] = useState<string>(
    selectedProfileId || selectedPlaceId || 'place-1'
  );
  const [showVddPdf, setShowVddPdf] = useState<boolean>(false);

  useEffect(() => {
    if (selectedProfileId) {
      setActiveProfileId(selectedProfileId);
    } else if (selectedPlaceId) {
      setActiveProfileId((prev) =>
        selectedPlaceId === 'place-4' && prev === 'place-4-nem-cua-be'
          ? 'place-4-nem-cua-be'
          : selectedPlaceId
      );
    }
    setShowVddPdf(false);
  }, [selectedPlaceId, selectedProfileId]);

  const activePlace = useMemo(() => {
    return places.find((p) => p.id === selectedPlaceId) || places[0] || null;
  }, [places, selectedPlaceId]);

  const activePlaceProfiles = useMemo(() => {
    if (!activePlace) return [];
    return getPlaceMacroProfiles(activePlace);
  }, [activePlace]);

  const activeProfile = useMemo(() => {
    if (!activePlace) return null;
    return getPlaceMacroProfile(activePlace, activeProfileId);
  }, [activePlace, activeProfileId]);

  const profileKey = activeProfile?.id || activePlace?.id || 'place-1';

  const currentPlaceModifiers = useMemo(() => {
    return selectedModifiers[profileKey] || [];
  }, [profileKey, selectedModifiers]);

  const previewMacros = useMemo(() => {
    if (!activeProfile) return null;
    return computeEntryMacros(activeProfile, portion, currentPlaceModifiers);
  }, [activeProfile, portion, currentPlaceModifiers]);

  const activeGoal = useMemo(() => {
    return MACRO_GOAL_PRESETS.find((g) => g.id === selectedGoalId) || MACRO_GOAL_PRESETS[0];
  }, [selectedGoalId]);

  const dailyTotals = useMemo(() => {
    return calculateDailyMacroTotals(macroEntries, places);
  }, [macroEntries, places]);

  const crawlChartData = useMemo(() => {
    return buildCrawlTrayChartData(macroEntries, places);
  }, [macroEntries, places]);

  // Build the selectable VDD Dish cards across all places (includes both Bún chả HAN-113016 and Bún nem cua bể SFF-113017)
  const selectableDishCards = useMemo(() => {
    const cards: Array<{
      cardKey: string;
      testId: string;
      place: Place;
      profile: ReturnType<typeof getPlaceMacroProfile>;
    }> = [];

    for (const place of places) {
      const profiles = getPlaceMacroProfiles(place);
      profiles.forEach((profile, idx) => {
        const isSecondary = idx > 0;
        const cardKey = isSecondary ? `${place.id}-${profile.id}` : place.id;
        const testId = isSecondary
          ? `macro-dish-select-${profile.id}`
          : `macro-dish-select-${place.id}`;
        cards.push({
          cardKey,
          testId,
          place,
          profile
        });
      });
    }
    return cards;
  }, [places]);

  const handleToggleModifier = (targetKey: string, modId: string) => {
    setSelectedModifiers((prev) => {
      const existing = prev[targetKey] || [];
      const next = existing.includes(modId)
        ? existing.filter((id) => id !== modId)
        : [...existing, modId];
      return { ...prev, [targetKey]: next };
    });
  };

  const handleLogCurrentDish = () => {
    if (!activePlace || !activeProfile) return;
    onAddMacroEntry({
      placeId: activePlace.id,
      profileId: activeProfile.id || activePlace.id,
      placeName: activePlace.name,
      dishName: activeProfile.dishName,
      portion,
      selectedModifierIds: currentPlaceModifiers,
      mealSlot
    });
  };

  const caloriePct = calculateGoalProgress(dailyTotals.calories, activeGoal.calories);
  const proteinPct = calculateGoalProgress(dailyTotals.protein, activeGoal.protein);
  const carbsPct = calculateGoalProgress(dailyTotals.carbs, activeGoal.carbs);
  const fatPct = calculateGoalProgress(dailyTotals.fat, activeGoal.fat);
  const sodiumPct = calculateGoalProgress(dailyTotals.sodium, activeGoal.sodiumLimit);

  // Approx 115 kcal per full 1.7km loop around Hoàn Kiếm Lake
  const hoanKiemLakeLoops = Math.max(0, Number((dailyTotals.calories / 115).toFixed(1)));

  return (
    <section
      id="macro-tracker-section"
      data-testid="macro-tracker-section"
      className="w-full py-12 md:py-20 bg-[#f4ece8]/70 border-y border-[#e9e1dd] scroll-mt-32"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Section Header & Goal Presets */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <div className="text-[#006d43] font-bold text-xs uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">science</span>
              Bộ Y Tế — Viện Dinh Dưỡng (VDD) Official Culinary Nutrition Planner
            </div>
            <h2 className="font-extrabold text-2xl md:text-3xl text-[#1e1b19] tracking-tight">
              Street Food Macro &amp; Nutrition Tracker
            </h2>
            <p className="text-sm text-[#3d4a41] mt-1 max-w-2xl">
              Grounded in 7 official Bộ Y Tế — Viện Dinh Dưỡng (National Institute of Nutrition) sheets. Inspect exact gram-by-gram ingredient breakdowns, micronutrients, and customize bowl portions across Hoàn Kiếm.
            </p>
          </div>

          {/* Goal Preset Selector Buttons */}
          <div
            className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-[#e9e1dd] shadow-xs"
            role="group"
            aria-label="Daily nutrition goal presets"
          >
            {MACRO_GOAL_PRESETS.map((preset) => {
              const isSelected = preset.id === activeGoal.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`macro-preset-${preset.id}`}
                  onClick={() => setSelectedGoalId(preset.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex flex-col items-start text-left ${
                    isSelected
                      ? 'bg-[#006d43] text-white shadow-xs'
                      : 'text-[#3d4a41] hover:bg-[#faf2ee] hover:text-[#1e1b19]'
                  }`}
                >
                  <span>{preset.name}</span>
                  <span
                    className={`text-[10px] font-semibold tabular-nums ${
                      isSelected ? 'text-[#aaefc7]' : 'text-[#6d7a70]'
                    }`}
                  >
                    {preset.calories.toLocaleString()} kcal · {preset.protein}g P
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dish Selector Strip across all 7 Official VDD Dishes & 6 Hoàn Kiếm Spots */}
        <div className="mb-6">
          <div className="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#3d4a41]">
              Select an Official VDD Dish to Inspect &amp; Customize ({selectableDishCards.length} VDD sheets across {places.length} spots)
            </span>
            <span className="text-xs text-[#6d7a70] tabular-nums">
              Active target: <strong className="text-[#1e1b19]">{activeGoal.name}</strong> ({activeGoal.calories} kcal)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {selectableDishCards.map(({ cardKey, testId, place, profile }) => {
              const targetProfId = profile.id || place.id;
              const isSelected =
                activePlace?.id === place.id &&
                (activeProfile?.id || activePlace.id) === targetProfId;
              const loggedCount = macroEntries.filter((e) => {
                const resolved = resolveEntryMacroProfile(e, places);
                return e.placeId === place.id && (resolved.id || e.placeId) === targetProfId;
              }).length;

              return (
                <button
                  key={cardKey}
                  type="button"
                  data-testid={testId}
                  onClick={() => {
                    setActiveProfileId(targetProfId);
                    onSelectPlace(place.id, targetProfId);
                  }}
                  className={`min-h-[66px] p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-white border-[#00aa6c] ring-2 ring-[#00aa6c]/30 shadow-sm'
                      : 'bg-white/80 hover:bg-white border-[#e9e1dd]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-[#006d43] tabular-nums">
                        #{place.pinNumber}
                      </span>
                      {profile.vddCode && (
                        <span className="px-1.5 py-0.5 rounded bg-[#f4ece8] text-[#006d43] font-extrabold text-[10px] tabular-nums">
                          {profile.vddCode}
                        </span>
                      )}
                      {loggedCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-[#aaefc7] text-[#006d43] font-extrabold text-[10px] tabular-nums shrink-0">
                          {loggedCount} in tray
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-xs sm:text-sm text-[#1e1b19] truncate mt-0.5">
                      {profile.vietnameseTitle || profile.dishName}
                    </div>
                    <div className="text-[11px] text-[#6d7a70] truncate">
                      {place.name}
                    </div>
                  </div>

                  <div className="text-right shrink-0 tabular-nums">
                    <div className="font-extrabold text-sm text-[#1e1b19]">
                      {profile.calories} <span className="text-[10px] font-semibold text-[#6d7a70]">kcal</span>
                    </div>
                    <div className="text-[10px] font-semibold text-[#006d43]">
                      {profile.protein}g P · {profile.carbs}g C · {profile.fat}g F
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main 12-Column Interactive Macro Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column (7 cols): Active Dish Customizer & VDD Nutrition Inspector */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-[#e9e1dd] shadow-sm overflow-hidden">
            {activePlace && activeProfile && previewMacros ? (
              <div className="p-5 sm:p-7 flex flex-col gap-6">
                {/* Dish Header with Image, VDD Code & Place Detail Trigger */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#f4ece8]">
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={activePlace.imageUrl}
                      alt={activePlace.name}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-[#e9e1dd] shrink-0 bg-[#f4ece8]"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-[#006d43] mb-0.5">
                        <span>{activePlace.zone}</span>
                        <span>·</span>
                        <span>★ {formatRating(activePlace.rating)}</span>
                        {activeProfile.vddCode && (
                          <span
                            data-testid="macro-active-vdd-code"
                            className="px-2 py-0.5 rounded-md bg-[#006d43] text-white text-[10px] font-extrabold"
                          >
                            VDD {activeProfile.vddCode}
                          </span>
                        )}
                      </div>
                      <h3
                        data-testid="macro-active-place-name"
                        className="font-extrabold text-lg sm:text-xl text-[#1e1b19] leading-snug"
                      >
                        {activePlace.name}
                      </h3>
                      <p
                        data-testid="macro-active-dish-name"
                        className="text-xs sm:text-sm font-extrabold text-[#006d43] mt-0.5"
                      >
                        {activeProfile.dishName}
                      </p>
                      <p className="text-xs text-[#6d7a70] mt-0.5">
                        {activeProfile.servingSizeLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => onOpenPlaceDetail(activePlace)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#faf2ee] hover:bg-[#f4ece8] text-[#1e1b19] border border-[#e9e1dd] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px] text-[#006d43]">
                        open_in_full
                      </span>
                      <span>Place Info &amp; Map</span>
                    </button>

                    {activeProfile.vddPdfUrl && (
                      <button
                        type="button"
                        data-testid="toggle-vdd-pdf-sheet-btn"
                        onClick={() => setShowVddPdf((prev) => !prev)}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#006d43]/10 hover:bg-[#006d43] text-[#006d43] hover:text-white border border-[#006d43]/25 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">description</span>
                        <span>{showVddPdf ? 'Hide VDD PDF' : `VDD Sheet (${activeProfile.vddCode})`}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Dish Switcher if active place has multiple official VDD profiles (e.g., Bún Chả Đắc Kim) */}
                {activePlaceProfiles.length > 1 && (
                  <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#006d43] mb-2">
                      Switch Official VDD Dish at {activePlace.name}:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activePlaceProfiles.map((prof) => {
                        const profId = prof.id || activePlace.id;
                        const isCurrent = (activeProfile.id || activePlace.id) === profId;
                        return (
                          <button
                            key={profId}
                            type="button"
                            data-testid={`switch-place-vdd-profile-${profId}`}
                            onClick={() => {
                              setActiveProfileId(profId);
                              onSelectPlace(activePlace.id, profId);
                            }}
                            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              isCurrent
                                ? 'bg-[#006d43] text-white border-[#006d43]'
                                : 'bg-white text-[#1e1b19] border-[#e9e1dd] hover:bg-[#f4ece8]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-xs truncate">
                                {prof.vietnameseTitle || prof.dishName}
                              </div>
                              <div
                                className={`text-[10px] ${
                                  isCurrent ? 'text-[#aaefc7]' : 'text-[#6d7a70]'
                                }`}
                              >
                                Code: {prof.vddCode}
                              </div>
                            </div>
                            <span className="font-extrabold text-xs shrink-0 tabular-nums">
                              {prof.calories} kcal
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Inline Official VDD PDF Sheet Viewer when toggled */}
                {showVddPdf && activeProfile.vddPdfUrl && (
                  <div
                    data-testid="vdd-pdf-preview-container"
                    className="rounded-2xl overflow-hidden border-2 border-[#006d43]/30 bg-[#faf2ee]"
                  >
                    <div className="px-4 py-2 bg-[#006d43] text-white text-xs font-bold flex items-center justify-between">
                      <span>
                        Bộ Y Tế — Viện Dinh Dưỡng Official Sheet ({activeProfile.vddCode}: {activeProfile.vietnameseTitle})
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowVddPdf(false)}
                        className="text-white/90 hover:text-white font-extrabold cursor-pointer"
                      >
                        Close ✕
                      </button>
                    </div>
                    <iframe
                      src={activeProfile.vddPdfUrl}
                      title={`Official VDD Sheet ${activeProfile.vddCode}`}
                      className="w-full h-80 border-0 bg-white"
                    />
                  </div>
                )}

                {/* Live Calculated Nutrition Readout Grid */}
                <div>
                  <div className="flex items-center justify-between mb-2.5 flex-wrap gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#3d4a41]">
                      Configured Bowl Macros ({portion}x Portion)
                    </span>
                    <span className="text-xs font-semibold text-[#006d43] tabular-nums">
                      Split: {previewMacros.proteinPct}% Protein · {previewMacros.carbsPct}% Carbs · {previewMacros.fatPct}% Fat
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5 tabular-nums">
                    <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                      <div className="text-[11px] font-bold text-[#6d7a70]">Calories</div>
                      <div
                        data-testid="macro-preview-calories"
                        className="font-extrabold text-lg text-[#1e1b19] mt-0.5"
                      >
                        {previewMacros.calories}
                        <span className="text-xs font-normal text-[#6d7a70] ml-0.5">kcal</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                      <div className="text-[11px] font-bold text-[#006d43]">Protein</div>
                      <div
                        data-testid="macro-preview-protein"
                        className="font-extrabold text-lg text-[#006d43] mt-0.5"
                      >
                        {previewMacros.protein}
                        <span className="text-xs font-normal ml-0.5">g</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                      <div className="text-[11px] font-bold text-[#855300]">Net Carbs</div>
                      <div
                        data-testid="macro-preview-carbs"
                        className="font-extrabold text-lg text-[#855300] mt-0.5"
                      >
                        {previewMacros.carbs}
                        <span className="text-xs font-normal ml-0.5">g</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                      <div className="text-[11px] font-bold text-[#3d4a41]">Total Fat</div>
                      <div
                        data-testid="macro-preview-fat"
                        className="font-extrabold text-lg text-[#1e1b19] mt-0.5"
                      >
                        {previewMacros.fat}
                        <span className="text-xs font-normal text-[#6d7a70] ml-0.5">g</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                      <div className="text-[11px] font-bold text-[#3d4a41]">Herb Fiber</div>
                      <div className="font-extrabold text-lg text-[#1e1b19] mt-0.5">
                        {previewMacros.fiber}
                        <span className="text-xs font-normal text-[#6d7a70] ml-0.5">g</span>
                      </div>
                    </div>

                    <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                      <div className="text-[11px] font-bold text-[#6d7a70]">Sodium</div>
                      <div
                        data-testid="macro-preview-sodium"
                        className="font-extrabold text-lg text-[#1e1b19] mt-0.5"
                      >
                        {previewMacros.sodium}
                        <span className="text-xs font-normal text-[#6d7a70] ml-0.5">mg</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#3d4a41] mt-2.5 leading-relaxed">
                    {activeProfile.nutritionNote}
                  </p>
                </div>

                {/* Official VDD Ingredient Breakdown & Micronutrients */}
                {activeProfile.ingredients && activeProfile.ingredients.length > 0 && (
                  <div
                    data-testid="vdd-ingredient-breakdown"
                    className="p-4 rounded-2xl bg-[#faf2ee]/80 border border-[#e9e1dd] flex flex-col gap-3 tabular-nums"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#006d43] flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px]">fact_check</span>
                        Thành phần món ăn (Official VDD Ingredient Weights &amp; Energy)
                      </span>
                      <span className="text-xs font-bold text-[#1e1b19]">
                        1x Base Weight: {activeProfile.totalWeightG}g · {activeProfile.calories} kcal
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {activeProfile.ingredients.map((ing, idx) => {
                        const scaledWeight = Number((ing.weightG * portion).toFixed(1));
                        const scaledKcal =
                          ing.calories !== null ? Number((ing.calories * portion).toFixed(1)) : null;
                        return (
                          <div
                            key={idx}
                            className="py-1.5 px-2.5 rounded-xl bg-white border border-[#e9e1dd] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-bold text-[#1e1b19]">{ing.nameVi}</span>{' '}
                              <span className="text-[11px] text-[#6d7a70]">({ing.nameEn})</span>
                            </div>
                            <div className="text-right shrink-0 font-bold text-[#006d43] text-[11px]">
                              {scaledWeight}g ·{' '}
                              <span className="text-[#1e1b19]">
                                {scaledKcal !== null ? `${scaledKcal} kcal` : ing.note || 'Broth'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Official VDD Micronutrients & Minerals */}
                    {activeProfile.micronutrients && (
                      <div className="pt-2 border-t border-[#e9e1dd] flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="font-bold text-[#3d4a41] mr-1">VDD Micronutrients (1x):</span>
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                          Salt eq: <strong>{activeProfile.micronutrients.saltEquivalentG}g</strong>
                        </span>
                        {activeProfile.micronutrients.calciumMg !== undefined && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                            Calcium: <strong>{activeProfile.micronutrients.calciumMg}mg</strong>
                          </span>
                        )}
                        {activeProfile.micronutrients.ironMg !== undefined && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                            Iron: <strong>{activeProfile.micronutrients.ironMg}mg</strong>
                          </span>
                        )}
                        {activeProfile.micronutrients.zincMg !== undefined && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                            Zinc: <strong>{activeProfile.micronutrients.zincMg}mg</strong>
                          </span>
                        )}
                        {activeProfile.micronutrients.magnesiumMg !== undefined && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                            Magnesium: <strong>{activeProfile.micronutrients.magnesiumMg}mg</strong>
                          </span>
                        )}
                        {activeProfile.micronutrients.vitaminAUg !== undefined && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                            Vit A: <strong>{activeProfile.micronutrients.vitaminAUg}µg</strong>
                          </span>
                        )}
                        {activeProfile.micronutrients.vitaminCMg !== undefined && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                            Vit C: <strong>{activeProfile.micronutrients.vitaminCMg}mg</strong>
                          </span>
                        )}
                        {activeProfile.micronutrients.cholesterolMg !== undefined && (
                          <span className="px-2 py-0.5 rounded-md bg-white border border-[#e9e1dd] text-[#1e1b19]">
                            Cholesterol: <strong>{activeProfile.micronutrients.cholesterolMg}mg</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Portion Size & Meal Slot Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-7">
                    <span className="block text-xs font-extrabold uppercase tracking-wider text-[#3d4a41] mb-2">
                      1. Portion Size
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {PORTION_OPTIONS.map((opt) => {
                        const isSelected = portion === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            data-testid={`portion-btn-${opt.value}`}
                            onClick={() => setPortion(opt.value)}
                            className={`min-h-[48px] p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#006d43] text-white border-[#006d43]'
                                : 'bg-[#faf2ee] hover:bg-[#f4ece8] text-[#1e1b19] border-[#e9e1dd]'
                            }`}
                          >
                            <div className="font-bold text-xs">{opt.label}</div>
                            <div
                              className={`text-[10px] mt-0.5 line-clamp-1 ${
                                isSelected ? 'text-[#aaefc7]' : 'text-[#6d7a70]'
                              }`}
                            >
                              {opt.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="sm:col-span-5">
                    <span className="block text-xs font-extrabold uppercase tracking-wider text-[#3d4a41] mb-2">
                      2. Crawl Meal Slot
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {MEAL_SLOTS.map((slot) => {
                        const isSelected = mealSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setMealSlot(slot)}
                            className={`min-h-[48px] px-2.5 py-2 rounded-xl border font-bold text-xs transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#1e1b19] text-white border-[#1e1b19]'
                                : 'bg-[#faf2ee] hover:bg-[#f4ece8] text-[#3d4a41] border-[#e9e1dd]'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Hanoi Street Preparation Modifiers */}
                <div>
                  <span className="block text-xs font-extrabold uppercase tracking-wider text-[#3d4a41] mb-2">
                    3. Local Hanoi Preparation Modifiers (Optional)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeProfile.modifiers.map((mod) => {
                      const isChecked = currentPlaceModifiers.includes(mod.id);
                      const kcalSign = mod.caloriesDelta > 0 ? `+${mod.caloriesDelta}` : mod.caloriesDelta;
                      const protSign = mod.proteinDelta > 0 ? `+${mod.proteinDelta}g P` : mod.proteinDelta < 0 ? `${mod.proteinDelta}g P` : '';

                      return (
                        <button
                          key={mod.id}
                          type="button"
                          data-testid={`modifier-btn-${mod.id}`}
                          onClick={() => handleToggleModifier(profileKey, mod.id)}
                          aria-pressed={isChecked}
                          className={`min-h-[52px] p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                            isChecked
                              ? 'bg-[#aaefc7]/35 border-[#00aa6c] text-[#1e1b19]'
                              : 'bg-[#faf2ee] hover:bg-[#f4ece8] border-[#e9e1dd] text-[#3d4a41]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-xs text-[#1e1b19] flex items-center gap-1.5">
                              <span className="material-symbols-outlined text-[16px] text-[#006d43]">
                                {isChecked ? 'check_box' : 'check_box_outline_blank'}
                              </span>
                              <span className="truncate">{mod.label}</span>
                            </div>
                            <div className="text-[11px] text-[#6d7a70] pl-5 mt-0.5">
                              {mod.vietnameseNote}
                            </div>
                          </div>

                          <div className="text-right shrink-0 tabular-nums text-[11px] font-extrabold text-[#006d43]">
                            <div>{kcalSign} kcal</div>
                            {protSign && <div className="text-[#855300]">{protSign}</div>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary CTA: Add to Crawl Tray */}
                <div className="pt-2 border-t border-[#f4ece8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs text-[#3d4a41] tabular-nums">
                    Ready to log: <strong className="text-[#1e1b19]">{portion}x {activeProfile.vietnameseTitle || activePlace.name}</strong> ({previewMacros.calories} kcal, {previewMacros.protein}g protein)
                  </div>
                  <button
                    type="button"
                    data-testid="add-to-macro-tray-btn"
                    onClick={handleLogCurrentDish}
                    className="min-h-[46px] px-6 py-3 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]">add_Task</span>
                    <span>Add Dish to Crawl Tray</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Right Column (5 cols): Daily Crawl Macro Summary, Recharts Breakdown & Logged Tray */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-[#e9e1dd] shadow-sm p-5 sm:p-7 flex flex-col gap-6">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#f4ece8]">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#006d43]">
                  Daily Nutrition Ledger
                </div>
                <h3 className="font-extrabold text-xl text-[#1e1b19] mt-0.5">
                  Today&apos;s Hoàn Kiếm Crawl Tray
                </h3>
                <p className="text-xs text-[#6d7a70] mt-0.5">
                  {activeGoal.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="load-sample-crawl-btn"
                  onClick={onLoadSampleCrawl}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#faf2ee] hover:bg-[#f4ece8] text-[#006d43] border border-[#e9e1dd] font-bold text-xs transition-colors cursor-pointer"
                >
                  Sample Crawl
                </button>
                {macroEntries.length > 0 && (
                  <button
                    type="button"
                    data-testid="clear-macro-tray-btn"
                    onClick={onClearMacroEntries}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#faf2ee] hover:bg-[#f4ece8] text-[#3d4a41] border border-[#e9e1dd] font-bold text-xs transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Calorie & Macro Progress Bars */}
            <div className="space-y-3.5 tabular-nums">
              {/* Total Calories */}
              <div>
                <div className="flex items-baseline justify-between text-xs mb-1">
                  <span className="font-bold text-[#1e1b19]">Total Energy (Calories)</span>
                  <span data-testid="daily-total-calories" className="font-extrabold text-sm text-[#1e1b19]">
                    {dailyTotals.calories.toLocaleString()} / {activeGoal.calories.toLocaleString()} kcal ({caloriePct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#f4ece8] overflow-hidden">
                  <div
                    className="h-full bg-[#00aa6c] transition-all duration-300 rounded-full"
                    style={{ width: `${caloriePct}%` }}
                  />
                </div>
              </div>

              {/* Protein, Carbs, Fat 3-Col Bars */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                  <div className="text-[11px] font-bold text-[#006d43]">Protein</div>
                  <div data-testid="daily-total-protein" className="font-extrabold text-sm text-[#1e1b19] mt-0.5">
                    {dailyTotals.protein}g <span className="text-[10px] font-normal text-[#6d7a70]">/ {activeGoal.protein}g</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#e9e1dd] mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#006d43] rounded-full transition-all duration-300"
                      style={{ width: `${proteinPct}%` }}
                    />
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                  <div className="text-[11px] font-bold text-[#855300]">Carbs</div>
                  <div data-testid="daily-total-carbs" className="font-extrabold text-sm text-[#1e1b19] mt-0.5">
                    {dailyTotals.carbs}g <span className="text-[10px] font-normal text-[#6d7a70]">/ {activeGoal.carbs}g</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#e9e1dd] mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#cf8400] rounded-full transition-all duration-300"
                      style={{ width: `${carbsPct}%` }}
                    />
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd]">
                  <div className="text-[11px] font-bold text-[#3d4a41]">Fat</div>
                  <div data-testid="daily-total-fat" className="font-extrabold text-sm text-[#1e1b19] mt-0.5">
                    {dailyTotals.fat}g <span className="text-[10px] font-normal text-[#6d7a70]">/ {activeGoal.fat}g</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[#e9e1dd] mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#3d4a41] rounded-full transition-all duration-300"
                      style={{ width: `${fatPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Sodium & Fiber / Walking Offset Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[#3d4a41]">
                <span>
                  Sodium: <strong className="text-[#1e1b19]">{dailyTotals.sodium.toLocaleString()}mg</strong> / {activeGoal.sodiumLimit.toLocaleString()}mg ({sodiumPct}%)
                </span>
                <span>
                  Herb Fiber: <strong className="text-[#006d43]">{dailyTotals.fiber}g</strong>
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-[#3d4a41]">
                  <span className="material-symbols-outlined text-[18px] text-[#006d43]">
                    directions_walk
                  </span>
                  <span>Hoàn Kiếm Lake Walk Equivalent (1.7 km/loop):</span>
                </div>
                <span className="font-extrabold text-[#006d43] shrink-0">
                  {hoanKiemLakeLoops} loops
                </span>
              </div>
            </div>

            {/* Dynamic Recharts BarChart: Per-Dish Calorie & Macro Breakdown */}
            <div
              data-testid="macro-crawl-barchart"
              className="pt-4 border-t border-[#f4ece8]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#3d4a41] block">
                    Per-Dish Calorie &amp; Macro Chart
                  </span>
                  <span className="text-[11px] text-[#6d7a70]">
                    {chartMode === 'all'
                      ? 'Comparing total kcal (left axis) & P/C/F grams (right axis)'
                      : chartMode === 'macros'
                      ? 'Protein, Net Carbs & Fat in grams per logged dish'
                      : 'Caloric energy contribution from Protein, Carbs & Fat (kcal)'}
                  </span>
                </div>

                {/* Chart Metric Mode Switcher */}
                <div
                  className="inline-flex items-center gap-1 bg-[#faf2ee] p-1 rounded-xl border border-[#e9e1dd]"
                  role="group"
                  aria-label="Bar chart display mode"
                >
                  <button
                    type="button"
                    data-testid="chart-mode-all"
                    onClick={() => setChartMode('all')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      chartMode === 'all'
                        ? 'bg-[#006d43] text-white'
                        : 'text-[#3d4a41] hover:text-[#1e1b19]'
                    }`}
                  >
                    Kcal + Macros
                  </button>
                  <button
                    type="button"
                    data-testid="chart-mode-macros"
                    onClick={() => setChartMode('macros')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      chartMode === 'macros'
                        ? 'bg-[#006d43] text-white'
                        : 'text-[#3d4a41] hover:text-[#1e1b19]'
                    }`}
                  >
                    Macros (g)
                  </button>
                  <button
                    type="button"
                    data-testid="chart-mode-kcal-split"
                    onClick={() => setChartMode('kcal-split')}
                    className={`min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      chartMode === 'kcal-split'
                        ? 'bg-[#006d43] text-white'
                        : 'text-[#3d4a41] hover:text-[#1e1b19]'
                    }`}
                  >
                    Kcal Split
                  </button>
                </div>
              </div>

              {crawlChartData.length === 0 ? (
                <div
                  data-testid="macro-chart-empty"
                  className="h-44 rounded-2xl bg-[#faf2ee]/70 border border-dashed border-[#e9e1dd] flex flex-col items-center justify-center text-center p-4"
                >
                  <span className="material-symbols-outlined text-[24px] text-[#6d7a70] mb-1">
                    bar_chart
                  </span>
                  <span className="text-xs font-bold text-[#1e1b19]">
                    No dishes plotted yet
                  </span>
                  <span className="text-[11px] text-[#6d7a70] mt-0.5">
                    Add a dish or load the Sample Crawl to visualize per-dish calories &amp; macros.
                  </span>
                </div>
              ) : (
                <div className="w-full h-64 bg-[#faf2ee]/60 rounded-2xl border border-[#e9e1dd] p-3 pt-3.5 tabular-nums">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    {chartMode === 'all' ? (
                      <BarChart
                        data={crawlChartData}
                        margin={{ top: 8, right: 4, left: 0, bottom: 4 }}
                        barGap={3}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e9e1dd" vertical={false} />
                        <XAxis
                          dataKey="chartKey"
                          tick={{ fill: '#3d4a41', fontSize: 10, fontWeight: 700 }}
                          axisLine={{ stroke: '#e9e1dd' }}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          yAxisId="kcal"
                          orientation="left"
                          width={46}
                          tick={{ fill: '#006d43', fontSize: 10, fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}k`}
                        />
                        <YAxis
                          yAxisId="grams"
                          orientation="right"
                          width={34}
                          tick={{ fill: '#6d7a70', fontSize: 10, fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}g`}
                        />
                        <Tooltip content={<CrawlTrayBarTooltip />} cursor={{ fill: '#f4ece8', opacity: 0.6 }} />
                        <Legend
                          wrapperStyle={{ fontSize: '11px', fontWeight: 700, paddingTop: '8px' }}
                          iconType="circle"
                          iconSize={8}
                        />
                        <Bar
                          yAxisId="kcal"
                          dataKey="calories"
                          name="Calories (kcal)"
                          fill="#00aa6c"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={22}
                        />
                        <Bar
                          yAxisId="grams"
                          dataKey="protein"
                          name="Protein (g)"
                          fill="#006d43"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={16}
                        />
                        <Bar
                          yAxisId="grams"
                          dataKey="carbs"
                          name="Carbs (g)"
                          fill="#cf8400"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={16}
                        />
                        <Bar
                          yAxisId="grams"
                          dataKey="fat"
                          name="Fat (g)"
                          fill="#3d4a41"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={16}
                        />
                      </BarChart>
                    ) : chartMode === 'macros' ? (
                      <BarChart
                        data={crawlChartData}
                        margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                        barGap={4}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e9e1dd" vertical={false} />
                        <XAxis
                          dataKey="chartKey"
                          tick={{ fill: '#3d4a41', fontSize: 10, fontWeight: 700 }}
                          axisLine={{ stroke: '#e9e1dd' }}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          width={38}
                          tick={{ fill: '#3d4a41', fontSize: 10, fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}g`}
                        />
                        <Tooltip content={<CrawlTrayBarTooltip />} cursor={{ fill: '#f4ece8', opacity: 0.6 }} />
                        <Legend
                          wrapperStyle={{ fontSize: '11px', fontWeight: 700, paddingTop: '8px' }}
                          iconType="circle"
                          iconSize={8}
                        />
                        <Bar
                          dataKey="protein"
                          name="Protein (g)"
                          fill="#006d43"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={26}
                        />
                        <Bar
                          dataKey="carbs"
                          name="Carbs (g)"
                          fill="#cf8400"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={26}
                        />
                        <Bar
                          dataKey="fat"
                          name="Fat (g)"
                          fill="#3d4a41"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={26}
                        />
                      </BarChart>
                    ) : (
                      <BarChart
                        data={crawlChartData}
                        margin={{ top: 8, right: 8, left: 0, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e9e1dd" vertical={false} />
                        <XAxis
                          dataKey="chartKey"
                          tick={{ fill: '#3d4a41', fontSize: 10, fontWeight: 700 }}
                          axisLine={{ stroke: '#e9e1dd' }}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          width={46}
                          tick={{ fill: '#3d4a41', fontSize: 10, fontWeight: 600 }}
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(v) => `${v}k`}
                        />
                        <Tooltip content={<CrawlTrayBarTooltip />} cursor={{ fill: '#f4ece8', opacity: 0.6 }} />
                        <Legend
                          wrapperStyle={{ fontSize: '11px', fontWeight: 700, paddingTop: '8px' }}
                          iconType="circle"
                          iconSize={8}
                        />
                        <Bar
                          dataKey="proteinKcal"
                          stackId="kcal"
                          name="Protein (kcal)"
                          fill="#006d43"
                          maxBarSize={38}
                        />
                        <Bar
                          dataKey="carbsKcal"
                          stackId="kcal"
                          name="Carbs (kcal)"
                          fill="#cf8400"
                          maxBarSize={38}
                        />
                        <Bar
                          dataKey="fatKcal"
                          stackId="kcal"
                          name="Fat (kcal)"
                          fill="#3d4a41"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={38}
                        />
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Logged Crawl Items List */}
            <div className="flex-1 flex flex-col gap-2.5 pt-2 border-t border-[#f4ece8]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#3d4a41]">
                  Logged Dishes ({macroEntries.length})
                </span>
                {dailyTotals.calories > 0 && (
                  <span className="text-[11px] font-semibold text-[#6d7a70] tabular-nums">
                    Caloric Split: {dailyTotals.proteinPct}% P · {dailyTotals.carbsPct}% C · {dailyTotals.fatPct}% F
                  </span>
                )}
              </div>

              {macroEntries.length === 0 ? (
                <div
                  data-testid="macro-empty-tray"
                  className="p-6 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] text-center flex flex-col items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[32px] text-[#6d7a70]">
                    restaurant
                  </span>
                  <div className="font-bold text-sm text-[#1e1b19]">
                    Your Hoàn Kiếm Crawl Tray is empty
                  </div>
                  <p className="text-xs text-[#3d4a41] max-w-xs">
                    Select any heritage dish on the left and click &ldquo;Add Dish to Crawl Tray&rdquo;, or load a balanced 3-stop Hanoi tasting crawl.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {macroEntries.map((entry) => {
                    const place = places.find((p) => p.id === entry.placeId);
                    const profile = resolveEntryMacroProfile(entry, places);
                    const itemMacros = computeEntryMacros(
                      profile,
                      entry.portion,
                      entry.selectedModifierIds
                    );
                    const nextPortion: PortionMultiplier =
                      entry.portion === 0.5 ? 1 : entry.portion === 1 ? 1.5 : 0.5;

                    return (
                      <div
                        key={entry.id}
                        data-testid={`macro-tray-item-${entry.placeId}`}
                        className="p-3.5 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#006d43]">
                              {entry.mealSlot}
                            </span>
                            <span aria-hidden="true" className="text-[#6d7a70]">·</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (place) onOpenPlaceDetail(place);
                              }}
                              className="font-bold text-xs sm:text-sm text-[#1e1b19] hover:text-[#006d43] truncate text-left cursor-pointer underline-offset-2 hover:underline"
                            >
                              {entry.placeName}
                            </button>
                            <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white text-[#6d7a70] border border-[#e9e1dd]">
                              VDD {profile.vddCode}
                            </span>
                          </div>
                          <div className="text-xs text-[#3d4a41] truncate mt-0.5">
                            {entry.dishName}
                          </div>
                          {itemMacros && (
                            <div className="text-[11px] font-semibold text-[#6d7a70] tabular-nums mt-1">
                              <strong className="text-[#1e1b19]">{itemMacros.calories} kcal</strong> · {itemMacros.protein}g P · {itemMacros.carbs}g C · {itemMacros.fat}g F
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateMacroEntryPortion(entry.id, nextPortion)}
                            title="Cycle portion size (0.5x / 1x / 1.5x)"
                            aria-label={`Change portion size for ${entry.placeName}, currently ${entry.portion}x`}
                            className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#f4ece8] border border-[#e9e1dd] font-extrabold text-xs text-[#006d43] tabular-nums cursor-pointer"
                          >
                            {entry.portion}x
                          </button>

                          <button
                            type="button"
                            onClick={() => onRemoveMacroEntry(entry.id)}
                            aria-label={`Remove ${entry.placeName} from crawl tray`}
                            className="min-w-[38px] min-h-[38px] rounded-xl bg-white hover:bg-[#f4ece8] border border-[#e9e1dd] text-[#6d7a70] hover:text-[#1e1b19] flex items-center justify-center cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">close</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
