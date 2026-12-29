import { Language, MealType, PriceLevel, ReviewerRole, Zone } from '../types';

export type { Language };

export const LANG_STORAGE_KEY = 'reallocal_hoankiem_lang';

export function getInitialLanguage(): Language {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'vn' || saved === 'en') {
        return saved;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en';
}

export function saveLanguagePreference(lang: Language): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    }
  } catch {
    // Ignore storage access errors
  }
}

export interface TranslationBundle {
  header: {
    edition: string;
    places: string;
    curators: string;
    reviews: string;
    guidelines: string;
    addSpot: string;
    signInGoogle: string;
    signInShort: string;
    logout: string;
    menuLabel: string;
  };
  googleButton: {
    connecting: string;
    connectingLive: string;
    signedIn: string;
    signedInLive: string;
  };
  hero: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchAria: string;
    clearSearchAria: string;
    findSpot: string;
    placesLabel: string;
    openSlotsLabel: string;
    zonesLabel: string;
    liveReviewsLabel: string;
    zoneEyebrow: string;
    quickHintLabel: string;
    suggestionsLabel: string;
    popularSearchesLabel: string;
    noSearchMatches: string;
    typewriterLead: string;
    typewriterChipsLabel: string;
    typewriterKw1: string;
    typewriterKw2: string;
    typewriterKw3: string;
    typewriterKw4: string;
  };
  filters: {
    all: string;
    places: string;
    openSlots: string;
    allZones: string;
    sortFeatured: string;
    sortRating: string;
    sortReviews: string;
    sortPrice: string;
    moreFilters: string;
    clear: string;
    resultSingular: string;
    resultPlural: string;
    placesOnlyChip: string;
    openSlotsOnlyChip: string;
    zoneChipPrefix: string;
    signatureDish: string;
    mealAndCuisine: string;
    ratingAndPick: string;
    dietary: string;
    anyRating: string;
    travelersChoice: string;
    quickFoodAll: string;
    priceBudget: string;
    priceLevel1: string;
    priceLevel2: string;
    priceLevel3: string;
    macroFocus: string;
    macroLight: string;
    macroHighProtein: string;
    macroLowCarb: string;
    macroBalanced: string;
    macroHearty: string;
    maxBudgetLabel: string;
    maxBudgetAny: string;
    maxCaloriesLabel: string;
    minProteinLabel: string;
    dailySyncBadge: string;
    dailySyncFirecrawl: string;
    dailySyncRefreshing: string;
    dailySyncRefreshBtn: string;
    cuisineGroup: string;
    mealPeriodsGroup: string;
    badgesGroup: string;
    rating48MustTry: string;
    badgeLocalFavorite: string;
    badgeHeritageLegend: string;
    badgeBestOfBest: string;
    badgeLakeLegend: string;
    zoneStripLabel: string;
    zoneFilterActive: string;
  };
  directory: {
    heading: string;
    subtitleSuffix: string;
    swipeHint: string;
    swipeMode: string;
    gridMode: string;
    mapMode: string;
    azMode: string;
    mapListToggle: string;
    mapShowToggle: string;
    mapAttributionLabel: string;
    quickJump: string;
    openSlotsBucket: string;
    commandPaletteBtn: string;
    zoneStripsHeading: string;
    zoneStripsSub: string;
    zoneStripsExplore: string;
    spotsCountLabel: string;
    nextOpenSlot: string;
    addSpot: string;
    emptyTitle: string;
    emptyBody: string;
    resetAll: string;
    slotLabel: string;
    openSlotTitle: string;
    openSlotHint: string;
    addPlaceAndFood: string;
    mustTry: string;
    mapLink: string;
    detailsAndMacros: string;
    reviewBtn: string;
    editAria: string;
    editPhotoAria: string;
    prevAria: string;
    nextAria: string;
    pickRandom: string;
  };
  commandPalette: {
    title: string;
    placeholder: string;
    empty: string;
    quickActionsLabel: string;
    spotsLabel: string;
    actionRandom: string;
    actionReview: string;
    actionAddSpot: string;
    actionLang: string;
    hintEsc: string;
    hintNav: string;
  };
  reviews: {
    heading: string;
    liveSync: string;
    writeReview: string;
    allTab: string;
    localPicksTab: string;
    dinerReviewsTab: string;
    emptyPrompt: string;
    forPlace: string;
    edit: string;
    delete: string;
    localResident: string;
    visitor: string;
    verifiedDiner: string;
    showMore: string;
    showLess: string;
    sortLabel: string;
    sortRecent: string;
    sortWorstToBest: string;
    sortBestToWorst: string;
    tierAll: string;
    tierLow: string;
    tierMid: string;
    tierHigh: string;
    noTierMatches: string;
    langAll: string;
    langVn: string;
    langEn: string;
    vnSectionTitle: string;
    enSectionTitle: string;
    noLangMatches: string;
    popoutReview: string;
    popoutAllReviews: string;
    backToDirectory: string;
    closePopout: string;
    allPlacesLabel: string;
    webUserBadge: string;
    webUsersPriorityNote: string;
    placeDishReviewsTitle: string;
    webUserReviewsTab: string;
    sourceAllTab: string;
    sourceWebUsersTab: string;
    sourcePlaceDishTab: string;
    openMoreInNewTab: string;
    openGoogleMapsReviews: string;
    webUserEmptyTitle: string;
    webUserEmptyBody: string;
    browsePlaceReviewsNewTab: string;
  };
  starRating: {
    tier0: string;
    tier1: string;
    tier2: string;
    tier3: string;
    tier4: string;
    tier5: string;
    rateStarAria: string;
  };
  popoutModal: {
    badge: string;
    focusBadge: string;
    clearFocus: string;
    searchPlaceholder: string;
    allSpots: string;
    close: string;
    totalCountLabel: string;
    noMatches: string;
    resetFilters: string;
  };
  tasteForm: {
    heading: string;
    signInPrompt: string;
    signInBtn: string;
    targetRestaurant: string;
    perspective: string;
    localTitle: string;
    localSub: string;
    visitorTitle: string;
    visitorSub: string;
    ratingLabel: string;
    displayName: string;
    displayNamePlaceholder: string;
    reviewNotes: string;
    reviewNotesPlaceholder: string;
    publish: string;
    publishing: string;
    errComment: string;
    errAuthor: string;
    errPlaceId: string;
    errSubmit: string;
  };
  placeDetail: {
    blankSlotBadge: string;
    blankSlotTitle: string;
    blankZoneLabel: string;
    blankNameLabel: string;
    blankNameValue: string;
    blankMacrosLabel: string;
    blankMacrosValue: string;
    close: string;
    addPlaceAndFood: string;
    spotPrefix: string;
    mustTry: string;
    reviewsWord: string;
    placeDetails: string;
    editPhoto: string;
    edit: string;
    address: string;
    hours: string;
    hoursFallback: string;
    price: string;
    contact: string;
    coordinates: string;
    foodMacros: string;
    ingredientsToggle: string;
    hideIngredients: string;
    ingredientsEmpty: string;
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
    communityReviews: string;
    embeddedMap: string;
    staticMapTab: string;
    liveEmbedTab: string;
    staticMapBadge: string;
    openGoogleMaps: string;
    popoutGoogleMaps: string;
    directions: string;
    writeReview: string;
  };
  placeModal: {
    registryBadge: string;
    fillSlotTitle: string;
    editSpotTitle: string;
    addSpotTitle: string;
    spotName: string;
    spotNamePlaceholder: string;
    featuredDish: string;
    featuredDishPlaceholder: string;
    streetAddress: string;
    streetAddressPlaceholder: string;
    districtZone: string;
    simpleMacrosTitle: string;
    perServing: string;
    caloriesLabel: string;
    proteinLabel: string;
    carbsLabel: string;
    fatLabel: string;
    coordsTitle: string;
    radarPreview: string;
    latitude: string;
    longitude: string;
    ratingLabel: string;
    mealPeriods: string;
    priceLevel: string;
    cuisines: string;
    dishTags: string;
    dietaryOptions: string;
    badges: string;
    summaryLabel: string;
    summaryPlaceholder: string;
    cancel: string;
    saving: string;
    saveSlot: string;
    updateSpot: string;
    saveSpot: string;
    errName: string;
    errDish: string;
    errAddress: string;
    errCoords: string;
    errMeals: string;
    errSave: string;
    placeImageTitle: string;
    uploadPhoto: string;
    pasteImageUrl: string;
    imageUrlPlaceholder: string;
    dragToReposition: string;
    zoomLabel: string;
    rotateLabel: string;
    brightnessLabel: string;
    resetImage: string;
    applyCrop: string;
    photoApplied: string;
    errImageProcess: string;
    customDishPlaceholder: string;
    addDishBtn: string;
    gmapImportLabel: string;
    gmapImportPlaceholder: string;
    gmapImportApply: string;
    gmapImportOpen: string;
    gmapImportApplied: string;
    gmapScrapedApplied: string;
    gmapImportInvalid: string;
    gmapScraping: string;
    gmapScrapeSpotBtn: string;
    autoFromMapBtn: string;
    fetchingCoordImage: string;
    sourceStreetMap: string;
    sourceSatellite: string;
    sourceNearbyPhoto: string;
    coordAutoNotice: string;
    interactivePinHint: string;
    signInPrompt: string;
    googleSignIn: string;
    errPermission: string;
    googleMapsLinkLabel: string;
    googleMapsLinkPlaceholder: string;
    googleMapsLinkHint: string;
    errGoogleMapsUrl: string;
    gmapsAutoFillTitle: string;
    gmapsAutoFillSubtitle: string;
    gmapsAutoFillBtn: string;
    gmapsAutoFilling: string;
    gmapsAutoFillSuccess: string;
    gmapsAutoFillPartialNotice: string;
    gmapsReviewsBadge: string;
    gmapsNoFakeReviewsNote: string;
    gmapsReviewsEmptyFreeNote: string;
    priceRangeLabel: string;
    priceRangePlaceholder: string;
    openHoursLabel: string;
    openHoursPlaceholder: string;
    phoneLabel: string;
    websiteLabel: string;
    photoGalleryLabel: string;
    photoGalleryEmptyHint: string;
  };
  reviewModal: {
    badge: string;
    editTitle: string;
    writeTitle: string;
    signInPrompt: string;
    googleSignIn: string;
    targetSpot: string;
    perspective: string;
    localTitle: string;
    localSub: string;
    visitorTitle: string;
    visitorSub: string;
    ratingScale: string;
    displayName: string;
    displayNamePlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    cancel: string;
    saving: string;
    saveChanges: string;
    publishReview: string;
    errAuth: string;
    errAuthor: string;
    errComment: string;
    errSave: string;
    errPermission: string;
  };
  guideModal: {
    streetFoodTitle: string;
    curatorTitle: string;
    guidelinesTitle: string;
    closeGuide: string;
    stoolTitle: string;
    stoolDesc: string;
    garlicTitle: string;
    garlicDesc: string;
    quayTitle: string;
    quayDesc: string;
    kumquatTitle: string;
    kumquatDesc: string;
    cashTitle: string;
    cashDesc: string;
    curatorIntro: string;
    viewBtn: string;
    pledgeTitle: string;
    pledgeDesc: string;
    pledgeBullet1Title: string;
    pledgeBullet1Desc: string;
    pledgeBullet2Title: string;
    pledgeBullet2Desc: string;
    pledgeBullet3Title: string;
    pledgeBullet3Desc: string;
  };
  curators: {
    badge: string;
    heading: string;
    subheading: string;
    registerBtn: string;
    verifiedReviewsLabel: string;
    emptyTitle: string;
    emptyBody: string;
  };
  cta: {
    badge: string;
    heading: string;
    lead: string;
    primaryBtn: string;
    secondaryBtn: string;
  };
  footer: {
    tagline: string;
    places: string;
    curators: string;
    reviews: string;
    newsletterHeading: string;
    emailPlaceholder: string;
    subscribeBtn: string;
    subscribedNotice: string;
    invalidEmail: string;
    privacyNote: string;
    zonesColTitle: string;
    directoryColTitle: string;
    guideColTitle: string;
    openDirectory: string;
    writeReview: string;
    addSpot: string;
    guidelines: string;
    etiquette: string;
    copyright: string;
  };
  toasts: {
    filtersReset: string;
    filtersRestored: string;
    undo: string;
    signedOut: string;
    signOutErr: string;
    signInRequiredPlace: string;
    signInRequiredReview: string;
    signInRequiredDelete: string;
    reviewDeleted: string;
    reviewDeleteErr: string;
    popupClosed: string;
    verifyEmailRequired: string;
  };
}

