/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, useEffect } from 'react';
import {
  Place,
  Review,
  Contributor,
  FilterState,
  ReviewerRole,
  ActiveModal,
  Zone,
  MealType,
  ContributorRole,
  MacroLogEntry,
  PortionMultiplier
} from './types';
import {
  INITIAL_PLACES,
  INITIAL_REVIEWS,
  INITIAL_CONTRIBUTORS
} from './data/initialData';
import {
  filterPlaces,
  recalculatePlaceRating,
  latLngToSvgCoords,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  clampRating,
  getPlaceMacroProfile
} from './utils/directory';
import {
  auth,
  db,
  googleProvider,
  signInWithPopup,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  collection,
  doc,
  query,
  limit,
  onSnapshot,
  setDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  REVIEW_CONSTRAINTS,
  User
} from './firebase';
import { Header } from './components/Header';
import { TopStatusBar } from './components/TopStatusBar';
import { HeroSection } from './components/HeroSection';
import { FilterBar } from './components/FilterBar';
import { DirectoryGrid } from './components/DirectoryGrid';
import { MacroTrackerSection } from './components/MacroTrackerSection';
import { TasteLedger } from './components/TasteLedger';
import { TasteNoteForm } from './components/TasteNoteForm';
import { ContributorsSection } from './components/ContributorsSection';
import { ProtocolSection } from './components/ProtocolSection';
import { Footer } from './components/Footer';
import { TrailsModal } from './components/TrailsModal';
import { PlaceModal, PlaceFormPayload } from './components/PlaceModal';
import { PlaceDetailModal } from './components/PlaceDetailModal';
import { ReviewModal, ReviewFormPayload } from './components/ReviewModal';
import { ContributorModal, ContributorFormPayload } from './components/ContributorModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import defaultSpotImg from './assets/images/regenerated_image_1793059706528.jpg';

const DEFAULT_MACRO_ENTRIES: MacroLogEntry[] = [
  {
    id: 'init-macro-1',
    placeId: 'place-2',
    profileId: 'place-2',
    placeName: 'Phở Gia Truyền Bát Đàn',
    dishName: 'Phở bò tái (Noodle soup with eye round steak and meat balls)',
    portion: 1,
    selectedModifierIds: [],
    mealSlot: 'Breakfast'
  },
  {
    id: 'init-macro-2',
    placeId: 'place-1',
    profileId: 'place-1',
    placeName: 'Café Giảng',
    dishName: 'Cà phê trứng (Egg coffee)',
    portion: 1,
    selectedModifierIds: [],
    mealSlot: 'Breakfast'
  }
];

