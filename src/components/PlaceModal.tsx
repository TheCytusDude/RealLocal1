import { useState, useEffect, useMemo } from 'react';
import { Language, Place, Zone, MealType, PriceLevel, SimpleFoodMacros } from '../types';
import {
  ALL_ZONES,
  isValidHoanKiemCoords,
  latLngToSvgCoords,
  clampRating,
  formatRating,
  extractCleanFoodName
} from '../utils/directory';
import {
  formatZoneOptionLabel,
  getTranslations,
  translateCuisineLabel,
  translateDietaryLabel,
  translateMealLabel
} from '../utils/i18n';
import { GoogleMapsCoordinatePicker } from './GoogleMapsView';
import { PlaceImageEditor } from './PlaceImageEditor';
import {
  CoordinateImageMode,
  needsAutoCoordinateImage,
  parseGoogleMapsInput,
  resolveCoordinateImage
} from '../utils/coordinateImage';
import { formatFirestoreUserError } from '../firebase';
import { sanitizeScrapedGmapsPayload } from '../utils/scraplingGmaps';
import defaultSpotImg from '../assets/images/regenerated_image_1793059706528.jpg';

export interface PlaceFormPayload {
  name: string;
  featuredDish: string;
  address: string;
  zone: Zone;
  lat: number;
  lng: number;
  rating: number;
  reviewCount?: number;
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
  openHours?: string;
  phone?: string;
  website?: string;
  googleCategory?: string;
  priceRange?: string;
  googleReviewsText?: string;
  googleMapsUrl?: string;
}

interface PlaceModalProps {
  lang: Language;
  isOpen: boolean;
  editingPlace?: Place | null;
  focusSection?: 'details' | 'image';
  availableDishOptions?: Array<{ label: string; val: string }>;
  isAuthenticated?: boolean;
  onGoogleSignIn?: () => void;
  onClose: () => void;
  onSave: (payload: PlaceFormPayload, editingId?: string) => Promise<void>;
}

const AVAILABLE_MEALS: MealType[] = ['Breakfast', 'Lunch', 'Dinner'];
const AVAILABLE_CUISINES = [
  'Vietnamese',
  'Street Food',
  'Cafe',
  'Soups',
  'Dessert',
  'Specialty',
  'Healthy'
];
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