const EN_BUNDLE: TranslationBundle = {
  header: {
    edition: 'Hoan Kiem Edition',
    places: 'Places',
    curators: 'Curators',
    reviews: 'Reviews',
    guidelines: 'Guidelines',
    addSpot: 'Add Spot',
    signInGoogle: 'Sign in with Google',
    signInShort: 'Google',
    logout: 'Log out',
    menuLabel: 'Toggle navigation menu'
  },
  googleButton: {
    connecting: 'Connecting…',
    connectingLive: 'Connecting to Google…',
    signedIn: 'Signed in',
    signedInLive: 'Signed in with Google'
  },
  hero: {
    title: 'Hoàn Kiếm Food Guide',
    subtitle: 'Local & diner ratings across 13 Hoàn Kiếm food zones.',
    searchPlaceholder: 'Search dish, spot, or street...',
    searchAria: 'Search culinary stalls',
    clearSearchAria: 'Clear search text',
    findSpot: 'Find Spot',
    placesLabel: 'Places',
    openSlotsLabel: 'Open Slots',
    zonesLabel: '13 Zones',
    liveReviewsLabel: 'Live Reviews',
    zoneEyebrow: 'Hoàn Kiếm · 13 Culinary Zones',
    quickHintLabel: 'Try:',
    suggestionsLabel: 'Matching Spots & Dishes',
    popularSearchesLabel: 'Popular Searches',
    noSearchMatches: 'Press Find Spot to filter the directory',
    typewriterLead: 'Hoàn Kiếm Food Guide for',
    typewriterChipsLabel: 'Select dish category to rewrite headline keyword',
    typewriterKw1: 'phở bò',
    typewriterKw2: 'egg coffee',
    typewriterKw3: 'bún chả',
    typewriterKw4: 'night stalls'
  },
  filters: {
    all: 'All',
    places: 'Places',
    openSlots: 'Open Slots',
    allZones: 'All 13 Hoàn Kiếm Zones',
    sortFeatured: 'Featured Order',
    sortRating: 'Highest Rating',
    sortReviews: 'Most Reviewed',
    sortPrice: 'Price: Low to High',
    moreFilters: 'More Filters',
    clear: 'Clear',
    resultSingular: 'result',
    resultPlural: 'results',
    placesOnlyChip: 'Places Only',
    openSlotsOnlyChip: 'Open Slots Only',
    zoneChipPrefix: 'Zone',
    signatureDish: 'Signature Dish',
    mealAndCuisine: 'Meal & Cuisine',
    ratingAndPick: 'Rating & Pick',
    dietary: 'Dietary',
    anyRating: 'Any Rating',
    travelersChoice: "Travelers' Choice",
    quickFoodAll: 'All Food',
    priceBudget: 'Price Tier',
    priceLevel1: '₫ Budget (<50k)',
    priceLevel2: '₫₫ Mid-Range',
    priceLevel3: '₫₫₫ Specialty',
    macroFocus: 'Food Macros',
    macroLight: 'Light ≤ 350 kcal',
    macroHighProtein: 'High Protein 25g+',
    macroLowCarb: 'Low Carb ≤ 35g',
    macroBalanced: 'Balanced 350–550',
    macroHearty: 'Hearty 600+ kcal',
    maxBudgetLabel: 'Max Budget (VND)',
    maxBudgetAny: 'Any budget',
    maxCaloriesLabel: 'Max Calories',
    minProteinLabel: 'Min Protein',
    dailySyncBadge: 'Daily Live Sync',
    dailySyncFirecrawl: 'Firecrawl Daily Sync',
    dailySyncRefreshing: 'Syncing today…',
    dailySyncRefreshBtn: 'Refresh today',
    cuisineGroup: 'Cuisines & Styles',
    mealPeriodsGroup: 'Meal Times',
    badgesGroup: 'Community Badges',
    rating48MustTry: '4.8+ ★ Must Try',
    badgeLocalFavorite: 'Local Favorite',
    badgeHeritageLegend: 'Heritage Legend',
    badgeBestOfBest: 'Best of the Best',
    badgeLakeLegend: 'Lake Legend',
    zoneStripLabel: 'Hoàn Kiếm Zones',
    zoneFilterActive: 'Filtering'
  },
  directory: {
    heading: 'Explore & Pick a Spot',
    subtitleSuffix: 'places & open slots. Browse the interactive map & list together, or click any spot for details & macros.',
    swipeHint: 'Click a pin or row to sync',
    swipeMode: 'Swipe',
    gridMode: 'Grid',
    mapMode: 'Map & List',
    azMode: 'A–Z',
    mapListToggle: 'List',
    mapShowToggle: 'Map',
    mapAttributionLabel: 'OpenStreetMap · OpenFreeMap',
    quickJump: 'Quick Jump',
    openSlotsBucket: 'Open Slots',
    commandPaletteBtn: 'Jump',
    zoneStripsHeading: 'Explore by Neighborhood Strip',
    zoneStripsSub: 'Click any Hoàn Kiếm quarter to expand its highest-rated stall, then filter the directory.',
    zoneStripsExplore: 'Filter Zone',
    spotsCountLabel: 'spots',
    nextOpenSlot: 'Next Open Slot',
    addSpot: 'Add Spot',
    emptyTitle: 'No places or slots match these filters',
    emptyBody: 'Try clearing your filters or switching to All to browse all places and open slots.',
    resetAll: 'Reset all filters',
    slotLabel: 'Slot',
    openSlotTitle: 'Open Slot',
    openSlotHint: 'Pick this slot to add a place in {zone} with its dish and simple macros.',
    addPlaceAndFood: 'Add Place & Food',
    mustTry: 'Must Try',
    mapLink: 'Map',
    detailsAndMacros: 'Details & Macros',
    reviewBtn: 'Review',
    editAria: 'Edit',
    editPhotoAria: 'Edit photo for',
    prevAria: 'Previous place',
    nextAria: 'Next place',
    pickRandom: 'Pick for me'
  },
  commandPalette: {
    title: 'Quick Jump & Actions',
    placeholder: 'Type a spot, dish, or zone in Hoàn Kiếm...',
    empty: 'No matching stalls or actions found.',
    quickActionsLabel: 'Quick Actions',
    spotsLabel: 'Spots & Dishes',
    actionRandom: 'Pick a Random Spot',
    actionReview: 'Write a Review',
    actionAddSpot: 'Add a Food Spot',
    actionLang: 'Chuyển sang Tiếng Việt',
    hintEsc: 'ESC to close',
    hintNav: '↑↓ navigate · ↵ open'
  },
  reviews: {
    heading: 'Community Reviews',
    liveSync: 'Live • Real-time Sync',
    writeReview: 'Write Review',
    allTab: 'All',
    localPicksTab: "Local residents' picks",
    dinerReviewsTab: 'Diner reviews',
    emptyPrompt: 'Be the first to add a review',
    forPlace: 'For:',
    edit: 'Edit',
    delete: 'Delete',
    localResident: 'Local resident',
    visitor: 'Visitor',
    verifiedDiner: 'Verified Diner',
    showMore: 'Show more reviews',
    showLess: 'Show fewer',
    sortLabel: 'Sort reviews',
    sortRecent: 'Most Recent',
    sortWorstToBest: 'Worst → Best (1★–5★)',
    sortBestToWorst: 'Best → Worst (5★–1★)',
    tierAll: 'All Ratings',
    tierLow: '1–2★ Critical',
    tierMid: '3★ Mixed',
    tierHigh: '4–5★ Positive',
    noTierMatches: 'No reviews match this rating range.',
    langAll: 'All Languages',
    langVn: 'VN Section',
    langEn: 'EN Section',
    vnSectionTitle: 'Vietnamese Reviews (VN)',
    enSectionTitle: 'English & International Reviews (EN)',
    noLangMatches: 'No reviews in this language section match the selected rating range.',
    popoutReview: 'Pop-out',
    popoutAllReviews: 'Pop-out Reviews',
    backToDirectory: 'Back to Food Guide',
    closePopout: 'Close pop-out',
    allPlacesLabel: 'All Hoàn Kiếm Spots',
    webUserBadge: 'Web User',
    webUsersPriorityNote: 'Reviews from users of this website (locals & visitors) — spot & dish reviews live inside each place’s Details.',
    placeDishReviewsTitle: 'Spot & Dish Reviews',
    webUserReviewsTab: 'Web Users',
    sourceAllTab: 'All (Web Users First)',
    sourceWebUsersTab: 'Web Users',
    sourcePlaceDishTab: 'Spot & Dish Reviews',
    openMoreInNewTab: 'See more reviews (new tab)',
    openGoogleMapsReviews: 'More on Google Maps',
    webUserEmptyTitle: 'Be the first web user to review a Hoàn Kiếm spot',
    webUserEmptyBody: 'Anyone visiting this site — Hanoi locals and travelers alike — can share honest notes here. Individual shop & dish reviews are shown inside each spot’s Details.',
    browsePlaceReviewsNewTab: 'Browse all spot reviews in new tab'
  },
  starRating: {
    tier0: 'Tap a star to rate',
    tier1: 'Disappointing',
    tier2: 'Below average',
    tier3: 'Good local spot',
    tier4: 'Very good',
    tier5: 'Outstanding!',
    rateStarAria: 'Rate {n} out of 5 stars'
  },
  popoutModal: {
    badge: 'Community Reviews',
    focusBadge: 'Selected Review',
    clearFocus: 'Show all reviews',
    searchPlaceholder: 'Search reviews, dishes, or authors...',
    allSpots: 'All Hoàn Kiếm Spots',
    close: 'Close',
    totalCountLabel: 'reviews',
    noMatches: 'No reviews match your current filters.',
    resetFilters: 'Reset Filters'
  },
  tasteForm: {
    heading: 'Write a Review',
    signInPrompt: 'Sign in with Google to publish a review',
    signInBtn: 'Sign in with Google',
    targetRestaurant: 'Target Restaurant',
    perspective: 'Your Perspective',
    localTitle: 'Local Resident',
    localSub: 'Lives in Hanoi',
    visitorTitle: 'Diner / Visitor',
    visitorSub: 'Culinary traveler',
    ratingLabel: 'Rating Score (0.0 to 5.0)',
    displayName: 'Display Name',
    displayNamePlaceholder: 'Your Google display name',
    reviewNotes: 'Review Notes',
    reviewNotesPlaceholder: 'Share what you liked...',
    publish: 'Publish Review',
    publishing: 'Publishing...',
    errComment: 'Please enter tasting notes or observation.',
    errAuthor: 'Please enter your display name.',
    errPlaceId: 'Invalid target restaurant identifier.',
    errSubmit: 'Unable to publish review right now.'
  },
  placeDetail: {
    blankSlotBadge: 'Blank Place & Food Slot',
    blankSlotTitle: 'Blank Place & Food Slot',
    blankZoneLabel: 'Zone:',
    blankNameLabel: 'Place Name:',
    blankNameValue: '— (blank)',
    blankMacrosLabel: 'Food & Macros:',
    blankMacrosValue: '— (Calories, Protein, Carbs, Fat blank)',
    close: 'Close',
    addPlaceAndFood: 'Add Place & Food',
    spotPrefix: 'Spot',
    mustTry: 'Must Try',
    reviewsWord: 'reviews',
    placeDetails: 'Place Details',
    editPhoto: 'Edit Photo',
    edit: 'Edit',
    address: 'Address',
    hours: 'Hours',
    hoursFallback: '07:00 - 21:30 Daily',
    price: 'Price',
    contact: 'Contact',
    coordinates: 'Coordinates',
    foodMacros: 'Food Macros',
    ingredientsToggle: 'VDD Ingredients & Prep Notes',
    hideIngredients: 'Hide breakdown',
    ingredientsEmpty: 'Single-dish macro estimate verified by local contributors.',
    calories: 'Calories',
    protein: 'Protein',
    carbs: 'Carbs',
    fat: 'Fat',
    communityReviews: 'Community Reviews',
    embeddedMap: 'Embedded Map',
    staticMapTab: 'Static Map',
    liveEmbedTab: 'Live Google Map',
    staticMapBadge: 'Static map from place link',
    openGoogleMaps: 'Open in Google Maps',
    popoutGoogleMaps: 'Open in Google Maps',
    directions: 'Turn-by-Turn Directions',
    writeReview: 'Write Review'
  },
  placeModal: {
    registryBadge: 'Hoàn Kiếm Culinary Registry',
    fillSlotTitle: 'Fill Place Slot',
    editSpotTitle: 'Edit',
    addSpotTitle: 'Add Hoàn Kiếm Food Spot',
    spotName: 'Spot Name *',
    spotNamePlaceholder: 'e.g. Phở Gia Truyền Bát Đàn',
    featuredDish: 'Featured Food / Dish *',
    featuredDishPlaceholder: 'e.g. Bún bò Huế / Phở bò',
    streetAddress: 'Street Address in Hoàn Kiếm *',
    streetAddressPlaceholder: 'e.g. 39 Nguyễn Hữu Huân, Hàng Bạc',
    districtZone: 'District Zone *',
    simpleMacrosTitle: 'Simple Food Macros (Optional)',
    perServing: 'Per 1 serving',
    caloriesLabel: 'Calories (kcal)',
    proteinLabel: 'Protein (g)',
    carbsLabel: 'Carbs (g)',
    fatLabel: 'Fat (g)',
    coordsTitle: 'Hoàn Kiếm Coordinates (Lat 21.0200–21.0420, Lng 105.8400–105.8620)',
    radarPreview: 'Radar Pin Preview:',
    latitude: 'Latitude (21.0200 – 21.0420)',
    longitude: 'Longitude (105.8400 – 105.8620)',
    ratingLabel: 'Google Maps / Initial Rating (0.0 to 5.0)',
    mealPeriods: 'Meal Periods',
    priceLevel: 'Price Level',
    cuisines: 'Cuisines',
    dishTags: 'Dish Tags',
    dietaryOptions: 'Dietary Options',
    badges: 'Community Recognition Badges',
    summaryLabel: 'Curator Tasting Summary (Optional)',
    summaryPlaceholder: 'e.g. Clear bone broth simmered 14 hours, served with crisp quẩy...',
    cancel: 'Cancel',
    saving: 'Saving Spot...',
    saveSlot: 'Save Place & Food',
    updateSpot: 'Update Spot',
    saveSpot: 'Save Spot to Directory',
    errName: 'Please enter the establishment name.',
    errDish: 'Please enter the featured food or signature dish.',
    errAddress: 'Please enter a street address in Hoàn Kiếm.',
    errCoords: 'Coordinates must be within Hoàn Kiếm bounds (Lat 21.0200–21.0420, Lng 105.8400–105.8620).',
    errMeals: 'Please select at least one meal service period.',
    errSave: 'Unable to save spot right now. Please try again.',
    placeImageTitle: 'Place Photo & Image Editor',
    uploadPhoto: 'Upload Photo',
    pasteImageUrl: 'Or image URL',
    imageUrlPlaceholder: 'https://... or upload from device',
    dragToReposition: 'Drag preview to pan',
    zoomLabel: 'Zoom',
    rotateLabel: 'Rotate 90°',
    brightnessLabel: 'Brightness',
    resetImage: 'Reset',
    applyCrop: 'Apply Edits',
    photoApplied: 'Crop applied',
    errImageProcess: 'Could not export this remote URL due to browser cross-origin rules. Upload an image file to crop/adjust it.',
    customDishPlaceholder: 'Add dish (e.g. Chè sen)...',
    addDishBtn: 'Add',
    gmapImportLabel: 'Scrape from Google Maps (Link, Name, or Coordinates)',
    gmapImportPlaceholder: 'Paste Google Maps link, place name (e.g. Phở Bát Đàn), or lat, lng',
    gmapImportApply: 'Scrape',
    gmapImportOpen: 'Open Google Maps',
    gmapImportApplied: 'Coordinates imported & photo updated from map',
    gmapScrapedApplied: 'Scraped live Google Maps details & photo via Scrapling',
    gmapImportInvalid: 'Could not find a matching Google Maps place or coordinates for that input.',
    gmapScraping: 'Scraping Google Maps...',
    gmapScrapeSpotBtn: 'Scrape Current Spot',
    autoFromMapBtn: 'Auto from Map',
    fetchingCoordImage: 'Syncing map image...',
    sourceStreetMap: 'Street Map',
    sourceSatellite: 'Satellite',
    sourceNearbyPhoto: 'Nearby Photo',
    coordAutoNotice: 'Auto-synced from Google Maps coordinates',
    interactivePinHint: 'Click anywhere on the Hoàn Kiếm map below to pin exact GPS coordinates:',
    signInPrompt: 'Changes save right away in this browser. Sign in with Google to sync publicly.',
    googleSignIn: 'Google Sign-In',
    errPermission: 'Could not sync to cloud. Sign in with Google or try saving again.',
    googleMapsLinkLabel: 'Google Maps Link *',
    googleMapsLinkPlaceholder: 'https://maps.app.goo.gl/... or https://www.google.com/maps/place/...',
    googleMapsLinkHint: 'Paste any Google Maps link — details, hours, price, photos & authentic diner reviews auto-fill immediately.',
    errGoogleMapsUrl: 'Please enter a valid Google Maps link (e.g. https://maps.app.goo.gl/... or https://www.google.com/maps/...).',
    gmapsAutoFillTitle: 'Paste Google Maps Link to Auto-Fill',
    gmapsAutoFillSubtitle: 'Fetches official name, address, Hoàn Kiếm zone, coordinates, hours, price, photos & real Google Maps reviews (never AI-generated).',
    gmapsAutoFillBtn: 'Auto-Fill',
    gmapsAutoFilling: 'Fetching Maps...',
    gmapsAutoFillSuccess: 'Auto-filled verified spot data from Google Maps.',
    gmapsAutoFillPartialNotice: 'Verified name, address, rating, hours & coordinates synced live. Add a photo URL/upload or price range if not listed publicly.',
    gmapsReviewsBadge: 'Authentic Google Maps Diner Reviews',
    gmapsNoFakeReviewsNote: '100% real Google Maps reviews — never AI-generated or fabricated.',
    gmapsReviewsEmptyFreeNote: 'Live review snippets & full gallery for unlisted links require a Google Places API key on the server; zero AI or fake reviews are generated in Free mode.',
    priceRangeLabel: 'Price Range (Optional)',
    priceRangePlaceholder: 'e.g. 40.000 – 80.000 ₫',
    openHoursLabel: 'Opening Hours',
    openHoursPlaceholder: 'e.g. 07:00–22:00',
    phoneLabel: 'Phone',
    websiteLabel: 'Website',
    photoGalleryLabel: 'Spot Photo & Gallery',
    photoGalleryEmptyHint: 'Coordinate street-map preview is used automatically if no restaurant photo URL is set.'
  },
  reviewModal: {
    badge: 'Community Taste Ledger',
    editTitle: 'Edit Your Taste Review',
    writeTitle: 'Write a Community Review',
    signInPrompt: 'Sign in with Google to publish real-time reviews.',
    googleSignIn: 'Google Sign-In',
    targetSpot: 'Target Hoàn Kiếm Spot',
    perspective: 'Your Perspective',
    localTitle: 'Local resident',
    localSub: 'Lives in Hanoi',
    visitorTitle: 'Visitor',
    visitorSub: 'Diner / Traveler',
    ratingScale: 'Rating Scale (0.0 to 5.0)',
    displayName: 'Display Name *',
    displayNamePlaceholder: 'e.g. Nguyễn Minh Tuấn',
    notesLabel: 'Tasting Notes & Review *',
    notesPlaceholder: 'Share broth balance, herb freshness, portion value, or best hour to visit...',
    cancel: 'Cancel',
    saving: 'Saving...',
    saveChanges: 'Save Changes',
    publishReview: 'Publish Review',
    errAuth: 'Please sign in with Google before publishing a review.',
    errAuthor: 'Please enter your display name.',
    errComment: 'Please enter your review and tasting observation.',
    errSave: 'Unable to save review right now. Please try again.',
    errPermission: 'Permission denied. Please sign in with a verified Google account to publish or edit your review.'
  },
  guideModal: {
    streetFoodTitle: 'Hanoi Street Food Etiquette & Condiments',
    curatorTitle: 'Editorial Curator Picks',
    guidelinesTitle: 'RealLocal Ethics & No-Sponsored Manifesto',
    closeGuide: 'Close Guide',
    stoolTitle: 'The Ghế Nhựa (Low Plastic Stool) Philosophy',
    stoolDesc: "Hanoi's most authentic kitchens operate on sidewalk corners and in narrow tubular house alleys (nhà ống). Do not wait to be seated by a host; nod to the cooking matriarch, find an open plastic stool, and place your order directly.",
    garlicTitle: 'Giấm Tỏi (Garlic Vinegar)',
    garlicDesc: 'Crucial for Northern Beef Pho. Add 1-2 spoons of pickled garlic vinegar rather than lime to preserve broth clarity without cloudiness.',
    quayTitle: 'Quẩy (Crispy Fried Crullers)',
    quayDesc: 'Always order a side plate of quẩy to dip into the boiling pho broth. Let it absorb the bone marrow flavors for 10 seconds.',
    kumquatTitle: 'Chanh Quất (Kumquats)',
    kumquatDesc: 'In Bun Cha and Nom stalls, squeeze small fresh kumquats instead of regular limes for an aromatic floral citrus tang.',
    cashTitle: 'Tiền Lẻ (Small Cash)',
    cashDesc: 'Carry small denominations (20k, 50k VND). Most heritage stalls are cash-only or accept VietQR instant transfers.',
    curatorIntro: 'Hand-selected highlights from our independent culinary panel based on generational consistency over 40+ years of uninterrupted operation.',
    viewBtn: 'View',
    pledgeTitle: 'Zero-Commercial Independence Pledge',
    pledgeDesc: 'RealLocal Hoàn Kiếm operates under a strict anti-sponsored charter. No restaurant owner can buy preferred rankings, pay to remove legitimate reviews, or sponsor editorial badges.',
    pledgeBullet1Title: 'Local Weighting:',
    pledgeBullet1Desc: 'Reviews from verified Hanoi residents carry algorithmic weight to counterbalance tourist traps that alter traditional seasoning to cater to foreign palates.',
    pledgeBullet2Title: 'Proof of Dining:',
    pledgeBullet2Desc: 'We audit time-of-day, itemized observations (broth clarity, crunch of quẩy, temperature of skillet) to deter automated review farming.',
    pledgeBullet3Title: 'Community Maintained:',
    pledgeBullet3Desc: "Data is open and freely accessible to preserve Hanoi's UNESCO intangible culinary heritage."
  },
  curators: {
    badge: 'Hoàn Kiếm Steward Guild',
    heading: 'Neighborhood Curators',
    subheading: 'Three Hoàn Kiếm residents and culinary archivists verifying authentic kitchens without paid placement.',
    registerBtn: 'Join Curators',
    verifiedReviewsLabel: 'verified notes',
    emptyTitle: 'No registered curators yet',
    emptyBody: 'Join the Hoàn Kiếm community guild as a Local Guide or Food Reviewer.'
  },
  cta: {
    badge: 'Unsponsored Local Ledger',
    heading: 'Pull up a low stool and leave an honest note.',
    lead: 'Share your real meal experience as a Hanoi local or visitor — your review goes straight to Community Reviews.',
    primaryBtn: 'Write a Review',
    secondaryBtn: 'Or add a missing spot'
  },
  footer: {
    tagline: 'Independent Hoàn Kiếm Culinary Index',
    places: 'Places',
    curators: 'Curators',
    reviews: 'Reviews',
    newsletterHeading: 'Monthly street-food dispatches',
    emailPlaceholder: 'you@example.com',
    subscribeBtn: 'Subscribe',
    subscribedNotice: 'Subscribed to monthly Hoàn Kiếm neighborhood dispatches.',
    invalidEmail: 'Please enter a valid email address.',
    privacyNote: 'Zero spam. Local stall updates and seasonal notes only.',
    zonesColTitle: 'Key Zones',
    directoryColTitle: 'Directory',
    guideColTitle: 'Standards',
    openDirectory: 'Browse All Spots',
    writeReview: 'Write a Review',
    addSpot: 'Add a Food Spot',
    guidelines: 'Zero-Sponsor Charter',
    etiquette: 'Street Food Etiquette',
    copyright: 'RealLocal Hoàn Kiếm · Community-maintained Hanoi guide'
  },
  toasts: {
    filtersReset: 'All filters have been reset.',
    filtersRestored: 'Previous filters restored.',
    undo: 'Undo',
    signedOut: 'Signed out successfully.',
    signOutErr: 'Unable to sign out right now.',
    signInRequiredPlace: 'Please sign in with Google to save places.',
    signInRequiredReview: 'Please sign in with Google to publish a review.',
    signInRequiredDelete: 'Please sign in with Google to delete your review.',
    reviewDeleted: 'Your review has been removed.',
    reviewDeleteErr: 'Unable to delete review right now.',
    popupClosed: 'Google Sign-In popup was closed or blocked.',
    verifyEmailRequired: 'Please verify your email or sign in with Google before saving changes.'
  }
};