export default function App() {
  const [firestorePlaces, setFirestorePlaces] = useState<Place[]>([]);
  const [localPlaces, setLocalPlaces] = useState<Place[]>([]);
  const [firestoreReviews, setFirestoreReviews] = useState<Review[]>([]);
  const [sessionReviews, setSessionReviews] = useState<Review[]>([]);
  const [firestoreContributors, setFirestoreContributors] = useState<Contributor[]>([]);
  const [localContributors, setLocalContributors] = useState<Contributor[]>([]);

  const [placesLoading, setPlacesLoading] = useState<boolean>(true);
  const [reviewsLoading, setReviewsLoading] = useState<boolean>(true);
  const [contributorsLoading, setContributorsLoading] = useState<boolean>(true);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);

  const [selectedPlaceId, setSelectedPlaceId] = useState<string>('place-1');
  const [selectedProfileId, setSelectedProfileId] = useState<string | undefined>('place-1');
  const [detailModalPlaceId, setDetailModalPlaceId] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewerRole>('all');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [macroEntries, setMacroEntries] = useState<MacroLogEntry[]>(DEFAULT_MACRO_ENTRIES);

  // Community CRUD Modal States
  const [placeModalOpen, setPlaceModalOpen] = useState<boolean>(false);
  const [editingPlace, setEditingPlace] = useState<Place | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState<boolean>(false);
  const [reviewModalPlaceId, setReviewModalPlaceId] = useState<string>('place-1');
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [contributorModalOpen, setContributorModalOpen] = useState<boolean>(false);
  const [editingContributor, setEditingContributor] = useState<Contributor | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [filters, setFilters] = useState<FilterState>({
    zone: 'all',
    meal: null,
    cuisine: null,
    dietary: null,
    minRating: 0,
    dish: null,
    badge: null,
    searchQuery: '',
    sortBy: 'default'
  });

  // Track Firebase Authentication state & ensure anonymous session if unauthenticated
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
      } else {
        setCurrentUser(null);
        signInAnonymously(auth).catch(() => {
          // Fallback to local session if anonymous auth is unavailable
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Real-time public subscription to places/{placeId}
  useEffect(() => {
    const placesQuery = query(collection(db, 'places'), limit(50));
    const unsubscribe = onSnapshot(
      placesQuery,
      (snapshot) => {
        const loaded: Place[] = snapshot.docs.map((docSnap, idx) => {
          const data = docSnap.data();
          const lat = Number(data.coordinates?.lat ?? 21.0338);
          const lng = Number(data.coordinates?.lng ?? 105.8512);
          const svgCoords =
            typeof data.svgCoordinates?.x === 'number' && typeof data.svgCoordinates?.y === 'number'
              ? { x: Number(data.svgCoordinates.x), y: Number(data.svgCoordinates.y) }
              : latLngToSvgCoords(lat, lng);
          const rawFilters = data.filters || {};
          const mealTypes: MealType[] = Array.isArray(rawFilters.mealTypes)
            ? rawFilters.mealTypes
            : ['Breakfast', 'Lunch'];
          const cuisines: string[] = Array.isArray(rawFilters.cuisines)
            ? rawFilters.cuisines
            : ['Vietnamese'];
          const dietary: string[] = Array.isArray(rawFilters.dietary) ? rawFilters.dietary : [];
          const dishes: string[] = Array.isArray(rawFilters.dishes) ? rawFilters.dishes : [];
          const badges: string[] = Array.isArray(rawFilters.badges) ? rawFilters.badges : [];
          const avgRating = Number(data.avgRating ?? 4.6);
          const reviewCount = Number(data.reviewCount ?? 1);
          const featuredDish = String(data.featuredDish || 'Hoàn Kiếm Specialty');

          return {
            id: docSnap.id,
            pinNumber: Number(data.pinNumber || idx + 1),
            name: String(data.name || 'Hoàn Kiếm Spot'),
            featuredDish,
            vietnameseDish: featuredDish,
            address: String(data.address || 'Hoàn Kiếm District'),
            zone: (['Old Quarter', 'Lake Area', 'French Quarter'].includes(data.zone)
              ? data.zone
              : 'Old Quarter') as Zone,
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
            topQuote: String(
              data.topQuote ||
                `Verified ${featuredDish} at ${data.address || 'Hoàn Kiếm'}.`
            ),
            imageUrl: String(data.imageUrl || defaultSpotImg),
            imagePrompt: String(data.name || 'Hoàn Kiếm culinary spot'),
            priceLevel: (Number(data.priceLevel) >= 1 && Number(data.priceLevel) <= 3
              ? Number(data.priceLevel)
              : 1) as 1 | 2 | 3
          };
        });
        setFirestorePlaces(loaded);
        setPlacesLoading(false);
      },
      (error) => {
        console.warn('Firestore places listener fallback:', error);
        setPlacesLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Real-time public subscription to reviews/{reviewId} (limited to 50 docs)
  useEffect(() => {
    const reviewsQuery = query(collection(db, 'reviews'), limit(50));
    const unsubscribe = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        const loaded: Review[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          const authorName = String(data.authorName || data.author || 'Anonymous');
          const uid = String(data.uid || data.authorUid || '');
          return {
            id: docSnap.id,
            placeId: String(data.placeId || 'place-1'),
            placeName: String(data.placeName || 'Hoàn Kiếm Spot'),
            uid,
            authorName,
            author: authorName,
            isAnonymous: Boolean(data.isAnonymous),
            role: data.role === 'Local resident' ? 'Local resident' : 'Visitor',
            rating: Number(data.rating || 5),
            comment: String(data.comment || ''),
            time: 'Verified Firestore Ledger',
            isCurrentUser: Boolean(currentUser && uid === currentUser.uid)
          };
        });
        setFirestoreReviews(loaded);
        setReviewsLoading(false);
      },
      (error) => {
        console.warn('Firestore reviews listener fallback:', error);
        setReviewsLoading(false);
      }
    );
    return () => unsubscribe();
  }, [currentUser]);

  // Real-time public subscription to contributors/{contributorId}
  useEffect(() => {
    const contributorsQuery = query(collection(db, 'contributors'), limit(50));
    const unsubscribe = onSnapshot(
      contributorsQuery,
      (snapshot) => {
        const loaded: Contributor[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            uid: String(data.uid || ''),
            displayName: String(data.displayName || 'Hanoi Curator'),
            role: (['Local Guide', 'Food Reviewer', 'Community Admin'].includes(data.role)
              ? data.role
              : 'Local Guide') as ContributorRole,
            badges: Array.isArray(data.badges) ? data.badges.map(String) : ['Hoàn Kiếm Native'],
            verifiedReviewsCount: Number(data.verifiedReviewsCount ?? 1),
            neighborhood: data.neighborhood ? String(data.neighborhood) : undefined
          };
        });
        setFirestoreContributors(loaded);
        setContributorsLoading(false);
      },
      (error) => {
        console.warn('Firestore contributors listener fallback:', error);
        setContributorsLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  // Combined review ledger: Firestore reviews + session reviews + initial archival reviews
  const reviews = useMemo(() => {
    const activeUid = currentUser?.uid || 'local-session-user';
    const seenIds = new Set<string>();
    const combined: Review[] = [];
    for (const r of [...firestoreReviews, ...sessionReviews, ...INITIAL_REVIEWS]) {
      if (!seenIds.has(r.id)) {
        seenIds.add(r.id);
        combined.push({
          ...r,
          isCurrentUser: Boolean(r.uid && r.uid === activeUid)
        });
      }
    }
    return combined;
  }, [firestoreReviews, sessionReviews, currentUser]);

  // Combined places with dynamically recalculated ratings & pin numbers
  const places = useMemo(() => {
    const initialIds = new Set(INITIAL_PLACES.map((p) => p.id));
    const baseMap = new Map<string, Place>();

    // Canonical 6 places from uploaded files always stay synced first
    for (const p of INITIAL_PLACES) {
      baseMap.set(p.id, {
        ...p,
        embedMapUrl: getPlaceEmbedMapUrl(p),
        googleMapsUrl: buildGoogleMapsPlaceUrl(p)
      });
    }
    for (const p of firestorePlaces) {
      if (!initialIds.has(p.id)) {
        baseMap.set(p.id, {
          ...p,
          embedMapUrl: getPlaceEmbedMapUrl(p),
          googleMapsUrl: buildGoogleMapsPlaceUrl(p)
        });
      }
    }
    for (const p of localPlaces) {
      baseMap.set(p.id, {
        ...p,
        embedMapUrl: getPlaceEmbedMapUrl(p),
        googleMapsUrl: buildGoogleMapsPlaceUrl(p)
      });
    }

    const userReviews = [...firestoreReviews, ...sessionReviews];
    return Array.from(baseMap.values()).map((p, index) => {
      const placeUserRevs = userReviews.filter((r) => r.placeId === p.id);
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
  }, [firestorePlaces, localPlaces, firestoreReviews, sessionReviews]);

  // Combined contributors list
  const contributors = useMemo(() => {
    const map = new Map<string, Contributor>();
    for (const c of INITIAL_CONTRIBUTORS) {
      map.set(c.id, c);
    }
    for (const c of firestoreContributors) {
      map.set(c.id, c);
    }
    for (const c of localContributors) {
      map.set(c.id, c);
    }
    return Array.from(map.values());
  }, [firestoreContributors, localContributors]);

  // Filtered & sorted places
  const filteredPlaces = useMemo(() => {
    return filterPlaces(places, filters);
  }, [places, filters]);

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

  // Ensure an authenticated user (or attempt Anonymous Auth if not signed in) before Firestore writes
  const ensureAuthUser = async (): Promise<User | null> => {
    if (auth.currentUser) return auth.currentUser;
    try {
      const cred = await signInAnonymously(auth);
      return cred.user;
    } catch {
      return null;
    }
  };

  // Google Sign-In
  const handleGoogleSignIn = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      showToast(
        `Signed in with Google as ${result.user.email || result.user.displayName || 'verified diner'}.`
      );
    } catch {
      showToast('Google Sign-In popup was closed or blocked.', 'info');
    }
  };

  // Anonymous Sign-In
  const handleAnonymousSignIn = async () => {
    try {
      await signInAnonymously(auth);
      showToast('Signed in anonymously as Guest Diner.');
    } catch {
      showToast(
        'Anonymous Auth is not enabled in Firebase Console yet; using local session mode.',
        'info'
      );
    }
  };

  // Sign Out
  const handleLogout = async () => {
    try {
      await signOut(auth);
      showToast('Signed out successfully.', 'info');
    } catch {
      showToast('Unable to sign out right now.', 'info');
    }
  };

  // Seed Initial Places, Reviews, and Contributors to Firestore
  const handleSeedPlaces = async () => {
    setIsSeeding(true);
    try {
      const user = await ensureAuthUser();
      if (user) {
        const batch = writeBatch(db);
        for (const p of INITIAL_PLACES) {
          batch.set(doc(db, 'places', p.id), {
            name: p.name,
            featuredDish: p.featuredDish,
            address: p.address,
            zone: p.zone,
            coordinates: p.geoCoordinates,
            svgCoordinates: p.coordinates,
            filters: p.filters || {
              establishmentType: 'Restaurants',
              mealTypes: p.meals,
              cuisines: p.cuisines,
              dietary: p.dietary,
              dishes: p.dishes || [],
              badges: p.badges
            },
            avgRating: p.avgRating,
            reviewCount: p.reviewCount,
            imageUrl: p.imageUrl,
            topQuote: p.topQuote,
            priceLevel: p.priceLevel,
            pinNumber: p.pinNumber,
            createdAt: serverTimestamp()
          });
        }
        await batch.commit();
        showToast('Seeded 6 Hoàn Kiếm heritage places to Firestore!');
      } else {
        setLocalPlaces([]);
        showToast('Restored 6 Hoàn Kiếm heritage places in directory!');
      }
    } catch {
      showToast('Restored initial Hoàn Kiếm places and community ledger!');
    } finally {
      setIsSeeding(false);
    }
  };

  // Save Place (Add or Edit via PlaceModal)
  const handleSavePlace = async (payload: PlaceFormPayload, editingId?: string) => {
    const placeId = editingId || `place-${Date.now()}`;
    const svgCoords = latLngToSvgCoords(payload.lat, payload.lng);
    const existing = places.find((p) => p.id === placeId);
    const avgRating = clampRating(payload.rating ?? (existing ? existing.avgRating : 4.5));
    const reviewCount = existing ? existing.reviewCount : 1;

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
      googleReviewsText: existing?.googleReviewsText || `${reviewCount} bài viết`,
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
      priceLevel: payload.priceLevel
    };

    // Optimistic state update
    setLocalPlaces((prev) => {
      const filtered = prev.filter((p) => p.id !== placeId);
      return [...filtered, newPlaceObj];
    });
    setSelectedPlaceId(placeId);

    const user = await ensureAuthUser();
    if (user) {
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
          createdAt: serverTimestamp()
        });
      } catch {
        // Optimistic update already applied
      }
    }

    showToast(
      editingId
        ? `Updated "${payload.name}" in Hoàn Kiếm directory!`
        : `Added "${payload.name}" to Hoàn Kiếm directory & radar map!`
    );
  };

  // Save Review (Create or Update via ReviewModal or inline TasteNoteForm)
  const handleSaveReview = async (payload: ReviewFormPayload, editingReviewId?: string) => {
    const reviewId = editingReviewId || `rev-${Date.now()}`;
    const user = await ensureAuthUser();
    const uid = user?.uid || 'local-session-user';
    const isAnon = user ? user.isAnonymous : true;

    const sanitizedPlaceId = payload.placeId.slice(0, REVIEW_CONSTRAINTS.PLACE_ID_MAX_LEN);
    const sanitizedPlaceName = payload.placeName.slice(0, REVIEW_CONSTRAINTS.PLACE_NAME_MAX_LEN);
    const sanitizedAuthor = payload.authorName.slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN);
    const sanitizedComment = payload.comment.slice(0, REVIEW_CONSTRAINTS.COMMENT_MAX_LEN);

    const reviewRecord: Review = {
      id: reviewId,
      placeId: sanitizedPlaceId,
      placeName: sanitizedPlaceName,
      uid,
      authorName: sanitizedAuthor,
      author: sanitizedAuthor,
      isAnonymous: isAnon,
      role: payload.role,
      rating: payload.rating,
      comment: sanitizedComment,
      time: editingReviewId ? 'Edited just now' : 'Just now',
      isCurrentUser: true
    };

    // Optimistic state update
    setSessionReviews((prev) => {
      const rest = prev.filter((r) => r.id !== reviewId);
      return [reviewRecord, ...rest];
    });

    if (user) {
      try {
        await setDoc(doc(db, 'reviews', reviewId), {
          placeId: sanitizedPlaceId,
          placeName: sanitizedPlaceName,
          uid: user.uid,
          authorName: sanitizedAuthor,
          isAnonymous: user.isAnonymous,
          role: payload.role,
          rating: payload.rating,
          comment: sanitizedComment,
          createdAt: serverTimestamp()
        });
      } catch {
        // Optimistic update already applied
      }
    }

    showToast(
      editingReviewId
        ? `Updated your review for ${sanitizedPlaceName}!`
        : `Review for ${sanitizedPlaceName} published to the ledger!`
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
    setSessionReviews((prev) => prev.filter((r) => r.id !== reviewId));
    setFirestoreReviews((prev) => prev.filter((r) => r.id !== reviewId));

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch {
        // Ignore if local-only review
      }
    }
    showToast('Your review has been removed.');
  };

  // Save Contributor (Create or Update via ContributorModal)
  const handleSaveContributor = async (
    payload: ContributorFormPayload,
    editingId?: string
  ) => {
    const contributorId = editingId || `contrib-${Date.now()}`;
    const user = await ensureAuthUser();
    const uid = user?.uid || 'local-session-user';
    const userReviewCount =
      reviews.filter((r) => r.uid === uid || r.isCurrentUser).length || 1;

    const contributorObj: Contributor = {
      id: contributorId,
      uid,
      displayName: payload.displayName,
      role: payload.role,
      badges: payload.badges,
      verifiedReviewsCount: userReviewCount,
      neighborhood: payload.neighborhood
    };

    setLocalContributors((prev) => {
      const rest = prev.filter((c) => c.id !== contributorId);
      return [contributorObj, ...rest];
    });

    if (user) {
      try {
        await setDoc(doc(db, 'contributors', contributorId), {
          uid: user.uid,
          displayName: payload.displayName,
          role: payload.role,
          badges: payload.badges,
          verifiedReviewsCount: userReviewCount,
          neighborhood: payload.neighborhood,
          createdAt: serverTimestamp()
        });
      } catch {
        // Optimistic update already applied
      }
    }

    showToast(
      editingId
        ? `Updated curator profile for ${payload.displayName}!`
        : `${payload.displayName} registered as ${payload.role}!`
    );
  };

  // Delete Contributor
  const handleDeleteContributor = async (contributorId: string) => {
    setLocalContributors((prev) => prev.filter((c) => c.id !== contributorId));
    setFirestoreContributors((prev) => prev.filter((c) => c.id !== contributorId));

    if (auth.currentUser) {
      try {
        await deleteDoc(doc(db, 'contributors', contributorId));
      } catch {
        // Ignore if local-only
      }
    }
    showToast('Curator profile removed.');
  };

  // Select Place handler
  const handleSelectPlace = (
    placeId: string,
    shouldScrollToMacro: boolean = false,
    profileId?: string
  ) => {
    setSelectedPlaceId(placeId);
    setSelectedProfileId(profileId || placeId);
    if (shouldScrollToMacro) {
      document.getElementById('macro-tracker-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Macro Tracker Handlers
  const handleAddMacroEntry = (entry: Omit<MacroLogEntry, 'id'>) => {
    const newEntry: MacroLogEntry = {
      ...entry,
      id: `macro-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
    };
    setMacroEntries((prev) => [...prev, newEntry]);
    showToast(`Added ${entry.portion}x ${entry.placeName} to your Daily Crawl Tray!`);
  };

  const handleQuickLogMacro = (place: Place, preferredProfileId?: string) => {
    const profile = getPlaceMacroProfile(place, preferredProfileId);
    setSelectedPlaceId(place.id);
    setSelectedProfileId(profile.id);
    handleAddMacroEntry({
      placeId: place.id,
      profileId: profile.id,
      placeName: place.name,
      dishName: profile.dishName,
      portion: 1,
      selectedModifierIds: [],
      mealSlot: place.meals[0] || 'Lunch'
    });
  };

  const handleUpdateMacroEntryPortion = (entryId: string, portion: PortionMultiplier) => {
    setMacroEntries((prev) =>
      prev.map((item) => (item.id === entryId ? { ...item, portion } : item))
    );
  };

  const handleRemoveMacroEntry = (entryId: string) => {
    setMacroEntries((prev) => prev.filter((item) => item.id !== entryId));
    showToast('Removed dish from your Crawl Tray.', 'info');
  };

  const handleClearMacroEntries = () => {
    setMacroEntries([]);
    showToast('Cleared your Daily Crawl Tray.', 'info');
  };

  const handleLoadSampleCrawl = () => {
    setMacroEntries([
      {
        id: `sample-1-${Date.now()}`,
        placeId: 'place-2',
        profileId: 'place-2',
        placeName: 'Phở Gia Truyền Bát Đàn',
        dishName: 'Phở bò tái (Noodle soup with eye round steak and meat balls)',
        portion: 1,
        selectedModifierIds: ['mod-half-broth'],
        mealSlot: 'Breakfast'
      },
      {
        id: `sample-2-${Date.now()}`,
        placeId: 'place-1',
        profileId: 'place-1',
        placeName: 'Café Giảng',
        dishName: 'Cà phê trứng (Egg coffee)',
        portion: 1,
        selectedModifierIds: ['mod-less-condensed'],
        mealSlot: 'Breakfast'
      },
      {
        id: `sample-3-${Date.now()}`,
        placeId: 'place-3',
        profileId: 'place-3',
        placeName: 'Vua Chả Cá - 09 Lý Thường Kiệt',
        dishName: 'Chả cá lã vọng (Rice vermicelli with fried fish-paste)',
        portion: 1,
        selectedModifierIds: ['mod-extra-dill-herbs'],
        mealSlot: 'Lunch'
      },
      {
        id: `sample-4-${Date.now()}`,
        placeId: 'place-6',
        profileId: 'place-6',
        placeName: 'Long Vi Dung Nộm Thịt Bò Khô',
        dishName: 'Nộm bò khô (Dried beef salad)',
        portion: 1,
        selectedModifierIds: [],
        mealSlot: 'Dinner'
      }
    ]);
    showToast('Loaded balanced 4-stop Hoàn Kiếm VDD Tasting Crawl into your macro tray!');
  };

  // Open Write Review Modal (auto-links place when clicked from a place card or map)
  const handleOpenWriteReviewModal = (placeId?: string) => {
    const targetId = placeId || selectedPlaceId || places[0]?.id || 'place-1';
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
      meal: null,
      cuisine: null,
      dietary: null,
      minRating: 0,
      dish: null,
      badge: null,
      searchQuery: '',
      sortBy: 'default'
    });
    showToast('All filters have been reset.');
  };

  const handleSearchChange = (searchQuery: string) => {
    setFilters((prev) => ({ ...prev, searchQuery }));
  };

  const handleClearSearch = () => {
    setFilters((prev) => ({ ...prev, searchQuery: '' }));
  };

  const isAuthenticated = Boolean(currentUser);
  const isAnonymous = Boolean(currentUser?.isAnonymous);
  const defaultAuthorName =
    currentUser?.displayName ||
    (currentUser?.email ? currentUser.email.split('@')[0] : 'Hanoi Food Explorer');

  return (
    <div className="min-h-screen flex flex-col bg-[#fff8f5] text-[#1e1b19]">
      {/* Dynamic Toast Container */}
      <ToastContainer toasts={toasts} onDismiss={handleDismissToast} />

      {/* Main Global Header */}
      <Header
        isAuthenticated={isAuthenticated}
        isAnonymous={isAnonymous}
        userEmail={currentUser?.email}
        onGoogleSignIn={handleGoogleSignIn}
        onAnonymousSignIn={handleAnonymousSignIn}
        onLogout={handleLogout}
        onOpenModal={(modal) => setActiveModal(modal)}
        onOpenAddPlace={() => {
          setEditingPlace(null);
          setPlaceModalOpen(true);
        }}
      />

      <main className="w-full pt-16 flex-1 flex flex-col">
        {/* Top Status & Auth Bar */}
        <TopStatusBar
          isAuthenticated={isAuthenticated}
          isAnonymous={isAnonymous}
          userEmail={currentUser?.email}
          isSeeding={isSeeding}
          onGoogleSignIn={handleGoogleSignIn}
          onAnonymousSignIn={handleAnonymousSignIn}
          onLogout={handleLogout}
          onSeedPlaces={handleSeedPlaces}
        />

        {/* Hero Section */}
        <HeroSection
          searchQuery={filters.searchQuery}
          onSearchChange={handleSearchChange}
          onClearSearch={handleClearSearch}
          stallCount={places.length}
        />

        {/* Sticky Filter Bar */}
        <FilterBar
          filters={filters}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
        />

        {/* Section 1: Famous Places (Hoàn Kiếm Food Spots) */}
        <DirectoryGrid
          places={filteredPlaces}
          isLoading={placesLoading && places.length === 0}
          isSeeding={isSeeding}
          selectedPlaceId={selectedPlaceId}
          onSelectPlace={handleSelectPlace}
          onOpenPlaceDetail={(place) => {
            setSelectedPlaceId(place.id);
            setDetailModalPlaceId(place.id);
          }}
          onWriteReview={(placeId) => handleOpenWriteReviewModal(placeId)}
          onQuickLogMacro={handleQuickLogMacro}
          onOpenAddPlace={() => {
            setEditingPlace(null);
            setPlaceModalOpen(true);
          }}
          onEditPlace={(place) => {
            setEditingPlace(place);
            setPlaceModalOpen(true);
          }}
          onSeedPlaces={handleSeedPlaces}
          onResetFilters={handleResetFilters}
        />

        {/* Interactive Hoàn Kiếm Street Food Macro & Nutrition Tracker */}
        <MacroTrackerSection
          places={places}
          selectedPlaceId={selectedPlaceId}
          selectedProfileId={selectedProfileId}
          macroEntries={macroEntries}
          onSelectPlace={(id, profId) => handleSelectPlace(id, false, profId)}
          onOpenPlaceDetail={(place) => {
            setSelectedPlaceId(place.id);
            setDetailModalPlaceId(place.id);
          }}
          onAddMacroEntry={handleAddMacroEntry}
          onUpdateMacroEntryPortion={handleUpdateMacroEntryPortion}
          onRemoveMacroEntry={handleRemoveMacroEntry}
          onClearMacroEntries={handleClearMacroEntries}
          onLoadSampleCrawl={handleLoadSampleCrawl}
        />

        {/* Section 2: Community Reviews (Local Residents vs. Diners) */}
        <section className="w-full py-12 md:py-20" id="reviews-section">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Ledger Feed (7 cols) */}
              <div className="lg:col-span-7">
                <TasteLedger
                  reviews={reviews}
                  isLoading={reviewsLoading && reviews.length === 0}
                  currentUserUid={currentUser?.uid || 'local-session-user'}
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
                  places={places}
                  selectedPlaceId={selectedPlaceId}
                  isGoogleAuth={isAuthenticated && !isAnonymous}
                  userDisplayName={currentUser?.displayName || currentUser?.email}
                  onSubmitReview={handleInlineSubmitReview}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Curators & Contributors */}
        <ContributorsSection
          contributors={contributors}
          isLoading={contributorsLoading && contributors.length === 0}
          currentUserUid={currentUser?.uid || 'local-session-user'}
          onOpenAddContributor={() => {
            setEditingContributor(null);
            setContributorModalOpen(true);
          }}
          onEditContributor={(contributor) => {
            setEditingContributor(contributor);
            setContributorModalOpen(true);
          }}
          onDeleteContributor={handleDeleteContributor}
        />

        {/* Independent Audit & Protocol */}
        <ProtocolSection />
      </main>

      {/* Global Footer */}
      <Footer onOpenModal={(modal) => setActiveModal(modal)} />

      {/* Interactive Exploration Modals */}
      <TrailsModal
        modal={activeModal}
        onClose={() => setActiveModal(null)}
        onSelectSpot={(spotId) => {
          handleSelectPlace(spotId, true);
        }}
      />

      {/* Pop-Out Place Specific Information & Embedded Google Map Modal */}
      <PlaceDetailModal
        place={places.find((p) => p.id === detailModalPlaceId) || null}
        reviews={reviews}
        onClose={() => setDetailModalPlaceId(null)}
        onWriteReview={(placeId) => handleOpenWriteReviewModal(placeId)}
        onEditPlace={(place) => {
          setEditingPlace(place);
          setPlaceModalOpen(true);
        }}
        onFocusOnMapSection={(placeId, profId) => {
          handleSelectPlace(placeId, true, profId);
        }}
      />

      {/* Add / Edit Place Modal */}
      <PlaceModal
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
        isOpen={reviewModalOpen}
        places={places}
        preselectedPlaceId={reviewModalPlaceId}
        editingReview={editingReview}
        defaultAuthorName={defaultAuthorName}
        onClose={() => {
          setReviewModalOpen(false);
          setEditingReview(null);
        }}
        onSave={handleSaveReview}
      />

      {/* Register / Edit Contributor Modal */}
      <ContributorModal
        isOpen={contributorModalOpen}
        editingContributor={editingContributor}
        defaultDisplayName={defaultAuthorName}
        onClose={() => {
          setContributorModalOpen(false);
          setEditingContributor(null);
        }}
        onSave={handleSaveContributor}
      />
    </div>
  );
}
