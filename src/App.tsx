/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import {
  Place,
  Review,
  FilterState,
  ReviewerRole,
  ActiveModal,
  Zone,
  MealType,
  SimpleFoodMacros,
  Language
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
  formatRelativeTime
} from './utils/directory';
import {
  getInitialLanguage,
  saveLanguagePreference,
  getTranslations
} from './utils/i18n';
import { useScrollReveal } from './utils/motion';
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
import { TasteNoteForm } from './components/TasteNoteForm';
import { Footer } from './components/Footer';
import { TrailsModal } from './components/TrailsModal';
import { PlaceModal, PlaceFormPayload } from './components/PlaceModal';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { ReviewModal, ReviewFormPayload } from './components/ReviewModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import defaultSpotImg from './assets/images/regenerated_image_1793059706528.jpg';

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
  const [localPlaces, setLocalPlaces] = useState<Place[]>([]);
  const [firestoreReviews, setFirestoreReviews] = useState<Review[]>([]);

  const [placesLoading, setPlacesLoading] = useState<boolean>(true);
  const [reviewsLoading, setReviewsLoading] = useState<boolean>(true);
  const [relativeTimeTick, setRelativeTimeTick] = useState<number>(0);

  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('place-1');
  const [detailModalPlaceId, setDetailModalPlaceId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewerRole>('all');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);

  // Community CRUD Modal States
  const [placeModalOpen, setPlaceModalOpen] = useState<boolean>(false);
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [reviewModalPlaceId, setReviewModalPlaceId] = useState<string>('place-1');
  const [editingReview, setEditingReview] = useState<Review | null>(null);

  const [lang, setLang] = useState<Language>(() => getInitialLanguage());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const reviewsReveal = useScrollReveal(0.06);

  useEffect(() => {
    document.documentElement.lang = lang === 'vn' ? 'vi' : 'en';
  }, [lang]);

  const handleChangeLang = (nextLang: Language) => {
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

  // Track Firebase Authentication state (Google accounts only; sign out any legacy anonymous sessions)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user && !user.isAnonymous) {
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
        const loaded: Place[] = snapshot.docs.map((docSnap, idx) => {
          const data = docSnap.data();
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

          return {
            id: docSnap.id,
            pinNumber: Number(data.pinNumber || idx + 1),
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
              : String(data.imageUrl || defaultSpotImg),
            imagePrompt: isPlaceholder ? '' : String(data.name || 'Hoàn Kiếm culinary spot'),
            priceLevel: (Number(data.priceLevel) >= 1 && Number(data.priceLevel) <= 3
              ? Number(data.priceLevel)
              : 1) as 1 | 2 | 3,
            isPlaceholder,
            simpleMacros: parseSimpleMacros(data.simpleMacros)
          };
        });
        setFirestorePlaces(loaded);
        setPlacesLoading(false);
      },
      (error) => {
        console.warn('Firestore places listener error:', error);
        setPlacesLoading(false);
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
        const loaded: Review[] = snapshot.docs.map((docSnap) => {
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
        console.warn('Firestore reviews listener error:', error);
        setReviewsLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Real-time combined review ledger: live Firestore reviews (newest-first) + initial archival reviews
  const reviews = useMemo(() => {
    void relativeTimeTick;
    const activeUid =
      currentUser && !currentUser.isAnonymous ? currentUser.uid : null;
    const seenIds = new Set<string>();
    const combined: Review[] = [];

    const sortedFirestore = [...firestoreReviews].sort(
      (a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0)
    );

    for (const r of [...sortedFirestore, ...INITIAL_REVIEWS]) {
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        combined.push({
          ...r,
          time: r.createdAtMs ? formatRelativeTime(r.createdAtMs, r.time) : r.time,
          isCurrentUser: Boolean(activeUid && r.uid && r.uid === activeUid)
        });
      }
    }
    return combined;
  }, [firestoreReviews, currentUser, relativeTimeTick]);

  // Combined places: seed INITIAL_PLACES, allow Firestore updates to overwrite by ID, and recalculate ratings
  const places = useMemo(() => {
    const baseMap = new Map<string, Place>();

    for (const p of INITIAL_PLACES) {
      baseMap.set(p.id, {
        ...p,
        embedMapUrl: p.isPlaceholder ? undefined : getPlaceEmbedMapUrl(p),
        googleMapsUrl: p.isPlaceholder ? undefined : buildGoogleMapsPlaceUrl(p)
      });
    }

    for (const p of firestorePlaces) {
      const existingCanonical = baseMap.get(p.id);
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

    for (const p of localPlaces) {
      baseMap.set(p.id, {
        ...p,
        embedMapUrl: p.isPlaceholder ? undefined : getPlaceEmbedMapUrl(p),
        googleMapsUrl: p.isPlaceholder ? undefined : buildGoogleMapsPlaceUrl(p)
      });
    }

    return Array.from(baseMap.values()).map((p, index) => {
      if (p.isPlaceholder) {
        return { ...p, pinNumber: index + 1 };
      }
      const placeUserRevs = firestoreReviews.filter((r) => r.placeId === p.id);
      if (placeUserRevs.length === 0) {
        return { ...p, pinNumber: index + 1 };
      }
      const { rating, reviewsCount } = recalculatePlaceRating(
        placeUserRevs,
        p.avgRating || p.rating,
        p.reviewCount || p.reviewsCount
      );
      return {
        ...p,
        pinNumber: index + 1,
        avgRating: rating,
        rating,
        reviewCount: reviewsCount,
        reviewsCount
      };
    });
  }, [firestorePlaces, localPlaces, firestoreReviews]);

  // Filtered & sorted places
  const filteredPlaces = useMemo(() => {
    return filterPlaces(places, filters);
  }, [places, filters]);

  const filledStallCount = useMemo(
    () => places.filter((p) => !p.isPlaceholder).length,
    [places]
  );
  const openSlotCount = useMemo(
    () => places.filter((p) => Boolean(p.isPlaceholder)).length,
    [places]
  );

  // Toast Helper
  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Google Sign-In
  const handleGoogleSignIn = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const displayIdentity =
        result.user.email || result.user.displayName || 'verified diner';
      showToast(
        lang === 'vn'
          ? `Đã đăng nhập Google với tài khoản ${displayIdentity}.`
          : `Signed in with Google as ${displayIdentity}.`
      );
    } catch {
      showToast(tToasts.popupClosed, 'info');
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

  // Require signed-in Google user before Firestore writes
  const getVerifiedGoogleUser = (): User | null => {
    const user = auth.currentUser;
    if (!user || user.isAnonymous) {
      return null;
    }
    return user;
  };

  // Save Place (Add, Edit, or Fill Blank Slot via PlaceModal)
  const handleSavePlace = async (payload: PlaceFormPayload, editingId?: string) => {
    const user = getVerifiedGoogleUser();
    if (!user) {
      showToast(tToasts.signInRequiredPlace, 'info');
      throw new Error(tToasts.signInRequiredPlace);
    }

    const placeId = editingId || `place-${Date.now()}`;
    const svgCoords = latLngToSvgCoords(payload.lat, payload.lng);
    const existing = places.find((p) => p.id === placeId);
    const avgRating = clampRating(payload.rating ?? (existing ? existing.avgRating : 4.5));
    const reviewCount = existing && !existing.isPlaceholder ? existing.reviewCount : 1;

    const newPlaceObj: Place = {
      id: placeId,
      pinNumber: existing ? existing.pinNumber : places.length + 1,
      name: payload.name,
      featuredDish: payload.featuredDish,
      vietnameseDish: payload.featuredDish,
      address: payload.address,
      zone: payload.zone,
      avgRating,
      rating: avgRating,
      reviewCount,
      reviewsCount: reviewCount,
      googleReviewsText:
        existing && !existing.isPlaceholder
          ? existing.googleReviewsText || `${reviewCount} bài viết`
          : `${reviewCount} review`,
      googleCategory: existing?.googleCategory || payload.cuisines[0] || 'Nhà hàng Việt Nam',
      openHours: existing?.openHours || '07:00 – 21:30',
      phone: existing?.phone,
      website: existing?.website,
      meals: payload.mealTypes,
      cuisines: payload.cuisines,
      dietary: payload.dietary,
      dishes: payload.dishes,
      badges: payload.badges,
      filters: {
        establishmentType: 'Restaurants',
        mealTypes: payload.mealTypes,
        cuisines: payload.cuisines,
        dietary: payload.dietary,
        dishes: payload.dishes,
        badges: payload.badges
      },
      coordinates: svgCoords,
      geoCoordinates: { lat: payload.lat, lng: payload.lng },
      topQuote: payload.topQuote,
      imageUrl: payload.imageUrl,
      imagePrompt: `${payload.name} - ${payload.featuredDish}`,
      priceLevel: payload.priceLevel,
      isPlaceholder: false,
      simpleMacros: payload.simpleMacros
    };

    try {
      await setDoc(doc(db, 'places', placeId), {
        name: payload.name,
        featuredDish: payload.featuredDish,
        address: payload.address,
        zone: payload.zone,
        coordinates: { lat: payload.lat, lng: payload.lng },
        svgCoordinates: svgCoords,
        filters: newPlaceObj.filters,
        avgRating,
        reviewCount,
        imageUrl: payload.imageUrl,
        topQuote: payload.topQuote,
        priceLevel: payload.priceLevel,
        pinNumber: newPlaceObj.pinNumber,
        isPlaceholder: false,
        ...(payload.simpleMacros ? { simpleMacros: payload.simpleMacros } : {}),
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `places/${placeId}`);
    }

    setLocalPlaces((prev) => prev.filter((p) => p.id !== placeId));
    setSelectedPlaceId(placeId);

    showToast(
      editingId
        ? lang === 'vn'
          ? `Đã lưu "${payload.name}" vào danh bạ Hoàn Kiếm!`
          : `Saved "${payload.name}" in Hoàn Kiếm directory!`
        : lang === 'vn'
        ? `Đã thêm "${payload.name}" vào danh bạ Hoàn Kiếm!`
        : `Added "${payload.name}" to Hoàn Kiếm directory!`
    );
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

  // Inline TasteNoteForm submission handler
  const handleInlineSubmitReview = async (
    newRevData: Omit<Review, 'id' | 'time' | 'isCurrentUser' | 'authorName'>
  ) => {
    await handleSaveReview({
      placeId: newRevData.placeId,
      placeName: newRevData.placeName,
      authorName: newRevData.author,
      role: newRevData.role,
      rating: newRevData.rating,
      comment: newRevData.comment
    });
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
    setFilters({
      zone: 'all',
      status: 'all',
      meal: null,
      cuisine: null,
      dietary: null,
      minRating: 0,
      dish: null,
      badge: null,
      searchQuery: '',
      sortBy: 'default'
    });
    showToast(tToasts.filtersReset);
  };

  const handleSearchChange = (searchQuery: string) => {
    setFilters((prev) => ({ ...prev, searchQuery }));
  };

  const handleClearSearch = () => {
    setFilters((prev) => ({ ...prev, searchQuery: '' }));
  };

  const isAuthenticated = Boolean(currentUser && !currentUser.isAnonymous);
  const defaultAuthorName =
    isAuthenticated
      ? currentUser?.displayName ||
        (currentUser?.email ? currentUser.email.split('@')[0] : 'Verified Diner')
      : '';

  return (
    <div className="min-h-dvh flex flex-col bg-[#fff8f5] text-[#1e1b19]">
      {/* Dynamic Toast Container */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />

      {/* Main Global Header */}
      <Header
        lang={lang}
        isBusy={placesLoading || reviewsLoading}
        onChangeLang={handleChangeLang}
        isAuthenticated={isAuthenticated}
        userEmail={currentUser?.email}
        onGoogleSignIn={handleGoogleSignIn}
        onLogout={handleLogout}
        onOpenModal={(modal) => setActiveModal(modal)}
        onOpenAddPlace={() => {
          setEditingPlace(null);
          setPlaceModalOpen(true);
        }}
      />

      <main className="w-full pt-16 flex-1 flex flex-col">
        {/* Hero Section */}
        <HeroSection
          lang={lang}
          searchQuery={filters.searchQuery}
          onSearchChange={handleSearchChange}
          onClearSearch={handleClearSearch}
          stallCount={filledStallCount}
          openSlotCount={openSlotCount}
        />

        {/* Filter Bar */}
        <FilterBar
          lang={lang}
          filters={filters}
          totalCount={places.length}
          filledCount={filledStallCount}
          openSlotCount={openSlotCount}
          matchingCount={filteredPlaces.length}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
        />

        {/* Swipeable Places & 20 Open Slots */}
        <DirectoryGrid
          lang={lang}
          places={filteredPlaces}
          isLoading={placesLoading && places.length === 0}
          selectedPlaceId={selectedPlaceId}
          onSelectPlace={handleSelectPlace}
          onOpenPlaceDetail={(place) => {
            setSelectedPlaceId(place.id);
            setDetailModalPlaceId(place.id);
          }}
          onWriteReview={(placeId) => handleOpenWriteReviewModal(placeId)}
          onOpenAddPlace={() => {
            setEditingPlace(null);
            setPlaceModalOpen(true);
          }}
          onEditPlace={(place) => {
            setEditingPlace(place);
            setPlaceModalOpen(true);
          }}
          onResetFilters={handleResetFilters}
        />

        {/* Real-Time Community Reviews */}
        <section className="w-full py-12 md:py-16" id="reviews-section">
          <div
            ref={reviewsReveal.ref}
            data-visible={reviewsReveal.isVisible ? 'true' : 'false'}
            className="max-w-7xl mx-auto px-4 md:px-6 scroll-reveal"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Ledger Feed (7 cols) */}
              <div className="lg:col-span-7">
                <TasteLedger
                  lang={lang}
                  reviews={reviews}
                  isLoading={reviewsLoading && reviews.length === 0}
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

              {/* Quick Inline Submission Form (5 cols) */}
              <div className="lg:col-span-5">
                <TasteNoteForm
                  lang={lang}
                  places={places}
                  selectedPlaceId={selectedPlaceId}
                  isGoogleAuth={isAuthenticated}
                  userDisplayName={currentUser?.displayName || currentUser?.email}
                  onGoogleSignIn={handleGoogleSignIn}
                  onSubmitReview={handleInlineSubmitReview}
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Global Footer */}
      <Footer lang={lang} />

      {/* Interactive Exploration Modals */}
      <TrailsModal
        lang={lang}
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        onSelectSpot={(spotId) => {
          handleSelectPlace(spotId);
          setDetailModalPlaceId(spotId);
        }}
      />

      {/* Pop-Out Place Specific Information, Food Macros & Map Modal */}
      <PlaceDetailModal
        lang={lang}
        place={places.find((p) => p.id === detailModalPlaceId) || null}
        reviews={reviews}
        onClose={() => setDetailModalPlaceId(null)}
        onWriteReview={(placeId) => handleOpenWriteReviewModal(placeId)}
        onEditPlace={(place) => {
          setEditingPlace(place);
          setPlaceModalOpen(true);
        }}
      />

      {/* Add / Edit / Fill Place Modal */}
      <PlaceModal
        lang={lang}
        isOpen={placeModalOpen}
        editingPlace={editingPlace}
        onClose={() => {
          setPlaceModalOpen(false);
          setEditingPlace(null);
        }}
        onSave={handleSavePlace}
      />

      {/* Write / Edit Review Modal */}
      <ReviewModal
        lang={lang}
        isOpen={reviewModalOpen}
        places={places}
        preselectedPlaceId={reviewModalPlaceId}
        editingReview={editingReview}
        defaultAuthorName={defaultAuthorName}
        isAuthenticated={isAuthenticated}
        onGoogleSignIn={handleGoogleSignIn}
        onClose={() => {
          setReviewModalOpen(false);
          setEditingReview(null);
        }}
        onSave={handleSaveReview}
      />
    </div>
  );
}