export function PlaceModal({
  lang,
  isOpen,
  editingPlace,
  focusSection = 'details',
  availableDishOptions = [],
  isAuthenticated = true,
  onGoogleSignIn,
  onClose,
  onSave
}: PlaceModalProps) {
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
  const [customDishInput, setCustomDishInput] = useState('');
  const [badges, setBadges] = useState<string[]>(["Travelers' Choice"]);
  const [topQuote, setTopQuote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [priceLevel, setPriceLevel] = useState<PriceLevel>(1);
  const [coordImageMode, setCoordImageMode] = useState<CoordinateImageMode>('street-map');
  const [hasCustomImage, setHasCustomImage] = useState<boolean>(false);
  const [isAutoSyncedImage, setIsAutoSyncedImage] = useState<boolean>(false);
  const [isResolvingCoordImage, setIsResolvingCoordImage] = useState<boolean>(false);
  const [gmapImportText, setGmapImportText] = useState<string>('');
  const [isScrapingGmaps, setIsScrapingGmaps] = useState<boolean>(false);
  const [gmapImportFeedback, setGmapImportFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [openHoursInput, setOpenHoursInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [websiteInput, setWebsiteInput] = useState('');
  const [googleCategoryInput, setGoogleCategoryInput] = useState('');
  const [priceRangeInput, setPriceRangeInput] = useState('');
  const [googleReviewsTextInput, setGoogleReviewsTextInput] = useState('');
  const [scrapedReviewCountInput, setScrapedReviewCountInput] = useState<number | undefined>(undefined);
  const [googleMapsUrlInput, setGoogleMapsUrlInput] = useState('');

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
    setCustomDishInput('');
    setGmapImportText('');
    setGmapImportFeedback(null);
    setCoordImageMode('street-map');
    if (editingPlace) {
      const isBlankSlot = Boolean(editingPlace.isPlaceholder);
      setName(isBlankSlot ? '' : editingPlace.name);
      setFeaturedDish(
        isBlankSlot
          ? ''
          : extractCleanFoodName(editingPlace.featuredDish || editingPlace.vietnameseDish)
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
      const initialImg = isBlankSlot ? '' : editingPlace.imageUrl || '';
      const shouldAutoCoord = isBlankSlot || needsAutoCoordinateImage(initialImg, defaultSpotImg);
      setImageUrl(shouldAutoCoord ? '' : initialImg);
      setHasCustomImage(!shouldAutoCoord);
      setIsAutoSyncedImage(shouldAutoCoord);
      setPriceLevel(editingPlace.priceLevel || 1);

      const sm = editingPlace.simpleMacros;
      setCaloriesInput(sm?.calories != null ? String(sm.calories) : '');
      setProteinInput(sm?.protein != null ? String(sm.protein) : '');
      setCarbsInput(sm?.carbs != null ? String(sm.carbs) : '');
      setFatInput(sm?.fat != null ? String(sm.fat) : '');

      setOpenHoursInput(isBlankSlot ? '' : editingPlace.openHours || '');
      setPhoneInput(isBlankSlot ? '' : editingPlace.phone || '');
      setWebsiteInput(isBlankSlot ? '' : editingPlace.website || '');
      setGoogleCategoryInput(isBlankSlot ? '' : editingPlace.googleCategory || '');
      setPriceRangeInput(isBlankSlot ? '' : editingPlace.priceRange || '');
      setGoogleReviewsTextInput(isBlankSlot ? '' : editingPlace.googleReviewsText || '');
      setScrapedReviewCountInput(
        isBlankSlot ? undefined : editingPlace.reviewCount || editingPlace.reviewsCount
      );
      setGoogleMapsUrlInput(isBlankSlot ? '' : editingPlace.googleMapsUrl || '');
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
      setHasCustomImage(false);
      setIsAutoSyncedImage(true);
      setPriceLevel(1);
      setCaloriesInput('');
      setProteinInput('');
      setCarbsInput('');
      setFatInput('');
      setOpenHoursInput('');
      setPhoneInput('');
      setWebsiteInput('');
      setGoogleCategoryInput('');
      setPriceRangeInput('');
      setGoogleReviewsTextInput('');
      setScrapedReviewCountInput(undefined);
      setGoogleMapsUrlInput('');
    }
  }, [isOpen, editingPlace]);

  // Automatically sync place photo from Google Maps coordinates when no custom image is set
  useEffect(() => {
    if (!isOpen || hasCustomImage) return;
    const parsedLat = Number(latInput);
    const parsedLng = Number(lngInput);
    if (!Number.isFinite(parsedLat) || !Number.isFinite(parsedLng)) return;

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsResolvingCoordImage(true);
      try {
        const resolved = await resolveCoordinateImage({
          lat: parsedLat,
          lng: parsedLng,
          zone,
          mode: coordImageMode
        });
        if (!cancelled && resolved) {
          setImageUrl(resolved);
          setIsAutoSyncedImage(true);
        }
      } finally {
        if (!cancelled) setIsResolvingCoordImage(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOpen, hasCustomImage, latInput, lngInput, zone, coordImageMode]);

  const selectableDishTags = useMemo(() => {
    const merged: string[] = [...AVAILABLE_DISHES];
    const seen = new Set(merged.map((d) => d.toLowerCase()));
    for (const opt of availableDishOptions) {
      if (!seen.has(opt.val.toLowerCase())) {
        seen.add(opt.val.toLowerCase());
        merged.push(opt.val);
      }
    }
    for (const d of dishes) {
      if (d.trim() && !seen.has(d.trim().toLowerCase())) {
        seen.add(d.trim().toLowerCase());
        merged.push(d.trim());
      }
    }
    return merged;
  }, [availableDishOptions, dishes]);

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

  const handleRequestCoordinateImage = async (mode: CoordinateImageMode) => {
    setCoordImageMode(mode);
    setHasCustomImage(false);
    const parsedLat = Number(latInput) || 21.0342;
    const parsedLng = Number(lngInput) || 105.8505;
    setIsResolvingCoordImage(true);
    try {
      const resolved = await resolveCoordinateImage({
        lat: parsedLat,
        lng: parsedLng,
        zone,
        mode
      });
      if (resolved) {
        setImageUrl(resolved);
        setIsAutoSyncedImage(true);
      }
    } finally {
      setIsResolvingCoordImage(false);
    }
  };

  const handleImportFromGoogleMaps = async (rawOverride?: string) => {
    const raw = (rawOverride ?? gmapImportText).trim();
    if (!raw) {
      setGmapImportFeedback({ type: 'error', text: t.gmapImportInvalid });
      return;
    }

    setIsScrapingGmaps(true);
    setGmapImportFeedback(null);

    try {
      const response = await fetch('/api/scrape-gmaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: raw })
      });

      if (response.ok) {
        const data = (await response.json()) as {
          ok?: boolean;
          engine?: string;
          place?: Record<string, unknown>;
        };
        const scraped = data.place ? sanitizeScrapedGmapsPayload(data.place, zone) : null;
        if (scraped) {
          const isUrlImport = /^https?:\/\//i.test(raw);
          setLatInput(String(scraped.lat));
          setLngInput(String(scraped.lng));
          if (scraped.scrapedName && (!name.trim() || isUrlImport)) {
            setName(scraped.scrapedName);
          }
          if (
            scraped.address &&
            (!address.trim() || scraped.address.length > address.trim().length || isUrlImport)
          ) {
            setAddress(scraped.address);
          }
          if (!editingPlace || editingPlace.isPlaceholder || isUrlImport) {
            setZone(scraped.zone);
          }
          if (isUrlImport && scraped.googleCategory && !featuredDish.trim()) {
            setFeaturedDish(scraped.googleCategory);
          }
          if (typeof scraped.rating === 'number' && scraped.rating > 0) {
            setRatingInput(scraped.rating);
          }
          if (scraped.priceLevel) {
            setPriceLevel(scraped.priceLevel);
          }
          if (scraped.openHours) setOpenHoursInput(scraped.openHours);
          if (scraped.phone) setPhoneInput(scraped.phone);
          if (scraped.website) setWebsiteInput(scraped.website);
          if (scraped.googleCategory) setGoogleCategoryInput(scraped.googleCategory);
          if (scraped.priceRange) setPriceRangeInput(scraped.priceRange);
          if (scraped.googleReviewsText) setGoogleReviewsTextInput(scraped.googleReviewsText);
          if (typeof scraped.reviewCount === 'number' && scraped.reviewCount > 0) {
            setScrapedReviewCountInput(scraped.reviewCount);
          }
          if (scraped.googleMapsUrl) setGoogleMapsUrlInput(scraped.googleMapsUrl);

          if (scraped.imageUrl) {
            setImageUrl(scraped.imageUrl);
            setHasCustomImage(true);
            setIsAutoSyncedImage(false);
          } else {
            setHasCustomImage(false);
            setIsAutoSyncedImage(true);
          }

          setGmapImportFeedback({
            type: 'success',
            text:
              data.engine === 'coordinates' || data.engine === 'fallback-coords'
                ? t.gmapImportApplied
                : t.gmapScrapedApplied
          });
          return;
        }
      }
    } catch {
      // Fallback cleanly to local Google Maps coordinate/name parser below
    } finally {
      setIsScrapingGmaps(false);
    }

    const parsed = parseGoogleMapsInput(raw);
    if (!parsed) {
      setGmapImportFeedback({ type: 'error', text: t.gmapImportInvalid });
      return;
    }
    setLatInput(String(parsed.lat));
    setLngInput(String(parsed.lng));
    if (!name.trim() && parsed.extractedName) {
      setName(parsed.extractedName);
    }
    setHasCustomImage(false);
    setIsAutoSyncedImage(true);
    setGmapImportFeedback({ type: 'success', text: t.gmapImportApplied });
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

    const cleanFeaturedDish = extractCleanFoodName(trimmedDish) || trimmedDish;
    const normalizedDishes = [...dishes];
    if (
      cleanFeaturedDish &&
      !normalizedDishes.some((d) => d.toLowerCase() === cleanFeaturedDish.toLowerCase())
    ) {
      normalizedDishes.push(cleanFeaturedDish);
    }

    setIsSaving(true);
    try {
      let finalImageUrl = imageUrl.trim();
      if (!finalImageUrl) {
        finalImageUrl = await resolveCoordinateImage({
          lat: parsedLat,
          lng: parsedLng,
          zone,
          mode: coordImageMode
        });
      }
      if (finalImageUrl.length > 100000) {
        finalImageUrl = defaultSpotImg;
      }

      const safeName = trimmedName.slice(0, 120);
      const safeDish = cleanFeaturedDish.slice(0, 160);
      const safeAddress = trimmedAddress.slice(0, 200);
      const safeQuote = (
        topQuote.trim() ||
        `Authentic ${safeDish} prepared in ${zone} at ${safeAddress}.`
      ).slice(0, 300);

      await onSave(
        {
          name: safeName,
          featuredDish: safeDish,
          address: safeAddress,
          zone,
          lat: Number(parsedLat.toFixed(4)),
          lng: Number(parsedLng.toFixed(4)),
          rating: clampRating(ratingInput),
          mealTypes: mealTypes.slice(0, 10),
          cuisines: (cuisines.length > 0 ? cuisines : ['Vietnamese']).slice(0, 15),
          dietary: dietary.slice(0, 10),
          dishes: normalizedDishes.slice(0, 20),
          badges: badges.slice(0, 10),
          topQuote: safeQuote,
          imageUrl: finalImageUrl || defaultSpotImg,
          priceLevel,
          isPlaceholder: false,
          simpleMacros,
          ...(openHoursInput ? { openHours: openHoursInput.slice(0, 140) } : {}),
          ...(phoneInput ? { phone: phoneInput.slice(0, 60) } : {}),
          ...(websiteInput ? { website: websiteInput.slice(0, 160) } : {}),
          ...(googleCategoryInput ? { googleCategory: googleCategoryInput.slice(0, 100) } : {}),
          ...(priceRangeInput ? { priceRange: priceRangeInput.slice(0, 80) } : {}),
          ...(googleReviewsTextInput ? { googleReviewsText: googleReviewsTextInput.slice(0, 80) } : {}),
          ...(typeof scrapedReviewCountInput === 'number' && scrapedReviewCountInput > 0
            ? { reviewCount: scrapedReviewCountInput }
            : {}),
          ...(googleMapsUrlInput ? { googleMapsUrl: googleMapsUrlInput.slice(0, 600) } : {})
        },
        editingPlace?.id
      );
      onClose();
    } catch (err) {
      setErrorMessage(formatFirestoreUserError(err, t.errSave, t.errPermission));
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

        {!isAuthenticated && onGoogleSignIn && (
          <div className="mb-4 p-4 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#1e1b19]">
              {t.signInPrompt}
            </span>
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="btn-tactile min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs shrink-0 cursor-pointer"
            >
              {t.googleSignIn}
            </button>
          </div>
        )}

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

          {/* Self-Add Photo, Auto-Coordinate Sync & Built-In Image Editor */}
          <PlaceImageEditor
            lang={lang}
            value={imageUrl}
            fallbackUrl={defaultSpotImg}
            onChange={(nextUrl) => {
              if (!nextUrl.trim()) {
                setHasCustomImage(false);
                setImageUrl('');
              } else {
                setHasCustomImage(true);
                setIsAutoSyncedImage(false);
                setImageUrl(nextUrl);
              }
            }}
            autoFocus={focusSection === 'image'}
            isAutoSynced={isAutoSyncedImage}
            isResolvingCoordImage={isResolvingCoordImage}
            coordMode={coordImageMode}
            onRequestCoordinateImage={handleRequestCoordinateImage}
          />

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

          {/* Coordinates within Hoàn Kiếm + Google Maps Importer */}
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

            {/* Take from Google Maps URL or Coordinates */}
            <div className="p-2.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <label htmlFor="gmap-import-input" className="text-[11px] font-bold text-[#006d43] flex items-center gap-1">
                  <span aria-hidden="true" className="material-symbols-outlined text-[14px]">add_location</span>
                  <span>{t.gmapImportLabel}</span>
                </label>
                <a
                  href={`https://www.google.com/maps/@${Number(latInput) || 21.0342},${Number(lngInput) || 105.8505},17z`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-[#006d43] hover:underline inline-flex items-center gap-0.5"
                >
                  <span>{t.gmapImportOpen}</span>
                  <span aria-hidden="true" className="material-symbols-outlined text-[12px]">open_in_new</span>
                </a>
              </div>
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                <input
                  id="gmap-import-input"
                  data-testid="gmap-import-input"
                  type="text"
                  value={gmapImportText}
                  onChange={(e) => {
                    setGmapImportText(e.target.value);
                    if (gmapImportFeedback) setGmapImportFeedback(null);
                  }}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData('text');
                    if (pasted && /^https?:\/\/(www\.)?(google\.com\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(pasted.trim())) {
                      window.setTimeout(() => void handleImportFromGoogleMaps(pasted), 0);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleImportFromGoogleMaps();
                    }
                  }}
                  placeholder={t.gmapImportPlaceholder}
                  className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-lg bg-[#faf2ee] text-[#1e1b19] text-xs border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                />
                <button
                  type="button"
                  data-testid="gmap-import-apply-btn"
                  disabled={isScrapingGmaps}
                  onClick={() => void handleImportFromGoogleMaps()}
                  className="btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg bg-[#007a4b] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-xs cursor-pointer shrink-0 inline-flex items-center gap-1.5"
                >
                  {isScrapingGmaps && (
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  )}
                  <span>{isScrapingGmaps ? t.gmapScraping : t.gmapImportApply}</span>
                </button>
                {name.trim() && (
                  <button
                    type="button"
                    data-testid="gmap-scrape-spot-btn"
                    disabled={isScrapingGmaps}
                    onClick={() => {
                      const q = `${name.trim()} ${address.trim()}`.trim();
                      setGmapImportText(q);
                      void handleImportFromGoogleMaps(q);
                    }}
                    className="btn-tactile min-h-[38px] px-3 py-1.5 rounded-lg bg-[#faf2ee] hover:bg-[#f4ece8] disabled:opacity-60 text-[#006d43] border border-[#e9e1dd] font-bold text-xs cursor-pointer shrink-0"
                  >
                    {t.gmapScrapeSpotBtn}
                  </button>
                )}
              </div>
              {gmapImportFeedback && (
                <p
                  data-testid="gmap-import-feedback"
                  className={`text-[11px] font-semibold ${
                    gmapImportFeedback.type === 'success' ? 'text-[#006d43]' : 'text-[#ba1a1a]'
                  }`}
                >
                  {gmapImportFeedback.text}
                </p>
              )}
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
            <GoogleMapsCoordinatePicker
              lat={Number(latInput) || 21.0342}
              lng={Number(lngInput) || 105.8505}
              hintText={t.interactivePinHint}
              onSelectCoordinates={({ lat, lng }) => {
                setLatInput(String(lat));
                setLngInput(String(lng));
              }}
            />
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
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold text-[#1e1b19]">{t.dishTags}</span>
              <div className="flex flex-wrap gap-1.5">
                {selectableDishTags.map((d) => {
                  const active = dishes.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleItem(dishes, d, setDishes)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-bold transition-colors duration-150 cursor-pointer ${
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
              <div className="flex items-center gap-2 pt-0.5">
                <input
                  type="text"
                  data-testid="custom-dish-input"
                  value={customDishInput}
                  onChange={(e) => setCustomDishInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      const clean = extractCleanFoodName(customDishInput.trim());
                      if (clean && !dishes.some((x) => x.toLowerCase() === clean.toLowerCase())) {
                        setDishes([...dishes, clean]);
                      }
                      setCustomDishInput('');
                    }
                  }}
                  placeholder={t.customDishPlaceholder}
                  maxLength={60}
                  className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-xs border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                />
                <button
                  type="button"
                  data-testid="add-custom-dish-btn"
                  onClick={() => {
                    const clean = extractCleanFoodName(customDishInput.trim());
                    if (clean && !dishes.some((x) => x.toLowerCase() === clean.toLowerCase())) {
                      setDishes([...dishes, clean]);
                    }
                    setCustomDishInput('');
                  }}
                  className="btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl bg-[#1e1b19] hover:bg-[#006d43] text-white font-bold text-xs cursor-pointer shrink-0"
                >
                  {t.addDishBtn}
                </button>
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
