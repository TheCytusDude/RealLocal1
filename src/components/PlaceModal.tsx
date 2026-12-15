import { useState, useEffect, useRef } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  MapPin,
  Utensils,
  Link2,
  X,
  Sparkles,
  Loader2,
  Clock,
  Phone,
  Globe,
  Star,
  Trash2,
  ShieldCheck,
  MessageSquareText
} from 'lucide-react';
import {
  Language,
  Place,
  Zone,
  MealType,
  PriceLevel,
  SimpleFoodMacros,
  ScrapedReviewItem
} from '../types';
import {
  ALL_ZONES,
  extractCleanFoodName,
  isValidGoogleMapsUrl,
  resolveCoordsFromGoogleMapsLinkOrZone,
  clampRating,
  clampToHoanKiemBounds
} from '../utils/directory';
import { formatZoneOptionLabel, getTranslations } from '../utils/i18n';
import {
  getCachedCoordinateImage,
  resolveCoordinateImage
} from '../utils/coordinateImage';
import {
  isAllowedImageUrl,
  sanitizeImageList,
  sanitizeRecentReviews,
  sanitizeScrapedGmapsPayload
} from '../utils/scraplingGmaps';
import { formatFirestoreUserError } from '../firebase';
import { GoogleSignInButton } from './GoogleSignInButton';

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
  images?: string[];
  recentReviews?: ScrapedReviewItem[];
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
  onGoogleSignIn?: () => Promise<boolean | void> | boolean | void;
  onClose: () => void;
  onSave: (payload: PlaceFormPayload, editingId?: string) => Promise<void>;
  onDelete?: (placeId: string) => Promise<void> | void;
}

