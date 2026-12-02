import { useState, useEffect } from 'react';
import { Language, Place, Zone, MealType, PriceLevel, SimpleFoodMacros } from '../types';
import {
  ALL_ZONES,
  isValidHoanKiemCoords,
  latLngToSvgCoords,
  clampRating,
  formatRating
} from '../utils/directory';
import {
  formatZoneOptionLabel,
  getTranslations,
  translateCuisineLabel,
  translateDietaryLabel,
  translateMealLabel
} from '../utils/i18n';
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
  isPlaceholder?: boolean;
  simpleMacros?: SimpleFoodMacros;
}

interface PlaceModalProps {
  lang: Language;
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

function getZoneDefaultCoords(zone: Zone): { lat: number; lng: number } {
  const found = ALL_ZONES.find((z) => z.value === zone);
  return found ? found.defaultCoords : { lat: 21.0342, lng: 105.8505 };
}

export function PlaceModal({ lang, isOpen, editingPlace, onClose, onSave }: PlaceModalProps) {
  const t = getTranslations(lang).placeModal;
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

  // Simple Food Macros inputs
  const [caloriesInput, setCaloriesInput] = useState('');
  const [proteinInput, setProteinInput] = useState('');
  const [carbsInput, setCarbsInput] = useState('');
  const [fatInput, setFatInput] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (editingPlace) {
      const isBlankSlot = Boolean(editingPlace.isPlaceholder);
      setName(isBlankSlot ? '' : editingPlace.name);
      setFeaturedDish(
        isBlankSlot ? '' : editingPlace.featuredDish || editingPlace.vietnameseDish
      );
      setAddress(isBlankSlot ? '' : editingPlace.address);
      setZone(editingPlace.zone);
      const fallbackCoords = getZoneDefaultCoords(editingPlace.zone);
      setLatInput(String(editingPlace.geoCoordinates?.lat ?? fallbackCoords.lat));
      setLngInput(String(editingPlace.geoCoordinates?.lng ?? fallbackCoords.lng));
      setRatingInput(isBlankSlot ? 4.5 : clampRating(editingPlace.rating));
      setMealTypes(
        editingPlace.meals.length > 0 ? editingPlace.meals : ['Breakfast', 'Lunch']
      );
      setCuisines(
        editingPlace.cuisines.length > 0 ? editingPlace.cuisines : ['Vietnamese']
      );
      setDietary(editingPlace.dietary || []);
      setDishes(editingPlace.dishes || editingPlace.filters?.dishes || []);
      setBadges(editingPlace.badges || []);
      setTopQuote(isBlankSlot ? '' : editingPlace.topQuote || '');
      setImageUrl(isBlankSlot ? '' : editingPlace.imageUrl || '');
      setPriceLevel(editingPlace.priceLevel || 1);

      const sm = editingPlace.simpleMacros;
      setCaloriesInput(sm?.calories != null ? String(sm.calories) : '');
      setProteinInput(sm?.protein != null ? String(sm.protein) : '');
      setCarbsInput(sm?.carbs != null ? String(sm.carbs) : '');
      setFatInput(sm?.fat != null ? String(sm.fat) : '');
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
      setDishes([]);
      setBadges([]);
      setTopQuote('');
      setImageUrl('');
      setPriceLevel(1);
      setCaloriesInput('');
      setProteinInput('');
      setCarbsInput('');
      setFatInput('');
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
    if (!editingPlace || editingPlace.isPlaceholder) {
      const preset = getZoneDefaultCoords(nextZone);
      setLatInput(String(preset.lat));
      setLngInput(String(preset.lng));
    }
  };

  const parseMacroNum = (val: string): number | null => {
    const trimmed = val.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed >= 0 ? Number(parsed.toFixed(1)) : null;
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
      setErrorMessage(t.errName);
      return;
    }
    if (!trimmedDish) {
      setErrorMessage(t.errDish);
      return;
    }
    if (!trimmedAddress) {
      setErrorMessage(t.errAddress);
      return;
    }
    if (!isValidHoanKiemCoords(parsedLat, parsedLng)) {
      setErrorMessage(t.errCoords);
      return;
    }
    if (mealTypes.length === 0) {
      setErrorMessage(t.errMeals);
      return;
    }

    const calories = parseMacroNum(caloriesInput);
    const protein = parseMacroNum(proteinInput);
    const carbs = parseMacroNum(carbsInput);
    const fat = parseMacroNum(fatInput);

    const simpleMacros: SimpleFoodMacros = {
      dishName: trimmedDish,
      calories,
      protein: protein ?? (calories != null ? 0 : null),
      carbs: carbs ?? (calories != null ? 0 : null),
      fat: fat ?? (calories != null ? 0 : null)
    };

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
            `Authentic ${trimmedDish} prepared in ${zone} at ${trimmedAddress}.`,
          imageUrl: imageUrl.trim() || defaultSpotImg,
          priceLevel,
          isPlaceholder: false,
          simpleMacros
        },
        editingPlace?.id
      );
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.errSave);
    } finally {
      setIsSaving(false);
    }
  };

  const previewSvg = latLngToSvgCoords(Number(latInput) || 21.0342, Number(lngInput) || 105.8505);

  return (
    <div
      className="modal-backdrop-enter fixed inset-0 z-50 bg-[#1e1b19]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-modal-title"
      data-testid="place-modal"
    >
      <div
        className="modal-panel-enter relative overflow-hidden bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-[#e9e1dd] my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {isSaving && (
          <div
            className="absolute top-0 left-0 right-0 h-1 bg-[#e9e1dd] overflow-hidden"
            aria-hidden="true"
          >
            <div className="h-full w-full bg-[#00aa6c] progress-indeterminate" />
          </div>
        )}
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#f4ece8]">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00aa6c]/15 text-[#006d43] font-bold text-xs mb-1">
              <span className="material-symbols-outlined text-[14px]">add_location_alt</span>
              {t.registryBadge}
            </span>
            <h3 id="place-modal-title" className="font-extrabold text-xl sm:text-2xl text-[#1e1b19]">
              {editingPlace
                ? editingPlace.isPlaceholder
                  ? `${t.fillSlotTitle} #${editingPlace.pinNumber}`
                  : `${t.editSpotTitle} ${editingPlace.name}`
                : t.addSpotTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="btn-tactile min-w-[44px] min-h-[44px] rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] flex items-center justify-center text-[#1e1b19] cursor-pointer"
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
                {t.spotName}
              </label>
              <input
                id="place-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t.spotNamePlaceholder}
                maxLength={120}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>

            {/* Featured Dish */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="place-dish-input" className="text-xs font-bold text-[#1e1b19]">
                {t.featuredDish}
              </label>
              <input
                id="place-dish-input"
                type="text"
                value={featuredDish}
                onChange={(e) => setFeaturedDish(e.target.value)}
                placeholder={t.featuredDishPlaceholder}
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
                {t.streetAddress}
              </label>
              <input
                id="place-address-input"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.streetAddressPlaceholder}
                maxLength={200}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>

            {/* Zone Selection (All 13 Zones) */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="place-zone-select" className="text-xs font-bold text-[#1e1b19]">
                {t.districtZone}
              </label>
              <select
                id="place-zone-select"
                value={zone}
                onChange={(e) => handleZoneChange(e.target.value as Zone)}
                className="min-h-[44px] px-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
              >
                {ALL_ZONES.map((z) => (
                  <option key={z.value} value={z.value}>
                    {formatZoneOptionLabel(z, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Simple Food Macros (Optional) */}
          <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1e1b19] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#006d43]">
                  nutrition
                </span>
                {t.simpleMacrosTitle}
              </span>
              <span className="text-[11px] text-[#525e55]">{t.perServing}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="flex flex-col gap-1">
                <label htmlFor="place-calories-input" className="text-[11px] font-bold text-[#3d4a41]">
                  {t.caloriesLabel}
                </label>
                <input
                  id="place-calories-input"
                  type="number"
                  min="0"
                  step="1"
                  value={caloriesInput}
                  onChange={(e) => setCaloriesInput(e.target.value)}
                  placeholder="450"
                  className="min-h-[40px] px-3 rounded-xl bg-white text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="place-protein-input" className="text-[11px] font-bold text-[#006d43]">
                  {t.proteinLabel}
                </label>
                <input
                  id="place-protein-input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={proteinInput}
                  onChange={(e) => setProteinInput(e.target.value)}
                  placeholder="24"
                  className="min-h-[40px] px-3 rounded-xl bg-white text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="place-carbs-input" className="text-[11px] font-bold text-[#855300]">
                  {t.carbsLabel}
                </label>
                <input
                  id="place-carbs-input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={carbsInput}
                  onChange={(e) => setCarbsInput(e.target.value)}
                  placeholder="55"
                  className="min-h-[40px] px-3 rounded-xl bg-white text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="place-fat-input" className="text-[11px] font-bold text-[#3d4a41]">
                  {t.fatLabel}
                </label>
                <input
                  id="place-fat-input"
                  type="number"
                  min="0"
                  step="0.1"
                  value={fatInput}
                  onChange={(e) => setFatInput(e.target.value)}
                  placeholder="12"
                  className="min-h-[40px] px-3 rounded-xl bg-white text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                />
              </div>
            </div>
          </div>

          {/* Coordinates within Hoàn Kiếm */}
          <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-bold text-[#1e1b19] flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px] text-[#006d43]">
                  my_location
                </span>
                {t.coordsTitle}
              </span>
              <span className="text-[11px] font-bold text-[#006d43]">
                {t.radarPreview} ({previewSvg.x}, {previewSvg.y})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="place-lat-input" className="text-[11px] font-bold text-[#3d4a41]">
                  {t.latitude}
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
                  {t.longitude}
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
                {t.ratingLabel}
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
              <span className="text-xs font-bold text-[#1e1b19]">{t.mealPeriods}</span>
              <div className="flex flex-wrap gap-2">
                {AVAILABLE_MEALS.map((meal) => {
                  const active = mealTypes.includes(meal);
                  return (
                    <button
                      key={meal}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleItem(mealTypes, meal, setMealTypes)}
                      className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${
                        active
                          ? 'bg-[#007a4b] text-white shadow-xs'
                          : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                      }`}
                    >
                      {translateMealLabel(meal, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#1e1b19]">{t.priceLevel}</span>
              <div className="flex gap-2">
                {([1, 2, 3] as PriceLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={priceLevel === lvl}
                    onClick={() => setPriceLevel(lvl)}
                    className={`min-h-[44px] flex-1 rounded-xl text-xs font-extrabold transition-colors duration-150 cursor-pointer border ${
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
            <span className="text-xs font-bold text-[#1e1b19]">{t.cuisines}</span>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_CUISINES.map((c) => {
                const active = cuisines.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleItem(cuisines, c, setCuisines)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-[#007a4b] text-white shadow-xs'
                        : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                    }`}
                  >
                    {translateCuisineLabel(c, lang)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dishes & Dietary Multi-select */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#1e1b19]">{t.dishTags}</span>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_DISHES.map((d) => {
                  const active = dishes.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleItem(dishes, d, setDishes)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${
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
              <span className="text-xs font-bold text-[#1e1b19]">{t.dietaryOptions}</span>
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_DIETARY.map((dt) => {
                  const active = dietary.includes(dt);
                  return (
                    <button
                      key={dt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleItem(dietary, dt, setDietary)}
                      className={`min-h-[44px] px-3 py-1.5 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${
                        active
                          ? 'bg-[#006d43] text-white'
                          : 'bg-[#f4ece8] text-[#3d4a41] hover:bg-[#e9e1dd]'
                      }`}
                    >
                      {translateDietaryLabel(dt, lang)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Badges Multi-select */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#1e1b19]">{t.badges}</span>
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_BADGES.map((b) => {
                const active = badges.includes(b);
                return (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleItem(badges, b, setBadges)}
                    className={`min-h-[44px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-[#855300] text-white shadow-xs'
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
              {t.summaryLabel}
            </label>
            <input
              id="place-quote-input"
              type="text"
              value={topQuote}
              onChange={(e) => setTopQuote(e.target.value)}
              placeholder={t.summaryPlaceholder}
              maxLength={220}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
            />
          </div>

          {/* Submit & Cancel Actions */}
          <div className="pt-4 border-t border-[#f4ece8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-tactile min-h-[44px] px-5 py-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-sm cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="btn-tactile cta-primary-accent min-h-[44px] px-6 py-2.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-sm flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>{t.saving}</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">check_circle</span>
                  <span>
                    {editingPlace
                      ? editingPlace.isPlaceholder
                        ? t.saveSlot
                        : t.updateSpot
                      : t.saveSpot}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
