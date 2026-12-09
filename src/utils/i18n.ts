import { Language, MealType, ReviewerRole, Zone } from '../types';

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
    reviews: string;
    trails: string;
    guidelines: string;
    addSpot: string;
    signInGoogle: string;
    signInShort: string;
    logout: string;
    menuLabel: string;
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
  };
  directory: {
    heading: string;
    subtitleSuffix: string;
    swipeHint: string;
    swipeMode: string;
    gridMode: string;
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
    openNewTab: string;
    openAllNewTab: string;
    backToDirectory: string;
    closePopout: string;
    allPlacesLabel: string;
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
  trailsModal: {
    trailsTitle: string;
    streetFoodTitle: string;
    curatorTitle: string;
    guidelinesTitle: string;
    closeGuide: string;
    trailsIntro: string;
    morningTag: string;
    morningStats: string;
    morningName: string;
    morningDesc: string;
    locatePho: string;
    locateCafe: string;
    afternoonTag: string;
    afternoonStats: string;
    afternoonName: string;
    afternoonDesc: string;
    locateBunCha: string;
    locateNom: string;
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
  footer: {
    tagline: string;
    places: string;
    reviews: string;
  };
  toasts: {
    filtersReset: string;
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
    reviews: 'Reviews',
    trails: 'Trails',
    guidelines: 'Guidelines',
    addSpot: 'Add Spot',
    signInGoogle: 'Sign in with Google',
    signInShort: 'Google',
    logout: 'Log out',
    menuLabel: 'Toggle navigation menu'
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
    liveReviewsLabel: 'Live Reviews'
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
    travelersChoice: "Travelers' Choice"
  },
  directory: {
    heading: 'Swipe & Pick a Spot',
    subtitleSuffix: 'places & open slots. Scroll with mouse, swipe cards, or tap any spot for details & macros.',
    swipeHint: 'Scroll wheel, drag, or swipe',
    swipeMode: 'Swipe',
    gridMode: 'Grid',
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
    nextAria: 'Next place'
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
    openNewTab: 'New Tab',
    openAllNewTab: 'Open in New Tab',
    backToDirectory: 'Back to Food Guide',
    closePopout: 'Close pop-out',
    allPlacesLabel: 'All Hoàn Kiếm Spots'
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
    errPermission: 'Could not sync to cloud. Sign in with Google or try saving again.'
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
  trailsModal: {
    trailsTitle: 'Old Quarter Self-Guided Trails',
    streetFoodTitle: 'Hanoi Street Food Etiquette & Condiments',
    curatorTitle: 'Editorial Curator Picks',
    guidelinesTitle: 'RealLocal Ethics & No-Sponsored Manifesto',
    closeGuide: 'Close Guide',
    trailsIntro: "Take these authentic, hand-curated walking itineraries through Hanoi's ancient 36 guild streets. Every spot is timed to when the broth and charcoal burners are at their peak freshness.",
    morningTag: 'Morning Trail • 6:30 AM - 9:00 AM',
    morningStats: '1.4 km • 3 Stops',
    morningName: 'The Dawn Broth & Roast Walk',
    morningDesc: 'Start at Phở Bát Đàn when the marrow stock is golden and clear. Stroll down Hàng Bút to Bánh mì 25 for fresh warm pate baguette, then conclude hidden in the sunlit alley courtyard of Café Giảng with whipped egg coffee.',
    locatePho: 'Locate Phở Bát Đàn',
    locateCafe: 'Locate Café Giảng',
    afternoonTag: 'Afternoon & Dusk • 11:30 AM - 14:00 PM',
    afternoonStats: '950 m • 2 Stops',
    afternoonName: 'Charcoal & Sizzling Dill Route',
    afternoonDesc: 'Lunch at Bún chả Hàng Mành for smoky charcoal grilled pork patties and crispy square crab rolls. Walk around the lake perimeter for afternoon dessert at Nộm Long Vi Dung.',
    locateBunCha: 'Locate Bún Chả',
    locateNom: 'Locate Nộm Hồ Gươm',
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
  footer: {
    tagline: '• Hoàn Kiếm Food Guide',
    places: 'Places',
    reviews: 'Reviews'
  },
  toasts: {
    filtersReset: 'All filters have been reset.',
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
    reviews: 'Đánh giá',
    trails: 'Lộ trình',
    guidelines: 'Nguyên tắc',
    addSpot: 'Thêm quán',
    signInGoogle: 'Đăng nhập Google',
    signInShort: 'Google',
    logout: 'Đăng xuất',
    menuLabel: 'Mở menu điều hướng'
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
    liveReviewsLabel: 'Đánh giá trực tiếp'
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
    travelersChoice: "Travelers' Choice"
  },
  directory: {
    heading: 'Vuốt & Chọn Địa Điểm',
    subtitleSuffix: 'địa điểm & ô trống. Cuộn chuột, kéo hoặc vuốt thẻ, bấm vào quán để xem chi tiết & macro.',
    swipeHint: 'Cuộn chuột, kéo hoặc vuốt',
    swipeMode: 'Vuốt thẻ',
    gridMode: 'Lưới',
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
    nextAria: 'Địa điểm tiếp theo'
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
    openNewTab: 'Tab mới',
    openAllNewTab: 'Mở tab mới',
    backToDirectory: 'Quay lại Danh bạ',
    closePopout: 'Đóng cửa sổ',
    allPlacesLabel: 'Tất cả quán tại Hoàn Kiếm'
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
    calories: 'Calories',
    protein: 'Đạm (Protein)',
    carbs: 'Tinh bột (Carbs)',
    fat: 'Chất béo (Fat)',
    communityReviews: 'Đánh Giá Cộng Đồng',
    embeddedMap: 'Bản Đồ Nhúng',
    staticMapTab: 'Bản đồ tĩnh',
    liveEmbedTab: 'Google Maps trực tiếp',
    staticMapBadge: 'Bản đồ tĩnh từ link quán',
    openGoogleMaps: 'Open in Google Maps',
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
    errPermission: 'Chưa thể đồng bộ đám mây. Hãy đăng nhập Google hoặc thử lưu lại.'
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
  trailsModal: {
    trailsTitle: 'Lộ Trình Tự Khám Phá Phố Cổ',
    streetFoodTitle: 'Văn Hóa Ẩm Thực Vỉa Hè & Gia Vị Hà Nội',
    curatorTitle: 'Lựa Chọn Biên Tập Viên',
    guidelinesTitle: 'Cam Kết Độc Lập & Không Tài Trợ RealLocal',
    closeGuide: 'Đóng hướng dẫn',
    trailsIntro: 'Khám phá những cung đường đi bộ qua 36 phố phường Hà Nội. Mỗi điểm dừng đều được sắp xếp vào khung giờ nồi nước dùng và bếp than đạt độ ngon nhất.',
    morningTag: 'Cung Sáng • 6:30 - 9:00',
    morningStats: '1.4 km • 3 Điểm dừng',
    morningName: 'Hành Trình Phở Sáng & Cà Phê Phố Cổ',
    morningDesc: 'Bắt đầu tại Phở Bát Đàn khi nước dùng xương ống trong và ngọt nhất. Đi bộ qua Bánh mì 25 thưởng thức bánh mì pate nóng giòn, rồi kết thúc trong con ngõ nhỏ tại Café Giảng với ly cà phê trứng.',
    locatePho: 'Xem Phở Bát Đàn',
    locateCafe: 'Xem Café Giảng',
    afternoonTag: 'Cung Trưa & Chiều • 11:30 - 14:00',
    afternoonStats: '950 m • 2 Điểm dừng',
    afternoonName: 'Cung Bún Chả Than Hoa & Bờ Hồ',
    afternoonDesc: 'Ăn trưa tại Bún chả Hàng Mành với chả nướng than thơm lừng và nem cua bể giòn rụm, sau đó tản bộ quanh Hồ Gươm thưởng thức nộm bò khô Long Vi Dung.',
    locateBunCha: 'Xem Bún Chả',
    locateNom: 'Xem Nộm Hồ Gươm',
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
  footer: {
    tagline: '• Bản Đồ Ẩm Thực Hoàn Kiếm',
    places: 'Địa điểm',
    reviews: 'Đánh giá'
  },
  toasts: {
    filtersReset: 'Đã đặt lại tất cả bộ lọc.',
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
