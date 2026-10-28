import { Place } from '../types';
import {
  getRatingBubbles,
  formatRating,
  formatPriceLevel,
  isMustTryPlace,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  getPlaceMacroProfile,
  getPlaceMacroProfiles
} from '../utils/directory';

interface DirectoryGridProps {
  places: Place[];
  isLoading?: boolean;
  isSeeding?: boolean;
  selectedPlaceId: string;
  onSelectPlace: (placeId: string, shouldScrollToMacro?: boolean) => void;
  onOpenPlaceDetail: (place: Place) => void;
  onWriteReview: (placeId: string) => void;
  onQuickLogMacro?: (place: Place, profileId?: string) => void;
  onOpenAddPlace: () => void;
  onEditPlace: (place: Place) => void;
  onSeedPlaces: () => void;
  onResetFilters: () => void;
}

export function DirectoryGrid({
  places,
  isLoading = false,
  isSeeding = false,
  selectedPlaceId,
  onSelectPlace,
  onOpenPlaceDetail,
  onWriteReview,
  onQuickLogMacro,
  onOpenAddPlace,
  onEditPlace,
  onSeedPlaces,
  onResetFilters
}: DirectoryGridProps) {
  return (
    <section className="w-full py-10 md:py-16" id="directory-grid">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        {/* Section Heading & Community Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-[#006d43] font-bold text-xs uppercase tracking-wider mb-1">
              <span className="material-symbols-outlined text-[16px]">menu_book</span>
              Documented Heritage Counters &amp; Official VDD Nutrition
            </div>
            <h2 className="font-extrabold text-2xl md:text-3xl text-[#1e1b19] tracking-tight">
              Famous Places (Hoàn Kiếm Food Spots)
            </h2>
            <p className="text-sm text-[#3d4a41] mt-1">
              Showing <span className="font-bold text-[#1e1b19]">{places.length}</span> authentic establishments with embedded Google Maps &amp; official Bộ Y Tế — Viện Dinh Dưỡng (VDD) nutritional profiles. Click any item to pop out specific information.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={onSeedPlaces}
              disabled={isSeeding}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] disabled:opacity-60 text-[#1e1b19] font-bold text-xs transition-colors flex items-center gap-1.5 border border-[#e9e1dd] cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px] text-[#855300]">database</span>
              <span>{isSeeding ? 'Seeding...' : 'Seed Initial Places'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAddPlace}
              data-testid="add-spot-btn"
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-xs md:text-sm transition-colors flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_location_alt</span>
              <span>Add Spot</span>
            </button>
          </div>
        </div>

        {/* Loading Skeleton */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl overflow-hidden shadow-xs border border-[#eee7e3] animate-pulse"
              >
                <div className="w-full aspect-[16/10] bg-[#e9e1dd]" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-[#e9e1dd] rounded" />
                  <div className="h-5 w-48 bg-[#e9e1dd] rounded" />
                  <div className="h-3 w-40 bg-[#e9e1dd] rounded" />
                  <div className="h-12 w-full bg-[#f4ece8] rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : places.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-2xl shadow-sm border border-[#e9e1dd]">
            <span className="material-symbols-outlined text-[#6d7a70] text-[52px] mb-3">
              soup_kitchen
            </span>
            <h3 className="font-bold text-xl text-[#1e1b19] mb-1">
              No Hoàn Kiếm food spots match these filters
            </h3>
            <p className="text-sm text-[#3d4a41] mb-5 max-w-sm">
              Reset active filters, seed initial heritage spots, or add a new neighborhood stall to the directory.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#006d43] hover:bg-[#00aa6c] text-white font-bold text-sm transition-colors cursor-pointer shadow-sm"
              >
                Reset all filters
              </button>
              <button
                type="button"
                onClick={onSeedPlaces}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-sm transition-colors cursor-pointer border border-[#e9e1dd]"
              >
                Seed Initial Places
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {places.map((place) => {
              const isSelected = place.id === selectedPlaceId;
              const bubbles = getRatingBubbles(place.rating);
              const priceInfo = formatPriceLevel(place.priceLevel);
              const isMustTry = isMustTryPlace(place.rating);
              const embedMapUrl = getPlaceEmbedMapUrl(place);
              const googleMapsUrl = buildGoogleMapsPlaceUrl(place);
              const macroProfile = getPlaceMacroProfile(place);
              const placeMacroProfiles = getPlaceMacroProfiles(place);

              return (
                <div
                  key={place.id}
                  data-testid={`place-card-${place.id}`}
                  onClick={() => {
                    onSelectPlace(place.id, false);
                    onOpenPlaceDetail(place);
                  }}
                  className={`group bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col cursor-pointer border ${
                    isSelected ? 'ring-2 ring-[#00aa6c] border-[#00aa6c]' : 'border-[#eee7e3]'
                  }`}
                >
                  {/* Image container */}
                  <div className="relative w-full aspect-[16/10] min-h-[190px] overflow-hidden bg-[#f4ece8] flex flex-col justify-between p-3">
                    <img
                      src={place.imageUrl}
                      alt={place.imagePrompt || place.name}
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-tr from-[#276a4b]/20 to-[#cf8400]/20 pointer-events-none" />

                    {/* Top Row: Accolade Badges + Edit Button */}
                    <div className="relative z-10 flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {isMustTry && (
                          <span
                            data-testid={`must-try-badge-${place.id}`}
                            aria-label="Must Try Elite Stall (4.8+ rating)"
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#006d43] text-white font-extrabold text-[11px] shadow-sm border border-[#58de9b]/40"
                          >
                            <span className="material-symbols-outlined text-[13px] text-[#77fbb5]">
                              local_fire_department
                            </span>
                            Must Try
                          </span>
                        )}
                        {place.badges.map((b) => (
                          <span
                            key={b}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ffddb8] text-[#2a1700] font-bold text-[11px] shadow-xs"
                          >
                            <span className="material-symbols-outlined text-[13px] text-[#855300]">
                              verified
                            </span>
                            {b}
                          </span>
                        ))}
                      </div>

                      {/* Edit button on top right */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditPlace(place);
                        }}
                        aria-label={`Edit ${place.name}`}
                        className="w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#1e1b19] shadow-xs flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                    </div>

                    {/* Bottom Row: VDD Code Badge + Zone Tag */}
                    <div className="relative z-10 flex items-center justify-between gap-2 pt-2">
                      {macroProfile.vddCode && (
                        <div className="bg-[#006d43]/90 backdrop-blur-sm text-white px-2.5 py-1 rounded-full font-extrabold text-[11px] shadow-xs flex items-center gap-1">
                          <span className="material-symbols-outlined text-[13px] text-[#77fbb5]">
                            science
                          </span>
                          <span>
                            VDD {placeMacroProfiles.map((p) => p.vddCode).join(' + ')}
                          </span>
                        </div>
                      )}
                      <div className="bg-[#1e1b19]/80 backdrop-blur-sm text-white px-2.5 py-1 rounded-full font-bold text-xs shadow-xs ml-auto">
                        {place.zone}
                      </div>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="text-[#006d43] font-bold text-xs uppercase tracking-wider line-clamp-1">
                          {place.featuredDish || place.vietnameseDish}
                        </div>
                        {place.googleCategory && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#faf2ee] border border-[#e9e1dd] text-[10px] font-bold text-[#3d4a41] shrink-0">
                            {place.googleCategory}
                          </span>
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-bold text-lg text-[#1e1b19] group-hover:text-[#006d43] transition-colors">
                          {place.name}
                        </h3>
                        <span
                          data-testid={`price-level-${place.id}`}
                          title={
                            place.priceRange
                              ? `${priceInfo.label}: ${place.priceRange}`
                              : priceInfo.label
                          }
                          aria-label={`Price range ${priceInfo.symbols} (${priceInfo.label})`}
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#f4ece8] border border-[#e9e1dd] text-xs font-extrabold tracking-wider shrink-0"
                        >
                          <span className="text-[#006d43]">{priceInfo.symbols}</span>
                          {priceInfo.inactiveSymbols && (
                            <span className="text-[#bccabe]">{priceInfo.inactiveSymbols}</span>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-[#3d4a41] flex items-center gap-1 mb-2">
                        <span className="material-symbols-outlined text-[16px] text-[#6d7a70] shrink-0">
                          location_on
                        </span>
                        <span className="truncate">{place.address}</span>
                      </p>

                      {(place.openHours || place.phone) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#6d7a70] mb-2.5">
                          {place.openHours && (
                            <span className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[13px] text-[#cf8400]">
                                schedule
                              </span>
                              <span>{place.openHours}</span>
                            </span>
                          )}
                          {place.phone && (
                            <span className="flex items-center gap-1">
                              <span className="material-symbols-outlined text-[13px] text-[#00aa6c]">
                                call
                              </span>
                              <span>{place.phone}</span>
                            </span>
                          )}
                        </div>
                      )}

                      {/* Rating Cluster (0.0 to 5.0 scale) */}
                      <div className="flex items-center gap-2 mb-2.5 flex-wrap">
                        <div className="flex items-center gap-1">
                          {bubbles.map((b, idx) => (
                            <span
                              key={idx}
                              className={`w-3 h-3 rounded-full inline-block ${
                                b === 'full'
                                  ? 'bg-[#00aa6c]'
                                  : b === 'half'
                                  ? 'bg-[#58de9b]'
                                  : 'bg-[#e9e1dd]'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="font-extrabold text-sm text-[#1e1b19]">
                          {formatRating(place.rating)} / 5.0
                        </span>
                        <span className="text-xs font-semibold text-[#6d7a70]">
                          ({place.googleReviewsText || `${place.reviewsCount.toLocaleString()} reviews`})
                        </span>
                      </div>

                      {/* Official VDD Dish Macro Summary Block (shows both dishes for Bún Chả Đắc Kim) */}
                      <div className="mb-3 space-y-1.5">
                        {placeMacroProfiles.map((prof) => (
                          <div
                            key={prof.id || prof.dishName}
                            data-testid={`card-vdd-macro-${prof.id || place.id}`}
                            className="px-3 py-2 rounded-xl bg-[#f4ece8]/85 border border-[#e9e1dd] flex flex-col gap-0.5 text-xs tabular-nums"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-[#1e1b19] truncate">
                                {prof.vietnameseTitle || prof.dishName}{' '}
                                {prof.vddCode && (
                                  <span className="text-[10px] font-bold text-[#006d43]">
                                    ({prof.vddCode})
                                  </span>
                                )}
                              </span>
                              <span className="font-extrabold text-[#1e1b19] shrink-0">
                                {prof.calories} kcal
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[#006d43] font-semibold">
                                {prof.protein}g P · {prof.carbs}g C · {prof.fat}g F
                              </span>
                              <span className="text-[#6d7a70]">
                                Na: {prof.sodium}mg
                                {prof.totalWeightG ? ` · ${prof.totalWeightG}g` : ''}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Top Quote / Google Maps Feedback */}
                      <div className="p-3 rounded-xl bg-[#faf2ee] mb-3 text-[#3d4a41] italic text-xs leading-relaxed border border-[#e9e1dd]">
                        &ldquo;{place.topQuote}&rdquo;
                      </div>

                      {/* Embedded Google Map matching this place's name */}
                      <div
                        className="mb-4 rounded-xl overflow-hidden border border-[#e9e1dd] bg-[#faf2ee]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="px-3 py-1.5 bg-[#f4ece8] border-b border-[#e9e1dd] flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-[#1e1b19] truncate flex items-center gap-1">
                            <span className="material-symbols-outlined text-[14px] text-[#006d43]">
                              map
                            </span>
                            {place.name}
                          </span>
                          <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-testid={`card-ggmap-link-${place.id}`}
                            className="text-[11px] font-extrabold text-[#006d43] hover:text-[#00aa6c] flex items-center gap-0.5 shrink-0 underline"
                          >
                            <span>Open in Google Maps</span>
                            <span className="material-symbols-outlined text-[13px]">
                              open_in_new
                            </span>
                          </a>
                        </div>
                        <div className="w-full h-[170px] relative">
                          <iframe
                            src={embedMapUrl}
                            title={`Embedded Google Map for ${place.name}`}
                            data-testid={`card-embed-map-${place.id}`}
                            width="100%"
                            height="100%"
                            style={{ border: 0 }}
                            allowFullScreen
                            loading="lazy"
                            referrerPolicy="strict-origin-when-cross-origin"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="pt-3 border-t border-[#f4ece8] flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        data-testid={`popout-info-btn-${place.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPlace(place.id, false);
                          onOpenPlaceDetail(place);
                        }}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-[#f4ece8] hover:bg-[#eee7e3] text-[#1e1b19] font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px] text-[#006d43]">
                          open_in_full
                        </span>
                        Info &amp; Map
                      </button>

                      {onQuickLogMacro && (
                        <button
                          type="button"
                          data-testid={`card-log-macro-btn-${place.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickLogMacro(place);
                          }}
                          className="min-h-[44px] px-3 py-2 rounded-xl bg-[#faf2ee] hover:bg-[#aaefc7]/50 text-[#006d43] border border-[#e9e1dd] font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">add_circle</span>
                          <span>+ Macro Tray</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onWriteReview(place.id);
                        }}
                        className="min-h-[44px] px-3 py-2 rounded-xl bg-[#00aa6c]/15 hover:bg-[#00aa6c] text-[#006d43] hover:text-white font-bold text-xs flex items-center gap-1 transition-all cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit_note</span>
                        Write Review
                      </button>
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