const VN_BUNDLE: TranslationBundle = {
  header: {
    edition: 'Phiên bản Hoàn Kiếm',
    places: 'Địa điểm',
    curators: 'Đội ngũ',
    reviews: 'Đánh giá',
    guidelines: 'Nguyên tắc',
    addSpot: 'Thêm quán',
    signInGoogle: 'Đăng nhập Google',
    signInShort: 'Google',
    logout: 'Đăng xuất',
    menuLabel: 'Mở menu điều hướng'
  },
  googleButton: {
    connecting: 'Đang kết nối…',
    connectingLive: 'Đang kết nối với Google…',
    signedIn: 'Đã đăng nhập',
    signedInLive: 'Đã đăng nhập bằng Google'
  },
  hero: {
    title: 'Bản Đồ Ẩm Thực Hoàn Kiếm',
    subtitle: 'Đánh giá từ người dân địa phương & thực khách tại 13 khu vực Hoàn Kiếm.',
    searchPlaceholder: 'Tìm món ăn, tên quán hoặc tên phố...',
    searchAria: 'Tìm kiếm quán ăn',
    clearSearchAria: 'Xóa nội dung tìm kiếm',
    findSpot: 'Tìm quán',
    placesLabel: 'Quán ăn',
    openSlotsLabel: 'Ô trống',
    zonesLabel: '13 Khu vực',
    liveReviewsLabel: 'Đánh giá trực tiếp',
    zoneEyebrow: 'Hoàn Kiếm · 13 Khu Vực Ẩm Thực',
    quickHintLabel: 'Gợi ý:',
    suggestionsLabel: 'Quán & Món Gợi Ý',
    popularSearchesLabel: 'Tìm Kiếm Phổ Biến',
    noSearchMatches: 'Nhấn Tìm quán để lọc danh bạ',
    typewriterLead: 'Bản Đồ Ẩm Thực Hoàn Kiếm cho',
    typewriterChipsLabel: 'Chọn từ khóa món ăn để viết lại tiêu đề',
    typewriterKw1: 'phở bò',
    typewriterKw2: 'cà phê trứng',
    typewriterKw3: 'bún chả',
    typewriterKw4: 'quán đêm'
  },
  filters: {
    all: 'Tất cả',
    places: 'Đã có quán',
    openSlots: 'Ô trống',
    allZones: 'Tất cả 13 khu vực Hoàn Kiếm',
    sortFeatured: 'Thứ tự nổi bật',
    sortRating: 'Điểm cao nhất',
    sortReviews: 'Nhiều đánh giá nhất',
    sortPrice: 'Giá: Thấp đến Cao',
    moreFilters: 'Bộ lọc thêm',
    clear: 'Xóa lọc',
    resultSingular: 'kết quả',
    resultPlural: 'kết quả',
    placesOnlyChip: 'Chỉ quán đã điền',
    openSlotsOnlyChip: 'Chỉ ô trống',
    zoneChipPrefix: 'Khu vực',
    signatureDish: 'Món đặc trưng',
    mealAndCuisine: 'Bữa ăn & Loại hình',
    ratingAndPick: 'Điểm & Đề xuất',
    dietary: 'Chế độ ăn',
    anyRating: 'Mọi mức điểm',
    travelersChoice: "Travelers' Choice",
    quickFoodAll: 'Tất cả món',
    priceBudget: 'Mức giá',
    priceLevel1: '₫ Bình dân (<50k)',
    priceLevel2: '₫₫ Tầm trung',
    priceLevel3: '₫₫₫ Đặc biệt',
    macroFocus: 'Dinh dưỡng (Macro)',
    macroLight: 'Nhẹ bụng ≤ 350 kcal',
    macroHighProtein: 'Giàu đạm 25g+',
    macroLowCarb: 'Ít tinh bột ≤ 35g',
    macroBalanced: 'Cân bằng 350–550',
    macroHearty: 'No lâu 600+ kcal',
    maxBudgetLabel: 'Ngân sách tối đa (VNĐ)',
    maxBudgetAny: 'Mọi mức giá',
    maxCaloriesLabel: 'Calories tối đa',
    minProteinLabel: 'Đạm tối thiểu',
    dailySyncBadge: 'Đồng bộ hằng ngày',
    dailySyncFirecrawl: 'Firecrawl hằng ngày',
    dailySyncRefreshing: 'Đang cập nhật…',
    dailySyncRefreshBtn: 'Cập nhật hôm nay',
    cuisineGroup: 'Ẩm thực & Loại hình',
    mealPeriodsGroup: 'Khung giờ ăn',
    badgesGroup: 'Danh hiệu cộng đồng',
    rating48MustTry: '4.8+ ★ Nên thử',
    badgeLocalFavorite: 'Quán quen địa phương',
    badgeHeritageLegend: 'Di sản lâu đời',
    badgeBestOfBest: 'Xuất sắc nhất',
    badgeLakeLegend: 'Huyền thoại Bờ Hồ',
    zoneStripLabel: 'Khu Vực Hoàn Kiếm',
    zoneFilterActive: 'Đang lọc'
  },
  directory: {
    heading: 'Khám Phá & Chọn Quán',
    subtitleSuffix: 'địa điểm & ô trống. Xem bản đồ và danh sách song song, bấm vào quán để xem chi tiết & macro.',
    swipeHint: 'Bấm pin hoặc dòng để đồng bộ',
    swipeMode: 'Vuốt thẻ',
    gridMode: 'Lưới',
    mapMode: 'Bản đồ & Danh sách',
    azMode: 'A–Z',
    mapListToggle: 'Danh sách',
    mapShowToggle: 'Bản đồ',
    mapAttributionLabel: 'OpenStreetMap · OpenFreeMap',
    quickJump: 'Nhảy nhanh',
    openSlotsBucket: 'Ô trống',
    commandPaletteBtn: 'Tìm nhanh',
    zoneStripsHeading: 'Khám Phá Theo Dải Khu Vực',
    zoneStripsSub: 'Chạm vào từng khu vực Hoàn Kiếm để mở rộng quán tiêu biểu và lọc nhanh danh bạ.',
    zoneStripsExplore: 'Lọc khu vực',
    spotsCountLabel: 'quán',
    nextOpenSlot: 'Tới ô trống tiếp',
    addSpot: 'Thêm quán',
    emptyTitle: 'Không có địa điểm hoặc ô trống nào khớp bộ lọc',
    emptyBody: 'Hãy xóa bộ lọc đang chọn hoặc chuyển sang Tất cả để xem lại toàn bộ danh sách.',
    resetAll: 'Đặt lại tất cả bộ lọc',
    slotLabel: 'Ô',
    openSlotTitle: 'Ô trống',
    openSlotHint: 'Chọn ô này để thêm quán ăn tại {zone} kèm món và macro đơn giản.',
    addPlaceAndFood: 'Thêm Quán & Món',
    mustTry: 'Nên thử',
    mapLink: 'Bản đồ',
    detailsAndMacros: 'Chi tiết & Macro',
    reviewBtn: 'Đánh giá',
    editAria: 'Chỉnh sửa',
    editPhotoAria: 'Chỉnh sửa ảnh cho',
    prevAria: 'Địa điểm trước',
    nextAria: 'Địa điểm tiếp theo',
    pickRandom: 'Chọn ngẫu nhiên'
  },
  commandPalette: {
    title: 'Tìm Nhanh & Thao Tác',
    placeholder: 'Gõ tên quán, món ăn hoặc phố ở Hoàn Kiếm...',
    empty: 'Không tìm thấy quán ăn hoặc thao tác phù hợp.',
    quickActionsLabel: 'Thao tác nhanh',
    spotsLabel: 'Quán ăn & Món ngon',
    actionRandom: 'Chọn ngẫu nhiên 1 quán',
    actionReview: 'Viết đánh giá mới',
    actionAddSpot: 'Thêm quán ăn mới',
    actionLang: 'Switch to English',
    hintEsc: 'ESC để đóng',
    hintNav: '↑↓ di chuyển · ↵ mở'
  },
  reviews: {
    heading: 'Đánh Giá Cộng Đồng',
    liveSync: 'Trực tiếp • Đồng bộ thời gian thực',
    writeReview: 'Viết đánh giá',
    allTab: 'Tất cả',
    localPicksTab: 'Người Hà Nội chọn',
    dinerReviewsTab: 'Đánh giá thực khách',
    emptyPrompt: 'Hãy là người đầu tiên viết đánh giá',
    forPlace: 'Tại:',
    edit: 'Sửa',
    delete: 'Xóa',
    localResident: 'Người Hà Nội',
    visitor: 'Thực khách',
    verifiedDiner: 'Thực khách đã xác thực',
    showMore: 'Xem thêm đánh giá',
    showLess: 'Thu gọn',
    sortLabel: 'Sắp xếp đánh giá',
    sortRecent: 'Mới nhất',
    sortWorstToBest: 'Thấp → Cao (1★–5★)',
    sortBestToWorst: 'Cao → Thấp (5★–1★)',
    tierAll: 'Mọi mức sao',
    tierLow: '1–2★ Thấp',
    tierMid: '3★ Trung bình',
    tierHigh: '4–5★ Tốt',
    noTierMatches: 'Chưa có đánh giá nào ở mức sao này.',
    langAll: 'Tất cả ngôn ngữ',
    langVn: 'Mục Tiếng Việt (VN)',
    langEn: 'Mục Tiếng Anh & Khác (EN)',
    vnSectionTitle: 'Đánh giá Tiếng Việt (VN)',
    enSectionTitle: 'Đánh giá Tiếng Anh & Quốc tế (EN)',
    noLangMatches: 'Chưa có đánh giá nào trong mục ngôn ngữ và mức sao này.',
    popoutReview: 'Mở Pop-out',
    popoutAllReviews: 'Mở cửa sổ đánh giá',
    backToDirectory: 'Quay lại Danh bạ',
    closePopout: 'Đóng cửa sổ',
    allPlacesLabel: 'Tất cả quán tại Hoàn Kiếm',
    webUserBadge: 'Người dùng web',
    webUsersPriorityNote: 'Ưu tiên đánh giá từ mọi người dùng trên web này (cả người dân & du khách) — đánh giá riêng của quán & món ăn nằm trong mục Chi tiết.',
    placeDishReviewsTitle: 'Đánh giá quán & món ăn',
    webUserReviewsTab: 'Người dùng web',
    sourceAllTab: 'Tất cả (Ưu tiên người dùng web)',
    sourceWebUsersTab: 'Người dùng web',
    sourcePlaceDishTab: 'Đánh giá quán & món',
    openMoreInNewTab: 'Xem thêm đánh giá (tab mới)',
    openGoogleMapsReviews: 'Xem thêm trên Google Maps',
    webUserEmptyTitle: 'Hãy là người dùng web đầu tiên chia sẻ đánh giá',
    webUserEmptyBody: 'Bất kỳ ai ghé trang web này — người Hà Nội hay du khách — đều có thể chia sẻ trải nghiệm thực tế tại đây. Đánh giá riêng của từng quán & món ăn nằm trong ô Chi tiết.',
    browsePlaceReviewsNewTab: 'Xem toàn bộ đánh giá quán ở tab mới'
  },
  starRating: {
    tier0: 'Chạm vào sao để chấm điểm',
    tier1: 'Chưa ưng ý',
    tier2: 'Tạm ổn',
    tier3: 'Khá ngon',
    tier4: 'Rất ngon',
    tier5: 'Xuất sắc!',
    rateStarAria: 'Chấm {n} trên 5 sao'
  },
  popoutModal: {
    badge: 'Đánh Giá Cộng Đồng',
    focusBadge: 'Đánh Giá Đang Chọn',
    clearFocus: 'Xem tất cả đánh giá',
    searchPlaceholder: 'Tìm nhận xét, món ăn hoặc tác giả...',
    allSpots: 'Tất cả quán tại Hoàn Kiếm',
    close: 'Đóng',
    totalCountLabel: 'đánh giá',
    noMatches: 'Chưa có đánh giá nào khớp bộ lọc hiện tại.',
    resetFilters: 'Đặt lại bộ lọc'
  },
  tasteForm: {
    heading: 'Viết Đánh Giá',
    signInPrompt: 'Đăng nhập Google để đăng đánh giá trực tiếp',
    signInBtn: 'Đăng nhập với Google',
    targetRestaurant: 'Quán ăn đánh giá',
    perspective: 'Góc nhìn của bạn',
    localTitle: 'Người Hà Nội',
    localSub: 'Sống tại Hà Nội',
    visitorTitle: 'Thực khách / Du khách',
    visitorSub: 'Người trải nghiệm ẩm thực',
    ratingLabel: 'Điểm đánh giá (0.0 đến 5.0)',
    displayName: 'Tên hiển thị',
    displayNamePlaceholder: 'Tên hiển thị Google của bạn',
    reviewNotes: 'Nhận xét món ăn',
    reviewNotesPlaceholder: 'Chia sẻ cảm nhận về hương vị, quán ăn...',
    publish: 'Đăng đánh giá',
    publishing: 'Đang đăng...',
    errComment: 'Vui lòng nhập nhận xét hoặc cảm nhận món ăn.',
    errAuthor: 'Vui lòng nhập tên hiển thị.',
    errPlaceId: 'Mã quán ăn không hợp lệ.',
    errSubmit: 'Chưa thể đăng đánh giá lúc này.'
  },
  placeDetail: {
    blankSlotBadge: 'Ô Quán & Món Ăn Trống',
    blankSlotTitle: 'Ô Quán & Món Ăn Trống',
    blankZoneLabel: 'Khu vực:',
    blankNameLabel: 'Tên quán:',
    blankNameValue: '— (chưa có)',
    blankMacrosLabel: 'Món & Macro:',
    blankMacrosValue: '— (Calories, Protein, Carbs, Fat còn trống)',
    close: 'Đóng',
    addPlaceAndFood: 'Thêm Quán & Món',
    spotPrefix: 'Vị trí',
    mustTry: 'Nên thử',
    reviewsWord: 'đánh giá',
    placeDetails: 'Thông Tin Quán',
    editPhoto: 'Đổi ảnh',
    edit: 'Chỉnh sửa',
    address: 'Địa chỉ',
    hours: 'Giờ mở cửa',
    hoursFallback: '07:00 - 21:30 Hằng ngày',
    price: 'Mức giá',
    contact: 'Liên hệ',
    coordinates: 'Tọa độ',
    foodMacros: 'Macro Món Ăn',
    ingredientsToggle: 'Thành phần & Ghi chú VDD',
    hideIngredients: 'Thu gọn thành phần',
    ingredientsEmpty: 'Ước tính macro 1 khẩu phần do cộng đồng Hoàn Kiếm tổng hợp.',
    calories: 'Calories',
    protein: 'Đạm (Protein)',
    carbs: 'Tinh bột (Carbs)',
    fat: 'Chất béo (Fat)',
    communityReviews: 'Đánh Giá Cộng Đồng',
    embeddedMap: 'Bản Đồ Nhúng',
    staticMapTab: 'Bản đồ tĩnh',
    liveEmbedTab: 'Google Maps trực tiếp',
    staticMapBadge: 'Bản đồ tĩnh từ link quán',
    openGoogleMaps: 'Mở trên Google Maps',
    popoutGoogleMaps: 'Mở trên Google Maps',
    directions: 'Chỉ đường chi tiết',
    writeReview: 'Viết đánh giá'
  },
  placeModal: {
    registryBadge: 'Danh Bạ Ẩm Thực Hoàn Kiếm',
    fillSlotTitle: 'Điền Ô Địa Điểm',
    editSpotTitle: 'Chỉnh sửa',
    addSpotTitle: 'Thêm Quán Ăn Hoàn Kiếm',
    spotName: 'Tên quán *',
    spotNamePlaceholder: 'VD: Phở Gia Truyền Bát Đàn',
    featuredDish: 'Món ăn đặc trưng *',
    featuredDishPlaceholder: 'VD: Bún bò Huế / Phở bò',
    streetAddress: 'Địa chỉ tại Hoàn Kiếm *',
    streetAddressPlaceholder: 'VD: 39 Nguyễn Hữu Huân, Hàng Bạc',
    districtZone: 'Khu vực *',
    simpleMacrosTitle: 'Macro Món Ăn Đơn Giản (Tùy chọn)',
    perServing: 'Trên 1 phần ăn',
    caloriesLabel: 'Calories (kcal)',
    proteinLabel: 'Protein (g)',
    carbsLabel: 'Carbs (g)',
    fatLabel: 'Fat (g)',
    coordsTitle: 'Tọa độ Hoàn Kiếm (Vĩ độ 21.0200–21.0420, Kinh độ 105.8400–105.8620)',
    radarPreview: 'Xem trước ghim:',
    latitude: 'Vĩ độ (21.0200 – 21.0420)',
    longitude: 'Kinh độ (105.8400 – 105.8620)',
    ratingLabel: 'Điểm Google Maps / Ban đầu (0.0 đến 5.0)',
    mealPeriods: 'Khung giờ ăn',
    priceLevel: 'Mức giá',
    cuisines: 'Loại ẩm thực',
    dishTags: 'Nhãn món ăn',
    dietaryOptions: 'Tùy chọn ăn uống',
    badges: 'Danh hiệu cộng đồng',
    summaryLabel: 'Ghi chú hương vị (Tùy chọn)',
    summaryPlaceholder: 'VD: Nước dùng ninh xương trong 14 tiếng, ăn kèm quẩy giòn...',
    cancel: 'Hủy',
    saving: 'Đang lưu...',
    saveSlot: 'Lưu Quán & Món',
    updateSpot: 'Cập nhật quán',
    saveSpot: 'Lưu quán vào danh bạ',
    errName: 'Vui lòng nhập tên quán ăn.',
    errDish: 'Vui lòng nhập món ăn đặc trưng.',
    errAddress: 'Vui lòng nhập địa chỉ tại Hoàn Kiếm.',
    errCoords: 'Tọa độ phải nằm trong phạm vi Hoàn Kiếm (Vĩ độ 21.0200–21.0420, Kinh độ 105.8400–105.8620).',
    errMeals: 'Vui lòng chọn ít nhất một khung giờ ăn.',
    errSave: 'Chưa thể lưu địa điểm lúc này. Vui lòng thử lại.',
    placeImageTitle: 'Ảnh Quán & Trình Chỉnh Sửa',
    uploadPhoto: 'Tải ảnh lên',
    pasteImageUrl: 'Hoặc dán URL ảnh',
    imageUrlPlaceholder: 'https://... hoặc chọn ảnh từ thiết bị',
    dragToReposition: 'Kéo ảnh để căn khung',
    zoomLabel: 'Thu phóng',
    rotateLabel: 'Xoay 90°',
    brightnessLabel: 'Độ sáng',
    resetImage: 'Đặt lại',
    applyCrop: 'Áp dụng',
    photoApplied: 'Đã cắt ảnh',
    errImageProcess: 'Không thể chỉnh sửa liên kết ngoài do giới hạn bảo mật trình duyệt. Hãy tải ảnh từ máy để cắt/chỉnh sáng.',
    customDishPlaceholder: 'Thêm món mới (VD: Chè sen)...',
    addDishBtn: 'Thêm',
    gmapImportLabel: 'Quét từ Google Maps (Liên kết, Tên quán hoặc Tọa độ)',
    gmapImportPlaceholder: 'Dán link Google Maps, tên quán (VD: Phở Bát Đàn) hoặc vĩ độ, kinh độ',
    gmapImportApply: 'Quét Maps',
    gmapImportOpen: 'Mở Google Maps',
    gmapImportApplied: 'Đã lấy tọa độ & cập nhật ảnh từ bản đồ',
    gmapScrapedApplied: 'Đã quét dữ liệu & ảnh thực tế từ Google Maps bằng Scrapling',
    gmapImportInvalid: 'Không tìm thấy địa điểm hoặc tọa độ Google Maps hợp lệ từ thông tin đó.',
    gmapScraping: 'Đang quét Google Maps...',
    gmapScrapeSpotBtn: 'Quét theo tên quán',
    autoFromMapBtn: 'Ảnh từ tọa độ',
    fetchingCoordImage: 'Đang lấy ảnh bản đồ...',
    sourceStreetMap: 'Bản đồ phố',
    sourceSatellite: 'Vệ tinh',
    sourceNearbyPhoto: 'Ảnh gần đây',
    coordAutoNotice: 'Tự động tạo từ tọa độ Google Maps',
    interactivePinHint: 'Nhấp lên bản đồ Hoàn Kiếm bên dưới để ghim tọa độ GPS chính xác:',
    signInPrompt: 'Thay đổi sẽ được lưu ngay trên trình duyệt. Đăng nhập Google để đồng bộ công khai.',
    googleSignIn: 'Đăng nhập Google',
    errPermission: 'Chưa thể đồng bộ đám mây. Hãy đăng nhập Google hoặc thử lưu lại.',
    googleMapsLinkLabel: 'Liên kết Google Maps *',
    googleMapsLinkPlaceholder: 'https://maps.app.goo.gl/... hoặc https://www.google.com/maps/place/...',
    googleMapsLinkHint: 'Chỉ cần dán link Google Maps — tên chuẩn, địa chỉ, khu vực, giờ mở cửa, giá, ảnh & đánh giá thật sẽ tự động điền.',
    errGoogleMapsUrl: 'Vui lòng nhập liên kết Google Maps hợp lệ (VD: https://maps.app.goo.gl/... hoặc https://www.google.com/maps/...).',
    gmapsAutoFillTitle: 'Dán link Google Maps để tự động điền chuẩn',
    gmapsAutoFillSubtitle: 'Tự động lấy tên quán, địa chỉ, khu vực Hoàn Kiếm, tọa độ, giờ mở cửa, giá, hình ảnh & đánh giá thực tế (KHÔNG review ảo/AI).',
    gmapsAutoFillBtn: 'Tự động điền',
    gmapsAutoFilling: 'Đang lấy từ Maps...',
    gmapsAutoFillSuccess: 'Đã tự động điền thông tin chuẩn từ Google Maps!',
    gmapsAutoFillPartialNotice: 'Đã đồng bộ tên chuẩn, địa chỉ, điểm sao, giờ mở cửa & tọa độ từ Google Maps. Bạn có thể bổ sung ảnh hoặc khoảng giá bên dưới nếu quán chưa công khai.',
    gmapsReviewsBadge: 'Đánh giá thực tế từ Google Maps',
    gmapsNoFakeReviewsNote: 'Chỉ dùng đánh giá thật từ thực khách — tuyệt đối KHÔNG tạo review giả/AI.',
    gmapsReviewsEmptyFreeNote: 'Ở chế độ miễn phí (chưa gắn Google Places API key), link quán mới chưa tải sẵn nội dung bình luận chi tiết & album ảnh từ Google; hệ thống tuyệt đối không tự tạo review ảo.',
    priceRangeLabel: 'Khoảng giá thực tế (Tùy chọn)',
    priceRangePlaceholder: 'VD: 40.000 – 80.000 ₫',
    openHoursLabel: 'Giờ mở cửa',
    openHoursPlaceholder: 'VD: 07:00–22:00',
    phoneLabel: 'Số điện thoại',
    websiteLabel: 'Website',
    photoGalleryLabel: 'Hình ảnh quán & Album',
    photoGalleryEmptyHint: 'Tự động dùng ảnh bản đồ theo tọa độ nếu chưa thêm ảnh quán.'
  },
  reviewModal: {
    badge: 'Sổ Tay Cộng Đồng',
    editTitle: 'Chỉnh Sửa Đánh Giá',
    writeTitle: 'Viết Đánh Giá Cộng Đồng',
    signInPrompt: 'Đăng nhập Google để đăng đánh giá thời gian thực.',
    googleSignIn: 'Đăng nhập Google',
    targetSpot: 'Địa điểm tại Hoàn Kiếm',
    perspective: 'Góc nhìn của bạn',
    localTitle: 'Người Hà Nội',
    localSub: 'Sống tại Hà Nội',
    visitorTitle: 'Thực khách',
    visitorSub: 'Du khách / Thực khách',
    ratingScale: 'Thang điểm (0.0 đến 5.0)',
    displayName: 'Tên hiển thị *',
    displayNamePlaceholder: 'VD: Nguyễn Minh Tuấn',
    notesLabel: 'Nhận xét & Đánh giá *',
    notesPlaceholder: 'Chia sẻ độ đậm đà nước dùng, rau sống, khẩu phần hoặc khung giờ nên ghé...',
    cancel: 'Hủy',
    saving: 'Đang lưu...',
    saveChanges: 'Lưu thay đổi',
    publishReview: 'Đăng đánh giá',
    errAuth: 'Vui lòng đăng nhập Google trước khi đăng đánh giá.',
    errAuthor: 'Vui lòng nhập tên hiển thị.',
    errComment: 'Vui lòng nhập nội dung đánh giá.',
    errSave: 'Chưa thể lưu đánh giá lúc này. Vui lòng thử lại.',
    errPermission: 'Không có quyền truy cập. Vui lòng đăng nhập tài khoản Google đã xác minh để đăng hoặc sửa đánh giá.'
  },
  guideModal: {
    streetFoodTitle: 'Văn Hóa Ẩm Thực Vỉa Hè & Gia Vị Hà Nội',
    curatorTitle: 'Lựa Chọn Biên Tập Viên',
    guidelinesTitle: 'Cam Kết Độc Lập & Không Tài Trợ RealLocal',
    closeGuide: 'Đóng hướng dẫn',
    stoolTitle: 'Văn Hóa Ghế Nhựa Vỉa Hè',
    stoolDesc: 'Nhiều hàng ăn lâu đời nhất Hà Nội nằm ở góc phố nhỏ hoặc trong ngõ nhà ống. Bạn chỉ cần gật đầu chào chủ quán, chọn một chiếc ghế nhựa trống và gọi món trực tiếp.',
    garlicTitle: 'Giấm Tỏi',
    garlicDesc: 'Gia vị không thể thiếu cho phở bò Bắc. Thêm 1-2 thìa giấm tỏi thay vì chanh giúp giữ trọn vị thanh và độ trong của nước dùng.',
    quayTitle: 'Quẩy Nóng Giòn',
    quayDesc: 'Gọi thêm đĩa quẩy nhúng vào bát phở đang sôi để thưởng thức vị béo giòn hòa quyện cùng nước dùng xương.',
    kumquatTitle: 'Quất Tươi',
    kumquatDesc: 'Với bún chả và nộm, vắt vài giọt quất tươi tạo hương thơm thanh dịu đặc trưng hơn chanh thường.',
    cashTitle: 'Tiền Lẻ & VietQR',
    cashDesc: 'Nên chuẩn bị mệnh giá nhỏ (20k, 50k VND). Phần lớn quán truyền thống nhận tiền mặt hoặc chuyển khoản VietQR.',
    curatorIntro: 'Những điểm đến tiêu biểu được chọn lọc dựa trên sự ổn định hương vị suốt hàng chục năm.',
    viewBtn: 'Xem',
    pledgeTitle: 'Cam Kết Độc Lập Phi Thương Mại',
    pledgeDesc: 'RealLocal Hoàn Kiếm hoạt động theo nguyên tắc không nhận tài trợ. Không quán ăn nào có thể mua thứ hạng ưu tiên hay trả tiền để xóa đánh giá hợp lệ.',
    pledgeBullet1Title: 'Trọng số người địa phương:',
    pledgeBullet1Desc: 'Đánh giá từ người dân sống tại Hà Nội giúp cân bằng góc nhìn về hương vị truyền thống nguyên bản.',
    pledgeBullet2Title: 'Kiểm chứng trải nghiệm thật:',
    pledgeBullet2Desc: 'Ưu tiên những nhận xét cụ thể về món ăn, khung giờ phục vụ và chất lượng chế biến.',
    pledgeBullet3Title: 'Cộng đồng cùng duy trì:',
    pledgeBullet3Desc: 'Dữ liệu mở, dễ tiếp cận nhằm lưu giữ nét đẹp ẩm thực khu vực Hoàn Kiếm.'
  },
  curators: {
    badge: 'Hội Đồng Thẩm Định Hoàn Kiếm',
    heading: 'Đội Ngũ Gìn Giữ Bản Địa',
    subheading: 'Những người dân Hoàn Kiếm và nhà lưu trữ ẩm thực kiểm chứng quán thật, nói không với tài trợ.',
    registerBtn: 'Đăng ký đóng góp',
    verifiedReviewsLabel: 'đánh giá xác thực',
    emptyTitle: 'Chưa có thành viên đóng góp',
    emptyBody: 'Tham gia cộng đồng Hoàn Kiếm với vai trò Người địa phương hoặc Thực khách đánh giá.'
  },
  cta: {
    badge: 'Sổ Tay Độc Lập Hoàn Kiếm',
    heading: 'Chia sẻ cảm nhận thật từ góc phố quen của bạn.',
    lead: 'Mọi người dùng trên trang web này — người Hà Nội hay du khách — đều có thể đăng đánh giá trực tiếp lên Đánh Giá Cộng Đồng.',
    primaryBtn: 'Viết Đánh Giá',
    secondaryBtn: 'Hoặc thêm quán mới'
  },
  footer: {
    tagline: 'Danh Bạ Ẩm Thực Độc Lập Hoàn Kiếm',
    places: 'Địa điểm',
    curators: 'Đội ngũ',
    reviews: 'Đánh giá',
    newsletterHeading: 'Nhận bản tin ẩm thực phố cổ',
    emailPlaceholder: 'ban@example.com',
    subscribeBtn: 'Đăng ký',
    subscribedNotice: 'Đã đăng ký nhận bản tin ẩm thực Hoàn Kiếm hằng tháng.',
    invalidEmail: 'Vui lòng nhập địa chỉ email hợp lệ.',
    privacyNote: 'Không thư rác. Chỉ cập nhật quán mới và ghi chú theo mùa.',
    zonesColTitle: 'Khu Vực Nổi Bật',
    directoryColTitle: 'Danh Bạ',
    guideColTitle: 'Tiêu Chuẩn',
    openDirectory: 'Xem tất cả quán',
    writeReview: 'Viết đánh giá',
    addSpot: 'Thêm quán ăn mới',
    guidelines: 'Cam kết không tài trợ',
    etiquette: 'Văn hóa ăn vỉa hè',
    copyright: 'RealLocal Hoàn Kiếm · Cẩm nang ẩm thực cộng đồng Hà Nội'
  },
  toasts: {
    filtersReset: 'Đã đặt lại tất cả bộ lọc.',
    filtersRestored: 'Đã khôi phục bộ lọc trước đó.',
    undo: 'Hoàn tác',
    signedOut: 'Đã đăng xuất thành công.',
    signOutErr: 'Không thể đăng xuất lúc này.',
    signInRequiredPlace: 'Vui lòng đăng nhập Google để lưu địa điểm.',
    signInRequiredReview: 'Vui lòng đăng nhập Google để đăng đánh giá.',
    signInRequiredDelete: 'Vui lòng đăng nhập Google để xóa đánh giá.',
    reviewDeleted: 'Đã xóa đánh giá của bạn.',
    reviewDeleteErr: 'Không thể xóa đánh giá lúc này.',
    popupClosed: 'Cửa sổ đăng nhập Google đã bị đóng hoặc chặn.',
    verifyEmailRequired: 'Vui lòng xác minh email hoặc đăng nhập Google trước khi lưu thay đổi.'
  }
};

