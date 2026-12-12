import { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, MapPin, Utensils, Link2, X } from 'lucide-react';
import { Language, Place, Zone, MealType, PriceLevel, SimpleFoodMacros } from '../types';
import {
  ALL_ZONES,
  extractCleanFoodName,
  isValidGoogleMapsUrl,
  resolveCoordsFromGoogleMapsLinkOrZone
} from '../utils/directory';
import { formatZoneOptionLabel, getTranslations } from '../utils/i18n';
import { getCachedCoordinateImage } from '../utils/coordinateImage';
import { formatFirestoreUserError } from '../firebase';

const DEFAULT_GMAPS_SPOT_IMAGE =
  'https://lh3.googleusercontent.com/grass-cs/AL4_8WgFwCVlsbL05cem4Co-wD874yAH5GyuicOmU_LAAhrDG01ghKi0uAC5Q5bYHcVqe3hxY1XpdufmPD1s8pnXJv_m-DbwfpxgyaR3AFIsj1GKxde03dr6ETau-yyaFLy73F2cDIpqJmjZWjpS=w800-h500-k-no';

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
  isAuthenticated?: boolean;
  onGoogleSignIn?: () => void;
  onClose: () => void;
  onSave: (payload: PlaceFormPayload, editingId?: string) => Promise<void>;
}

export function PlaceModal({
  lang,
  isOpen,
  editingPlace,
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
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');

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
        isBlankSlot
          ? ''
          : extractCleanFoodName(editingPlace.featuredDish || editingPlace.vietnameseDish)
      );
      setAddress(isBlankSlot ? '' : editingPlace.address);
      setZone(editingPlace.zone);
      setGoogleMapsUrl(isBlankSlot ? '' : editingPlace.googleMapsUrl || '');
    } else {
      setName('');
      setFeaturedDish('');
      setAddress('');
      setZone('Old Quarter');
      setGoogleMapsUrl('');
    }
  }, [isOpen, editingPlace]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedDish = featuredDish.trim();
    const trimmedAddress = address.trim();
    const trimmedMapsUrl = googleMapsUrl.trim();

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
    if (!isValidGoogleMapsUrl(trimmedMapsUrl)) {
      setErrorMessage(t.errGoogleMapsUrl);
      return;
    }

    const cleanDish = extractCleanFoodName(trimmedDish) || trimmedDish;
    const safeName = trimmedName.slice(0, 120);
    const safeDish = cleanDish.slice(0, 160);
    const safeAddress = trimmedAddress.slice(0, 200);
    const safeMapsUrl = trimmedMapsUrl.slice(0, 600);
    const coords = resolveCoordsFromGoogleMapsLinkOrZone(safeMapsUrl, zone);

    setIsSaving(true);
    try {
      const cachedImage = getCachedCoordinateImage(coords.lat, coords.lng, 'street-map');
      const resolvedImageUrl =
        cachedImage && cachedImage.length <= 100000 ? cachedImage : DEFAULT_GMAPS_SPOT_IMAGE;

      await onSave(
        {
          name: safeName,
          featuredDish: safeDish,
          address: safeAddress,
          zone,
          lat: coords.lat,
          lng: coords.lng,
          rating: 4.5,
          mealTypes: ['Breakfast', 'Lunch'],
          cuisines: ['Vietnamese'],
          dietary: [],
          dishes: [safeDish],
          badges: [],
          topQuote: `${safeDish} — ${safeAddress}`,
          imageUrl: resolvedImageUrl,
          priceLevel: 1,
          isPlaceholder: false,
          googleMapsUrl: safeMapsUrl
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

  return (
    <div
      className="modal-backdrop-enter fixed inset-0 z-[60] bg-[#1e1b19]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-modal-title"
      data-testid="place-modal"
    >
      <div
        className="modal-panel-enter relative overflow-hidden bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-beautiful-lg border border-[#e9e1dd] my-8 max-h-[90vh] overflow-y-auto"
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
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {t.registryBadge}
            </span>
            <h3 id="place-modal-title" className="font-extrabold text-xl sm:text-2xl text-[#1e1b19]">
              {editingPlace && editingPlace.isPlaceholder
                ? `${t.fillSlotTitle} #${editingPlace.pinNumber}`
                : t.addSpotTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="btn-tactile min-w-[44px] min-h-[44px] rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] flex items-center justify-center text-[#1e1b19] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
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
            data-testid="place-modal-error"
            className="mb-5 p-3.5 rounded-xl bg-[#ffdad6] text-[#ba1a1a] text-xs font-bold border border-[#ba1a1a]/20 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {/* 1. Spot Name */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="place-name-input" className="text-xs font-bold text-[#1e1b19]">
              {t.spotName}
            </label>
            <input
              id="place-name-input"
              data-testid="place-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.spotNamePlaceholder}
              maxLength={120}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              required
            />
          </div>

          {/* 2. Featured Food / Dish */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="place-dish-input" className="text-xs font-bold text-[#1e1b19] flex items-center gap-1.5">
              <Utensils className="w-3.5 h-3.5 text-[#006d43]" aria-hidden="true" />
              <span>{t.featuredDish}</span>
            </label>
            <input
              id="place-dish-input"
              data-testid="place-dish-input"
              type="text"
              value={featuredDish}
              onChange={(e) => setFeaturedDish(e.target.value)}
              placeholder={t.featuredDishPlaceholder}
              maxLength={160}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              required
            />
          </div>

          {/* 3. Street Address & 4. District Zone */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-7 flex flex-col gap-1.5">
              <label htmlFor="place-address-input" className="text-xs font-bold text-[#1e1b19]">
                {t.streetAddress}
              </label>
              <input
                id="place-address-input"
                data-testid="place-address-input"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={t.streetAddressPlaceholder}
                maxLength={200}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>

            <div className="sm:col-span-5 flex flex-col gap-1.5">
              <label htmlFor="place-zone-select" className="text-xs font-bold text-[#1e1b19]">
                {t.districtZone}
              </label>
              <select
                id="place-zone-select"
                data-testid="place-zone-select"
                value={zone}
                onChange={(e) => setZone(e.target.value as Zone)}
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

          {/* 5. Google Maps Link */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="place-gmaps-url-input" className="text-xs font-bold text-[#1e1b19] flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-[#006d43]" aria-hidden="true" />
              <span>{t.googleMapsLinkLabel}</span>
            </label>
            <input
              id="place-gmaps-url-input"
              data-testid="place-gmaps-url-input"
              type="url"
              value={googleMapsUrl}
              onChange={(e) => setGoogleMapsUrl(e.target.value)}
              placeholder={t.googleMapsLinkPlaceholder}
              maxLength={600}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              required
            />
            <span className="text-[11px] text-[#525e55]">{t.googleMapsLinkHint}</span>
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
              data-testid="place-modal-submit-btn"
              disabled={isSaving}
              className="cc-plunger-btn cta-primary-accent min-h-[44px] px-6 py-2.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-sm flex items-center gap-2 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>{t.saving}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {editingPlace && editingPlace.isPlaceholder ? t.saveSlot : t.saveSpot}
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
