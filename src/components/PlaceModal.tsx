import { useState, useEffect } from 'react';
import { Place, Zone, MealType, PriceLevel } from '../types';
import {
  HOAN_KIEM_BOUNDS,
  isValidHoanKiemCoords,
  latLngToSvgCoords,
  clampRating,
  formatRating
} from '../utils/directory';
import { GoogleMapsCoordinatePicker, GOOGLE_MAPS_API_KEY } from './GoogleMapsView';
import defaultSpotImg from '../assets/images/regenerated_image_1793059706528.jpg';

export interface PlaceFormPayload {
  name: string;
  featuredDish: string;
  address: string;
  zone: Zone;
  lat: number;
  lng: number;
  rating: number;
  mealTypes: MealType[];
  cuisines: string[];
  dietary: string[];
  dishes: string[];
  badges: string[];
  topQuote: string;
  imageUrl: string;
  priceLevel: PriceLevel;
}

interface PlaceModalProps {
  isOpen: boolean;
  editingPlace?: Place | null;
  onClose: () => void;
  onSave: (payload: PlaceFormPayload, editingId?: string) => Promise<void>;
}

const AVAILABLE_MEALS: MealType[] = ['Breakfast', 'Lunch', 'Dinner'];
const AVAILABLE_CUISINES = ['Vietnamese', 'Street Food', 'Cafe', 'Soups', 'Specialty', 'Healthy'];
const AVAILABLE_DIETARY = [
  'Vegetarian Friendly',
  'Vegan Options',
  'Halal',
  'Gluten Free Options'
];
const AVAILABLE_DISHES = ['Phở', 'Bún chả', 'Bánh mì', 'Cà phê trứng', 'Chả cá', 'Nộm'];
const AVAILABLE_BADGES = [
  "Travelers' Choice",
  'Best of the Best',
  'Michelin Bib Gourmand',
  'Heritage 1946',
  'Lake Legend'
];

const ZONE_COORD_PRESETS: Record<Zone, { lat: number; lng: number }> = {
  'Old Quarter': { lat: 21.0342, lng: 105.8505 },
  'Lake Area': { lat: 21.0288, lng: 105.8525 },
  'French Quarter': { lat: 21.0235, lng: 105.8555 }
};