export function getTranslations(lang: Language): TranslationBundle {
  return lang === 'vn' ? VN_BUNDLE : EN_BUNDLE;
}

export function translateMealLabel(meal: MealType, lang: Language): string {
  if (lang === 'en') return meal;
  switch (meal) {
    case 'Breakfast':
      return 'Bữa sáng';
    case 'Lunch':
      return 'Bữa trưa';
    case 'Dinner':
      return 'Bữa tối';
    default:
      return meal;
  }
}

export function translateCuisineLabel(cuisine: string, lang: Language): string {
  if (lang === 'en') return cuisine;
  switch (cuisine) {
    case 'Vietnamese':
      return 'Món Việt';
    case 'Street Food':
      return 'Đường phố';
    case 'Cafe':
      return 'Cà phê';
    case 'Soups':
      return 'Món nước';
    case 'Dessert':
      return 'Tráng miệng';
    case 'Specialty':
      return 'Đặc sản';
    case 'Healthy':
      return 'Thanh đạm';
    case 'Indian':
      return 'Món Ấn Độ';
    case 'Asian':
      return 'Món Á';
    case 'Seafood':
      return 'Hải sản & Ốc';
    case 'Snacks':
      return 'Ăn vặt';
    case 'Bakery':
      return 'Tiệm bánh';
    case 'Fine Dining':
      return 'Fine Dining';
    case 'Heritage Beverage':
      return 'Đồ uống truyền thống';
    default:
      return cuisine;
  }
}

