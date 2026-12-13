import { useMemo } from 'react';
import { Place, MacroLogEntry, PortionMultiplier } from '../types';
import {
  getSimpleDishMacrosForPlace,
  resolveEntryMacroProfile,
  computeEntryMacros,
  calculateDailyMacroTotals
} from '../utils/directory';

interface MacroTrackerSectionProps {
  places: Place[];
  macroEntries: MacroLogEntry[];
  onOpenPlaceDetail: (place: Place) => void;
  onAddMacroEntry: (entry: Omit<MacroLogEntry, 'id'>) => void;
  onUpdateMacroEntryPortion: (entryId: string, portion: PortionMultiplier) => void;
  onRemoveMacroEntry: (entryId: string) => void;
  onClearMacroEntries: () => void;
}

export function MacroTrackerSection({
  places,
  macroEntries,
  onOpenPlaceDetail,
  onAddMacroEntry,
  onUpdateMacroEntryPortion,
  onRemoveMacroEntry,
  onClearMacroEntries
}: MacroTrackerSectionProps) {
  const dailyTotals = useMemo(
    () => calculateDailyMacroTotals(macroEntries, places),
    [macroEntries, places]
  );

  const dishMacroCards = useMemo(() => {
    const items: Array<{
      key: string;
      place: Place;
      profileId: string;
      dishName: string;
      placeName: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
    }> = [];

    for (const place of places) {
      const summaries = getSimpleDishMacrosForPlace(place);
      for (const s of summaries) {
        items.push({
          key: `${place.id}-${s.id}`,
          place,
          profileId: s.id,
          dishName: s.dishName,
          placeName: s.placeName,
          calories: s.calories,
          protein: s.protein,
          carbs: s.carbs,
          fat: s.fat
        });
      }
    }
    return items;
  }, [places]);

  return (
    <section
      id="macro-tracker-section"
      data-testid="macro-tracker-section"
      className="w-full py-10 md:py-14 bg-[#f2f5f3] border-y border-[#dde5e0]"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col gap-6">
        {/* Simple Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[#006d43] font-bold text-xs uppercase tracking-wider mb-1">
              <span className="material-symbols-outlined text-[16px]">nutrition</span>
              Simple Food Macros
            </div>
            <h2 className="font-extrabold text-2xl md:text-3xl text-[#141a17] tracking-tight">
              Dish Macros (Calories, Protein, Carbs, Fat)
            </h2>
            <p className="text-sm text-[#3d4a41] mt-1">
              Quickly check calories and macros for each dish and add them to your daily total.
            </p>
          </div>
        </div>

        {/* Simple Daily Macro Totals Bar */}
        <div
          data-testid="simple-macro-totals"
          className="bg-white rounded-2xl border border-[#dde5e0] shadow-xs p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base text-[#141a17]">
                Your Meal Total
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[#eaf0ec] text-[#3d4a41] font-bold text-xs">
                {macroEntries.length} {macroEntries.length === 1 ? 'dish' : 'dishes'}
              </span>
            </div>

            {macroEntries.length > 0 && (
              <button
                type="button"
                onClick={onClearMacroEntries}
                data-testid="clear-macro-tray-btn"
                className="min-h-[36px] px-3 py-1 rounded-xl bg-[#f2f5f3] hover:bg-[#ffdad6] text-[#ba1a1a] font-bold text-xs transition-colors cursor-pointer border border-[#dde5e0]"
              >
                Clear
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <div className="p-3.5 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
              <div className="text-xs font-bold text-[#6d7a70]">Calories</div>
              <div className="text-xl font-extrabold text-[#141a17] mt-0.5">
                {Math.round(dailyTotals.calories)}{' '}
                <span className="text-xs font-semibold text-[#6d7a70]">kcal</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
              <div className="text-xs font-bold text-[#006d43]">Protein</div>
              <div className="text-xl font-extrabold text-[#006d43] mt-0.5">
                {dailyTotals.protein.toFixed(1)}g
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
              <div className="text-xs font-bold text-[#855300]">Carbs</div>
              <div className="text-xl font-extrabold text-[#855300] mt-0.5">
                {dailyTotals.carbs.toFixed(1)}g
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
              <div className="text-xs font-bold text-[#3d4a41]">Fat</div>
              <div className="text-xl font-extrabold text-[#141a17] mt-0.5">
                {dailyTotals.fat.toFixed(1)}g
              </div>
            </div>
          </div>

          {/* Logged Dishes List */}
          {macroEntries.length > 0 ? (
            <div className="divide-y divide-[#eaf0ec] border-t border-[#eaf0ec] pt-2">
              {macroEntries.map((entry) => {
                const profile = resolveEntryMacroProfile(entry, places);
                const computed = computeEntryMacros(
                  profile,
                  entry.portion,
                  entry.selectedModifierIds
                );
                return (
                  <div
                    key={entry.id}
                    data-testid={`macro-tray-item-${entry.id}`}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 tabular-nums"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-[#141a17] truncate">
                        {profile.vietnameseTitle || entry.dishName}
                      </div>
                      <div className="text-xs text-[#6d7a70]">
                        {entry.placeName} ·{' '}
                        <span className="font-semibold text-[#141a17]">
                          {Math.round(computed.calories)} kcal
                        </span>{' '}
                        ({computed.protein}g P · {computed.carbs}g C · {computed.fat}g F)
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {([0.5, 1, 1.5] as PortionMultiplier[]).map((mult) => (
                        <button
                          key={mult}
                          type="button"
                          onClick={() => onUpdateMacroEntryPortion(entry.id, mult)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer border transition-colors ${
                            entry.portion === mult
                              ? 'bg-[#006d43] text-white border-[#006d43]'
                              : 'bg-[#f2f5f3] text-[#3d4a41] border-[#dde5e0] hover:bg-[#eaf0ec]'
                          }`}
                        >
                          {mult}x
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onRemoveMacroEntry(entry.id)}
                        aria-label={`Remove ${entry.dishName}`}
                        className="min-h-[34px] min-w-[34px] rounded-lg bg-[#f2f5f3] hover:bg-[#ffdad6] text-[#6d7a70] hover:text-[#ba1a1a] flex items-center justify-center cursor-pointer border border-[#dde5e0]"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#6d7a70] pt-1">
              No dishes added yet. Click &ldquo;+ Add&rdquo; on any dish below.
            </p>
          )}
        </div>

        {/* Simple Food Macro Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {dishMacroCards.map((item) => (
            <div
              key={item.key}
              data-testid={`simple-macro-card-${item.profileId}`}
              className="bg-white rounded-2xl border border-[#dde5e0] p-4 flex flex-col justify-between gap-3 shadow-xs tabular-nums"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPlaceDetail(item.place)}
                    className="text-left font-extrabold text-sm text-[#141a17] hover:text-[#006d43] transition-colors cursor-pointer line-clamp-2"
                  >
                    {item.dishName}
                  </button>
                  <span className="px-2 py-0.5 rounded-full bg-[#f2f5f3] border border-[#dde5e0] text-[11px] font-bold text-[#3d4a41] shrink-0">
                    {item.place.zone}
                  </span>
                </div>
                <div className="text-xs text-[#6d7a70] mt-0.5 truncate">{item.placeName}</div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="p-2 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
                  <div className="text-[11px] font-bold text-[#45544c]">Cal</div>
                  <div className="font-extrabold text-xs text-[#141a17]">{item.calories}</div>
                </div>
                <div className="p-2 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
                  <div className="text-[11px] font-bold text-[#005c36]">Protein</div>
                  <div className="font-extrabold text-xs text-[#005c36]">{item.protein}g</div>
                </div>
                <div className="p-2 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
                  <div className="text-[11px] font-bold text-[#855300]">Carbs</div>
                  <div className="font-extrabold text-xs text-[#855300]">{item.carbs}g</div>
                </div>
                <div className="p-2 rounded-xl bg-[#f2f5f3] border border-[#dde5e0]">
                  <div className="text-[11px] font-bold text-[#334139]">Fat</div>
                  <div className="font-extrabold text-xs text-[#141a17]">{item.fat}g</div>
                </div>
              </div>

              <button
                type="button"
                data-testid={`add-macro-btn-${item.profileId}`}
                onClick={() =>
                  onAddMacroEntry({
                    placeId: item.place.id,
                    profileId: item.profileId,
                    placeName: item.placeName,
                    dishName: item.dishName,
                    portion: 1,
                    selectedModifierIds: [],
                    mealSlot: item.place.meals[0] || 'Lunch'
                  })
                }
                className="w-full min-h-[40px] rounded-xl bg-[#00aa6c]/15 hover:bg-[#00aa6c] text-[#006d43] hover:text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>Add to Meal Total</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
