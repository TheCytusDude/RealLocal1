/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import {
  Place,
  Review,
  FilterState,
  ReviewerRole,
  ActiveModal,
  Zone,
  MealType,
  SimpleFoodMacros,
  Language,
  DailySyncSnapshot
} from './types';
import {
  INITIAL_PLACES,
  INITIAL_REVIEWS
} from './data/initialData';
import {
  VALID_ZONE_VALUES,
  filterPlaces,
  recalculatePlaceRating,
  latLngToSvgCoords,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  clampRating,
  formatRelativeTime,
  deriveSignatureDishOptions,
  isRetiredPlace,
  resolveSafePinNumber,
  countActiveFilters
} from './utils/directory';
import {
  getInitialLanguage,
  saveLanguagePreference,
  getTranslations
} from './utils/i18n';
import {
  needsAutoCoordinateImage,
  resolveCoordinateImage,
  buildCoordinateCacheKey
} from './utils/coordinateImage';
import scrapedOwnedPlacesJson from './data/scrapedOwnedPlaces.json';
import {
  buildLiveScrapedReviews,
  findScrapedMatchForPlace,
  isWebUserReview,
  mergeScrapedDataIntoPlace,
  prioritizeWebUserReviews,
  sanitizeImageList,
  sanitizeRecentReviews,
  ReviewLanguageFilter,
  ReviewSourceFilter,
  ScrapedGmapsPlace
} from './utils/scraplingGmaps';
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  collection,
  doc,
  query,
  orderBy,
  limit,
  onSnapshot,
  setDoc,
  deleteDoc,
  serverTimestamp,
  REVIEW_CONSTRAINTS,
  OperationType,
  handleFirestoreError,
  User
} from './firebase';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { FilterBar } from './components/FilterBar';
import { DirectoryGrid } from './components/DirectoryGrid';
import { TasteLedger } from './components/TasteLedger';
import { Footer } from './components/Footer';
import type { LegalTab } from './components/LegalModal';
import type { ReviewFormPayload } from './components/ReviewModal';
import { ToastContainer, ToastMessage } from './components/Toast';

// Lazy-load secondary modals & standalone views to keep initial PC/Tablet/Mobile JS fast
const TrailsModal = lazy(() =>
  import('./components/TrailsModal').then((m) => ({ default: m.TrailsModal }))
);
const LegalModal = lazy(() =>
  import('./components/LegalModal').then((m) => ({ default: m.LegalModal }))
);
const PlaceDetailModal = lazy(() =>
  import('./components/PlaceDetailModal').then((m) => ({ default: m.PlaceDetailModal }))
);
const ReviewModal = lazy(() =>
  import('./components/ReviewModal').then((m) => ({ default: m.ReviewModal }))
);
const ReviewsTabView = lazy(() =>
  import('./components/ReviewsTabView').then((m) => ({ default: m.ReviewsTabView }))
);
import {
  applyViewHit,
  computeLiveSyncCounts,
  LiveViewsState,
  resolvePlaceViews
} from './utils/views';
import { getGoogleAuthErrorMessage } from './utils/auth';
import { useBodyScrollLock } from './utils/useBodyScrollLock';

const DEFAULT_GMAPS_SPOT_IMAGE =
  'https://lh3.googleusercontent.com/grass-cs/AL4_8WgFwCVlsbL05cem4Co-wD874yAH5GyuicOmU_LAAhrDG01ghKi0uAC5Q5bYHcVqe3hxY1XpdufmPD1s8pnXJv_m-DbwfpxgyaR3AFIsj1GKxde03dr6ETau-yyaFLy73F2cDIpqJmjZWjpS=w800-h500-k-no';

const SCRAPED_OWNED_PLACES = scrapedOwnedPlacesJson as ScrapedGmapsPlace[];
const SCRAPED_OWNED_IDS = new Set<string>(
  SCRAPED_OWNED_PLACES.map((sp) => sp.id).filter((id): id is string => Boolean(id))
);
const LOCAL_PLACES_STORAGE_KEY = 'reallocal_hoankiem_local_places';
const RETIRED_PLACE_IDS = new Set<string>([
  'place-15',
  'place-3',
  'place-5',
  'place-10',
  'place-13',
  'place-14',
  'place-16',
  'place-17',
  'place-20',
  'place-27',
  'place-30',
  'place-31',
  'place-32',
  'place-35',
  'place-36',
  'place-37',
  'place-39',
  'place-42',
  'place-43',
  'place-44',
  'place-46',
  'place-48',
  'place-52',
  'place-54',
  'place-55',
  'place-56',
  'place-57',
  'place-59',
  'place-61',
  'place-64',
  'place-65',
  'place-66'
]);

function extractTimestampMs(val: unknown): number | undefined {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  if (typeof val === 'number' && Number.isFinite(val)) {
    return val;
  }
  return undefined;
}

function parseSimpleMacros(raw: unknown): SimpleFoodMacros | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const toNumOrNull = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) ? v : null;
  return {
    dishName: typeof obj.dishName === 'string' ? obj.dishName : undefined,
    calories: toNumOrNull(obj.calories),
    protein: toNumOrNull(obj.protein),
    carbs: toNumOrNull(obj.carbs),
    fat: toNumOrNull(obj.fat)
  };
}