export function translateDietaryLabel(dietary: string, lang: Language): string {
  if (lang === 'en') return dietary;
  switch (dietary) {
    case 'Vegetarian Friendly':
      return 'Có món chay';
    case 'Vegan Options':
      return 'Thuần chay';
    case 'Halal':
      return 'Halal';
    case 'Gluten Free Options':
      return 'Không gluten';
    default:
      return dietary;
  }
}

export function translateRoleLabel(role: ReviewerRole, lang: Language): string {
  if (lang === 'en') return role;
  return role === 'Local resident' ? 'Người Hà Nội' : 'Thực khách';
}

export function formatZoneOptionLabel(zone: { value: Zone; label: string }, lang: Language): string {
  if (lang === 'en') return zone.label;
  if (zone.value === 'Old Quarter') return 'Phố Cổ (Old Quarter)';
  if (zone.value === 'Lake Area') return 'Khu vực Bờ Hồ (Lake Area)';
  if (zone.value === 'French Quarter') return 'Khu Phố Pháp (French Quarter)';
  return zone.label;
}

export function formatReviewCountLabel(count: number, lang: Language): string {
  const safe = Math.max(0, Math.round(Number.isFinite(count) ? count : 0));
  if (lang === 'vn') {
    return `${safe.toLocaleString('vi-VN')} đánh giá`;
  }
  return `${safe.toLocaleString('en-US')} ${safe === 1 ? 'review' : 'reviews'}`;
}