export function PlaceModal({ isOpen, editingPlace, onClose, onSave }: PlaceModalProps) {
  const [name, setName] = useState('');
  const [featuredDish, setFeaturedDish] = useState('');
  const [address, setAddress] = useState('');
  const [zone, setZone] = useState<Zone>('Old Quarter');
  const [latInput, setLatInput] = useState('21.0342');
  const [lngInput, setLngInput] = useState('105.8505');
  const [ratingInput, setRatingInput] = useState<number>(4.5);
  const [mealTypes, setMealTypes] = useState<MealType[]>(['Breakfast', 'Lunch']);
  const [cuisines, setCuisines] = useState<string[]>(['Vietnamese', 'Street Food']);
  const [dietary, setDietary] = useState<string[]>([]);
  const [dishes, setDishes] = useState<string[]>(['Phở']);
  const [badges, setBadges] = useState<string[]>(["Travelers' Choice"]);
  const [topQuote, setTopQuote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [priceLevel, setPriceLevel] = useState<PriceLevel>(1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (editingPlace) {
      setName(editingPlace.name);
      setFeaturedDish(editingPlace.featuredDish || editingPlace.vietnameseDish);
      setAddress(editingPlace.address);
      setZone(editingPlace.zone);
      setLatInput(String(editingPlace.geoCoordinates?.lat ?? 21.0342));
      setLngInput(String(editingPlace.geoCoordinates?.lng ?? 105.8505));
      setRatingInput(clampRating(editingPlace.rating));
      setMealTypes(
        editingPlace.meals.length > 0 ? editingPlace.meals : ['Breakfast', 'Lunch']
      );
      setCuisines(
        editingPlace.cuisines.length > 0 ? editingPlace.cuisines : ['Vietnamese']
      );
      setDietary(editingPlace.dietary || []);
      setDishes(editingPlace.dishes || editingPlace.filters?.dishes || []);
      setBadges(editingPlace.badges || []);
      setTopQuote(editingPlace.topQuote || '');
      setImageUrl(editingPlace.imageUrl || '');
      setPriceLevel(editingPlace.priceLevel || 1);
    } else {
      setName('');
      setFeaturedDish('');
      setAddress('');
      setZone('Old Quarter');
      setLatInput('21.0342');
      setLngInput('105.8505');
      setRatingInput(4.5);
      setMealTypes(['Breakfast', 'Lunch']);
      setCuisines(['Vietnamese', 'Street Food']);
      setDietary([]);
      setDishes(['Phở']);
      setBadges(["Travelers' Choice"]);
      setTopQuote('');
      setImageUrl('');
      setPriceLevel(1);
    }
  }, [isOpen, editingPlace]);

  if (!isOpen) return null;

  const toggleItem = <T extends string>(list: T[], item: T, setter: (next: T[]) => void) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleZoneChange = (nextZone: Zone) => {
    setZone(nextZone);
    if (!editingPlace) {
      const preset = ZONE_COORD_PRESETS[nextZone];
      setLatInput(String(preset.lat));
      setLngInput(String(preset.lng));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedDish = featuredDish.trim();
    const trimmedAddress = address.trim();
    const parsedLat = Number(latInput);
    const parsedLng = Number(lngInput);

    if (!trimmedName) {
      setErrorMessage('Please enter the establishment name.');
      return;
    }
    if (!trimmedDish) {
      setErrorMessage('Please enter the featured signature dish.');
      return;
    }
    if (!trimmedAddress) {
      setErrorMessage('Please enter a street address in Hoàn Kiếm.');
      return;
    }
    if (!isValidHoanKiemCoords(parsedLat, parsedLng)) {
      setErrorMessage(
        `Coordinates must be within Hoàn Kiếm bounds (Lat ${HOAN_KIEM_BOUNDS.minLat.toFixed(
          4
        )}–${HOAN_KIEM_BOUNDS.maxLat.toFixed(4)}, Lng ${HOAN_KIEM_BOUNDS.minLng.toFixed(
          4
        )}–${HOAN_KIEM_BOUNDS.maxLng.toFixed(4)}).`
      );
      return;
    }
    if (mealTypes.length === 0) {
      setErrorMessage('Please select at least one meal service period.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          featuredDish: trimmedDish,
          address: trimmedAddress,
          zone,
          lat: Number(parsedLat.toFixed(4)),
          lng: Number(parsedLng.toFixed(4)),
          rating: clampRating(ratingInput),
          mealTypes,
          cuisines: cuisines.length > 0 ? cuisines : ['Vietnamese'],
          dietary,
          dishes: dishes.length > 0 ? dishes : [trimmedDish],
          badges,
          topQuote:
            topQuote.trim() ||
            `Authentic ${trimmedDish} prepared with traditional Hoàn Kiếm culinary craft at ${trimmedAddress}.`,
          imageUrl: imageUrl.trim() || defaultSpotImg,
          priceLevel
        },
        editingPlace?.id
      );
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save spot right now. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const previewSvg = latLngToSvgCoords(Number(latInput) || 21.0342, Number(lngInput) || 105.8505);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1e1b19]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-modal-title"
      data-testid="place-modal"
    >
      <div
        className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#e9e1dd] my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#f4ece8]">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00aa6c]/15 text-[#006d43] font-bold text-xs mb-1">
              <span className="material-symbols-outlined text-[14px]">add_location_alt</span>
              Hoàn Kiếm Culinary Registry
            </span>
            <h3 id="place-modal-title" className="font-extrabold text-xl sm:text-2xl text-[#1e1b19]">
              {editingPlace ? `Edit ${editingPlace.name}` : 'Add Hoàn Kiếm Food Spot'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] flex items-center justify-center text-[#1e1b19] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-[#ffdad6] text-[#ba1a1a] text-xs font-bold border border-[#ba1a1a]/20 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Name */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="place-name-input" className="text-xs font-bold text-[#1e1b19]">
                Spot Name *
              </label>
              <input
                id="place-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Phở Gia Truyền Bát Đàn"
                maxLength={120}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>

            {/* Featured Dish */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="place-dish-input" className="text-xs font-bold text-[#1e1b19]">
                Featured Signature Dish *
              </label>
              <input
                id="place-dish-input"
                type="text"
                value={featuredDish}
                onChange={(e) => setFeaturedDish(e.target.value)}
                placeholder="e.g. Phở bò tái chín (Rare Flank Phở)"
                maxLength={160}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Street Address */}
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="place-address-input" className="text-xs font-bold text-[#1e1b19]">
                Street Address in Hoàn Kiếm *
              </label>
              <input
                id="place-address-input"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="e.g. 39 Nguyễn Hữu Huân, Hàng Bạc"
                maxLength={200}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>

            {/* Zone Selection */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="place-zone-select" className="text-xs font-bold text-[#1e1b19]">
                District Zone *
              </label>
              <select
                id="place-zone-select"
                value={zone}
                onChange={(e) => handleZoneChange(e.target.value as Zone)}
                className="min-h-[44px] px-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
              >
                <option value="Old Quarter">Old Quarter (Phố Cổ)</option>
                <option value="Lake Area">Lake Area (Bờ Hồ)</option>
                <option value="French Quarter">French Quarter</option>
              </select>
            </div>
          </div>

          {/* Coordinates within Hoàn Kiếm */}
          <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-[#1e1b19] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#006d43]">my_location</span>
                Hoàn Kiếm Coordinates (Lat 21.0200–21.0420, Lng 105.8400–105.8620)
              </span>
              <span className="text-[11px] font-bold text-[#006d43]">
                Radar Pin Preview: ({previewSvg.x}, {previewSvg.y})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="place-lat-input" className="text-[11px] font-bold text-[#3d4a41]">
                  Latitude (21.0200 – 21.0420)
                </label>
                <input
                  id="place-lat-input"
                  type="number"
                  step="0.0001"
                  min="21.0200"
                  max="21.0420"
                  value={latInput}
                  onChange={(e) => setLatInput(e.target.value)}
                  className="min-h-[44px] px-3 rounded-xl bg-white text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="place-lng-input" className="text-[11px] font-bold text-[#3d4a41]">
                  Longitude (105.8400 – 105.8620)
                </label>
                <input
                  id="place-lng-input"
                  type="number"
                  step="0.0001"
                  min="105.8400"
                  max="105.8620"
                  value={lngInput}
                  onChange={(e) => setLngInput(e.target.value)}
                  className="min-h-[44px] px-3 rounded-xl bg-white text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                  required
                />
              </div>
            </div>
            {GOOGLE_MAPS_API_KEY && (
              <GoogleMapsCoordinatePicker
                lat={Number(latInput) || 21.0342}
                lng={Number(lngInput) || 105.8505}
                onSelectCoordinates={({ lat, lng }) => {
                  setLatInput(String(lat));
                  setLngInput(String(lng));
                }}
              />
            )}
          </div>

          {/* Initial Rating Score (0.0 to 5.0) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="place-rating-input" className="text-xs font-bold text-[#1e1b19]">
                Google Maps / Initial Rating (0.0 to 5.0)
              </label>
              <span className="text-xs font-extrabold text-[#006d43]">
                {formatRating(ratingInput)} / 5.0
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="place-rating-input"
                type="range"
                min="0"
                max="5"
                step="0.1"
                value={ratingInput}
                onChange={(e) => setRatingInput(clampRating(Number(e.target.value)))}
                className="flex-1 accent-[#00aa6c] cursor-pointer h-2 rounded-lg"
              />
              <input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={ratingInput}
                onChange={(e) => setRatingInput(clampRating(Number(e.target.value)))}
                aria-label="Place rating between 0.0 and 5.0"
                className="w-20 min-h-[40px] px-2.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] font-extrabold text-xs border border-[#e9e1dd] text-center focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              />
            </div>
          </div>

          {/* Meal Types & Price Tier */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#1e1b19]">Meal Periods</span>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_MEALS.map((meal) => {
                  const active = mealTypes.includes(meal);
                  return (
                    <button
                      key={meal}
                      type="button"
                      onClick={() => toggleItem(mealTypes, meal, setMealTypes)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#00aa6c] text-white shadow-xs'
                          : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                      }`}
                    >
                      {meal}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#1e1b19]">Price Level</span>
              <div className="flex gap-2">
                {([1, 2, 3] as PriceLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setPriceLevel(lvl)}
                    className={`min-h-[44px] flex-1 rounded-xl text-xs font-extrabold transition-colors cursor-pointer border ${
                      priceLevel === lvl
                        ? 'bg-[#006d43] text-white border-[#006d43]'
                        : 'bg-[#faf2ee] text-[#1e1b19] border-[#e9e1dd]'
                    }`}
                  >
                    {'₫'.repeat(lvl)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Cuisines Multi-select */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#1e1b19]">Cuisines</span>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_CUISINES.map((c) => {
                const active = cuisines.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => toggleItem(cuisines, c, setCuisines)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#00aa6c] text-white shadow-xs'
                        : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                    }`}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dishes & Dietary Multi-select */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#1e1b19]">Dish Tags</span>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_DISHES.map((d) => {
                  const active = dishes.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleItem(dishes, d, setDishes)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#006d43] text-white'
                          : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                      }`}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#1e1b19]">Dietary Options</span>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_DIETARY.map((dt) => {
                  const active = dietary.includes(dt);
                  return (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => toggleItem(dietary, dt, setDietary)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#006d43] text-white'
                          : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                      }`}
                    >
                      {dt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Badges Multi-select */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#1e1b19]">Community Recognition Badges</span>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_BADGES.map((b) => {
                const active = badges.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => toggleItem(badges, b, setBadges)}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#cf8400] text-white shadow-xs'
                        : 'bg-[#ffddb8]/60 text-[#2a1700] hover:bg-[#ffddb8]'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tasting Note / Quote */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="place-quote-input" className="text-xs font-bold text-[#1e1b19]">
              Curator Tasting Summary (Optional)
            </label>
            <input
              id="place-quote-input"
              type="text"
              value={topQuote}
              onChange={(e) => setTopQuote(e.target.value)}
              placeholder="e.g. Clear bone broth simmered 14 hours, served with crisp quẩy..."
              maxLength={220}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
            />
          </div>

          {/* Submit & Cancel Actions */}
          <div className="pt-4 border-t border-[#f4ece8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-sm transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-sm transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Saving Spot...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  <span>{editingPlace ? 'Update Spot' : 'Save Spot to Directory'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