export function PlaceModal({
  lang,
  isOpen,
  editingPlace,
  isAuthenticated = true,
  onGoogleSignIn,
  onClose,
  onSave,
  onDelete
}: PlaceModalProps) {
  const t = getTranslations(lang).placeModal;

  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [name, setName] = useState('');
  const [featuredDish, setFeaturedDish] = useState('');
  const [address, setAddress] = useState('');
  const [zone, setZone] = useState<Zone>('Old Quarter');
  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: 21.0342,
    lng: 105.8505
  });
  const [rating, setRating] = useState<number>(4.5);
  const [reviewCount, setReviewCount] = useState<number>(1);
  const [googleReviewsText, setGoogleReviewsText] = useState<string>('');
  const [googleCategory, setGoogleCategory] = useState<string>('');
  const [openHours, setOpenHours] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [website, setWebsite] = useState<string>('');
  const [priceLevel, setPriceLevel] = useState<PriceLevel>(1);
  const [priceRange, setPriceRange] = useState<string>('');
  const [cuisines, setCuisines] = useState<string[]>(['Vietnamese']);
  const [mealTypes, setMealTypes] = useState<MealType[]>(['Breakfast', 'Lunch']);
  const [dishes, setDishes] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [recentReviews, setRecentReviews] = useState<ScrapedReviewItem[]>([]);

  const [isFetchingMaps, setIsFetchingMaps] = useState(false);
  const [mapsStatusMsg, setMapsStatusMsg] = useState<string | null>(null);
  const [mapsPartialNotice, setMapsPartialNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const lastResolvedUrlRef = useRef<string>('');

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
    setMapsStatusMsg(null);
    setMapsPartialNotice(false);
    setIsFetchingMaps(false);
    setConfirmDelete(false);
    setIsDeleting(false);

    if (editingPlace) {
      const isBlankSlot = Boolean(editingPlace.isPlaceholder);
      const initUrl = isBlankSlot ? '' : editingPlace.googleMapsUrl || '';
      lastResolvedUrlRef.current = initUrl;
      setGoogleMapsUrl(initUrl);
      setName(isBlankSlot ? '' : editingPlace.name);
      setFeaturedDish(
        isBlankSlot
          ? ''
          : extractCleanFoodName(editingPlace.featuredDish || editingPlace.vietnameseDish)
      );
      setAddress(isBlankSlot ? '' : editingPlace.address);
      setZone(editingPlace.zone);
      setCoords(
        editingPlace.geoCoordinates || { lat: 21.0342, lng: 105.8505 }
      );
      setRating(isBlankSlot ? 4.5 : editingPlace.rating || 4.5);
      setReviewCount(isBlankSlot ? 1 : editingPlace.reviewCount || 1);
      setGoogleReviewsText(isBlankSlot ? '' : editingPlace.googleReviewsText || '');
      setGoogleCategory(isBlankSlot ? '' : editingPlace.googleCategory || '');
      setOpenHours(isBlankSlot ? '' : editingPlace.openHours || '');
      setPhone(isBlankSlot ? '' : editingPlace.phone || '');
      setWebsite(isBlankSlot ? '' : editingPlace.website || '');
      setPriceLevel(editingPlace.priceLevel || 1);
      setPriceRange(isBlankSlot ? '' : editingPlace.priceRange || '');
      setCuisines(
        editingPlace.cuisines?.length ? editingPlace.cuisines : ['Vietnamese']
      );
      setMealTypes(
        editingPlace.meals?.length ? editingPlace.meals : ['Breakfast', 'Lunch']
      );
      setDishes(editingPlace.dishes || []);
      setImageUrl(isBlankSlot ? '' : editingPlace.imageUrl || '');
      setGalleryImages(isBlankSlot ? [] : editingPlace.images || []);
      setRecentReviews(isBlankSlot ? [] : editingPlace.recentReviews || []);
    } else {
      lastResolvedUrlRef.current = '';
      setGoogleMapsUrl('');
      setName('');
      setFeaturedDish('');
      setAddress('');
      setZone('Old Quarter');
      setCoords({ lat: 21.0342, lng: 105.8505 });
      setRating(4.5);
      setReviewCount(1);
      setGoogleReviewsText('');
      setGoogleCategory('');
      setOpenHours('');
      setPhone('');
      setWebsite('');
      setPriceLevel(1);
      setPriceRange('');
      setCuisines(['Vietnamese']);
      setMealTypes(['Breakfast', 'Lunch']);
      setDishes([]);
      setImageUrl('');
      setGalleryImages([]);
      setRecentReviews([]);
    }
  }, [isOpen, editingPlace]);

  const applyScrapedPlaceToForm = async (
    rawPlace: Record<string, unknown>,
    sourceUrl: string
  ): Promise<{
    name: string;
    featuredDish: string;
    address: string;
    zone: Zone;
    lat: number;
    lng: number;
    rating: number;
    reviewCount: number;
    googleReviewsText: string;
    googleCategory: string;
    openHours: string;
    phone: string;
    website: string;
    priceLevel: PriceLevel;
    priceRange: string;
    cuisines: string[];
    mealTypes: MealType[];
    dishes: string[];
    imageUrl: string;
    images: string[];
    recentReviews: ScrapedReviewItem[];
    googleMapsUrl: string;
  } | null> => {
    const sanitized = sanitizeScrapedGmapsPayload(rawPlace, zone);
    if (!sanitized) return null;

    const nextName = (sanitized.ownedName || sanitized.scrapedName || '').trim();
    const nextDish = extractCleanFoodName(sanitized.featuredDish || '') ||
      sanitized.featuredDish ||
      '';
    const nextAddress = sanitized.address || '';
    const nextZone = sanitized.zone || zone;
    const safeGeo = clampToHoanKiemBounds(sanitized.lat, sanitized.lng);
    const nextRating =
      typeof sanitized.rating === 'number' && sanitized.rating > 0
        ? clampRating(sanitized.rating)
        : 4.5;
    const nextReviewCount =
      typeof sanitized.reviewCount === 'number' && sanitized.reviewCount > 0
        ? sanitized.reviewCount
        : 1;
    const nextReviewsText =
      sanitized.googleReviewsText ||
      (nextReviewCount > 1 ? `${nextReviewCount.toLocaleString('vi-VN')} bài viết` : '');
    const nextCategory = sanitized.googleCategory || '';
    const nextHours = sanitized.openHours || '';
    const nextPhone = sanitized.phone || '';
    const nextWebsite = sanitized.website || '';
    const nextPriceLevel: PriceLevel = sanitized.priceLevel || 1;
    const nextPriceRange = sanitized.priceRange || '';
    const nextCuisines =
      sanitized.cuisines && sanitized.cuisines.length > 0
        ? sanitized.cuisines
        : ['Vietnamese'];
    const nextMeals: MealType[] =
      sanitized.mealTypes && sanitized.mealTypes.length > 0
        ? sanitized.mealTypes
        : ['Breakfast', 'Lunch'];
    const nextDishes =
      sanitized.dishes && sanitized.dishes.length > 0
        ? sanitized.dishes
        : nextDish
        ? [nextDish]
        : [];
    const nextRecentReviews = sanitizeRecentReviews(sanitized.recentReviews);
    const nextGallery = sanitizeImageList(sanitized.images, sanitized.imageUrl || null);
    let nextPrimaryImage = sanitized.imageUrl || nextGallery[0] || '';

    if (!nextPrimaryImage) {
      try {
        nextPrimaryImage = await resolveCoordinateImage({
          lat: safeGeo.lat,
          lng: safeGeo.lng,
          zone: nextZone,
          mode: 'street-map'
        });
      } catch {
        nextPrimaryImage = DEFAULT_GMAPS_SPOT_IMAGE;
      }
    }

    const canonicalUrl = sanitized.googleMapsUrl || sourceUrl;

    if (nextName) setName(nextName);
    if (nextDish) setFeaturedDish(nextDish);
    if (nextAddress) setAddress(nextAddress);
    setZone(nextZone);
    setCoords(safeGeo);
    setRating(nextRating);
    setReviewCount(nextReviewCount);
    setGoogleReviewsText(nextReviewsText);
    setGoogleCategory(nextCategory);
    setOpenHours(nextHours);
    setPhone(nextPhone);
    setWebsite(nextWebsite);
    setPriceLevel(nextPriceLevel);
    setPriceRange(nextPriceRange);
    setCuisines(nextCuisines);
    setMealTypes(nextMeals);
    setDishes(nextDishes);
    setImageUrl(nextPrimaryImage);
    setGalleryImages(nextGallery);
    setRecentReviews(nextRecentReviews);
    setGoogleMapsUrl(canonicalUrl);

    lastResolvedUrlRef.current = canonicalUrl;
    setMapsStatusMsg(t.gmapsAutoFillSuccess);
    setMapsPartialNotice(nextGallery.length === 0 || nextRecentReviews.length === 0);

    return {
      name: nextName,
      featuredDish: nextDish,
      address: nextAddress,
      zone: nextZone,
      lat: safeGeo.lat,
      lng: safeGeo.lng,
      rating: nextRating,
      reviewCount: nextReviewCount,
      googleReviewsText: nextReviewsText,
      googleCategory: nextCategory,
      openHours: nextHours,
      phone: nextPhone,
      website: nextWebsite,
      priceLevel: nextPriceLevel,
      priceRange: nextPriceRange,
      cuisines: nextCuisines,
      mealTypes: nextMeals,
      dishes: nextDishes,
      imageUrl: nextPrimaryImage,
      images: nextGallery,
      recentReviews: nextRecentReviews,
      googleMapsUrl: canonicalUrl
    };
  };

  const fetchAndPopulateFromMapsLink = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!isValidGoogleMapsUrl(trimmed)) {
      setErrorMessage(t.errGoogleMapsUrl);
      return null;
    }

    setErrorMessage(null);
    setMapsStatusMsg(null);
    setIsFetchingMaps(true);
    try {
      const resp = await fetch('/api/scrape-gmaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: trimmed })
      });
      const json = (await resp.json()) as {
        ok?: boolean;
        place?: Record<string, unknown>;
        error?: string;
      };
      if (!resp.ok || !json?.ok || !json.place) {
        setErrorMessage(json?.error || t.gmapImportInvalid);
        return null;
      }
      return await applyScrapedPlaceToForm(json.place, trimmed);
    } catch {
      setErrorMessage(t.gmapImportInvalid);
      return null;
    } finally {
      setIsFetchingMaps(false);
    }
  };

  // Auto-trigger Google Maps lookup shortly after user pastes a valid Google Maps URL
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = googleMapsUrl.trim();
    if (!isValidGoogleMapsUrl(trimmed)) return;
    if (trimmed === lastResolvedUrlRef.current) return;

    const timer = window.setTimeout(() => {
      void fetchAndPopulateFromMapsLink(trimmed);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [isOpen, googleMapsUrl]);

  if (!isOpen) return null;

  const handleClearMapsLink = () => {
    lastResolvedUrlRef.current = '';
    setGoogleMapsUrl('');
    setName('');
    setFeaturedDish('');
    setAddress('');
    setOpenHours('');
    setPhone('');
    setWebsite('');
    setPriceRange('');
    setPriceLevel(1);
    setRating(4.5);
    setReviewCount(1);
    setGoogleReviewsText('');
    setGoogleCategory('');
    setDishes([]);
    setImageUrl('');
    setGalleryImages([]);
    setRecentReviews([]);
    setMapsStatusMsg(null);
    setMapsPartialNotice(false);
    setErrorMessage(null);
  };

  const handleConfirmDeletePlace = async () => {
    if (!editingPlace || !onDelete || isDeleting) return;
    setErrorMessage(null);
    setIsDeleting(true);
    try {
      await onDelete(editingPlace.id);
      onClose();
    } catch (err) {
      setErrorMessage(formatFirestoreUserError(err, t.errDelete, t.errPermission));
      setConfirmDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedMapsUrl = googleMapsUrl.trim();
    if (!isValidGoogleMapsUrl(trimmedMapsUrl)) {
      setErrorMessage(t.errGoogleMapsUrl);
      return;
    }

    let resolvedSnapshot: Awaited<ReturnType<typeof applyScrapedPlaceToForm>> = null;
    if (
      trimmedMapsUrl !== lastResolvedUrlRef.current ||
      !name.trim() ||
      !address.trim()
    ) {
      resolvedSnapshot = await fetchAndPopulateFromMapsLink(trimmedMapsUrl);
    }

    const effectiveName = (resolvedSnapshot?.name || name).trim();
    const effectiveDish = (resolvedSnapshot?.featuredDish || featuredDish).trim();
    const effectiveAddress = (resolvedSnapshot?.address || address).trim();
    const effectiveZone = resolvedSnapshot?.zone || zone;
    const effectiveMapsUrl = (resolvedSnapshot?.googleMapsUrl || trimmedMapsUrl).slice(0, 600);

    if (!effectiveName) {
      setErrorMessage(t.errName);
      return;
    }
    if (!effectiveDish) {
      setErrorMessage(t.errDish);
      return;
    }
    if (!effectiveAddress) {
      setErrorMessage(t.errAddress);
      return;
    }

    const cleanDish = extractCleanFoodName(effectiveDish) || effectiveDish;
    const safeName = effectiveName.slice(0, 120);
    const safeDish = cleanDish.slice(0, 160);
    const safeAddress = effectiveAddress.slice(0, 200);

    const effectiveLat = resolvedSnapshot?.lat ?? coords.lat;
    const effectiveLng = resolvedSnapshot?.lng ?? coords.lng;
    const fallbackCoords = resolveCoordsFromGoogleMapsLinkOrZone(
      effectiveMapsUrl,
      effectiveZone
    );
    const safeCoords = clampToHoanKiemBounds(
      Number.isFinite(effectiveLat) ? effectiveLat : fallbackCoords.lat,
      Number.isFinite(effectiveLng) ? effectiveLng : fallbackCoords.lng
    );

    const effectiveRating = resolvedSnapshot?.rating ?? rating;
    const effectiveReviewCount = resolvedSnapshot?.reviewCount ?? reviewCount;
    const effectiveReviewsText = resolvedSnapshot?.googleReviewsText ?? googleReviewsText;
    const effectiveCategory = resolvedSnapshot?.googleCategory ?? googleCategory;
    const effectiveHours = resolvedSnapshot?.openHours ?? openHours;
    const effectivePhone = resolvedSnapshot?.phone ?? phone;
    const effectiveWebsite = resolvedSnapshot?.website ?? website;
    const effectivePriceLevel = resolvedSnapshot?.priceLevel ?? priceLevel;
    const effectivePriceRange = resolvedSnapshot?.priceRange ?? priceRange;
    const effectiveCuisines = resolvedSnapshot?.cuisines ?? cuisines;
    const effectiveMeals = resolvedSnapshot?.mealTypes ?? mealTypes;
    const effectiveDishes =
      resolvedSnapshot?.dishes && resolvedSnapshot.dishes.length > 0
        ? resolvedSnapshot.dishes
        : dishes.length > 0
        ? dishes
        : [safeDish];
    const effectiveRecentReviews = sanitizeRecentReviews(
      resolvedSnapshot?.recentReviews ?? recentReviews
    );

    const candidatePrimaryImg = (resolvedSnapshot?.imageUrl || imageUrl).trim();
    const effectiveGallery = sanitizeImageList(
      resolvedSnapshot?.images ?? galleryImages,
      candidatePrimaryImg.length <= 1200 && isAllowedImageUrl(candidatePrimaryImg)
        ? candidatePrimaryImg
        : null
    );

    setIsSaving(true);
    try {
      let resolvedImageUrl = candidatePrimaryImg;
      if (!resolvedImageUrl) {
        const cachedImage = getCachedCoordinateImage(
          safeCoords.lat,
          safeCoords.lng,
          'street-map'
        );
        if (cachedImage && cachedImage.length <= 100000) {
          resolvedImageUrl = cachedImage;
        } else {
          try {
            const generated = await resolveCoordinateImage({
              lat: safeCoords.lat,
              lng: safeCoords.lng,
              zone: effectiveZone,
              mode: 'street-map'
            });
            resolvedImageUrl =
              generated && generated.length <= 100000
                ? generated
                : DEFAULT_GMAPS_SPOT_IMAGE;
          } catch {
            resolvedImageUrl = DEFAULT_GMAPS_SPOT_IMAGE;
          }
        }
      }

      if (resolvedImageUrl.length > 100000) {
        resolvedImageUrl = DEFAULT_GMAPS_SPOT_IMAGE;
      }

      const leadReview = effectiveRecentReviews[0];
      const topQuote = leadReview
        ? leadReview.comment.slice(0, 280)
        : effectiveReviewsText
        ? `Google Maps (${clampRating(effectiveRating).toFixed(1)}/5.0 • ${effectiveReviewsText}): ${safeDish} — ${safeAddress}`.slice(
            0,
            280
          )
        : `${safeDish} — ${safeAddress}`.slice(0, 280);

      await onSave(
        {
          name: safeName,
          featuredDish: safeDish,
          address: safeAddress,
          zone: effectiveZone,
          lat: safeCoords.lat,
          lng: safeCoords.lng,
          rating: clampRating(effectiveRating),
          reviewCount: Math.max(1, Math.round(effectiveReviewCount)),
          mealTypes: effectiveMeals,
          cuisines: effectiveCuisines,
          dietary: [],
          dishes: effectiveDishes,
          badges: [],
          topQuote,
          imageUrl: resolvedImageUrl,
          images: effectiveGallery,
          recentReviews: effectiveRecentReviews,
          priceLevel: effectivePriceLevel,
          priceRange: effectivePriceRange.trim() || undefined,
          openHours: effectiveHours.trim() || undefined,
          phone: effectivePhone.trim() || undefined,
          website: effectiveWebsite.trim() || undefined,
          googleCategory: effectiveCategory.trim() || undefined,
          googleReviewsText: effectiveReviewsText.trim() || undefined,
          isPlaceholder: false,
          googleMapsUrl: effectiveMapsUrl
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
      className="modal-backdrop-enter fixed inset-0 z-[60] bg-[#141a17]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="place-modal-title"
      data-testid="place-modal"
    >
      <div
        className="modal-panel-enter relative overflow-hidden bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-beautiful-lg border border-[#dde5e0] my-8 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {(isSaving || isFetchingMaps) && (
          <div
            className="absolute top-0 left-0 right-0 h-1 bg-[#dde5e0] overflow-hidden"
            aria-hidden="true"
          >
            <div className="h-full w-full bg-[#00aa6c] progress-indeterminate" />
          </div>
        )}

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#eaf0ec]">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00aa6c]/15 text-[#006d43] font-bold text-xs mb-1">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {t.registryBadge}
            </span>
            <h3 id="place-modal-title" className="font-extrabold text-xl sm:text-2xl text-[#141a17]">
              {editingPlace && editingPlace.isPlaceholder
                ? `${t.fillSlotTitle} #${editingPlace.pinNumber}`
                : editingPlace
                ? `${t.editSpotTitle}: ${editingPlace.name}`
                : t.addSpotTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancel}
            className="btn-tactile min-w-[44px] min-h-[44px] rounded-xl bg-[#eaf0ec] hover:bg-[#dde5e0] flex items-center justify-center text-[#141a17] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {!isAuthenticated && onGoogleSignIn && (
          <div className="mb-4 p-4 rounded-xl bg-[#f2f5f3] border border-[#dde5e0] flex items-center justify-between gap-3">
            <span className="text-xs font-bold text-[#141a17]">{t.signInPrompt}</span>
            <GoogleSignInButton
              dataTestId="place-modal-google-signin-btn"
              lang={lang}
              idleLabel={t.googleSignIn}
              onSignIn={onGoogleSignIn}
            />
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
          {/* 1. Primary Google Maps Link Auto-Fill Box */}
          <div className="p-4 rounded-2xl bg-[#f2f5f3] border border-[#cde0d4] flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <label
                  htmlFor="place-gmaps-url-input"
                  className="text-xs font-extrabold text-[#006d43] flex items-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.gmapsAutoFillTitle}</span>
                </label>
                <p className="text-[11px] text-[#3d4a41] mt-0.5 leading-snug">
                  {t.gmapsAutoFillSubtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <input
                  id="place-gmaps-url-input"
                  data-testid="place-gmaps-url-input"
                  type="url"
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder={t.googleMapsLinkPlaceholder}
                  maxLength={600}
                  className={`w-full min-h-[44px] pl-3.5 rounded-xl bg-white text-[#141a17] text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] ${
                    googleMapsUrl.trim() ? 'pr-10' : 'pr-3.5'
                  }`}
                  required
                />
                {googleMapsUrl.trim() && (
                  <button
                    type="button"
                    data-testid="place-gmaps-clear-btn"
                    aria-label={t.clearLinkAria}
                    title={t.clearLinkAria}
                    onClick={handleClearMapsLink}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-[#eaf0ec] text-[#525e55] hover:text-[#141a17] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <button
                type="button"
                data-testid="place-gmaps-autofill-btn"
                disabled={isFetchingMaps || !googleMapsUrl.trim()}
                onClick={() => void fetchAndPopulateFromMapsLink(googleMapsUrl)}
                className="btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#007a4b] hover:bg-[#006d43] disabled:opacity-55 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                {isFetchingMaps ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>{t.gmapsAutoFilling}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>{t.gmapsAutoFillBtn}</span>
                  </>
                )}
              </button>
            </div>

            {mapsStatusMsg && (
              <div
                data-testid="place-gmaps-status"
                className="p-2.5 rounded-xl bg-[#e6f4ee] border border-[#00aa6c]/30 text-[11px] text-[#005c36] font-semibold flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{mapsStatusMsg}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-extrabold text-[#141a17]">
                    <Star className="w-3.5 h-3.5 text-[#e08e00] fill-[#f59e0b]" aria-hidden="true" />
                    <span>
                      {rating.toFixed(1)}
                      {googleReviewsText ? ` (${googleReviewsText})` : ''}
                    </span>
                  </span>
                </div>
                {imageUrl && (
                  <div
                    data-testid="place-auto-photo-preview"
                    className="flex items-center gap-2 pt-1 border-t border-[#00aa6c]/15"
                  >
                    <div className="flex items-center gap-1.5 shrink-0">
                      {Array.from(new Set([imageUrl, ...galleryImages].filter(Boolean)))
                        .slice(0, 4)
                        .map((thumb, idx) => (
                          <img
                            key={`${thumb}-${idx}`}
                            src={thumb}
                            alt={name || 'Google Maps photo'}
                            referrerPolicy="no-referrer"
                            className="w-12 h-9 rounded-lg object-cover border border-white shadow-xs bg-white"
                          />
                        ))}
                    </div>
                    <span className="text-[11px] font-semibold text-[#005c36]">
                      {galleryImages.length > 1
                        ? t.autoSyncedPhotosCount.replace('{n}', String(galleryImages.length))
                        : t.autoSyncedPhotoOne}
                    </span>
                  </div>
                )}
                {mapsPartialNotice && (
                  <span className="text-[11px] font-medium text-[#3d4a41]">
                    {t.gmapsAutoFillPartialNotice}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 2. Spot Name & Featured Dish */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="place-name-input" className="text-xs font-bold text-[#141a17]">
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
                className="min-h-[44px] px-3.5 rounded-xl bg-[#f2f5f3] text-[#141a17] text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="place-dish-input"
                className="text-xs font-bold text-[#141a17] flex items-center gap-1.5"
              >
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
                className="min-h-[44px] px-3.5 rounded-xl bg-[#f2f5f3] text-[#141a17] text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>
          </div>

          {/* 3. Street Address & District Zone */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-7 flex flex-col gap-1.5">
              <label htmlFor="place-address-input" className="text-xs font-bold text-[#141a17]">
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
                className="min-h-[44px] px-3.5 rounded-xl bg-[#f2f5f3] text-[#141a17] text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                required
              />
            </div>

            <div className="sm:col-span-5 flex flex-col gap-1.5">
              <label htmlFor="place-zone-select" className="text-xs font-bold text-[#141a17]">
                {t.districtZone}
              </label>
              <select
                id="place-zone-select"
                data-testid="place-zone-select"
                value={zone}
                onChange={(e) => setZone(e.target.value as Zone)}
                className="min-h-[44px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
              >
                {ALL_ZONES.map((z) => (
                  <option key={z.value} value={z.value}>
                    {formatZoneOptionLabel(z, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 4. Price Tier, Price Range & Hours / Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-5 flex flex-col gap-1.5">
              <span className="text-xs font-bold text-[#141a17]">{t.priceLevel}</span>
              <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t.priceLevel}>
                {([1, 2, 3] as PriceLevel[]).map((lvl) => {
                  const active = priceLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPriceLevel(lvl)}
                      aria-pressed={active}
                      className={`min-h-[44px] rounded-xl font-extrabold text-sm border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#007a4b] text-white border-[#007a4b]'
                          : 'bg-[#f2f5f3] text-[#3d4a41] border-[#dde5e0] hover:bg-[#eaf0ec]'
                      }`}
                    >
                      {'₫'.repeat(lvl)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="sm:col-span-7 flex flex-col gap-1.5">
              <label htmlFor="place-price-range-input" className="text-xs font-bold text-[#141a17]">
                {t.priceRangeLabel}
              </label>
              <input
                id="place-price-range-input"
                data-testid="place-price-range-input"
                type="text"
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                placeholder={t.priceRangePlaceholder}
                maxLength={80}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#f2f5f3] text-[#141a17] text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="place-hours-input"
                className="text-xs font-bold text-[#3d4a41] flex items-center gap-1"
              >
                <Clock className="w-3.5 h-3.5 text-[#855300]" aria-hidden="true" />
                <span>{t.openHoursLabel}</span>
              </label>
              <input
                id="place-hours-input"
                type="text"
                value={openHours}
                onChange={(e) => setOpenHours(e.target.value)}
                placeholder={t.openHoursPlaceholder}
                maxLength={140}
                className="min-h-[40px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="place-phone-input"
                className="text-xs font-bold text-[#3d4a41] flex items-center gap-1"
              >
                <Phone className="w-3.5 h-3.5 text-[#006d43]" aria-hidden="true" />
                <span>{t.phoneLabel}</span>
              </label>
              <input
                id="place-phone-input"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+84 ..."
                maxLength={60}
                className="min-h-[40px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="place-website-input"
                className="text-xs font-bold text-[#3d4a41] flex items-center gap-1"
              >
                <Globe className="w-3.5 h-3.5 text-[#006d43]" aria-hidden="true" />
                <span>{t.websiteLabel}</span>
              </label>
              <input
                id="place-website-input"
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="example.vn"
                maxLength={160}
                className="min-h-[40px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              />
            </div>
          </div>

          {/* 6. Authentic Google Maps Reviews Preview (NEVER AI-generated) */}
          <div
            data-testid="place-reviews-preview"
            className="p-3.5 rounded-2xl bg-[#f8faf9] border border-[#dde5e0] flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#141a17] flex items-center gap-1.5">
                <MessageSquareText className="w-3.5 h-3.5 text-[#006d43]" aria-hidden="true" />
                <span>
                  {t.gmapsReviewsBadge} ({recentReviews.length})
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#006d43]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.gmapsNoFakeReviewsNote}</span>
              </span>
            </div>

            {recentReviews.length > 0 ? (
              <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
                {recentReviews.slice(0, 4).map((rev, idx) => (
                  <div
                    key={`${rev.authorName}-${idx}`}
                    className="p-2.5 rounded-xl bg-white border border-[#eaf0ec] text-xs flex flex-col gap-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#141a17] truncate">
                        {rev.authorName}
                      </span>
                      <span className="font-bold text-[#006d43] shrink-0 tabular-nums">
                        {rev.rating.toFixed(1)} ★ · {rev.relativeTime}
                      </span>
                    </div>
                    <p className="text-[#3d4a41] line-clamp-2 text-[11px] leading-snug">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#525e55] leading-relaxed">
                {t.gmapsReviewsEmptyFreeNote}
              </p>
            )}
          </div>

          {/* Submit, Delete & Cancel Actions */}
          <div className="pt-4 border-t border-[#eaf0ec] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {editingPlace && !editingPlace.isPlaceholder && onDelete && (
                confirmDelete ? (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#ba1a1a]">
                      {t.confirmDeletePrompt}
                    </span>
                    <button
                      type="button"
                      data-testid="place-modal-confirm-delete-btn"
                      disabled={isDeleting || isSaving}
                      onClick={() => void handleConfirmDeletePlace()}
                      className="btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl bg-[#ba1a1a] hover:bg-[#93000a] disabled:opacity-60 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isDeleting ? t.deleting : t.confirmDeleteBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmDelete(false)}
                      className="btn-tactile min-h-[40px] px-3 py-2 rounded-xl bg-[#eaf0ec] hover:bg-[#dde5e0] text-[#141a17] font-bold text-xs cursor-pointer"
                    >
                      {t.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="place-modal-delete-btn"
                    disabled={isSaving || isFetchingMaps}
                    onClick={() => setConfirmDelete(true)}
                    className="btn-tactile min-h-[44px] px-4 py-2.5 rounded-xl bg-[#ffdad6]/75 hover:bg-[#ffdad6] text-[#93000a] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    <span>{t.deleteSpot}</span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile min-h-[44px] px-5 py-2.5 rounded-xl bg-[#eaf0ec] hover:bg-[#dde5e0] text-[#141a17] font-bold text-sm cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                data-testid="place-modal-submit-btn"
                disabled={isSaving || isFetchingMaps || isDeleting}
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
                      {editingPlace && editingPlace.isPlaceholder
                        ? t.saveSlot
                        : editingPlace
                        ? t.updateSpot
                        : t.saveSpot}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