const GOOGLE_CATEGORY_EN_MAP: Record<string, string> = {
  'quán cà phê': 'Coffee Shop',
  'nhà hàng phở': 'Pho Restaurant',
  'nhà hàng việt nam': 'Vietnamese Restaurant',
  'nhà hàng': 'Restaurant',
  'quán mì': 'Noodle Shop',
  'nhà hàng tráng miệng': 'Dessert Shop',
  'cửa hàng bán đồ tráng miệng': 'Dessert Shop',
  'quán ăn nhỏ': 'Local Eatery',
  'quán ăn': 'Local Eatery',
  'tiệm bánh': 'Bakery',
  'cửa hàng bánh mì': 'Banh Mi Shop',
  'cửa hàng sandwich': 'Banh Mi & Sandwich Shop',
  'nhà hàng cao cấp': 'Fine Dining',
  'gian hàng rong': 'Street Food Stall',
  'nhà hàng món chay': 'Vegetarian Restaurant',
  'nhà hàng chay': 'Vegetarian Restaurant',
  'nhà hàng ấn độ': 'Indian Restaurant',
  'cửa hàng kem': 'Ice Cream Shop',
  'quán trà': 'Tea House',
  'quán bún': 'Noodle Stall',
  'quán cháo': 'Porridge Stall',
  'quán ốc': 'Snail & Seafood Stall'
};