export default function App() {
  const [firestorePlaces, setFirestorePlaces] = useState<Place[]>([]);
  const [firestoreUserEditedIds, setFirestoreUserEditedIds] = useState<Set<string>>(() => new Set());
  const [localPlaces, setLocalPlaces] = useState<Place[]>([]);
  const [firestoreReviews, setFirestoreReviews] = useState<Review[]>([]);
  const [autoCoordImages, setAutoCoordImages] = useState<Record<string, string>>({});

  const [placesLoading, setPlacesLoading] = useState<boolean>(true);
  const [reviewsLoading, setReviewsLoading] = useState<boolean>(true);
  const [fatalFirestoreError, setFatalFirestoreError] = useState<Error | null>(null);
  const [relativeTimeTick, setRelativeTimeTick] = useState<number>(0);

  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('place-1');
  const [detailModalPlaceId, setDetailModalPlaceId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewerRole>('all');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [legalModal, setLegalModal] = useState<LegalTab | null>(null);

  // Community CRUD Modal States
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [reviewModalPlaceId, setReviewModalPlaceId] = useState<string>('place-1');
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [reviewsTabState, setReviewsTabState] = useState<{
    active: boolean;
    reviewLang: ReviewLanguageFilter;
    source: ReviewSourceFilter;
    placeId: string;
    reviewId: string;
  }>({ active: false, reviewLang: 'all', source: 'all', placeId: '', reviewId: '' });
  const [dailySync, setDailySync] = useState<DailySyncSnapshot | null>(null);

  const [lang, setLang] = useState<Language>(() => getInitialLanguage());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = window.localStorage?.getItem('reallocal_hoankiem_theme');
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [liveViews, setLiveViews] = useState<LiveViewsState>({
    totalViews: 4820,
    activeViewers: 1,
    placeViews: {},
    updatedAt: ''
  });

  // Lazy-mount latches keep chunks code-split until first use, then mounted for AnimatePresence exits
  const [hasOpenedDetail, setHasOpenedDetail] = useState(false);
  const [hasOpenedReviewModal, setHasOpenedReviewModal] = useState(false);
  const [hasOpenedTrails, setHasOpenedTrails] = useState(false);
  const [hasOpenedLegal, setHasOpenedLegal] = useState(false);

  const appShellRef = useRef<HTMLDivElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const themeTimerRef = useRef<number | null>(null);

  const hasOpenOverlay = Boolean(
    detailModalPlaceId ||
      reviewModalOpen ||
      activeModal ||
      legalModal
  );

  useEffect(() => {
    if (detailModalPlaceId) setHasOpenedDetail(true);
  }, [detailModalPlaceId]);
  useEffect(() => {
    if (reviewModalOpen) setHasOpenedReviewModal(true);
  }, [reviewModalOpen]);
  useEffect(() => {
    if (activeModal) setHasOpenedTrails(true);
  }, [activeModal]);
  useEffect(() => {
    if (legalModal) setHasOpenedLegal(true);
  }, [legalModal]);

  // Lock background shell via native inert and restore trigger focus on modal close
  // (body scroll lock is owned by useBodyScrollLock)
  useEffect(() => {
    const shell = appShellRef.current;
    if (hasOpenOverlay) {
      if (!lastFocusedRef.current && document.activeElement instanceof HTMLElement) {
        lastFocusedRef.current = document.activeElement;
      }
      if (shell) shell.inert = true;
    } else {
      if (shell) shell.inert = false;
      const prev = lastFocusedRef.current;
      lastFocusedRef.current = null;
      if (prev && prev.isConnected) {
        window.requestAnimationFrame(() => prev.focus({ preventScroll: true }));
      }
    }
    return () => {
      if (shell) shell.inert = false;
    };
  }, [hasOpenOverlay]);

  useEffect(() => {
    return () => {
      if (themeTimerRef.current !== null) {
        window.clearTimeout(themeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const savedLocal = window.localStorage?.getItem(LOCAL_PLACES_STORAGE_KEY);
      if (savedLocal) {
        const parsed = JSON.parse(savedLocal);
        if (Array.isArray(parsed)) {
          setLocalPlaces(
            (parsed as Place[]).filter(
              (p) => p && typeof p.id === 'string' && !RETIRED_PLACE_IDS.has(p.id) && !isRetiredPlace(p)
            )
          );
        }
      }
    } catch {
      // Ignore storage access errors
    }

    const params = new URLSearchParams(window.location.search);
    if (params.get('reviewsTab') === '1') {
      const langParam = params.get('reviewLang');
      const reviewLang: ReviewLanguageFilter =
        langParam === 'vn' || langParam === 'en' ? langParam : 'all';
      const sourceParam = params.get('source');
      const source: ReviewSourceFilter =
        sourceParam === 'web-user' || sourceParam === 'google-maps' ? sourceParam : 'all';
      const uiLangParam = params.get('uiLang');
      if (uiLangParam === 'vn' || uiLangParam === 'en') {
        setLang(uiLangParam);
        saveLanguagePreference(uiLangParam);
      }
      setReviewsTabState({
        active: true,
        reviewLang,
        source,
        placeId: params.get('placeId') || '',
        reviewId: params.get('reviewId') || ''
      });
    }
  }, []);

  // Silent background Daily Real-Time Price & Macro sync (Firecrawl / Vercel Cron)
  const loadDailySync = useCallback(async (): Promise<DailySyncSnapshot | null> => {
    try {
      const resp = await fetch('/api/daily-sync');
      const contentType = resp.headers.get('content-type') || '';
      if (!resp.ok || !contentType.includes('application/json')) return null;
      const json = (await resp.json()) as DailySyncSnapshot & { ok?: boolean };
      if (json && json.date && json.overrides) {
        setDailySync(json);
        return json;
      }
      return null;
    } catch {
      // Offline or static preview fallback; keep bundled verified data cleanly
      return null;
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDailySync();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [loadDailySync]);

  useEffect(() => {
    document.documentElement.lang = lang === 'vn' ? 'vi' : 'en';
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSchemeChange = (e: MediaQueryListEvent) => {
      try {
        const saved = window.localStorage?.getItem('reallocal_hoankiem_theme');
        if (saved === 'light' || saved === 'dark') return;
      } catch {
        // ignore storage errors
      }
      setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', onSchemeChange);
    return () => mq.removeEventListener('change', onSchemeChange);
  }, []);

  const handleToggleTheme = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReduced && typeof document !== 'undefined') {
      document.documentElement.classList.add('theme-transitioning');
      if (themeTimerRef.current !== null) {
        window.clearTimeout(themeTimerRef.current);
      }
      themeTimerRef.current = window.setTimeout(() => {
        document.documentElement.classList.remove('theme-transitioning');
        themeTimerRef.current = null;
      }, 260);
    }

    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage?.setItem('reallocal_hoankiem_theme', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleChangeLang = (nextLang: Language) => {
    if (nextLang === lang) return;
    setLang(nextLang);
    saveLanguagePreference(nextLang);
  };

  const tToasts = getTranslations(lang).toasts;

  const [filters, setFilters] = useState<FilterState>({
    zone: 'all',
    status: 'all',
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
    badge: null,
    searchQuery: '',
    sortBy: 'default'
  });

  // Periodic tick to keep real-time relative review timestamps fresh
  useEffect(() => {
    const timer = setInterval(() => {
      setRelativeTimeTick((prev) => prev + 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Track Firebase Authentication state (verified Google accounts only; sign out anonymous/unverified sessions)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && !user.isAnonymous && user.emailVerified) {
        setCurrentUser(user);
      } else {
        if (user?.isAnonymous) {
          signOut(auth).catch(() => {});
        }
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time public subscription to places/{placeId}
  useEffect(() => {
    const placesQuery = query(collection(db, 'places'), limit(100));
    const unsubscribe = onSnapshot(
      placesQuery,
      (snapshot) => {
        const editedIds = new Set<string>();
        const loaded: Place[] = snapshot.docs
          .filter((docSnap) => {
            if (RETIRED_PLACE_IDS.has(docSnap.id)) return false;
            return Number(docSnap.data().pinNumber) !== 15;
          })
          .map((docSnap, idx) => {
          const data = docSnap.data();
          if (typeof data.uid === 'string' && data.uid.trim() && !data.isPlaceholder) {
            editedIds.add(docSnap.id);
          }
          const isPlaceholder = Boolean(data.isPlaceholder);
          const lat = Number(data.coordinates?.lat ?? 21.0338);
          const lng = Number(data.coordinates?.lng ?? 105.8512);
          const svgCoords =
            typeof data.svgCoordinates?.x === 'number' && typeof data.svgCoordinates?.y === 'number'
              ? { x: Number(data.svgCoordinates.x), y: Number(data.svgCoordinates.y) }
              : latLngToSvgCoords(lat, lng);
          const rawFilters = data.filters || {};
          const mealTypes: MealType[] = Array.isArray(rawFilters.mealTypes)
            ? rawFilters.mealTypes
            : isPlaceholder
            ? []
            : ['Breakfast', 'Lunch'];
          const cuisines: string[] = Array.isArray(rawFilters.cuisines)
            ? rawFilters.cuisines
            : isPlaceholder
            ? []
            : ['Vietnamese'];
          const dietary: string[] = Array.isArray(rawFilters.dietary) ? rawFilters.dietary : [];
          const dishes: string[] = Array.isArray(rawFilters.dishes) ? rawFilters.dishes : [];
          const badges: string[] = Array.isArray(rawFilters.badges) ? rawFilters.badges : [];
          const avgRating = Number(data.avgRating ?? (isPlaceholder ? 0 : 4.6));
          const reviewCount = Number(data.reviewCount ?? (isPlaceholder ? 0 : 1));
          const featuredDish = isPlaceholder
            ? String(data.featuredDish ?? '')
            : String(data.featuredDish || 'Hoàn Kiếm Specialty');
          const zoneVal = VALID_ZONE_VALUES.includes(data.zone as Zone)
            ? (data.zone as Zone)
            : 'Old Quarter';

          const fallbackPin = resolveSafePinNumber(undefined, idx);
          return {
            id: docSnap.id,
            pinNumber: resolveSafePinNumber(Number(data.pinNumber), idx) || fallbackPin,
            name: isPlaceholder ? String(data.name ?? '') : String(data.name || 'Hoàn Kiếm Spot'),
            featuredDish,
            vietnameseDish: featuredDish,
            address: isPlaceholder
              ? String(data.address ?? '')
              : String(data.address || 'Hoàn Kiếm District'),
            zone: zoneVal,
            avgRating,
            rating: avgRating,
            reviewCount,
            reviewsCount: reviewCount,
            meals: mealTypes,
            cuisines,
            dietary,
            dishes,
            badges,
            filters: {
              establishmentType: String(rawFilters.establishmentType || 'Restaurants'),
              mealTypes,
              cuisines,
              dietary,
              dishes,
              badges
            },
            coordinates: svgCoords,
            geoCoordinates: { lat, lng },
            topQuote: isPlaceholder
              ? String(data.topQuote ?? '')
              : String(
                  data.topQuote ||
                    `Verified ${featuredDish} at ${data.address || 'Hoàn Kiếm'}.`
                ),
            imageUrl: isPlaceholder
              ? String(data.imageUrl ?? '')
              : String(data.imageUrl || DEFAULT_GMAPS_SPOT_IMAGE),
            images: isPlaceholder ? undefined : sanitizeImageList(data.images, null),
            recentReviews: isPlaceholder ? undefined : sanitizeRecentReviews(data.recentReviews),
            imagePrompt: isPlaceholder ? '' : String(data.name || 'Hoàn Kiếm culinary spot'),
            priceLevel: (Number(data.priceLevel) >= 1 && Number(data.priceLevel) <= 3
              ? Number(data.priceLevel)
              : 1) as 1 | 2 | 3,
            isPlaceholder,
            simpleMacros: parseSimpleMacros(data.simpleMacros),
            openHours: typeof data.openHours === 'string' ? data.openHours : undefined,
            phone: typeof data.phone === 'string' ? data.phone : undefined,
            website: typeof data.website === 'string' ? data.website : undefined,
            googleCategory: typeof data.googleCategory === 'string' ? data.googleCategory : undefined,
            priceRange: typeof data.priceRange === 'string' ? data.priceRange : undefined,
            googleReviewsText: typeof data.googleReviewsText === 'string' ? data.googleReviewsText : undefined,
            googleMapsUrl: typeof data.googleMapsUrl === 'string' ? data.googleMapsUrl : undefined
          };
        });
        setFirestoreUserEditedIds(editedIds);
        setFirestorePlaces(loaded);
        setPlacesLoading(false);
      },
      (error) => {
        setPlacesLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'places');
        } catch (wrapped) {
          const errObj = wrapped instanceof Error ? wrapped : new Error(String(wrapped));
          const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
          if (msg.includes('permission') || msg.includes('insufficient')) {
            setFatalFirestoreError(errObj);
          }
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // Real-time public subscription to reviews/{reviewId} ordered newest-first
  useEffect(() => {
    const reviewsQuery = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        const loaded: Review[] = snapshot.docs
          .filter((docSnap) => !RETIRED_PLACE_IDS.has(String(docSnap.data().placeId || '')))
          .map((docSnap) => {
          const data = docSnap.data();
          const authorName = String(data.authorName || data.author || 'Verified Diner');
          const uid = String(data.uid || data.authorUid || '');
          const createdAtMs = extractTimestampMs(data.createdAt) ?? Date.now();
          return {
            id: docSnap.id,
            placeId: String(data.placeId || 'place-1'),
            placeName: String(data.placeName || 'Hoàn Kiếm Spot'),
            uid,
            authorName,
            author: authorName,
            isAnonymous: false,
            role: data.role === 'Local resident' ? 'Local resident' : 'Visitor',
            source: 'web-user',
            rating: Number(data.rating || 5),
            comment: String(data.comment || ''),
            time: formatRelativeTime(createdAtMs, 'Just now'),
            createdAtMs
          };
        });
        setFirestoreReviews(loaded);
        setReviewsLoading(false);
      },
      (error) => {
        setReviewsLoading(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'reviews');
        } catch (wrapped) {
          const errObj = wrapped instanceof Error ? wrapped : new Error(String(wrapped));
          const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
          if (msg.includes('permission') || msg.includes('insufficient')) {
            setFatalFirestoreError(errObj);
          }
        }
      }
    );
    return () => unsubscribe();
  }, []);

  // Combined places: seed INITIAL_PLACES, allow Firestore updates to overwrite by ID, merge live Scrapling data, and recalculate ratings
  const places = useMemo(() => {
    const baseMap = new Map<string, Place>();

    for (const p of INITIAL_PLACES) {
      if (RETIRED_PLACE_IDS.has(p.id) || (SCRAPED_OWNED_IDS.size > 0 && !SCRAPED_OWNED_IDS.has(p.id))) {
        continue;
      }
      baseMap.set(p.id, {
        ...p,
        embedMapUrl: p.isPlaceholder ? undefined : getPlaceEmbedMapUrl(p),
        googleMapsUrl: p.isPlaceholder ? undefined : buildGoogleMapsPlaceUrl(p)
      });
    }

    // Also seed any additional verified places from SCRAPED_OWNED_PLACES beyond INITIAL_PLACES
    for (const sp of SCRAPED_OWNED_PLACES) {
      if (!sp.id || baseMap.has(sp.id) || RETIRED_PLACE_IDS.has(sp.id) || sp.pinNumber === 15) {
        continue;
      }
      const lat = typeof sp.lat === 'number' && Number.isFinite(sp.lat) ? sp.lat : 21.0285;
      const lng = typeof sp.lng === 'number' && Number.isFinite(sp.lng) ? sp.lng : 105.8525;
      const ratingVal = typeof sp.rating === 'number' && sp.rating > 0 ? sp.rating : 4.3;
      const reviewVal = typeof sp.reviewCount === 'number' ? sp.reviewCount : 0;
      const placeName = sp.ownedName || sp.scrapedName || sp.id;
      const featuredDish = sp.featuredDish || placeName;
      const priceLv = (
        sp.priceLevel === 1 || sp.priceLevel === 2 || sp.priceLevel === 3 ? sp.priceLevel : 2
      ) as Place['priceLevel'];
      const zoneVal = (sp.zone || 'Old Quarter') as Place['zone'];
      const mealsVal = (
        Array.isArray(sp.mealTypes) && sp.mealTypes.length > 0 ? sp.mealTypes : ['Lunch', 'Dinner']
      ) as Place['meals'];
      const cuisinesVal =
        Array.isArray(sp.cuisines) && sp.cuisines.length > 0
          ? sp.cuisines
          : ['Vietnamese', 'Street Food'];
      const dietaryVal = Array.isArray(sp.dietary) ? sp.dietary : [];
      const badgesVal = Array.isArray(sp.badges) ? sp.badges : [];
      const dishesVal = Array.isArray(sp.dishes) ? sp.dishes : undefined;

      const seeded: Place = {
        id: sp.id,
        name: placeName,
        featuredDish,
        vietnameseDish: featuredDish,
        description: sp.description || undefined,
        descriptionVn: sp.descriptionVn || undefined,
        history: sp.history || undefined,
        historyVn: sp.historyVn || undefined,
        whyFamous: sp.whyFamous || undefined,
        whyFamousVn: sp.whyFamousVn || undefined,
        famousSince: sp.famousSince || undefined,
        famousSinceVn: sp.famousSinceVn || undefined,
        whatMakesItSpecial: sp.whatMakesItSpecial || undefined,
        whatMakesItSpecialVn: sp.whatMakesItSpecialVn || undefined,
        address: sp.address || 'Hoàn Kiếm, Hà Nội',
        zone: zoneVal,
        avgRating: ratingVal,
        rating: ratingVal,
        reviewCount: reviewVal,
        reviewsCount: reviewVal,
        meals: mealsVal,
        cuisines: cuisinesVal,
        dietary: dietaryVal,
        dishes: dishesVal,
        badges: badgesVal,
        coordinates: { x: 50, y: 50 },
        geoCoordinates: { lat, lng },
        topQuote: '',
        imageUrl: sp.imageUrl || DEFAULT_GMAPS_SPOT_IMAGE,
        images: Array.isArray(sp.images) ? sp.images : [],
        imagePrompt: `${placeName} ${featuredDish} Hanoi`,
        pinNumber: typeof sp.pinNumber === 'number' ? sp.pinNumber : baseMap.size + 1,
        priceLevel: priceLv,
        openHours: sp.openHours || undefined,
        priceRange: sp.priceRange || undefined,
        simpleMacros: sp.simpleMacros,
        phone: sp.phone || undefined,
        website: sp.website || undefined,
        googleCategory: sp.googleCategory || undefined,
        googleReviewsText: sp.googleReviewsText || undefined,
        googleMapsUrl: sp.googleMapsUrl || undefined,
        isPlaceholder: false
      };

      baseMap.set(sp.id, {
        ...seeded,
        embedMapUrl: getPlaceEmbedMapUrl(seeded),
        googleMapsUrl: seeded.googleMapsUrl || buildGoogleMapsPlaceUrl(seeded)
      });
    }

    for (const p of firestorePlaces) {
      if (RETIRED_PLACE_IDS.has(p.id) || p.pinNumber === 15) continue;
      const existingCanonical = baseMap.get(p.id);
      if (existingCanonical && !existingCanonical.isPlaceholder) {
        continue;
      }
      const merged: Place = existingCanonical
        ? {
            ...existingCanonical,
            ...p,
            googleReviewsText: p.googleReviewsText ?? existingCanonical.googleReviewsText,
            googleCategory: p.googleCategory ?? existingCanonical.googleCategory,
            openHours: p.openHours ?? existingCanonical.openHours,
            phone: p.phone ?? existingCanonical.phone,
            website: p.website ?? existingCanonical.website,
            priceRange: p.priceRange ?? existingCanonical.priceRange
          }
        : p;

      baseMap.set(p.id, {
        ...merged,
        embedMapUrl: merged.isPlaceholder ? undefined : getPlaceEmbedMapUrl(merged),
        googleMapsUrl: merged.isPlaceholder ? undefined : buildGoogleMapsPlaceUrl(merged)
      });
    }

    const localEditedIds = new Set<string>();
    for (const p of localPlaces) {
      if (RETIRED_PLACE_IDS.has(p.id) || p.pinNumber === 15) continue;
      const existingCanonical = baseMap.get(p.id);
      if (existingCanonical && !existingCanonical.isPlaceholder) {
        continue;
      }
      localEditedIds.add(p.id);
      baseMap.set(p.id, {
        ...p,
        embedMapUrl: p.isPlaceholder ? undefined : getPlaceEmbedMapUrl(p),
        googleMapsUrl: p.isPlaceholder ? undefined : buildGoogleMapsPlaceUrl(p)
      });
    }

    return Array.from(baseMap.values()).map((rawPlace, index) => {
      const resolvedPinNumber = resolveSafePinNumber(rawPlace.pinNumber, index);
      const scrapedMatch = findScrapedMatchForPlace(rawPlace, SCRAPED_OWNED_PLACES);
      if (rawPlace.isPlaceholder && !scrapedMatch?.forceReplaceFromLink) {
        return { ...rawPlace, pinNumber: resolvedPinNumber };
      }

      const isCanonicalSeed = INITIAL_PLACES.some(
        (initP) => initP.id === rawPlace.id && !initP.isPlaceholder
      );
      const isUserEdited =
        !isCanonicalSeed &&
        (localEditedIds.has(rawPlace.id) || firestoreUserEditedIds.has(rawPlace.id));
      const p = isUserEdited
        ? {
            ...rawPlace,
            recentReviews: scrapedMatch?.recentReviews
              ? rawPlace.recentReviews || (scrapedMatch.recentReviews as unknown as Place['recentReviews'])
              : rawPlace.recentReviews
          }
        : mergeScrapedDataIntoPlace(rawPlace, scrapedMatch);
      const embedMapUrl = getPlaceEmbedMapUrl(p);
      const googleMapsUrl = p.googleMapsUrl || buildGoogleMapsPlaceUrl(p);

      const coordKey = buildCoordinateCacheKey(
        p.geoCoordinates.lat,
        p.geoCoordinates.lng,
        'street-map'
      );
      const needsAuto = needsAutoCoordinateImage(p.imageUrl);
      const fallbackSafeUrl =
        needsAuto && p.imageUrl.includes('placeholder-spot')
          ? DEFAULT_GMAPS_SPOT_IMAGE
          : p.imageUrl;
      const resolvedImage = needsAuto
        ? autoCoordImages[coordKey] || fallbackSafeUrl || DEFAULT_GMAPS_SPOT_IMAGE
        : p.imageUrl;

      const dailyOv = dailySync?.overrides?.[p.id];
      const withDaily: Place = dailyOv
        ? {
            ...p,
            ...(dailyOv.priceRange ? { priceRange: dailyOv.priceRange } : {}),
            ...(dailyOv.priceLevel ? { priceLevel: dailyOv.priceLevel } : {}),
            ...(dailyOv.simpleMacros ? { simpleMacros: dailyOv.simpleMacros } : {}),
            ...(dailyOv.openHours ? { openHours: dailyOv.openHours } : {}),
            ...(typeof dailyOv.rating === 'number' && dailyOv.rating > 0
              ? { avgRating: dailyOv.rating, rating: dailyOv.rating }
              : {}),
            ...(typeof dailyOv.reviewCount === 'number' && dailyOv.reviewCount > 0
              ? { reviewCount: dailyOv.reviewCount, reviewsCount: dailyOv.reviewCount }
              : {})
          }
        : p;

      const placeUserRevs = firestoreReviews.filter((r) => r.placeId === withDaily.id);
      if (placeUserRevs.length === 0) {
        return {
          ...withDaily,
          description: withDaily.description || scrapedMatch?.description || undefined,
          descriptionVn: withDaily.descriptionVn || scrapedMatch?.descriptionVn || undefined,
          history: withDaily.history || scrapedMatch?.history || undefined,
          historyVn: withDaily.historyVn || scrapedMatch?.historyVn || undefined,
          whyFamous: withDaily.whyFamous || scrapedMatch?.whyFamous || undefined,
          whyFamousVn: withDaily.whyFamousVn || scrapedMatch?.whyFamousVn || undefined,
          famousSince: withDaily.famousSince || scrapedMatch?.famousSince || undefined,
          famousSinceVn: withDaily.famousSinceVn || scrapedMatch?.famousSinceVn || undefined,
          whatMakesItSpecial: withDaily.whatMakesItSpecial || scrapedMatch?.whatMakesItSpecial || undefined,
          whatMakesItSpecialVn: withDaily.whatMakesItSpecialVn || scrapedMatch?.whatMakesItSpecialVn || undefined,
          pinNumber: resolvedPinNumber,
          imageUrl: resolvedImage,
          embedMapUrl,
          googleMapsUrl
        };
      }
      const { rating, reviewsCount } = recalculatePlaceRating(
        placeUserRevs,
        withDaily.avgRating || withDaily.rating,
        withDaily.reviewCount || withDaily.reviewsCount
      );
      return {
        ...withDaily,
        description: withDaily.description || scrapedMatch?.description || undefined,
        descriptionVn: withDaily.descriptionVn || scrapedMatch?.descriptionVn || undefined,
        history: withDaily.history || scrapedMatch?.history || undefined,
        historyVn: withDaily.historyVn || scrapedMatch?.historyVn || undefined,
        whyFamous: withDaily.whyFamous || scrapedMatch?.whyFamous || undefined,
        whyFamousVn: withDaily.whyFamousVn || scrapedMatch?.whyFamousVn || undefined,
        famousSince: withDaily.famousSince || scrapedMatch?.famousSince || undefined,
        famousSinceVn: withDaily.famousSinceVn || scrapedMatch?.famousSinceVn || undefined,
        whatMakesItSpecial: withDaily.whatMakesItSpecial || scrapedMatch?.whatMakesItSpecial || undefined,
        whatMakesItSpecialVn: withDaily.whatMakesItSpecialVn || scrapedMatch?.whatMakesItSpecialVn || undefined,
        pinNumber: resolvedPinNumber,
        imageUrl: resolvedImage,
        embedMapUrl,
        googleMapsUrl,
        avgRating: rating,
        rating,
        reviewCount: reviewsCount,
        reviewsCount
      };
    });
  }, [firestorePlaces, firestoreUserEditedIds, localPlaces, firestoreReviews, autoCoordImages, dailySync]);

  // Real-time combined review ledger: strictly authentic reviews tied to active Google Maps places on the site
  const reviews = useMemo(() => {
    void relativeTimeTick;
    const activeUid =
      currentUser && !currentUser.isAnonymous ? currentUser.uid : null;
    const seenIds = new Set<string>();
    const combined: Review[] = [];
    const activePlaceById = new Map<string, Place>();

    for (const p of places) {
      if (!p.isPlaceholder && !isRetiredPlace(p) && p.name.trim().length > 0) {
        activePlaceById.set(p.id, p);
      }
    }

    const sortedFirestore = firestoreReviews.toSorted(
      (a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0)
    );
    const liveScraped = buildLiveScrapedReviews(places);

    for (const r of [...sortedFirestore, ...liveScraped, ...INITIAL_REVIEWS]) {
      if (RETIRED_PLACE_IDS.has(r.placeId)) continue;
      const activePlace = activePlaceById.get(r.placeId);
      if (!activePlace) continue;
      const cleanComment = (r.comment || '').trim();
      if (!cleanComment || /https?:\/\/|youtu\.be|youtube\.com/i.test(cleanComment)) continue;
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        combined.push({
          ...r,
          source: r.source ?? (isWebUserReview(r) ? 'web-user' : 'google-maps'),
          placeName: activePlace.name,
          comment: cleanComment,
          time: r.createdAtMs ? formatRelativeTime(r.createdAtMs, r.time) : r.time,
          isCurrentUser: Boolean(activeUid && r.uid && r.uid === activeUid)
        });
      }
    }
    return prioritizeWebUserReviews(combined);
  }, [firestoreReviews, places, currentUser, relativeTimeTick]);

  // Website-user community reviews (kept separate from individual shop/dish reviews in Details)
  const webUserReviews = useMemo(
    () => reviews.filter((r) => isWebUserReview(r)),
    [reviews]
  );

  // Automatically populate coordinate-based images in parallel for any filled places missing a custom photo
  useEffect(() => {
    const candidates = [...INITIAL_PLACES, ...firestorePlaces, ...localPlaces].filter(
      (p) => !p.isPlaceholder && needsAutoCoordinateImage(p.imageUrl)
    );
    if (candidates.length === 0) return;

    const uniqueTargets = new Map<string, Place>();
    for (const p of candidates) {
      const key = buildCoordinateCacheKey(
        p.geoCoordinates.lat,
        p.geoCoordinates.lng,
        'street-map'
      );
      if (!autoCoordImages[key] && !uniqueTargets.has(key)) {
        uniqueTargets.set(key, p);
      }
    }
    if (uniqueTargets.size === 0) return;

    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        Array.from(uniqueTargets.entries()).map(async ([key, p]) => {
          const resolved = await resolveCoordinateImage({
            lat: p.geoCoordinates.lat,
            lng: p.geoCoordinates.lng,
            zone: p.zone,
            mode: 'street-map'
          });
          return [key, resolved] as const;
        })
      );
      if (cancelled) return;
      const updates: Record<string, string> = {};
      for (const [key, resolved] of entries) {
        if (resolved) updates[key] = resolved;
      }
      if (Object.keys(updates).length > 0) {
        setAutoCoordImages((prev) => ({ ...prev, ...updates }));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [firestorePlaces, localPlaces]);

  const dynamicDishOptions = useMemo(
    () => deriveSignatureDishOptions(places),
    [places]
  );

  // Filtered & sorted places
  const filteredPlaces = useMemo(() => {
    return filterPlaces(places, filters);
  }, [places, filters]);

  const filledStallCount = useMemo(
    () => places.filter((p) => !p.isPlaceholder).length,
    [places]
  );

  const liveSummary = useMemo(
    () => computeLiveSyncCounts(places, reviews, liveViews),
    [places, reviews, liveViews]
  );

  const recordPlaceView = (place: Place) => {
    if (place.isPlaceholder) return;
    const currentBase = resolvePlaceViews(place, liveViews.placeViews);
    setLiveViews((prev) => applyViewHit(prev, place.id, currentBase));
  };

  // Toast Helper
  const showToast = (
    text: string,
    type: 'success' | 'info' = 'success',
    options?: {
      durationMs?: number;
      actionLabel?: string;
      onAction?: () => void;
    }
  ) => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    const durationMs = options?.durationMs ?? (options?.onAction ? 4500 : 3500);
    setToasts((prev) => [
      ...prev.slice(-3),
      {
        id,
        text,
        type,
        durationMs,
        actionLabel: options?.actionLabel,
        onAction: options?.onAction
      }
    ]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, durationMs);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Google Sign-In
  const handleGoogleSignIn = async (): Promise<boolean> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const displayIdentity =
        result.user.email ||
        result.user.displayName ||
        (lang === 'vn' ? 'thực khách đã xác thực' : 'verified diner');
      showToast(
        lang === 'vn'
          ? `Đã đăng nhập Google với tài khoản ${displayIdentity}.`
          : `Signed in with Google as ${displayIdentity}.`
      );
      return true;
    } catch (err) {
      showToast(getGoogleAuthErrorMessage(err, lang), 'info');
      return false;
    }
  };

  // Sign Out
  const handleLogout = async () => {
    try {
      await signOut(auth);
      showToast(tToasts.signedOut, 'info');
    } catch {
      showToast(tToasts.signOutErr, 'info');
    }
  };

  // Require signed-in, email-verified Google user before Firestore writes
  const getVerifiedGoogleUser = (): User | null => {
    const user = auth.currentUser;
    if (
      !user ||
      user.isAnonymous ||
      !user.emailVerified ||
      !user.providerData?.some((p) => p.providerId === 'google.com')
    ) {
      return null;
    }
    return user;
  };

  // Save Review (Real-Time Firestore Create or Update)
  const handleSaveReview = async (payload: ReviewFormPayload, editingReviewId?: string) => {
    const user = getVerifiedGoogleUser();
    if (!user) {
      showToast(tToasts.signInRequiredReview, 'info');
      throw new Error(tToasts.signInRequiredReview);
    }

    const reviewId = editingReviewId || `rev-${Date.now()}`;
    const sanitizedPlaceId = payload.placeId.slice(0, REVIEW_CONSTRAINTS.PLACE_ID_MAX_LEN);
    const sanitizedPlaceName = payload.placeName.slice(0, REVIEW_CONSTRAINTS.PLACE_NAME_MAX_LEN);
    const sanitizedAuthor = payload.authorName.slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN);
    const sanitizedComment = payload.comment.slice(0, REVIEW_CONSTRAINTS.COMMENT_MAX_LEN);

    try {
      await setDoc(doc(db, 'reviews', reviewId), {
        placeId: sanitizedPlaceId,
        placeName: sanitizedPlaceName,
        uid: user.uid,
        authorName: sanitizedAuthor,
        isAnonymous: false,
        role: payload.role,
        rating: payload.rating,
        comment: sanitizedComment,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `reviews/${reviewId}`);
    }

    showToast(
      editingReviewId
        ? lang === 'vn'
          ? `Đã cập nhật đánh giá cho ${sanitizedPlaceName}!`
          : `Updated your review for ${sanitizedPlaceName}!`
        : lang === 'vn'
        ? `Đánh giá cho ${sanitizedPlaceName} đã được đăng trực tiếp!`
        : `Review for ${sanitizedPlaceName} published in real time!`
    );
  };

  // Delete Review
  const handleDeleteReview = async (reviewId: string) => {
    const user = getVerifiedGoogleUser();
    if (!user) {
      showToast(tToasts.signInRequiredDelete, 'info');
      return;
    }

    try {
      await deleteDoc(doc(db, 'reviews', reviewId));
      showToast(tToasts.reviewDeleted);
    } catch (error) {
      showToast(tToasts.reviewDeleteErr, 'info');
      handleFirestoreError(error, OperationType.DELETE, `reviews/${reviewId}`);
    }
  };

  // Select Place handler
  const handleSelectPlace = (placeId: string) => {
    setSelectedPlaceId(placeId);
  };

  // Open Write Review Modal
  const handleOpenWriteReviewModal = (placeId?: string) => {
    const firstActivePlace = places.find((p) => !p.isPlaceholder);
    const targetId = placeId || selectedPlaceId || firstActivePlace?.id || 'place-1';
    setSelectedPlaceId(targetId);
    setReviewModalPlaceId(targetId);
    setEditingReview(null);
    setReviewModalOpen(true);
  };

  // Filter handlers
  const handleFilterChange = (newFilters: FilterState) => {
    setFilters(newFilters);
  };

  const handleResetFilters = () => {
    const hadActiveFilters = countActiveFilters(filters) > 0;
    const previousSnapshot: FilterState = { ...filters };
    setFilters({
      zone: 'all',
      status: 'all',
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
      badge: null,
      searchQuery: '',
      sortBy: 'default'
    });
    if (hadActiveFilters) {
      showToast(tToasts.filtersReset, 'info', {
        durationMs: 4500,
        actionLabel: tToasts.undo,
        onAction: () => {
          setFilters(previousSnapshot);
          showToast(tToasts.filtersRestored, 'success');
        }
      });
    } else {
      showToast(tToasts.filtersReset);
    }
  };

  const handleSearchChange = (searchQuery: string) => {
    setFilters((prev) => ({ ...prev, searchQuery }));
  };

  const handleClearSearch = () => {
    setFilters((prev) => ({ ...prev, searchQuery: '' }));
  };

  const isAuthenticated = Boolean(
    currentUser &&
      !currentUser.isAnonymous &&
      currentUser.emailVerified &&
      currentUser.providerData?.some((p) => p.providerId === 'google.com')
  );
  const defaultAuthorName =
    isAuthenticated
      ? currentUser?.displayName ||
        (currentUser?.email ? currentUser.email.split('@')[0] : 'Verified Diner')
      : '';

  const detailModalPlace = detailModalPlaceId
    ? places.find((p) => p.id === detailModalPlaceId) || null
    : null;
  const hasOpenModal = Boolean(
    detailModalPlace ||
      reviewModalOpen ||
      activeModal ||
      legalModal
  );
  useBodyScrollLock(hasOpenModal);

  if (fatalFirestoreError) {
    throw fatalFirestoreError;
  }

  if (reviewsTabState.active) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<div className="min-h-dvh bg-[var(--bg-canvas)]" />}>
          <div ref={appShellRef} className="min-h-dvh flex flex-col">
            <ReviewsTabView
              lang={lang}
              onChangeLang={handleChangeLang}
              theme={theme}
              onToggleTheme={handleToggleTheme}
              places={places}
              reviews={reviews}
              initialLanguageFilter={reviewsTabState.reviewLang}
              initialSourceFilter={reviewsTabState.source}
              initialPlaceId={reviewsTabState.placeId}
              focusedReviewId={reviewsTabState.reviewId}
              onOpenWriteReview={(placeId) => handleOpenWriteReviewModal(placeId)}
            />
          </div>
          <ToastContainer toasts={toasts} onDismiss={handleDismissToast} lang={lang} />
          {hasOpenedReviewModal && (
            <ReviewModal
              lang={lang}
              isOpen={reviewModalOpen}
              places={places}
              preselectedPlaceId={reviewModalPlaceId}
              editingReview={editingReview}
              defaultAuthorName={defaultAuthorName}
              isAuthenticated={isAuthenticated}
              onGoogleSignIn={handleGoogleSignIn}
              onDelete={handleDeleteReview}
              onClose={() => {
                setReviewModalOpen(false);
                setEditingReview(null);
              }}
              onSave={handleSaveReview}
            />
          )}
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div ref={appShellRef} className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-body)]">
        <a href="#main-content" className="skip-link">
          {lang === 'vn' ? 'Bỏ qua đến nội dung chính' : 'Skip to main content'}
        </a>

        {/* Top Stepped Progressive Blur behind fixed header (`progressive-blur`) */}
        <div aria-hidden="true" className="top-progressive-blur">
          <div />
          <div />
          <div />
          <div />
        </div>

        {/* Main Global Header */}
        <Header
          lang={lang}
          isBusy={placesLoading || reviewsLoading}
          onChangeLang={handleChangeLang}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isAuthenticated={isAuthenticated}
          userEmail={currentUser?.email}
          onGoogleSignIn={handleGoogleSignIn}
          onLogout={handleLogout}
        />

        <main id="main-content" tabIndex={-1} className="w-full flex-1 flex flex-col outline-none">
          {/* Full-Bleed Place Hero / Search / 5-Stream Live Sync */}
          <HeroSection
            lang={lang}
            searchQuery={filters.searchQuery}
            onSearchChange={handleSearchChange}
            onClearSearch={handleClearSearch}
            liveSummary={liveSummary}
            places={places}
            onSelectSpot={(spotId) => {
              handleSelectPlace(spotId);
              setDetailModalPlaceId(spotId);
              const found = places.find((p) => p.id === spotId);
              if (found) recordPlaceView(found);
            }}
          />

          <div className="editorial-container-lines">
            {/* Unified Zone & Food Filter Bar */}
            <FilterBar
              lang={lang}
              filters={filters}
              places={places}
              dishOptions={dynamicDishOptions}
              totalCount={places.length}
              filledCount={filledStallCount}
              openSlotCount={places.length - filledStallCount}
              matchingCount={filteredPlaces.length}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
            />

            {/* Map & List / A–Z Places with Live Prices, Views & Food Macros */}
            <DirectoryGrid
              lang={lang}
              places={filteredPlaces}
              placeViewsMap={liveViews.placeViews}
              isLoading={placesLoading && places.length === 0}
              selectedPlaceId={selectedPlaceId}
              onSelectPlace={handleSelectPlace}
              onOpenPlaceDetail={(place) => {
                setSelectedPlaceId(place.id);
                setDetailModalPlaceId(place.id);
                recordPlaceView(place);
              }}
              onWriteReview={(placeId) => handleOpenWriteReviewModal(placeId)}
              onResetFilters={handleResetFilters}
            />

            {/* Real-Time Community Reviews & Live Views */}
            <section className="section-corner-marks w-full pt-12 md:pt-16 pb-10 md:pb-14 border-t border-[var(--border-subtle)]" id="reviews-section">
              <span aria-hidden="true" className="section-corner-mark tl" />
              <span aria-hidden="true" className="section-corner-mark tr" />
              <div className="max-w-4xl mx-auto px-4 md:px-6">
                <TasteLedger
                  lang={lang}
                  reviews={webUserReviews}
                  totalAllReviewsCount={reviews.length}
                  isLoading={reviewsLoading && webUserReviews.length === 0}
                  currentUserUid={isAuthenticated ? currentUser?.uid : null}
                  activeFilter={reviewFilter}
                  onChangeFilter={(filter) => setReviewFilter(filter)}
                  onOpenWriteReview={() => handleOpenWriteReviewModal()}
                  onEditReview={(rev) => {
                    setEditingReview(rev);
                    setReviewModalPlaceId(rev.placeId);
                    setReviewModalOpen(true);
                  }}
                  onDeleteReview={handleDeleteReview}
                />
              </div>
            </section>
          </div>
        </main>

        {/* Global Forest Footer (Evergrid Footer 01) */}
        <Footer
          lang={lang}
          onOpenWriteReview={() => handleOpenWriteReviewModal()}
          onOpenModal={(modal) => setActiveModal(modal)}
          onOpenLegalModal={(tab) => setLegalModal(tab)}
          onSelectZone={(zone) =>
            handleFilterChange({
              ...filters,
              zone
            })
          }
        />
      </div>

      {/* Dynamic Toast Container (kept outside inert shell so toasts remain actionable) */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} lang={lang} />

      {/* Lazy-Loaded Modals (code-split until first open, then latched for symmetric exit motion) */}
      <Suspense fallback={null}>
        {hasOpenedTrails && (
          <TrailsModal
            lang={lang}
            modal={activeModal}
            onClose={() => setActiveModal(null)}
            onSelectSpot={(spotId) => {
              handleSelectPlace(spotId);
              setDetailModalPlaceId(spotId);
              const found = places.find((p) => p.id === spotId);
              if (found) recordPlaceView(found);
            }}
          />
        )}

        {hasOpenedLegal && (
          <LegalModal
            lang={lang}
            activeTab={legalModal}
            onChangeTab={(tab) => setLegalModal(tab)}
            onClose={() => setLegalModal(null)}
          />
        )}

        {hasOpenedDetail && (
          <PlaceDetailModal
            lang={lang}
            place={detailModalPlace}
            reviews={reviews}
            viewsCount={
              detailModalPlace
                ? resolvePlaceViews(detailModalPlace, liveViews.placeViews)
                : undefined
            }
            onClose={() => setDetailModalPlaceId(null)}
            onWriteReview={(placeId) => handleOpenWriteReviewModal(placeId)}
          />
        )}

        {hasOpenedReviewModal && (
          <ReviewModal
            lang={lang}
            isOpen={reviewModalOpen}
            places={places}
            preselectedPlaceId={reviewModalPlaceId}
            editingReview={editingReview}
            defaultAuthorName={defaultAuthorName}
            isAuthenticated={isAuthenticated}
            onGoogleSignIn={handleGoogleSignIn}
            onDelete={handleDeleteReview}
            onClose={() => {
              setReviewModalOpen(false);
              setEditingReview(null);
            }}
            onSave={handleSaveReview}
          />
        )}
      </Suspense>
    </MotionConfig>
  );
}
