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
    edition: 'Hoàn Kiếm edition',
    places: 'Places',
    curators: 'Curators',
    reviews: 'Reviews',
    guidelines: 'Guidelines',
    addSpot: 'Add a spot',
    signInGoogle: 'Sign in with Google',
    signInShort: 'Sign in',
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
    title: 'Hoàn Kiếm food guide',
    subtitle: 'Local and diner ratings across 13 Hoàn Kiếm food zones.',
    searchPlaceholder: 'Search dish, spot, or street…',
    searchAria: 'Search dishes, stalls, or streets',
    clearSearchAria: 'Clear search text',
    findSpot: 'Search spots',
    placesLabel: 'Places',
    openSlotsLabel: 'Open slots',
    zonesLabel: '13 zones',
    liveReviewsLabel: 'Live reviews',
    zoneEyebrow: 'Hoàn Kiếm · 13 culinary zones',
    quickHintLabel: 'Try:',
    suggestionsLabel: 'Matching spots and dishes',
    popularSearchesLabel: 'Popular searches',
    noSearchMatches: 'No matching spots found for this search.',
    typewriterLead: 'Hoàn Kiếm food guide for',
    typewriterChipsLabel: 'Select dish category to rewrite headline keyword',
    typewriterKw1: 'phở bò',
    typewriterKw2: 'egg coffee',
    typewriterKw3: 'bún chả',
    typewriterKw4: 'night stalls'
  },
  filters: {
    all: 'All',
    places: 'Places',
    openSlots: 'Open slots',
    allZones: 'All 13 Hoàn Kiếm zones',
    sortFeatured: 'Featured order',
    sortRating: 'Highest rating',
    sortReviews: 'Most reviewed',
    sortPrice: 'Price: low to high',
    moreFilters: 'More filters',
    clear: 'Reset filters',
    resultSingular: 'result',
    resultPlural: 'results',
    placesOnlyChip: 'Places only',
    openSlotsOnlyChip: 'Open slots only',
    zoneChipPrefix: 'Zone',
    signatureDish: 'Signature dish',
    mealAndCuisine: 'Meal and cuisine',
    ratingAndPick: 'Rating and pick',
    dietary: 'Dietary',
    anyRating: 'Any rating',
    travelersChoice: "Travelers' choice",
    quickFoodAll: 'All food',
    priceBudget: 'Price tier',
    priceLevel1: '₫ Budget (<50k)',
    priceLevel2: '₫₫ Mid-range',
    priceLevel3: '₫₫₫ Specialty',
    macroFocus: 'Food macros',
    macroLight: 'Light ≤ 350 kcal',
    macroHighProtein: 'High protein 25g+',
    macroLowCarb: 'Low carb ≤ 35g',
    macroBalanced: 'Balanced 350–550',
    macroHearty: 'Hearty 600+ kcal',
    maxBudgetLabel: 'Max budget (VND)',
    maxBudgetAny: 'Any budget',
    maxCaloriesLabel: 'Max calories',
    minProteinLabel: 'Min protein',
    dailySyncBadge: 'Daily live sync',
    dailySyncFirecrawl: 'Firecrawl daily sync',
    dailySyncRefreshing: 'Syncing today…',
    dailySyncRefreshBtn: 'Refresh today',
    cuisineGroup: 'Cuisines and styles',
    mealPeriodsGroup: 'Meal times',
    badgesGroup: 'Community badges',
    rating48MustTry: '4.8+ ★ Must try',
    badgeLocalFavorite: 'Local favorite',
    badgeHeritageLegend: 'Heritage legend',
    badgeBestOfBest: 'Best of the best',
    badgeLakeLegend: 'Lake legend',
    zoneStripLabel: 'Hoàn Kiếm zones',
    zoneFilterActive: 'Filtering'
  },
  directory: {
    heading: 'Explore and pick a spot',
    subtitleSuffix: 'places and open slots. Browse the interactive map and list together, or click any spot for details and macros.',
    swipeHint: 'Click a pin or row to sync',
    swipeMode: 'Swipe',
    gridMode: 'Grid',
    mapMode: 'Map and list',
    azMode: 'A–Z',
    mapListToggle: 'Show list',
    mapShowToggle: 'Show map',
    mapAttributionLabel: 'OpenStreetMap · OpenFreeMap',
    quickJump: 'Quick jump',
    openSlotsBucket: 'Open slots',
    commandPaletteBtn: 'Quick jump',
    zoneStripsHeading: 'Explore by neighborhood strip',
    zoneStripsSub: 'Click any Hoàn Kiếm quarter to expand its highest-rated stall, then filter the directory.',
    zoneStripsExplore: 'Filter zone',
    spotsCountLabel: 'spots',
    nextOpenSlot: 'Next open slot',
    addSpot: 'Add a spot',
    emptyTitle: 'No places or slots match these filters',
    emptyBody: 'Clear your filters to browse every verified spot, or add a missing Hoàn Kiếm stall to the guide.',
    resetAll: 'Reset all filters',
    slotLabel: 'Slot',
    openSlotTitle: 'Open slot',
    openSlotHint: 'Pick this slot to add a place in {zone} with its dish and simple macros.',
    addPlaceAndFood: 'Add spot details',
    mustTry: 'Must try',
    mapLink: 'Open map',
    detailsAndMacros: 'View details and macros',
    reviewBtn: 'Write review',
    editAria: 'Edit spot',
    editPhotoAria: 'Edit photo for',
    prevAria: 'Previous place',
    nextAria: 'Next place',
    pickRandom: 'Pick a spot for me'
  },
  commandPalette: {
    title: 'Quick jump and actions',
    placeholder: 'Type a spot, dish, or zone in Hoàn Kiếm…',
    empty: 'No matching stalls or actions found.',
    quickActionsLabel: 'Quick actions',
    spotsLabel: 'Spots and dishes',
    actionRandom: 'Pick a random spot',
    actionReview: 'Write a review',
    actionAddSpot: 'Add a food spot',
    actionLang: 'Chuyển sang Tiếng Việt',
    hintEsc: 'Press Esc to close',
    hintNav: '↑↓ navigate · ↵ open'
  },
  reviews: {
    heading: 'Community reviews',
    liveSync: 'Live · real-time sync',
    writeReview: 'Write a review',
    allTab: 'All',
    localPicksTab: 'Local residents',
    dinerReviewsTab: 'Visitors',
    emptyPrompt: 'Be the first to write a review.',
    forPlace: 'For:',
    edit: 'Edit review',
    delete: 'Delete review',
    localResident: 'Local resident',
    visitor: 'Visitor',
    verifiedDiner: 'Verified diner',
    showMore: 'Show more reviews',
    showLess: 'Show fewer reviews',
    sortLabel: 'Sort reviews',
    sortRecent: 'Most recent',
    sortWorstToBest: 'Lowest to highest (1★–5★)',
    sortBestToWorst: 'Highest to lowest (5★–1★)',
    tierAll: 'All ratings',
    tierLow: '1–2★ critical',
    tierMid: '3★ mixed',
    tierHigh: '4–5★ positive',
    noTierMatches: 'No reviews match this rating range.',
    langAll: 'All languages',
    langVn: 'Vietnamese (VN)',
    langEn: 'English (EN)',
    vnSectionTitle: 'Vietnamese reviews (VN)',
    enSectionTitle: 'English and international reviews (EN)',
    noLangMatches: 'No reviews in this language section match the selected rating range.',
    popoutReview: 'Open review in new tab',
    popoutAllReviews: 'Open all reviews',
    backToDirectory: 'Back to food guide',
    closePopout: 'Close review view',
    allPlacesLabel: 'All Hoàn Kiếm spots',
    webUserBadge: 'Web user',
    webUsersPriorityNote: 'Reviews from users of this website (locals and visitors). Individual spot and dish reviews live inside each place’s details.',
    placeDishReviewsTitle: 'Spot and dish reviews',
    webUserReviewsTab: 'Web users',
    sourceAllTab: 'All (web users first)',
    sourceWebUsersTab: 'Web users',
    sourcePlaceDishTab: 'Spot and dish reviews',
    openMoreInNewTab: 'See more reviews',
    openGoogleMapsReviews: 'Open Google Maps reviews',
    webUserEmptyTitle: 'Be the first web user to review a Hoàn Kiếm spot',
    webUserEmptyBody: 'Anyone visiting this site — Hanoi locals and travelers alike — can share honest notes here. Individual shop and dish reviews are shown inside each spot’s details.',
    browsePlaceReviewsNewTab: 'Browse all spot reviews'
  },
  starRating: {
    tier0: 'Select a star rating',
    tier1: 'Disappointing',
    tier2: 'Below average',
    tier3: 'Good local spot',
    tier4: 'Very good',
    tier5: 'Outstanding',
    rateStarAria: 'Rate {n} out of 5 stars'
  },
  popoutModal: {
    badge: 'Community reviews',
    focusBadge: 'Selected review',
    clearFocus: 'Show all reviews',
    searchPlaceholder: 'Search reviews, dishes, or authors…',
    allSpots: 'All Hoàn Kiếm spots',
    close: 'Close',
    totalCountLabel: 'reviews',
    noMatches: 'No reviews match your current filters.',
    resetFilters: 'Reset filters'
  },
  tasteForm: {
    heading: 'Write a review',
    signInPrompt: 'Sign in with Google to publish a review',
    signInBtn: 'Sign in with Google',
    targetRestaurant: 'Target restaurant',
    perspective: 'Your perspective',
    localTitle: 'Local resident',
    localSub: 'Lives in Hanoi',
    visitorTitle: 'Diner or visitor',
    visitorSub: 'Culinary traveler',
    ratingLabel: 'Rating score (0.0 to 5.0)',
    displayName: 'Display name',
    displayNamePlaceholder: 'Your Google display name',
    reviewNotes: 'Review notes',
    reviewNotesPlaceholder: 'Share what you liked…',
    publish: 'Publish review',
    publishing: 'Publishing review…',
    errComment: 'Please enter tasting notes or observation.',
    errAuthor: 'Please enter your display name.',
    errPlaceId: 'Invalid target restaurant identifier.',
    errSubmit: 'Unable to publish review right now.'
  },
  placeDetail: {
    blankSlotBadge: 'Open place slot',
    blankSlotTitle: 'Open place and food slot',
    blankZoneLabel: 'Zone:',
    blankNameLabel: 'Place name:',
    blankNameValue: '— (empty)',
    blankMacrosLabel: 'Food and macros:',
    blankMacrosValue: '— (Calories, protein, carbs, fat empty)',
    close: 'Close details',
    addPlaceAndFood: 'Add spot details',
    spotPrefix: 'Spot',
    mustTry: 'Must try',
    reviewsWord: 'reviews',
    placeDetails: 'Place details',
    editPhoto: 'Edit photo',
    edit: 'Edit spot',
    address: 'Address',
    hours: 'Hours',
    hoursFallback: '07:00 – 21:30 daily',
    price: 'Price',
    contact: 'Contact',
    coordinates: 'Coordinates',
    foodMacros: 'Food macros',
    ingredientsToggle: 'Show ingredients and prep notes',
    hideIngredients: 'Hide ingredients',
    ingredientsEmpty: 'Single-dish macro estimate verified by local contributors.',
    calories: 'Calories',
    protein: 'Protein',
    carbs: 'Carbs',
    fat: 'Fat',
    communityReviews: 'Community reviews',
    embeddedMap: 'Embedded map',
    staticMapTab: 'Static map',
    liveEmbedTab: 'Live Google map',
    staticMapBadge: 'Static map from place link',
    openGoogleMaps: 'Open in Google Maps',
    popoutGoogleMaps: 'Open in Google Maps',
    directions: 'Show directions',
    writeReview: 'Write a review'
  },
  placeModal: {
    registryBadge: 'Hoàn Kiếm culinary registry',
    fillSlotTitle: 'Fill place slot',
    editSpotTitle: 'Edit',
    addSpotTitle: 'Add a Hoàn Kiếm food spot',
    spotName: 'Spot name *',
    spotNamePlaceholder: 'e.g. Phở Gia Truyền Bát Đàn',
    featuredDish: 'Featured dish *',
    featuredDishPlaceholder: 'e.g. Bún bò Huế / Phở bò',
    streetAddress: 'Street address in Hoàn Kiếm *',
    streetAddressPlaceholder: 'e.g. 39 Nguyễn Hữu Huân, Hàng Bạc',
    districtZone: 'District zone *',
    simpleMacrosTitle: 'Simple food macros (optional)',
    perServing: 'Per 1 serving',
    caloriesLabel: 'Calories (kcal)',
    proteinLabel: 'Protein (g)',
    carbsLabel: 'Carbs (g)',
    fatLabel: 'Fat (g)',
    coordsTitle: 'Hoàn Kiếm coordinates (lat 21.0200–21.0420, lng 105.8400–105.8620)',
    radarPreview: 'Pin preview:',
    latitude: 'Latitude (21.0200–21.0420)',
    longitude: 'Longitude (105.8400–105.8620)',
    ratingLabel: 'Google Maps or initial rating (0.0 to 5.0)',
    mealPeriods: 'Meal periods',
    priceLevel: 'Price level',
    cuisines: 'Cuisines',
    dishTags: 'Dish tags',
    dietaryOptions: 'Dietary options',
    badges: 'Community recognition badges',
    summaryLabel: 'Curator tasting summary (optional)',
    summaryPlaceholder: 'e.g. Clear bone broth simmered 14 hours, served with crisp quẩy…',
    cancel: 'Cancel',
    saving: 'Saving spot…',
    saveSlot: 'Save spot details',
    updateSpot: 'Save spot changes',
    saveSpot: 'Add spot to guide',
    errName: 'Please enter the establishment name.',
    errDish: 'Please enter the featured food or signature dish.',
    errAddress: 'Please enter a street address in Hoàn Kiếm.',
    errCoords: 'Coordinates must be within Hoàn Kiếm bounds (lat 21.0200–21.0420, lng 105.8400–105.8620).',
    errMeals: 'Please select at least one meal service period.',
    errSave: 'Unable to save spot right now. Please try again.',
    placeImageTitle: 'Place photo and image editor',
    uploadPhoto: 'Upload photo',
    pasteImageUrl: 'Photo URL',
    imageUrlPlaceholder: 'https://… or upload from device',
    dragToReposition: 'Drag preview to pan',
    zoomLabel: 'Zoom',
    rotateLabel: 'Rotate 90°',
    brightnessLabel: 'Brightness',
    resetImage: 'Reset image',
    applyCrop: 'Apply crop',
    photoApplied: 'Crop applied',
    errImageProcess: 'Could not export this remote URL due to browser cross-origin rules. Upload an image file to crop or adjust it.',
    customDishPlaceholder: 'Add dish (e.g. Chè sen)…',
    addDishBtn: 'Add dish',
    gmapImportLabel: 'Import from Google Maps (link, name, or coordinates)',
    gmapImportPlaceholder: 'Paste Google Maps link, place name, or lat, lng',
    gmapImportApply: 'Fetch from Maps',
    gmapImportOpen: 'Open Google Maps',
    gmapImportApplied: 'Coordinates imported and photo updated from map',
    gmapScrapedApplied: 'Imported live Google Maps details and photo via Scrapling',
    gmapImportInvalid: 'Could not find a matching Google Maps place or coordinates for that input.',
    gmapScraping: 'Fetching from Maps…',
    gmapScrapeSpotBtn: 'Refresh from Maps',
    autoFromMapBtn: 'Use map photo',
    fetchingCoordImage: 'Syncing map image…',
    sourceStreetMap: 'Street map',
    sourceSatellite: 'Satellite',
    sourceNearbyPhoto: 'Nearby photo',
    coordAutoNotice: 'Auto-synced from Google Maps coordinates',
    interactivePinHint: 'Click anywhere on the Hoàn Kiếm map below to pin exact GPS coordinates:',
    signInPrompt: 'Changes save right away in this browser. Sign in with Google to sync publicly.',
    googleSignIn: 'Sign in with Google',
    errPermission: 'Could not sync to cloud. Sign in with Google or try saving again.',
    googleMapsLinkLabel: 'Google Maps link *',
    googleMapsLinkPlaceholder: 'https://maps.app.goo.gl/… or https://www.google.com/maps/place/…',
    googleMapsLinkHint: 'Paste any Google Maps link — details, hours, price, photos, and authentic diner reviews auto-fill immediately.',
    errGoogleMapsUrl: 'Please enter a valid Google Maps link (e.g. https://maps.app.goo.gl/… or https://www.google.com/maps/…).',
    gmapsAutoFillTitle: 'Google Maps link (auto-fill details)',
    gmapsAutoFillSubtitle: 'Fetches official name, address, Hoàn Kiếm zone, coordinates, hours, price, photos, and real Google Maps reviews.',
    gmapsAutoFillBtn: 'Fetch from Maps',
    gmapsAutoFilling: 'Fetching Maps…',
    gmapsAutoFillSuccess: 'Auto-filled verified spot data from Google Maps.',
    gmapsAutoFillPartialNotice: 'Verified name, address, rating, hours, and coordinates synced live. Add a photo URL or price range if not listed publicly.',
    gmapsReviewsBadge: 'Authentic Google Maps diner reviews',
    gmapsNoFakeReviewsNote: 'Real Google Maps reviews only — never AI-generated.',
    gmapsReviewsEmptyFreeNote: 'Live review snippets and full galleries for unlisted links require a server-side Google Places API key. No fake reviews are ever generated.',
    priceRangeLabel: 'Price range (optional)',
    priceRangePlaceholder: 'e.g. 40.000–80.000 ₫',
    openHoursLabel: 'Opening hours',
    openHoursPlaceholder: 'e.g. 07:00–22:00',
    phoneLabel: 'Phone',
    websiteLabel: 'Website',
    photoGalleryLabel: 'Spot photo and gallery',
    photoGalleryEmptyHint: 'Coordinate street-map preview is used automatically if no photo URL is set.'
  },
  reviewModal: {
    badge: 'Community taste ledger',
    editTitle: 'Edit your review',
    writeTitle: 'Write a community review',
    signInPrompt: 'Sign in with Google to publish real-time reviews.',
    googleSignIn: 'Sign in with Google',
    targetSpot: 'Hoàn Kiếm spot',
    perspective: 'Your perspective',
    localTitle: 'Local resident',
    localSub: 'Lives in Hanoi',
    visitorTitle: 'Visitor',
    visitorSub: 'Diner or traveler',
    ratingScale: 'Rating scale (0.0 to 5.0)',
    displayName: 'Display name *',
    displayNamePlaceholder: 'e.g. Nguyễn Minh Tuấn',
    notesLabel: 'Tasting notes and review *',
    notesPlaceholder: 'Share broth balance, herb freshness, portion value, or best hour to visit…',
    cancel: 'Cancel',
    saving: 'Saving review…',
    saveChanges: 'Save review',
    publishReview: 'Publish review',
    errAuth: 'Please sign in with Google before publishing a review.',
    errAuthor: 'Please enter your display name.',
    errComment: 'Please enter your review and tasting observation.',
    errSave: 'Unable to save review right now. Please try again.',
    errPermission: 'Permission denied. Please sign in with a verified Google account to publish or edit your review.'
  },
  guideModal: {
    streetFoodTitle: 'Hanoi street food etiquette and condiments',
    curatorTitle: 'Editorial curator picks',
    guidelinesTitle: 'RealLocal ethics and no-sponsored manifesto',
    closeGuide: 'Close guide',
    stoolTitle: 'The ghế nhựa (low plastic stool) philosophy',
    stoolDesc: "Hanoi's most authentic kitchens operate on sidewalk corners and in narrow tubular house alleys (nhà ống). Do not wait to be seated by a host; nod to the cooking matriarch, find an open plastic stool, and place your order directly.",
    garlicTitle: 'Giấm tỏi (garlic vinegar)',
    garlicDesc: 'Crucial for Northern beef phở. Add 1–2 spoons of pickled garlic vinegar rather than lime to preserve broth clarity without cloudiness.',
    quayTitle: 'Quẩy (crispy fried crullers)',
    quayDesc: 'Always order a side plate of quẩy to dip into the boiling phở broth. Let it absorb the bone marrow flavors for 10 seconds.',
    kumquatTitle: 'Chanh quất (kumquats)',
    kumquatDesc: 'In bún chả and nộm stalls, squeeze small fresh kumquats instead of regular limes for an aromatic floral citrus tang.',
    cashTitle: 'Tiền lẻ (small cash)',
    cashDesc: 'Carry small denominations (20k, 50k VND). Most heritage stalls are cash-only or accept VietQR instant transfers.',
    curatorIntro: 'Hand-selected highlights from our independent culinary panel based on generational consistency over 40+ years of uninterrupted operation.',
    viewBtn: 'View spot details',
    pledgeTitle: 'Zero-commercial independence pledge',
    pledgeDesc: 'RealLocal Hoàn Kiếm operates under a strict anti-sponsored charter. No restaurant owner can buy preferred rankings, pay to remove legitimate reviews, or sponsor editorial badges.',
    pledgeBullet1Title: 'Local weighting:',
    pledgeBullet1Desc: 'Reviews from verified Hanoi residents carry algorithmic weight to counterbalance tourist traps that alter traditional seasoning to cater to foreign palates.',
    pledgeBullet2Title: 'Proof of dining:',
    pledgeBullet2Desc: 'We audit time-of-day and itemized observations (broth clarity, crunch of quẩy, temperature of skillet) to deter automated review farming.',
    pledgeBullet3Title: 'Community maintained:',
    pledgeBullet3Desc: "Data is open and freely accessible to preserve Hanoi's UNESCO intangible culinary heritage."
  },
  curators: {
    badge: 'Hoàn Kiếm steward guild',
    heading: 'Neighborhood curators',
    subheading: 'Three Hoàn Kiếm residents and culinary archivists verifying authentic kitchens without paid placement.',
    registerBtn: 'Join curators',
    verifiedReviewsLabel: 'verified notes',
    emptyTitle: 'No registered curators yet',
    emptyBody: 'Join the Hoàn Kiếm community guild as a local guide or food reviewer.'
  },
  cta: {
    badge: 'Unsponsored local ledger',
    heading: 'Pull up a low stool and leave an honest note.',
    lead: 'Share your real meal experience as a Hanoi local or visitor — your review goes straight to Community reviews.',
    primaryBtn: 'Write a review',
    secondaryBtn: 'Add a missing spot'
  },
  footer: {
    tagline: 'Independent Hoàn Kiếm culinary index',
    places: 'Places',
    curators: 'Curators',
    reviews: 'Reviews',
    newsletterHeading: 'Monthly street-food dispatches',
    emailPlaceholder: 'you@example.com',
    subscribeBtn: 'Subscribe to updates',
    subscribedNotice: 'Subscribed to monthly Hoàn Kiếm neighborhood dispatches.',
    invalidEmail: 'Please enter a valid email address.',
    privacyNote: 'Zero spam. Local stall updates and seasonal notes only.',
    zonesColTitle: 'Key zones',
    directoryColTitle: 'Directory',
    guideColTitle: 'Standards',
    openDirectory: 'Browse all spots',
    writeReview: 'Write a review',
    addSpot: 'Add a food spot',
    guidelines: 'Zero-sponsor charter',
    etiquette: 'Street food etiquette',
    copyright: 'RealLocal Hoàn Kiếm · Community-maintained Hanoi guide'
  },
  toasts: {
    filtersReset: 'All filters have been reset.',
    filtersRestored: 'Previous filters restored.',
    undo: 'Undo reset',
    signedOut: 'Signed out successfully.',
    signOutErr: 'Unable to sign out right now.',
    signInRequiredPlace: 'Please sign in with Google to save places.',
    signInRequiredReview: 'Please sign in with Google to publish a review.',
    signInRequiredDelete: 'Please sign in with Google to delete your review.',
    reviewDeleted: 'Your review has been removed.',
    reviewDeleteErr: 'Unable to delete review right now.',
    popupClosed: 'Google sign-in popup was closed or blocked.',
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
    signInShort: 'Đăng nhập',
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
    title: 'Bản đồ ẩm thực Hoàn Kiếm',
    subtitle: 'Đánh giá từ người dân địa phương và thực khách tại 13 khu vực Hoàn Kiếm.',
    searchPlaceholder: 'Tìm món ăn, tên quán hoặc tên phố…',
    searchAria: 'Tìm kiếm món ăn, quán hoặc tên phố',
    clearSearchAria: 'Xóa nội dung tìm kiếm',
    findSpot: 'Tìm quán',
    placesLabel: 'Quán ăn',
    openSlotsLabel: 'Ô trống',
    zonesLabel: '13 khu vực',
    liveReviewsLabel: 'Đánh giá trực tiếp',
    zoneEyebrow: 'Hoàn Kiếm · 13 khu vực ẩm thực',
    quickHintLabel: 'Gợi ý:',
    suggestionsLabel: 'Quán và món gợi ý',
    popularSearchesLabel: 'Tìm kiếm phổ biến',
    noSearchMatches: 'Không tìm thấy quán ăn phù hợp với từ khóa này.',
    typewriterLead: 'Bản đồ ẩm thực Hoàn Kiếm cho',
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
    sortPrice: 'Giá: thấp đến cao',
    moreFilters: 'Bộ lọc thêm',
    clear: 'Xóa bộ lọc',
    resultSingular: 'kết quả',
    resultPlural: 'kết quả',
    placesOnlyChip: 'Chỉ quán đã điền',
    openSlotsOnlyChip: 'Chỉ ô trống',
    zoneChipPrefix: 'Khu vực',
    signatureDish: 'Món đặc trưng',
    mealAndCuisine: 'Bữa ăn và loại hình',
    ratingAndPick: 'Điểm và đề xuất',
    dietary: 'Chế độ ăn',
    anyRating: 'Mọi mức điểm',
    travelersChoice: "Travelers' choice",
    quickFoodAll: 'Tất cả món',
    priceBudget: 'Mức giá',
    priceLevel1: '₫ Bình dân (<50k)',
    priceLevel2: '₫₫ Tầm trung',
    priceLevel3: '₫₫₫ Đặc biệt',
    macroFocus: 'Dinh dưỡng (macro)',
    macroLight: 'Nhẹ bụng ≤ 350 kcal',
    macroHighProtein: 'Giàu đạm 25g+',
    macroLowCarb: 'Ít tinh bột ≤ 35g',
    macroBalanced: 'Cân bằng 350–550',
    macroHearty: 'No lâu 600+ kcal',
    maxBudgetLabel: 'Ngân sách tối đa (VND)',
    maxBudgetAny: 'Mọi mức giá',
    maxCaloriesLabel: 'Calories tối đa',
    minProteinLabel: 'Đạm tối thiểu',
    dailySyncBadge: 'Đồng bộ hằng ngày',
    dailySyncFirecrawl: 'Firecrawl hằng ngày',
    dailySyncRefreshing: 'Đang cập nhật…',
    dailySyncRefreshBtn: 'Cập nhật hôm nay',
    cuisineGroup: 'Ẩm thực và loại hình',
    mealPeriodsGroup: 'Khung giờ ăn',
    badgesGroup: 'Danh hiệu cộng đồng',
    rating48MustTry: '4.8+ ★ Nên thử',
    badgeLocalFavorite: 'Quán quen địa phương',
    badgeHeritageLegend: 'Di sản lâu đời',
    badgeBestOfBest: 'Xuất sắc nhất',
    badgeLakeLegend: 'Huyền thoại Bờ Hồ',
    zoneStripLabel: 'Khu vực Hoàn Kiếm',
    zoneFilterActive: 'Đang lọc'
  },
  directory: {
    heading: 'Khám phá và chọn quán',
    subtitleSuffix: 'địa điểm và ô trống. Xem bản đồ và danh sách song song, bấm vào quán để xem chi tiết và macro.',
    swipeHint: 'Bấm ghim hoặc dòng để đồng bộ',
    swipeMode: 'Vuốt thẻ',
    gridMode: 'Lưới',
    mapMode: 'Bản đồ và danh sách',
    azMode: 'A–Z',
    mapListToggle: 'Xem danh sách',
    mapShowToggle: 'Xem bản đồ',
    mapAttributionLabel: 'OpenStreetMap · OpenFreeMap',
    quickJump: 'Nhảy nhanh',
    openSlotsBucket: 'Ô trống',
    commandPaletteBtn: 'Tìm nhanh',
    zoneStripsHeading: 'Khám phá theo dải khu vực',
    zoneStripsSub: 'Chạm vào từng khu vực Hoàn Kiếm để mở rộng quán tiêu biểu và lọc nhanh danh bạ.',
    zoneStripsExplore: 'Lọc khu vực',
    spotsCountLabel: 'quán',
    nextOpenSlot: 'Tới ô trống tiếp',
    addSpot: 'Thêm quán',
    emptyTitle: 'Không có địa điểm hoặc ô trống nào khớp bộ lọc',
    emptyBody: 'Hãy xóa bộ lọc đang chọn để xem lại toàn bộ quán ăn, hoặc thêm quán mới vào danh bạ.',
    resetAll: 'Đặt lại tất cả bộ lọc',
    slotLabel: 'Ô',
    openSlotTitle: 'Ô trống',
    openSlotHint: 'Chọn ô này để thêm quán ăn tại {zone} kèm món và macro đơn giản.',
    addPlaceAndFood: 'Thêm thông tin quán',
    mustTry: 'Nên thử',
    mapLink: 'Mở bản đồ',
    detailsAndMacros: 'Xem chi tiết và macro',
    reviewBtn: 'Viết đánh giá',
    editAria: 'Chỉnh sửa quán',
    editPhotoAria: 'Chỉnh sửa ảnh cho',
    prevAria: 'Địa điểm trước',
    nextAria: 'Địa điểm tiếp theo',
    pickRandom: 'Chọn ngẫu nhiên 1 quán'
  },
  commandPalette: {
    title: 'Tìm nhanh và thao tác',
    placeholder: 'Gõ tên quán, món ăn hoặc phố ở Hoàn Kiếm…',
    empty: 'Không tìm thấy quán ăn hoặc thao tác phù hợp.',
    quickActionsLabel: 'Thao tác nhanh',
    spotsLabel: 'Quán ăn và món ngon',
    actionRandom: 'Chọn ngẫu nhiên 1 quán',
    actionReview: 'Viết đánh giá mới',
    actionAddSpot: 'Thêm quán ăn mới',
    actionLang: 'Switch to English',
    hintEsc: 'Nhấn Esc để đóng',
    hintNav: '↑↓ di chuyển · ↵ mở'
  },
  reviews: {
    heading: 'Đánh giá cộng đồng',
    liveSync: 'Trực tiếp · đồng bộ thời gian thực',
    writeReview: 'Viết đánh giá',
    allTab: 'Tất cả',
    localPicksTab: 'Người Hà Nội',
    dinerReviewsTab: 'Thực khách',
    emptyPrompt: 'Hãy là người đầu tiên viết đánh giá.',
    forPlace: 'Tại:',
    edit: 'Sửa đánh giá',
    delete: 'Xóa đánh giá',
    localResident: 'Người Hà Nội',
    visitor: 'Thực khách',
    verifiedDiner: 'Thực khách đã xác thực',
    showMore: 'Xem thêm đánh giá',
    showLess: 'Thu gọn đánh giá',
    sortLabel: 'Sắp xếp đánh giá',
    sortRecent: 'Mới nhất',
    sortWorstToBest: 'Thấp đến cao (1★–5★)',
    sortBestToWorst: 'Cao đến thấp (5★–1★)',
    tierAll: 'Mọi mức sao',
    tierLow: '1–2★ thấp',
    tierMid: '3★ trung bình',
    tierHigh: '4–5★ tốt',
    noTierMatches: 'Chưa có đánh giá nào ở mức sao này.',
    langAll: 'Tất cả ngôn ngữ',
    langVn: 'Tiếng Việt (VN)',
    langEn: 'Tiếng Anh (EN)',
    vnSectionTitle: 'Đánh giá tiếng Việt (VN)',
    enSectionTitle: 'Đánh giá tiếng Anh và quốc tế (EN)',
    noLangMatches: 'Chưa có đánh giá nào trong mục ngôn ngữ và mức sao này.',
    popoutReview: 'Mở đánh giá ở tab mới',
    popoutAllReviews: 'Mở tất cả đánh giá',
    backToDirectory: 'Quay lại danh bạ',
    closePopout: 'Đóng cửa sổ đánh giá',
    allPlacesLabel: 'Tất cả quán tại Hoàn Kiếm',
    webUserBadge: 'Người dùng web',
    webUsersPriorityNote: 'Ưu tiên đánh giá từ mọi người dùng trên web này (người dân và du khách). Đánh giá riêng của quán và món ăn nằm trong mục chi tiết.',
    placeDishReviewsTitle: 'Đánh giá quán và món ăn',
    webUserReviewsTab: 'Người dùng web',
    sourceAllTab: 'Tất cả (ưu tiên người dùng web)',
    sourceWebUsersTab: 'Người dùng web',
    sourcePlaceDishTab: 'Đánh giá quán và món',
    openMoreInNewTab: 'Xem thêm đánh giá',
    openGoogleMapsReviews: 'Xem đánh giá trên Google Maps',
    webUserEmptyTitle: 'Hãy là người dùng web đầu tiên chia sẻ đánh giá',
    webUserEmptyBody: 'Bất kỳ ai ghé trang web này — người Hà Nội hay du khách — đều có thể chia sẻ trải nghiệm thực tế tại đây. Đánh giá riêng của từng quán và món ăn nằm trong ô chi tiết.',
    browsePlaceReviewsNewTab: 'Xem toàn bộ đánh giá quán'
  },
  starRating: {
    tier0: 'Chọn số sao đánh giá',
    tier1: 'Chưa ưng ý',
    tier2: 'Tạm ổn',
    tier3: 'Khá ngon',
    tier4: 'Rất ngon',
    tier5: 'Xuất sắc',
    rateStarAria: 'Chấm {n} trên 5 sao'
  },
  popoutModal: {
    badge: 'Đánh giá cộng đồng',
    focusBadge: 'Đánh giá đang chọn',
    clearFocus: 'Xem tất cả đánh giá',
    searchPlaceholder: 'Tìm nhận xét, món ăn hoặc tác giả…',
    allSpots: 'Tất cả quán tại Hoàn Kiếm',
    close: 'Đóng',
    totalCountLabel: 'đánh giá',
    noMatches: 'Chưa có đánh giá nào khớp bộ lọc hiện tại.',
    resetFilters: 'Đặt lại bộ lọc'
  },
  tasteForm: {
    heading: 'Viết đánh giá',
    signInPrompt: 'Đăng nhập Google để đăng đánh giá trực tiếp',
    signInBtn: 'Đăng nhập với Google',
    targetRestaurant: 'Quán ăn đánh giá',
    perspective: 'Góc nhìn của bạn',
    localTitle: 'Người Hà Nội',
    localSub: 'Sống tại Hà Nội',
    visitorTitle: 'Thực khách / du khách',
    visitorSub: 'Người trải nghiệm ẩm thực',
    ratingLabel: 'Điểm đánh giá (0.0 đến 5.0)',
    displayName: 'Tên hiển thị',
    displayNamePlaceholder: 'Tên hiển thị Google của bạn',
    reviewNotes: 'Nhận xét món ăn',
    reviewNotesPlaceholder: 'Chia sẻ cảm nhận về hương vị, quán ăn…',
    publish: 'Đăng đánh giá',
    publishing: 'Đang đăng đánh giá…',
    errComment: 'Vui lòng nhập nhận xét hoặc cảm nhận món ăn.',
    errAuthor: 'Vui lòng nhập tên hiển thị.',
    errPlaceId: 'Mã quán ăn không hợp lệ.',
    errSubmit: 'Chưa thể đăng đánh giá lúc này.'
  },
  placeDetail: {
    blankSlotBadge: 'Ô quán trống',
    blankSlotTitle: 'Ô quán và món ăn trống',
    blankZoneLabel: 'Khu vực:',
    blankNameLabel: 'Tên quán:',
    blankNameValue: '— (chưa có)',
    blankMacrosLabel: 'Món và macro:',
    blankMacrosValue: '— (Calories, đạm, tinh bột, chất béo còn trống)',
    close: 'Đóng chi tiết',
    addPlaceAndFood: 'Thêm thông tin quán',
    spotPrefix: 'Vị trí',
    mustTry: 'Nên thử',
    reviewsWord: 'đánh giá',
    placeDetails: 'Thông tin quán',
    editPhoto: 'Đổi ảnh quán',
    edit: 'Chỉnh sửa quán',
    address: 'Địa chỉ',
    hours: 'Giờ mở cửa',
    hoursFallback: '07:00 – 21:30 hằng ngày',
    price: 'Mức giá',
    contact: 'Liên hệ',
    coordinates: 'Tọa độ',
    foodMacros: 'Macro món ăn',
    ingredientsToggle: 'Xem thành phần và ghi chú VDD',
    hideIngredients: 'Ẩn thành phần',
    ingredientsEmpty: 'Ước tính macro 1 khẩu phần do cộng đồng Hoàn Kiếm tổng hợp.',
    calories: 'Calories',
    protein: 'Đạm (protein)',
    carbs: 'Tinh bột (carbs)',
    fat: 'Chất béo (fat)',
    communityReviews: 'Đánh giá cộng đồng',
    embeddedMap: 'Bản đồ nhúng',
    staticMapTab: 'Bản đồ tĩnh',
    liveEmbedTab: 'Google Maps trực tiếp',
    staticMapBadge: 'Bản đồ tĩnh từ link quán',
    openGoogleMaps: 'Mở trên Google Maps',
    popoutGoogleMaps: 'Mở trên Google Maps',
    directions: 'Xem chỉ đường',
    writeReview: 'Viết đánh giá'
  },
  placeModal: {
    registryBadge: 'Danh bạ ẩm thực Hoàn Kiếm',
    fillSlotTitle: 'Điền ô địa điểm',
    editSpotTitle: 'Chỉnh sửa',
    addSpotTitle: 'Thêm quán ăn Hoàn Kiếm',
    spotName: 'Tên quán *',
    spotNamePlaceholder: 'VD: Phở Gia Truyền Bát Đàn',
    featuredDish: 'Món ăn đặc trưng *',
    featuredDishPlaceholder: 'VD: Bún bò Huế / Phở bò',
    streetAddress: 'Địa chỉ tại Hoàn Kiếm *',
    streetAddressPlaceholder: 'VD: 39 Nguyễn Hữu Huân, Hàng Bạc',
    districtZone: 'Khu vực *',
    simpleMacrosTitle: 'Macro món ăn đơn giản (tùy chọn)',
    perServing: 'Trên 1 phần ăn',
    caloriesLabel: 'Calories (kcal)',
    proteinLabel: 'Protein (g)',
    carbsLabel: 'Carbs (g)',
    fatLabel: 'Fat (g)',
    coordsTitle: 'Tọa độ Hoàn Kiếm (vĩ độ 21.0200–21.0420, kinh độ 105.8400–105.8620)',
    radarPreview: 'Xem trước ghim:',
    latitude: 'Vĩ độ (21.0200–21.0420)',
    longitude: 'Kinh độ (105.8400–105.8620)',
    ratingLabel: 'Điểm Google Maps hoặc ban đầu (0.0 đến 5.0)',
    mealPeriods: 'Khung giờ ăn',
    priceLevel: 'Mức giá',
    cuisines: 'Loại ẩm thực',
    dishTags: 'Nhãn món ăn',
    dietaryOptions: 'Tùy chọn ăn uống',
    badges: 'Danh hiệu cộng đồng',
    summaryLabel: 'Ghi chú hương vị (tùy chọn)',
    summaryPlaceholder: 'VD: Nước dùng ninh xương trong 14 tiếng, ăn kèm quẩy giòn…',
    cancel: 'Hủy',
    saving: 'Đang lưu quán…',
    saveSlot: 'Lưu thông tin quán',
    updateSpot: 'Lưu thay đổi quán',
    saveSpot: 'Thêm quán vào danh bạ',
    errName: 'Vui lòng nhập tên quán ăn.',
    errDish: 'Vui lòng nhập món ăn đặc trưng.',
    errAddress: 'Vui lòng nhập địa chỉ tại Hoàn Kiếm.',
    errCoords: 'Tọa độ phải nằm trong phạm vi Hoàn Kiếm (vĩ độ 21.0200–21.0420, kinh độ 105.8400–105.8620).',
    errMeals: 'Vui lòng chọn ít nhất một khung giờ ăn.',
    errSave: 'Chưa thể lưu địa điểm lúc này. Vui lòng thử lại.',
    placeImageTitle: 'Ảnh quán và trình chỉnh sửa',
    uploadPhoto: 'Tải ảnh lên',
    pasteImageUrl: 'Đường dẫn ảnh',
    imageUrlPlaceholder: 'https://… hoặc chọn ảnh từ thiết bị',
    dragToReposition: 'Kéo ảnh để căn khung',
    zoomLabel: 'Thu phóng',
    rotateLabel: 'Xoay 90°',
    brightnessLabel: 'Độ sáng',
    resetImage: 'Đặt lại ảnh',
    applyCrop: 'Áp dụng cắt ảnh',
    photoApplied: 'Đã cắt ảnh',
    errImageProcess: 'Không thể chỉnh sửa liên kết ngoài do giới hạn bảo mật trình duyệt. Hãy tải ảnh từ máy để cắt hoặc chỉnh sáng.',
    customDishPlaceholder: 'Thêm món mới (VD: Chè sen)…',
    addDishBtn: 'Thêm món',
    gmapImportLabel: 'Quét từ Google Maps (liên kết, tên quán hoặc tọa độ)',
    gmapImportPlaceholder: 'Dán link Google Maps, tên quán hoặc vĩ độ, kinh độ',
    gmapImportApply: 'Lấy từ Maps',
    gmapImportOpen: 'Mở Google Maps',
    gmapImportApplied: 'Đã lấy tọa độ và cập nhật ảnh từ bản đồ',
    gmapScrapedApplied: 'Đã quét dữ liệu và ảnh thực tế từ Google Maps bằng Scrapling',
    gmapImportInvalid: 'Không tìm thấy địa điểm hoặc tọa độ Google Maps hợp lệ từ thông tin đó.',
    gmapScraping: 'Đang lấy từ Maps…',
    gmapScrapeSpotBtn: 'Cập nhật từ Maps',
    autoFromMapBtn: 'Dùng ảnh bản đồ',
    fetchingCoordImage: 'Đang lấy ảnh bản đồ…',
    sourceStreetMap: 'Bản đồ phố',
    sourceSatellite: 'Vệ tinh',
    sourceNearbyPhoto: 'Ảnh gần đây',
    coordAutoNotice: 'Tự động tạo từ tọa độ Google Maps',
    interactivePinHint: 'Nhấp lên bản đồ Hoàn Kiếm bên dưới để ghim tọa độ GPS chính xác:',
    signInPrompt: 'Thay đổi sẽ được lưu ngay trên trình duyệt. Đăng nhập Google để đồng bộ công khai.',
    googleSignIn: 'Đăng nhập Google',
    errPermission: 'Chưa thể đồng bộ đám mây. Hãy đăng nhập Google hoặc thử lưu lại.',
    googleMapsLinkLabel: 'Liên kết Google Maps *',
    googleMapsLinkPlaceholder: 'https://maps.app.goo.gl/… hoặc https://www.google.com/maps/place/…',
    googleMapsLinkHint: 'Chỉ cần dán link Google Maps — tên chuẩn, địa chỉ, khu vực, giờ mở cửa, giá, ảnh và đánh giá thật sẽ tự động điền.',
    errGoogleMapsUrl: 'Vui lòng nhập liên kết Google Maps hợp lệ (VD: https://maps.app.goo.gl/… hoặc https://www.google.com/maps/…).',
    gmapsAutoFillTitle: 'Liên kết Google Maps (tự động điền)',
    gmapsAutoFillSubtitle: 'Tự động lấy tên quán, địa chỉ, khu vực Hoàn Kiếm, tọa độ, giờ mở cửa, giá, hình ảnh và đánh giá thực tế.',
    gmapsAutoFillBtn: 'Lấy từ Maps',
    gmapsAutoFilling: 'Đang lấy từ Maps…',
    gmapsAutoFillSuccess: 'Đã tự động điền thông tin chuẩn từ Google Maps!',
    gmapsAutoFillPartialNotice: 'Đã đồng bộ tên chuẩn, địa chỉ, điểm sao, giờ mở cửa và tọa độ từ Google Maps. Bạn có thể bổ sung ảnh hoặc khoảng giá bên dưới.',
    gmapsReviewsBadge: 'Đánh giá thực tế từ Google Maps',
    gmapsNoFakeReviewsNote: 'Chỉ dùng đánh giá thật từ thực khách — không tạo review giả.',
    gmapsReviewsEmptyFreeNote: 'Ở chế độ miễn phí (chưa gắn Google Places API key), link quán mới chưa tải sẵn nội dung bình luận chi tiết và album ảnh từ Google.',
    priceRangeLabel: 'Khoảng giá thực tế (tùy chọn)',
    priceRangePlaceholder: 'VD: 40.000–80.000 ₫',
    openHoursLabel: 'Giờ mở cửa',
    openHoursPlaceholder: 'VD: 07:00–22:00',
    phoneLabel: 'Số điện thoại',
    websiteLabel: 'Website',
    photoGalleryLabel: 'Hình ảnh quán và album',
    photoGalleryEmptyHint: 'Tự động dùng ảnh bản đồ theo tọa độ nếu chưa thêm ảnh quán.'
  },
  reviewModal: {
    badge: 'Sổ tay cộng đồng',
    editTitle: 'Chỉnh sửa đánh giá',
    writeTitle: 'Viết đánh giá cộng đồng',
    signInPrompt: 'Đăng nhập Google để đăng đánh giá thời gian thực.',
    googleSignIn: 'Đăng nhập Google',
    targetSpot: 'Địa điểm tại Hoàn Kiếm',
    perspective: 'Góc nhìn của bạn',
    localTitle: 'Người Hà Nội',
    localSub: 'Sống tại Hà Nội',
    visitorTitle: 'Thực khách',
    visitorSub: 'Du khách hoặc thực khách',
    ratingScale: 'Thang điểm (0.0 đến 5.0)',
    displayName: 'Tên hiển thị *',
    displayNamePlaceholder: 'VD: Nguyễn Minh Tuấn',
    notesLabel: 'Nhận xét và đánh giá *',
    notesPlaceholder: 'Chia sẻ độ đậm đà nước dùng, rau sống, khẩu phần hoặc khung giờ nên ghé…',
    cancel: 'Hủy',
    saving: 'Đang lưu đánh giá…',
    saveChanges: 'Lưu đánh giá',
    publishReview: 'Đăng đánh giá',
    errAuth: 'Vui lòng đăng nhập Google trước khi đăng đánh giá.',
    errAuthor: 'Vui lòng nhập tên hiển thị.',
    errComment: 'Vui lòng nhập nội dung đánh giá.',
    errSave: 'Chưa thể lưu đánh giá lúc này. Vui lòng thử lại.',
    errPermission: 'Không có quyền truy cập. Vui lòng đăng nhập tài khoản Google đã xác minh để đăng hoặc sửa đánh giá.'
  },
  guideModal: {
    streetFoodTitle: 'Văn hóa ẩm thực vỉa hè và gia vị Hà Nội',
    curatorTitle: 'Lựa chọn biên tập viên',
    guidelinesTitle: 'Cam kết độc lập và không tài trợ RealLocal',
    closeGuide: 'Đóng hướng dẫn',
    stoolTitle: 'Văn hóa ghế nhựa vỉa hè',
    stoolDesc: 'Nhiều hàng ăn lâu đời nhất Hà Nội nằm ở góc phố nhỏ hoặc trong ngõ nhà ống. Bạn chỉ cần gật đầu chào chủ quán, chọn một chiếc ghế nhựa trống và gọi món trực tiếp.',
    garlicTitle: 'Giấm tỏi',
    garlicDesc: 'Gia vị không thể thiếu cho phở bò Bắc. Thêm 1–2 thìa giấm tỏi thay vì chanh giúp giữ trọn vị thanh và độ trong của nước dùng.',
    quayTitle: 'Quẩy nóng giòn',
    quayDesc: 'Gọi thêm đĩa quẩy nhúng vào bát phở đang sôi để thưởng thức vị béo giòn hòa quyện cùng nước dùng xương.',
    kumquatTitle: 'Quất tươi',
    kumquatDesc: 'Với bún chả và nộm, vắt vài giọt quất tươi tạo hương thơm thanh dịu đặc trưng hơn chanh thường.',
    cashTitle: 'Tiền lẻ và VietQR',
    cashDesc: 'Nên chuẩn bị mệnh giá nhỏ (20k, 50k VND). Phần lớn quán truyền thống nhận tiền mặt hoặc chuyển khoản VietQR.',
    curatorIntro: 'Những điểm đến tiêu biểu được chọn lọc dựa trên sự ổn định hương vị suốt hàng chục năm.',
    viewBtn: 'Xem chi tiết quán',
    pledgeTitle: 'Cam kết độc lập phi thương mại',
    pledgeDesc: 'RealLocal Hoàn Kiếm hoạt động theo nguyên tắc không nhận tài trợ. Không quán ăn nào có thể mua thứ hạng ưu tiên hay trả tiền để xóa đánh giá hợp lệ.',
    pledgeBullet1Title: 'Trọng số người địa phương:',
    pledgeBullet1Desc: 'Đánh giá từ người dân sống tại Hà Nội giúp cân bằng góc nhìn về hương vị truyền thống nguyên bản.',
    pledgeBullet2Title: 'Kiểm chứng trải nghiệm thật:',
    pledgeBullet2Desc: 'Ưu tiên những nhận xét cụ thể về món ăn, khung giờ phục vụ và chất lượng chế biến.',
    pledgeBullet3Title: 'Cộng đồng cùng duy trì:',
    pledgeBullet3Desc: 'Dữ liệu mở, dễ tiếp cận nhằm lưu giữ nét đẹp ẩm thực khu vực Hoàn Kiếm.'
  },
  curators: {
    badge: 'Hội đồng thẩm định Hoàn Kiếm',
    heading: 'Đội ngũ gìn giữ bản địa',
    subheading: 'Những người dân Hoàn Kiếm và nhà lưu trữ ẩm thực kiểm chứng quán thật, nói không với tài trợ.',
    registerBtn: 'Đăng ký đóng góp',
    verifiedReviewsLabel: 'đánh giá xác thực',
    emptyTitle: 'Chưa có thành viên đóng góp',
    emptyBody: 'Tham gia cộng đồng Hoàn Kiếm với vai trò người địa phương hoặc thực khách đánh giá.'
  },
  cta: {
    badge: 'Sổ tay độc lập Hoàn Kiếm',
    heading: 'Chia sẻ cảm nhận thật từ góc phố quen của bạn.',
    lead: 'Mọi người dùng trên trang web này — người Hà Nội hay du khách — đều có thể đăng đánh giá trực tiếp lên Đánh giá cộng đồng.',
    primaryBtn: 'Viết đánh giá',
    secondaryBtn: 'Thêm quán mới'
  },
  footer: {
    tagline: 'Danh bạ ẩm thực độc lập Hoàn Kiếm',
    places: 'Địa điểm',
    curators: 'Đội ngũ',
    reviews: 'Đánh giá',
    newsletterHeading: 'Nhận bản tin ẩm thực phố cổ',
    emailPlaceholder: 'ban@example.com',
    subscribeBtn: 'Đăng ký nhận tin',
    subscribedNotice: 'Đã đăng ký nhận bản tin ẩm thực Hoàn Kiếm hằng tháng.',
    invalidEmail: 'Vui lòng nhập địa chỉ email hợp lệ.',
    privacyNote: 'Không thư rác. Chỉ cập nhật quán mới và ghi chú theo mùa.',
    zonesColTitle: 'Khu vực nổi bật',
    directoryColTitle: 'Danh bạ',
    guideColTitle: 'Tiêu chuẩn',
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
    undo: 'Hoàn tác đặt lại',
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

const PRESERVED_PROPER_TERMS = new Set<string>([
  'Vietnamese',
  'Indian',
  'Asian',
  'Halal',
  'Hoàn',
  'Kiếm',
  'Hanoi',
  'Hà',
  'Nội',
  'Google',
  'Maps',
  'OpenStreetMap',
  'Mapbox',
  'OpenFreeMap',
  'VDD',
  'VND',
  'VNĐ',
  'VietQR',
  'Phở',
  'Bún',
  'Bánh',
  'EN',
  'VN',
  'UNESCO',
  'OSM',
  'GPS',
  'URL',
  'ID',
  'Firecrawl',
  'Scrapling',
  'Old',
  'Quarter',
  'Lake',
  'Area',
  'French',
  'St.',
  "Joseph's",
  'Cathedral',
  'Đồng',
  'Xuân',
  'Bát',
  'Đàn',
  'Chả',
  'Cá'
]);

/**
 * Converts UI taxonomy strings (e.g. "Street Food", "Pho Restaurant") to sentence case
 * while preserving Vietnamese dish names, proper nouns, and acronyms (Rule 8).
 */
export function toSentenceCaseLabel(label: string, lang: Language): string {
  const trimmed = (label || '').trim();
  if (!trimmed) return '';
  if (lang === 'vn') return trimmed;

  const words = trimmed.split(/\s+/);
  return words
    .map((word, idx) => {
      if (idx === 0) {
        if (word.includes('-')) {
          return word
            .split('-')
            .map((part, pIdx) => (pIdx === 0 || PRESERVED_PROPER_TERMS.has(part) ? part : part.toLowerCase()))
            .join('-');
        }
        return word;
      }
      // Preserve punctuation-wrapped tokens accurately
      const match = word.match(/^([^A-Za-zÀ-ỹ]*)([A-Za-zÀ-ỹ'’-]+)([^A-Za-zÀ-ỹ]*)$/);
      if (!match) return word;
      const [, prefix, core, suffix] = match;
      if (PRESERVED_PROPER_TERMS.has(core) || /^[A-Z0-9]{2,}$/.test(core)) {
        return word;
      }
      if (core.includes('-')) {
        const lowerHyphen = core
          .split('-')
          .map((part) => (PRESERVED_PROPER_TERMS.has(part) ? part : part.toLowerCase()))
          .join('-');
        return `${prefix}${lowerHyphen}${suffix}`;
      }
      return `${prefix}${core.toLowerCase()}${suffix}`;
    })
    .join(' ');
}