export function translateGoogleCategory(
  category: string | undefined | null,
  lang: Language
): string {
  const raw = (category || '').trim();
  if (!raw) return '';
  if (lang === 'vn') return raw;
  const mapped = GOOGLE_CATEGORY_EN_MAP[raw.toLowerCase()];
  if (mapped) return mapped;
  return raw;
}

export function formatOpenHours(hours: string | undefined | null, lang: Language): string {
  const raw = (hours || '').trim();
  if (!raw) return '';
  if (lang === 'vn') return raw;
  return raw
    .replace(/\bThứ Hai\b/gi, 'Mon')
    .replace(/\bThứ Ba\b/gi, 'Tue')
    .replace(/\bThứ Tư\b/gi, 'Wed')
    .replace(/\bThứ Năm\b/gi, 'Thu')
    .replace(/\bThứ Sáu\b/gi, 'Fri')
    .replace(/\bThứ Bảy\b/gi, 'Sat')
    .replace(/\bChủ Nhật\b/gi, 'Sun')
    .replace(/\bT2\b/g, 'Mon')
    .replace(/\bT3\b/g, 'Tue')
    .replace(/\bT4\b/g, 'Wed')
    .replace(/\bT5\b/g, 'Thu')
    .replace(/\bT6\b/g, 'Fri')
    .replace(/\bT7\b/g, 'Sat')
    .replace(/\bCN\b/g, 'Sun')
    .replace(/\bHằng ngày\b/gi, 'Daily')
    .replace(/\bMở cửa cả ngày\b/gi, 'Open 24h')
    .replace(/\bĐang mở cửa\b/gi, 'Open now')
    .replace(/\bĐóng cửa\b/gi, 'Closed');
}

