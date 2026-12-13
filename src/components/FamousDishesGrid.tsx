import React from 'react';
import { Place } from '../types';

interface FamousDishesGridProps {
  places: Place[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string) => void;
  onWriteReview: (placeId: string) => void;
  isLoading?: boolean;
}

export function FamousDishesGrid({
  places,
  selectedPlaceId,
  onSelectPlace,
  onWriteReview,
  isLoading = false
}: FamousDishesGridProps) {
  return (
    <section id="dishes" className="w-full bg-white py-14 px-4 sm:px-8 lg:px-[120px]">
      <div className="max-w-7xl mx-auto flex flex-col gap-8">
        
        {/* Section Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[#00aa6c] font-bold text-xs uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-[#00aa6c]" />
              <span>Community Curated</span>
            </div>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-black tracking-tight"
              style={{ fontFamily: "'Fustat', sans-serif" }}
            >
              Famous dishes around Hoàn Kiếm
            </h2>
            <p className="text-sm text-[#505050] mt-1" style={{ fontFamily: "'Inter', sans-serif" }}>
              Authentic dishes and historic parlors street-tested by long-time residents and fellow travelers.
            </p>
          </div>

          <div className="text-xs font-semibold text-gray-500 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100 self-start sm:self-auto">
            {places.length} {places.length === 1 ? 'place' : 'places'} listed
          </div>
        </div>

        {/* Loading state */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-gray-50 rounded-2xl p-4 border border-gray-100 shimmer-surface flex flex-col gap-3">
                <div className="w-full aspect-[16/10] bg-gray-200 rounded-xl" />
                <div className="h-4 w-3/4 bg-gray-200 rounded" />
                <div className="h-3 w-1/2 bg-gray-200 rounded" />
                <div className="h-4 w-1/3 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        ) : places.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center justify-center p-12 text-center bg-[#fdfdfd] rounded-2xl border border-dashed border-gray-200">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-[#00aa6c] flex items-center justify-center mb-4">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <h3 className="font-bold text-lg text-black mb-1" style={{ fontFamily: "'Fustat', sans-serif" }}>
              Be the first to add a review
            </h3>
            <p className="text-sm text-gray-500 max-w-md mb-5" style={{ fontFamily: "'Inter', sans-serif" }}>
              No dishes match your selected filters right now. Reset your filters or contribute your own verified culinary notes.
            </p>
            <a
              href="#review-form"
              className="px-5 py-2.5 bg-[#00aa6c] hover:bg-[#008f5a] text-white text-sm font-semibold rounded-xl shadow-xs transition-colors"
            >
              Write First Review
            </a>
          </div>
        ) : (
          /* Card Grid: Photo, dish, place, average rating, review count */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {places.map((place, idx) => {
              const isSelected = place.id === selectedPlaceId;
              const photo = place.imageUrl || (place as any).photoUrl || 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=600&q=80';
              const dishName = place.featuredDish || (place as any).dish || 'Traditional Specialty';
              const rating = typeof place.rating === 'number' ? place.rating : (place.avgRating || 0);
              const reviewCount = place.reviewsCount ?? place.reviewCount ?? 0;

              return (
                <div
                  key={place.id}
                  onClick={() => onSelectPlace(place.id)}
                  className={`group bg-white rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer flex flex-col shadow-xs hover:shadow-lg ${
                    isSelected
                      ? 'border-[#00aa6c] ring-2 ring-[#00aa6c]/20'
                      : 'border-gray-200/80 hover:border-gray-300'
                  }`}
                >
                  {/* Photo container */}
                  <div className="relative w-full aspect-[16/10] overflow-hidden bg-gray-100">
                    <img
                      src={photo}
                      alt={`${place.name} - ${dishName}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=600&q=80';
                      }}
                    />
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-xs text-white text-[11px] font-semibold tracking-wide">
                      Spot #{idx + 1}
                    </div>
                    {place.zone && (
                      <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-xs text-black text-[11px] font-semibold border border-black/5">
                        {place.zone}
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <div className="p-5 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      {/* Featured Dish */}
                      <span className="text-xs font-bold text-[#00aa6c] tracking-tight line-clamp-1">
                        {dishName}
                      </span>
                      {/* Place Name */}
                      <h3
                        className="text-lg font-bold text-black mt-0.5 group-hover:text-[#00aa6c] transition-colors"
                        style={{ fontFamily: "'Fustat', sans-serif" }}
                      >
                        {place.name}
                      </h3>
                      {/* Address */}
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                        {place.address}
                      </p>
                    </div>

                    {/* Rating bubbles row & Review Count */}
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {/* TripAdvisor-style rating bubbles */}
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((bubble) => (
                            <span
                              key={bubble}
                              className={`w-3.5 h-3.5 rounded-full ${
                                bubble <= Math.round(rating)
                                  ? 'bg-[#00aa6c]'
                                  : 'bg-gray-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-gray-900 ml-1">
                          {rating > 0 ? rating.toFixed(1) : 'New'}
                        </span>
                      </div>

                      <div className="text-xs font-medium text-gray-500">
                        {reviewCount > 0 ? `${reviewCount} reviews` : 'Be first to review'}
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPlace(place.id);
                          const mapEl = document.getElementById('map');
                          if (mapEl) mapEl.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="flex-1 py-2 text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer text-center"
                      >
                        Locate on Map
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onWriteReview(place.id);
                          const formEl = document.getElementById('review-form');
                          if (formEl) formEl.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="py-2 px-3 text-xs font-semibold text-[#00aa6c] hover:bg-[#00aa6c]/10 rounded-lg transition-colors cursor-pointer"
                      >
                        Review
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