export function formatRelativeTimeLabel(
  rawTime: string | undefined | null,
  lang: Language
): string {
  const raw = (rawTime || '').trim();
  if (!raw) return lang === 'vn' ? 'Vừa xong' : 'Just now';

  const prefixMatch = raw.match(/^(Google Maps\s*[•·-]\s*)(.+)$/i);
  const prefix = prefixMatch ? 'Google Maps · ' : '';
  let core = (prefixMatch ? prefixMatch[2] : raw)
    .replace(/^Thời gian chỉnh sửa:\s*/i, '')
    .replace(/^Edited\s+/i, '')
    .trim();

  if (lang === 'en') {
    if (/^vừa xong$/i.test(core)) return `${prefix}Just now`;
    core = core
      .replace(/^một\s+phút\s+trước$/i, '1 minute ago')
      .replace(/^(\d+)\s+phút\s+trước$/i, '$1 minutes ago')
      .replace(/^một\s+giờ\s+trước$/i, '1 hour ago')
      .replace(/^(\d+)\s+giờ\s+trước$/i, '$1 hours ago')
      .replace(/^một\s+ngày\s+trước$/i, '1 day ago')
      .replace(/^(\d+)\s+ngày\s+trước$/i, '$1 days ago')
      .replace(/^một\s+tuần\s+trước$/i, '1 week ago')
      .replace(/^(\d+)\s+tuần\s+trước$/i, '$1 weeks ago')
      .replace(/^một\s+tháng\s+trước$/i, '1 month ago')
      .replace(/^(\d+)\s+tháng\s+trước$/i, '$1 months ago')
      .replace(/^một\s+năm\s+trước$/i, '1 year ago')
      .replace(/^(\d+)\s+năm\s+trước$/i, '$1 years ago')
      .replace(/^cập\s+nhật\s+(.+)$/i, 'Updated $1')
      .replace(/^a\s+(week|month|year|day|hour|minute)\s+ago$/i, '1 $1 ago');
    return `${prefix}${core}`;
  }

  // VN mode
  if (/^just now$/i.test(core)) return `${prefix}Vừa xong`;
  if (/^(\d+)m ago$/i.test(core)) return `${prefix}${core.replace(/^(\d+)m ago$/i, '$1 phút trước')}`;
  if (/^(\d+)h ago$/i.test(core)) return `${prefix}${core.replace(/^(\d+)h ago$/i, '$1 giờ trước')}`;
  if (/^(\d+)d ago$/i.test(core)) return `${prefix}${core.replace(/^(\d+)d ago$/i, '$1 ngày trước')}`;
  core = core
    .replace(/^(?:a|1)\s+minute\s+ago$/i, '1 phút trước')
    .replace(/^(\d+)\s+minutes?\s+ago$/i, '$1 phút trước')
    .replace(/^(?:a|1)\s+hour\s+ago$/i, '1 giờ trước')
    .replace(/^(\d+)\s+hours?\s+ago$/i, '$1 giờ trước')
    .replace(/^(?:a|1)\s+day\s+ago$/i, '1 ngày trước')
    .replace(/^(\d+)\s+days?\s+ago$/i, '$1 ngày trước')
    .replace(/^(?:a|1)\s+week\s+ago$/i, '1 tuần trước')
    .replace(/^(\d+)\s+weeks?\s+ago$/i, '$1 tuần trước')
    .replace(/^(?:a|1)\s+month\s+ago$/i, '1 tháng trước')
    .replace(/^(\d+)\s+months?\s+ago$/i, '$1 tháng trước')
    .replace(/^(?:a|1)\s+year\s+ago$/i, '1 năm trước')
    .replace(/^(\d+)\s+years?\s+ago$/i, '$1 năm trước')
    .replace(/^updated\s+(.+)$/i, 'Cập nhật $1')
    .replace(/^Verified$/i, 'Đã xác thực');
  return `${prefix}${core}`;
}

export function formatPriceLevelLabel(priceLevel: PriceLevel, lang: Language): string {
  const level = Math.min(3, Math.max(1, priceLevel)) as PriceLevel;
  if (lang === 'vn') {
    if (level === 1) return 'Bình dân vỉa hè';
    if (level === 2) return 'Tầm trung phố cổ';
    return 'Đặc sản / Nhà hàng';
  }
  if (level === 1) return 'Street-Level Value';
  if (level === 2) return 'Mid-Range Heritage';
  return 'Specialty Dining';
}

export function formatVndCompact(vnd: number, lang: Language): string {
  const safe = Math.max(0, Math.round(vnd));
  if (safe >= 1000000) {
    const m = (safe / 1000000).toFixed(1).replace(/\.0$/, '');
    return lang === 'vn' ? `${m}tr ₫` : `${m}M ₫`;
  }
  if (safe >= 1000) {
    return `${Math.round(safe / 1000)}k ₫`;
  }
  return `${safe} ₫`;
}
