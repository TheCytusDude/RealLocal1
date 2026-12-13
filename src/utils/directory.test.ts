import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterPlaces,
  sortPlaces,
  countActiveFilters,
  recalculatePlaceRating,
  formatRating,
  isMustTryPlace,
  getRatingBubbles,
  getPinTooltipData,
  formatPriceLevel,
  adjustMapZoom,
  computeMapViewport,
  computeDensityHeatmapZones,
  isValidHoanKiemCoords,
  clampToHoanKiemBounds,
  buildGoogleMapsDirectionsUrl,
  UPLOADED_PLACE_MAP_EMBEDS,
  MULTI_PIN_EMBED_MAP_URL,
  matchUploadedPlaceEmbed,
  getPlaceEmbedMapUrl,
  buildGoogleMapsPlaceUrl,
  extractCoordsFromGoogleMapsLink,
  extractCidFromGoogleMapsLink,
  buildGoogleMapsEmbedUrlFromLink,
  ZONE_CAMERA_PRESETS,
  latLngToSvgCoords,
  svgCoordsToLatLng,
  MIN_MAP_ZOOM,
  MAX_MAP_ZOOM,
  MACRO_GOAL_PRESETS,
  CANONICAL_DISH_MACROS,
  SPECIALTY_PLACE_MACROS,
  ALL_VDD_DISH_PROFILES,
  getPlaceMacroProfile,
  getPlaceMacroProfiles,
  resolveEntryMacroProfile,
  computeEntryMacros,
  calculateDailyMacroTotals,
  calculateGoalProgress,
  buildCrawlTrayChartData,
  ALL_ZONES,
  VALID_ZONE_VALUES,
  getSimpleDishMacrosForPlace,
  formatRelativeTime,
  extractCleanFoodName,
  deriveSignatureDishOptions,
  isValidGoogleMapsUrl,
  resolveCoordsFromGoogleMapsLinkOrZone,
  isRetiredPlace,
  resolveSafePinNumber,
  pickRandomActivePlace,
  normalizeLetterBucket,
  groupPlacesAlphabetically,
  searchCommandPaletteSpots,
  buildZoneStripSummaries,
  FEATURED_STRIP_ZONES,
  getActiveZoneStripTargets
} from './directory';
import fs from 'node:fs';
import path from 'node:path';
import { Place, Review, FilterState, MacroLogEntry } from '../types';

const mockPlaces: Place[] = [
  {
    id: 'place-1',
    pinNumber: 1,
    name: 'Café Giảng',
    featuredDish: 'Cà phê trứng (Original Egg Coffee)',
    vietnameseDish: 'Cà phê trứng (Original Egg Coffee)',
    address: '39 Nguyễn Hữu Huân, Hàng Bạc',
    zone: 'Old Quarter',
    avgRating: 4.8,
    rating: 4.8,
    reviewCount: 382,
    reviewsCount: 382,
    meals: ['Breakfast'],
    cuisines: ['Cafe', 'Vietnamese'],
    dietary: ['Vegetarian Friendly'],
    badges: ["Travelers' Choice", 'Heritage 1946'],
    coordinates: { x: 420, y: 190 },
    geoCoordinates: { lat: 21.0338, lng: 105.8542 },
    topQuote: 'Silky, custardy whipped egg yolk',
    imageUrl: 'https://example.com/egg.jpg',
    imagePrompt: 'egg coffee',
    priceLevel: 1
  },
  {
    id: 'place-2',
    pinNumber: 2,
    name: 'Phở Bát Đàn',
    featuredDish: 'Phở bò gia truyền (Heritage Beef Phở)',
    vietnameseDish: 'Phở bò gia truyền (Heritage Beef Phở)',
    address: '49 Bát Đàn, Cửa Đông',
    zone: 'Old Quarter',
    avgRating: 4.7,
    rating: 4.7,
    reviewCount: 512,
    reviewsCount: 512,
    meals: ['Breakfast', 'Dinner'],
    cuisines: ['Vietnamese', 'Soups'],
    dietary: ['Halal'],
    badges: ["Travelers' Choice", 'Michelin Bib Gourmand'],
    coordinates: { x: 250, y: 160 },
    geoCoordinates: { lat: 21.0335, lng: 105.8458 },
    topQuote: 'Deep aromatic bone marrow broth',
    imageUrl: 'https://example.com/pho.jpg',
    imagePrompt: 'beef pho',
    priceLevel: 2
  },
  {
    id: 'place-6',
    pinNumber: 6,
    name: 'Nộm Bò Khô Hồ Hoàn Kiếm',
    featuredDish: 'Nộm bò khô & Chim quay',
    vietnameseDish: 'Nộm bò khô & Chim quay',
    address: '23 Hồ Hoàn Kiếm, Hàng Bạc',
    zone: 'Lake Area',
    avgRating: 4.5,
    rating: 4.5,
    reviewCount: 190,
    reviewsCount: 190,
    meals: ['Lunch', 'Dinner'],
    cuisines: ['Street Food'],
    dietary: ['Gluten Free Options'],
    badges: ['Lake Legend'],
    coordinates: { x: 410, y: 260 },
    geoCoordinates: { lat: 21.0315, lng: 105.8535 },
    topQuote: 'Tangled green papaya shreds',
    imageUrl: 'https://example.com/nom.jpg',
    imagePrompt: 'papaya salad',
    priceLevel: 1
  }
];

const defaultFilters: FilterState = {
  zone: 'all',
  meal: null,
  cuisine: null,
  dietary: null,
  minRating: 0,
  dish: null,
  badge: null,
  searchQuery: ''
};

test('filterPlaces: returns all places when no filters are set', () => {
  const result = filterPlaces(mockPlaces, defaultFilters);
  assert.equal(result.length, 3);
});

test('filterPlaces: filters by zone, cuisine, and dietary correctly', () => {
  const byZone = filterPlaces(mockPlaces, { ...defaultFilters, zone: 'Lake Area' });
  assert.equal(byZone.length, 1);
  assert.equal(byZone[0].id, 'place-6');

  const byCuisine = filterPlaces(mockPlaces, { ...defaultFilters, cuisine: 'Cafe' });
  assert.equal(byCuisine.length, 1);
  assert.equal(byCuisine[0].id, 'place-1');

  const byDietary = filterPlaces(mockPlaces, { ...defaultFilters, dietary: 'Halal' });
  assert.equal(byDietary.length, 1);
  assert.equal(byDietary[0].id, 'place-2');
});

test('filterPlaces: filters by meal correctly', () => {
  const breakfastSpots = filterPlaces(mockPlaces, { ...defaultFilters, meal: 'Breakfast' });
  assert.equal(breakfastSpots.length, 2);

  const lunchSpots = filterPlaces(mockPlaces, { ...defaultFilters, meal: 'Lunch' });
  assert.equal(lunchSpots.length, 1);
  assert.equal(lunchSpots[0].id, 'place-6');
});

test('filterPlaces: filters by minimum rating', () => {
  const highRated = filterPlaces(mockPlaces, { ...defaultFilters, minRating: 4.75 });
  assert.equal(highRated.length, 1);
  assert.equal(highRated[0].name, 'Café Giảng');
});

test('filterPlaces: filters by specific dish keyword', () => {
  const phoOnly = filterPlaces(mockPlaces, { ...defaultFilters, dish: 'Phở' });
  assert.equal(phoOnly.length, 1);
  assert.equal(phoOnly[0].id, 'place-2');
});

test('filterPlaces: filters by badge', () => {
  const bibGourmand = filterPlaces(mockPlaces, {
    ...defaultFilters,
    badge: 'Michelin Bib Gourmand'
  });
  assert.equal(bibGourmand.length, 1);
  assert.equal(bibGourmand[0].name, 'Phở Bát Đàn');
});

test('filterPlaces: searches across name and street address', () => {
  const searchAddress = filterPlaces(mockPlaces, { ...defaultFilters, searchQuery: 'Bát Đàn' });
  assert.equal(searchAddress.length, 1);
  assert.equal(searchAddress[0].name, 'Phở Bát Đàn');

  const searchCafe = filterPlaces(mockPlaces, { ...defaultFilters, searchQuery: 'giảng' });
  assert.equal(searchCafe.length, 1);
  assert.equal(searchCafe[0].name, 'Café Giảng');
});

test('filterPlaces: filters by priceLevel, macroFocus, and expanded dietary/cuisine options', () => {
  const withRichSpots: Place[] = [
    ...mockPlaces,
    {
      ...mockPlaces[2],
      id: 'place-26',
      pinNumber: 26,
      name: 'Ốc Nóng Hà Trang',
      featuredDish: 'Ốc mít luộc & Ngao hấp sả dứa',
      vietnameseDish: 'Ốc mít luộc & Ngao hấp sả dứa',
      cuisines: ['Seafood', 'Street Food', 'Vietnamese'],
      dietary: ['Vegan Options'],
      priceLevel: 2,
      simpleMacros: {
        dishName: 'Ốc mít luộc',
        calories: 310,
        protein: 28,
        carbs: 22,
        fat: 8
      }
    }
  ];

  const budgetOnly = filterPlaces(withRichSpots, { ...defaultFilters, priceLevel: 1 });
  assert.deepEqual(
    budgetOnly.map((p) => p.id),
    ['place-1', 'place-6']
  );

  const highProteinOnly = filterPlaces(withRichSpots, {
    ...defaultFilters,
    macroFocus: 'high-protein'
  });
  assert.ok(highProteinOnly.some((p) => p.id === 'place-26'));
  assert.equal(
    highProteinOnly.some((p) => p.id === 'place-1'),
    false
  );

  const lightOnly = filterPlaces(withRichSpots, {
    ...defaultFilters,
    macroFocus: 'light-kcal'
  });
  assert.ok(lightOnly.some((p) => p.id === 'place-1'));
  assert.ok(lightOnly.some((p) => p.id === 'place-26'));

  const seafoodOnly = filterPlaces(withRichSpots, {
    ...defaultFilters,
    cuisine: 'Seafood'
  });
  assert.deepEqual(
    seafoodOnly.map((p) => p.id),
    ['place-26']
  );

  const veganOnly = filterPlaces(withRichSpots, {
    ...defaultFilters,
    dietary: 'Vegan Options'
  });
  assert.deepEqual(
    veganOnly.map((p) => p.id),
    ['place-26']
  );
});

test('countActiveFilters: calculates active filters accurately', () => {
  assert.equal(countActiveFilters(defaultFilters), 0);

  const withFilters: FilterState = {
    ...defaultFilters,
    zone: 'Old Quarter',
    meal: 'Breakfast',
    cuisine: 'Vietnamese',
    priceLevel: 1,
    macroFocus: 'high-protein',
    searchQuery: 'pho'
  };
  assert.equal(countActiveFilters(withFilters), 6);
});

test('isValidHoanKiemCoords & latLngToSvgCoords: validates and projects Hoàn Kiếm coordinates', () => {
  assert.equal(isValidHoanKiemCoords(21.0338, 105.8512), true);
  assert.equal(isValidHoanKiemCoords(21.01, 105.8512), false);
  assert.equal(isValidHoanKiemCoords(21.0338, 105.9), false);

  const svg = latLngToSvgCoords(21.031, 105.851);
  assert.equal(svg.x, 400);
  assert.equal(svg.y, 330);

  const roundTrip = svgCoordsToLatLng(svg.x, svg.y);
  assert.equal(roundTrip.lat, 21.031);
  assert.equal(roundTrip.lng, 105.851);
});

test('recalculatePlaceRating: updates rating with new user reviews', () => {
  const reviews: Review[] = [
    {
      id: 'rev-1',
      placeId: 'place-1',
      placeName: 'Café Giảng',
      authorName: 'Tester',
      author: 'Tester',
      role: 'Local resident',
      rating: 5.0,
      comment: 'Superb',
      time: 'Just now'
    }
  ];

  const result = recalculatePlaceRating(reviews, 4.0, 10);
  assert.equal(result.rating, 4.1);
  assert.equal(result.reviewsCount, 11);
});

test('formatRating: formats to one decimal place', () => {
  assert.equal(formatRating(4.789), '4.8');
  assert.equal(formatRating(5), '5.0');
});

test('getRatingBubbles: returns correct dot representations', () => {
  const bubbles = getRatingBubbles(4.3);
  assert.equal(bubbles.length, 5);
  assert.equal(bubbles[0], 'full');
  assert.equal(bubbles[1], 'full');
  assert.equal(bubbles[2], 'full');
  assert.equal(bubbles[3], 'full');
  assert.equal(bubbles[4], 'empty');
});

test('getPinTooltipData: returns name, formatted rating, primary dish, and placement', () => {
  const tooltip1 = getPinTooltipData(mockPlaces[0]);
  assert.equal(tooltip1.name, 'Café Giảng');
  assert.equal(tooltip1.ratingText, '4.8');
  assert.equal(tooltip1.primaryDish, 'Cà phê trứng (Original Egg Coffee)');
  assert.equal(tooltip1.placement, 'above');

  const topEdgePlace: Place = {
    ...mockPlaces[0],
    coordinates: { x: 330, y: 80 }
  };
  const tooltipTop = getPinTooltipData(topEdgePlace);
  assert.equal(tooltipTop.placement, 'below');
});

test('formatPriceLevel: returns active and inactive dong symbols and labels', () => {
  const level1 = formatPriceLevel(1);
  assert.equal(level1.symbols, '₫');
  assert.equal(level1.inactiveSymbols, '₫₫');
  assert.equal(level1.label, 'Street-Level Value');

  const level2 = formatPriceLevel(2);
  assert.equal(level2.symbols, '₫₫');
  assert.equal(level2.inactiveSymbols, '₫');
  assert.equal(level2.label, 'Mid-Range Heritage');

  const level3 = formatPriceLevel(3);
  assert.equal(level3.symbols, '₫₫₫');
  assert.equal(level3.inactiveSymbols, '');
  assert.equal(level3.label, 'Specialty Dining');
});

test('adjustMapZoom: steps zoom in, out, and resets within bounds', () => {
  const z1 = adjustMapZoom(MIN_MAP_ZOOM, 'in');
  assert.equal(z1, 1.35);
  const z2 = adjustMapZoom(z1, 'in');
  assert.equal(z2, 1.7);
  const z3 = adjustMapZoom(z2, 'in');
  assert.equal(z3, MAX_MAP_ZOOM);
  assert.equal(adjustMapZoom(z3, 'in'), MAX_MAP_ZOOM);
  assert.equal(adjustMapZoom(z3, 'out'), 1.7);
  assert.equal(adjustMapZoom(z3, 'reset'), MIN_MAP_ZOOM);
  assert.equal(adjustMapZoom(MIN_MAP_ZOOM, 'out'), MIN_MAP_ZOOM);
});

test('computeMapViewport: focuses on cluster coordinates when zoomed in', () => {
  const defaultVp = computeMapViewport(1);
  assert.equal(defaultVp.viewBoxString, '0 0 800 700');
  assert.equal(defaultVp.zoomPercent, 100);

  const zoomedVp = computeMapViewport(2, { x: 400, y: 200 });
  assert.equal(zoomedVp.width, 400);
  assert.equal(zoomedVp.height, 350);
  assert.equal(zoomedVp.x, 200);
  assert.equal(zoomedVp.y, 25);
  assert.equal(zoomedVp.zoomPercent, 200);

  const tooltipZoomed = getPinTooltipData(mockPlaces[0], zoomedVp);
  assert.equal(tooltipZoomed.leftPercent, 55);
});

test('sortPlaces & filterPlaces: reorders by Highest Rating, Most Reviewed, and Price: Low to High', () => {
  const byReviews = sortPlaces(mockPlaces, 'reviews-desc');
  assert.deepEqual(
    byReviews.map((p) => p.id),
    ['place-2', 'place-1', 'place-6']
  );

  const byPrice = sortPlaces(mockPlaces, 'price-asc');
  assert.deepEqual(
    byPrice.map((p) => p.id),
    ['place-1', 'place-6', 'place-2']
  );

  const byRating = filterPlaces([mockPlaces[2], mockPlaces[0], mockPlaces[1]], {
    ...defaultFilters,
    sortBy: 'rating-desc'
  });
  assert.deepEqual(
    byRating.map((p) => p.id),
    ['place-1', 'place-2', 'place-6']
  );
});

test('isMustTryPlace: returns true only for places rated 4.8 or higher', () => {
  assert.equal(isMustTryPlace(4.8), true);
  assert.equal(isMustTryPlace(4.9), true);
  assert.equal(isMustTryPlace(4.7), false);
  assert.equal(isMustTryPlace(4.5), false);
});

test('computeDensityHeatmapZones: computes concentration and rating-weighted thermal zones', () => {
  assert.deepEqual(computeDensityHeatmapZones([]), []);

  const zones = computeDensityHeatmapZones(mockPlaces);
  assert.equal(zones.length, 3);
  const cafeZone = zones.find((z) => z.id === 'heat-place-1');
  assert.ok(cafeZone);
  assert.equal(cafeZone.neighborCount, 1);
  assert.equal(cafeZone.tier, 'peak');
  assert.ok(cafeZone.radius > 110);
});

test('clampToHoanKiemBounds & buildGoogleMapsDirectionsUrl: clamps coordinates and builds directions URL', () => {
  const clampedLow = clampToHoanKiemBounds(20.99, 105.81);
  assert.deepEqual(clampedLow, { lat: 21.02, lng: 105.84 });

  const clampedHigh = clampToHoanKiemBounds(21.09, 105.92);
  assert.deepEqual(clampedHigh, { lat: 21.042, lng: 105.862 });

  const inside = clampToHoanKiemBounds(21.03384, 105.85421);
  assert.deepEqual(inside, { lat: 21.0338, lng: 105.8542 });

  const url = buildGoogleMapsDirectionsUrl(mockPlaces[0]);
  assert.ok(url.startsWith('https://www.google.com/maps/dir/?api=1&destination='));
  assert.ok(url.includes(encodeURIComponent('Café Giảng')));
  assert.ok(url.includes(encodeURIComponent('Hoàn Kiếm')));

  const coordFallbackUrl = buildGoogleMapsDirectionsUrl({
    name: '',
    address: '',
    geoCoordinates: { lat: 21.0338, lng: 105.8542 }
  });
  assert.ok(coordFallbackUrl.includes('destination=21.0338%2C105.8542'));
  assert.equal(ZONE_CAMERA_PRESETS['Old Quarter'].zoom, 16);
});

test('matchUploadedPlaceEmbed & getPlaceEmbedMapUrl: matches all 6 uploaded embed files by name or ID', () => {
  assert.equal(UPLOADED_PLACE_MAP_EMBEDS.length, 6);

  const vuaChaCa = matchUploadedPlaceEmbed({ name: 'Vua Chả Cá - 09 Lý Thường Kiệt' });
  assert.ok(vuaChaCa);
  assert.equal(vuaChaCa.id, 'place-3');
  assert.ok(vuaChaCa.embedUrl.includes('2zVnVhIENo4bqjIEPDoSAtIDA5IEzDvSBUaMaw4budbmcgS2nhu4d0'));

  const banhMi25 = getPlaceEmbedMapUrl({
    id: 'place-5',
    name: 'Bánh mì 25',
    address: '25 Hàng Cá'
  });
  assert.ok(banhMi25.includes('2sBanh%20Mi%2025'));

  const cafeGiang = getPlaceEmbedMapUrl({
    id: 'place-1',
    name: 'Café Giảng',
    address: '39 Nguyễn Hữu Huân'
  });
  assert.ok(cafeGiang.includes('2zQ2Fmw6kgR2nhuqNuZw'));

  const phoBatDan = getPlaceEmbedMapUrl({
    id: 'place-2',
    name: 'Phở Gia Truyền Bát Đàn',
    address: '49 Bát Đàn'
  });
  assert.ok(phoBatDan.includes('2zUGjhu58gR2lhIFRydXnhu4FuIELDoXQgxJDDoG4'));

  const longViDung = getPlaceEmbedMapUrl({
    id: 'place-6',
    name: 'Long Vi Dung Nộm Thịt Bò Khô',
    address: '23 Hồ Hoàn Kiếm'
  });
  assert.ok(longViDung.includes('2zTG9uZyBWaSBEdW5nIE7hu5ltIFRo4buLdCBCw7IgS2jDtA'));

  const bunChaDacKim = getPlaceEmbedMapUrl({
    id: 'place-4',
    name: 'Bún Chả Đắc Kim',
    address: '1 Hàng Mành'
  });
  assert.ok(bunChaDacKim.includes('2zQsO6biBDaOG6oyDEkOG6r2MgS2lt'));

  const popoutUrl = buildGoogleMapsPlaceUrl({
    id: 'place-3',
    name: 'Vua Chả Cá - 09 Lý Thường Kiệt',
    address: '09 Lý Thường Kiệt',
    geoCoordinates: { lat: 21.0212, lng: 105.857 }
  });
  assert.ok(popoutUrl.startsWith('https://www.google.com/maps/search/?api=1&query='));
  assert.equal(
    MULTI_PIN_EMBED_MAP_URL,
    'https://www.google.com/maps/d/embed?mid=1Te7lTjtRVC2YAcvGiKrjkCxQfku3p8M&ehbc=2E312F'
  );

  // Verify exact Google Maps ratings and review counts from embedded maps
  const expectedGoogleData: Record<string, { rating: number; reviewCount: number }> = {
    'place-1': { rating: 4.6, reviewCount: 207 },
    'place-2': { rating: 4.3, reviewCount: 5714 },
    'place-3': { rating: 4.8, reviewCount: 6456 },
    'place-4': { rating: 3.9, reviewCount: 8548 },
    'place-5': { rating: 4.5, reviewCount: 17796 },
    'place-6': { rating: 4.0, reviewCount: 1703 }
  };

  for (const entry of UPLOADED_PLACE_MAP_EMBEDS) {
    assert.equal(entry.rating, expectedGoogleData[entry.id].rating);
    assert.equal(entry.reviewCount, expectedGoogleData[entry.id].reviewCount);
  }
});

test('clampRating & formatRating: supports full 0.0 to 5.0 rating scale', () => {
  assert.equal(formatRating(0), '0.0');
  assert.equal(formatRating(-1.5), '0.0');
  assert.equal(formatRating(5.8), '5.0');
  assert.equal(formatRating(3.9), '3.9');
  assert.equal(formatRating(4.6), '4.6');

  const bubblesZero = getRatingBubbles(0.0);
  assert.deepEqual(bubblesZero, ['empty', 'empty', 'empty', 'empty', 'empty']);

  const bubblesFive = getRatingBubbles(5.0);
  assert.deepEqual(bubblesFive, ['full', 'full', 'full', 'full', 'full']);
});

test('getPlaceMacroProfile, getPlaceMacroProfiles & computeEntryMacros: calculates official VDD portions and local Hanoi modifiers accurately', () => {
  assert.equal(Object.keys(CANONICAL_DISH_MACROS).length, 7);
  assert.equal(ALL_VDD_DISH_PROFILES.length, 7);
  assert.equal(MACRO_GOAL_PRESETS.length, 3);

  // Verify official VDD codes and calories across all 7 sheets
  assert.equal(CANONICAL_DISH_MACROS['place-1'].vddCode, 'SFF-113060');
  assert.equal(CANONICAL_DISH_MACROS['place-1'].calories, 228.8);
  assert.equal(CANONICAL_DISH_MACROS['place-2'].vddCode, 'HAN-113047');
  assert.equal(CANONICAL_DISH_MACROS['place-2'].calories, 441.7);
  assert.equal(CANONICAL_DISH_MACROS['place-3'].vddCode, 'SFF-111017');
  assert.equal(CANONICAL_DISH_MACROS['place-3'].calories, 666.1);
  assert.equal(CANONICAL_DISH_MACROS['place-4'].vddCode, 'HAN-113016');
  assert.equal(CANONICAL_DISH_MACROS['place-4'].calories, 1230.6);
  assert.equal(CANONICAL_DISH_MACROS['place-4-nem-cua-be'].vddCode, 'SFF-113017');
  assert.equal(CANONICAL_DISH_MACROS['place-4-nem-cua-be'].calories, 596.3);
  assert.equal(CANONICAL_DISH_MACROS['place-5'].vddCode, 'HAN-112048');
  assert.equal(CANONICAL_DISH_MACROS['place-5'].calories, 678.8);
  assert.equal(CANONICAL_DISH_MACROS['place-6'].vddCode, 'HAN-112061');
  assert.equal(CANONICAL_DISH_MACROS['place-6'].calories, 397.6);

  // Multi-dish support for Bún Chả Đắc Kim (place-4)
  const dacKimPlace: Place = {
    ...mockPlaces[0],
    id: 'place-4',
    name: 'Bún Chả Đắc Kim',
    featuredDish: 'Bún chả & Bún nem cua bể'
  };
  const dacKimProfiles = getPlaceMacroProfiles(dacKimPlace);
  assert.equal(dacKimProfiles.length, 2);
  assert.equal(dacKimProfiles[0].vddCode, 'HAN-113016');
  assert.equal(dacKimProfiles[1].vddCode, 'SFF-113017');

  const nemCuaProfile = getPlaceMacroProfile(dacKimPlace, 'place-4-nem-cua-be');
  assert.equal(nemCuaProfile.id, 'place-4-nem-cua-be');
  assert.equal(nemCuaProfile.calories, 596.3);

  const phoProfile = getPlaceMacroProfile(mockPlaces[1]);
  assert.equal(phoProfile.placeId, 'place-2');
  assert.equal(phoProfile.calories, 441.7);
  assert.equal(phoProfile.protein, 22.6);
  assert.ok((phoProfile.ingredients?.length ?? 0) >= 6);
  assert.equal(phoProfile.micronutrients?.calciumMg, 62.0);

  // 1x portion with no modifiers
  const standardMacros = computeEntryMacros(phoProfile, 1, []);
  assert.equal(standardMacros.calories, 441.7);
  assert.equal(standardMacros.protein, 22.6);
  assert.equal(standardMacros.carbs, 72.1);
  assert.equal(standardMacros.fat, 7.0);
  assert.equal(standardMacros.sodium, 63.2);

  // 0.5x tasting portion + poached egg (+72 kcal, +6.3g P, +70mg Na) + extra beef (+59.1 kcal, +10.5g P, +25mg Na)
  const customizedMacros = computeEntryMacros(phoProfile, 0.5, [
    'mod-poached-egg',
    'mod-half-broth'
  ]);
  assert.equal(customizedMacros.calories, 351.9);
  assert.equal(customizedMacros.protein, 28.1);
  assert.equal(customizedMacros.sodium, 126.6);

  // Verify SPECIALTY_PLACE_MACROS covers place-7..place-31 (with place-15 removed)
  assert.ok(Object.keys(SPECIALTY_PLACE_MACROS).length >= 24);
  assert.equal(SPECIALTY_PLACE_MACROS['place-15'], undefined);
  const kingRotiMacro = getPlaceMacroProfile({
    ...mockPlaces[1],
    id: 'place-12',
    name: 'King Roti',
    featuredDish: 'Bánh Roti Cà phê',
    vietnameseDish: 'Bánh Roti Cà phê',
    cuisines: ['Bakery']
  });
  assert.equal(kingRotiMacro.calories, 365);
  assert.equal(kingRotiMacro.protein, 7.4);

  const yenPhuongMacro = getPlaceMacroProfile({
    ...mockPlaces[1],
    id: 'place-14',
    name: 'Quán Ngan Trăm Món Yến Phương',
    featuredDish: 'Ngan cháy tỏi & Bún miến ngan',
    vietnameseDish: 'Ngan cháy tỏi & Bún miến ngan',
    cuisines: ['Vietnamese']
  });
  assert.equal(yenPhuongMacro.calories, 560);
  assert.equal(yenPhuongMacro.protein, 34.5);

  const redChilliMacro = getPlaceMacroProfile({
    ...mockPlaces[1],
    id: 'place-21',
    name: 'Nhà hàng Red Chilli',
    featuredDish: 'Butter Chicken & Garlic Naan',
    vietnameseDish: 'Butter Chicken & Garlic Naan',
    cuisines: ['Indian', 'Asian']
  });
  assert.equal(redChilliMacro.calories, 685);
  assert.equal(redChilliMacro.protein, 34.0);

  const rhythmsMacro = getPlaceMacroProfile({
    ...mockPlaces[1],
    id: 'place-25',
    name: 'The Rhythms Restaurant',
    featuredDish: 'Wagyu Steak & Pan-Seared Black Cod',
    vietnameseDish: 'Wagyu Steak & Pan-Seared Black Cod',
    cuisines: ['Fine Dining', 'Vietnamese']
  });
  assert.equal(rhythmsMacro.calories, 720);

  const ocHaTrangMacro = getPlaceMacroProfile({
    ...mockPlaces[1],
    id: 'place-26',
    name: 'Ốc Nóng Hà Trang',
    featuredDish: 'Ốc mít luộc & Ngao hấp sả dứa',
    vietnameseDish: 'Ốc mít luộc & Ngao hấp sả dứa',
    cuisines: ['Seafood', 'Street Food']
  });
  assert.equal(ocHaTrangMacro.calories, 310);

  const phamBangMacro = getPlaceMacroProfile({
    ...mockPlaces[1],
    id: 'place-27',
    name: 'Bánh trôi tàu Phạm Bằng',
    featuredDish: 'Bánh trôi tàu gừng & Chí mà phù',
    vietnameseDish: 'Bánh trôi tàu gừng & Chí mà phù',
    cuisines: ['Dessert', 'Street Food']
  });
  assert.equal(phamBangMacro.calories, 345);

  const leThinhMacro = getPlaceMacroProfile({
    ...mockPlaces[1],
    id: 'place-28',
    name: 'Cửa Hàng Xôi - Chè Lê Thịnh',
    featuredDish: 'Xôi vò chè hoa cau & Xôi cốm',
    vietnameseDish: 'Xôi vò chè hoa cau & Xôi cốm',
    cuisines: ['Dessert', 'Vietnamese']
  });
  assert.equal(leThinhMacro.calories, 380);
});

test('calculateDailyMacroTotals, resolveEntryMacroProfile & calculateGoalProgress: sums daily crawl tray and computes macro split percentages', () => {
  const entries: MacroLogEntry[] = [
    {
      id: 'log-1',
      placeId: 'place-1',
      profileId: 'place-1',
      placeName: 'Café Giảng',
      dishName: 'Cà phê trứng (Egg coffee)',
      portion: 1,
      selectedModifierIds: [],
      mealSlot: 'Breakfast'
    },
    {
      id: 'log-2',
      placeId: 'place-2',
      profileId: 'place-2',
      placeName: 'Phở Gia Truyền Bát Đàn',
      dishName: 'Phở bò tái (Noodle soup with eye round steak and meat balls)',
      portion: 1,
      selectedModifierIds: ['mod-poached-egg'],
      mealSlot: 'Lunch'
    },
    {
      id: 'log-3',
      placeId: 'place-4',
      profileId: 'place-4-nem-cua-be',
      placeName: 'Bún Chả Đắc Kim',
      dishName: 'Bún nem cua bể (Rice vermicelli with Crab spring rolls)',
      portion: 1,
      selectedModifierIds: [],
      mealSlot: 'Dinner'
    }
  ];

  const resolvedNem = resolveEntryMacroProfile(entries[2], mockPlaces);
  assert.equal(resolvedNem.vddCode, 'SFF-113017');

  const totals = calculateDailyMacroTotals(entries, mockPlaces);
  assert.equal(totals.calories, 1338.8);
  assert.equal(totals.protein, 51);
  assert.equal(totals.carbs, 201.1);
  assert.equal(totals.fat, 36.6);
  assert.equal(totals.proteinPct + totals.carbsPct + totals.fatPct, 100);

  assert.equal(calculateGoalProgress(1100, 2200), 50);
  assert.equal(calculateGoalProgress(2500, 2200), 100);
  assert.equal(calculateGoalProgress(0, 2200), 0);
});

test('buildCrawlTrayChartData: transforms crawl tray entries into per-dish calorie and macro bar chart rows', () => {
  assert.deepEqual(buildCrawlTrayChartData([], mockPlaces), []);

  const entries: MacroLogEntry[] = [
    {
      id: 'log-1',
      placeId: 'place-2',
      profileId: 'place-2',
      placeName: 'Phở Gia Truyền Bát Đàn',
      dishName: 'Phở bò tái (Noodle soup with eye round steak and meat balls)',
      portion: 1,
      selectedModifierIds: ['mod-poached-egg'],
      mealSlot: 'Breakfast'
    },
    {
      id: 'log-2',
      placeId: 'place-1',
      profileId: 'place-1',
      placeName: 'Café Giảng',
      dishName: 'Cà phê trứng (Egg coffee)',
      portion: 0.5,
      selectedModifierIds: ['mod-less-condensed'],
      mealSlot: 'Breakfast'
    }
  ];

  const chartData = buildCrawlTrayChartData(entries, mockPlaces);
  assert.equal(chartData.length, 2);

  assert.equal(chartData[0].id, 'log-1');
  assert.equal(chartData[0].calories, 513.7);
  assert.equal(chartData[0].protein, 28.9);
  assert.equal(chartData[0].carbs, 72.7);
  assert.equal(chartData[0].fat, 11.8);
  assert.equal(chartData[0].proteinKcal, 115.6);
  assert.equal(chartData[0].carbsKcal, 290.8);
  assert.equal(chartData[0].fatKcal, 106.2);
  assert.equal(chartData[0].modifierLabels.length, 1);

  assert.equal(chartData[1].id, 'log-2');
  assert.ok(chartData[1].shortName.includes('(0.5x)'));
  assert.equal(chartData[1].calories, 89.8);
  assert.equal(chartData[1].protein, 3.7);
  assert.equal(chartData[1].carbs, 0.3);
  assert.equal(chartData[1].fat, 8.2);
});

test('ALL_ZONES & VALID_ZONE_VALUES: defines 13 Hoàn Kiếm zones with valid coordinates inside bounds', () => {
  assert.equal(ALL_ZONES.length, 13);
  assert.equal(VALID_ZONE_VALUES.length, 13);
  for (const z of ALL_ZONES) {
    assert.equal(isValidHoanKiemCoords(z.defaultCoords.lat, z.defaultCoords.lng), true);
  }
});

test('getSimpleDishMacrosForPlace & getPlaceMacroProfiles: handles blank placeholders and custom simpleMacros', () => {
  const blankSlot: Place = {
    id: 'place-7',
    pinNumber: 7,
    name: '',
    featuredDish: '',
    vietnameseDish: '',
    address: '',
    zone: 'Đồng Xuân',
    avgRating: 0,
    rating: 0,
    reviewCount: 0,
    reviewsCount: 0,
    meals: [],
    cuisines: [],
    dietary: [],
    badges: [],
    coordinates: { x: 400, y: 200 },
    geoCoordinates: { lat: 21.0382, lng: 105.8495 },
    topQuote: '',
    imageUrl: '',
    imagePrompt: '',
    priceLevel: 1,
    isPlaceholder: true,
    simpleMacros: { dishName: '', calories: null, protein: null, carbs: null, fat: null }
  };

  assert.deepEqual(getSimpleDishMacrosForPlace(blankSlot), []);
  assert.deepEqual(getPlaceMacroProfiles(blankSlot), []);

  const filledSlot: Place = {
    ...blankSlot,
    name: 'Bún Mọc Hàng Lược',
    featuredDish: 'Bún mọc sườn',
    isPlaceholder: false,
    simpleMacros: {
      dishName: 'Bún mọc sườn',
      calories: 480,
      protein: 26,
      carbs: 58,
      fat: 14
    }
  };

  const simple = getSimpleDishMacrosForPlace(filledSlot);
  assert.equal(simple.length, 1);
  assert.equal(simple[0].dishName, 'Bún mọc sườn');
  assert.equal(simple[0].calories, 480);
  assert.equal(simple[0].protein, 26);
  assert.equal(simple[0].carbs, 58);
  assert.equal(simple[0].fat, 14);

  const profiles = getPlaceMacroProfiles(filledSlot);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].calories, 480);

  // Filter blank slots by zone cleanly
  const dongXuanFiltered = filterPlaces([blankSlot, mockPlaces[0]], {
    ...defaultFilters,
    zone: 'Đồng Xuân'
  });
  assert.equal(dongXuanFiltered.length, 1);
  assert.equal(dongXuanFiltered[0].id, 'place-7');

  // Filter by status: filled vs open slots
  const filledOnly = filterPlaces([blankSlot, mockPlaces[0]], {
    ...defaultFilters,
    status: 'filled'
  });
  assert.equal(filledOnly.length, 1);
  assert.equal(filledOnly[0].id, 'place-1');

  const openOnly = filterPlaces([blankSlot, mockPlaces[0]], {
    ...defaultFilters,
    status: 'open'
  });
  assert.equal(openOnly.length, 1);
  assert.equal(openOnly[0].id, 'place-7');
  assert.equal(countActiveFilters({ ...defaultFilters, status: 'open' }), 1);

  // Search by slot number
  const bySlotSearch = filterPlaces([blankSlot, mockPlaces[0]], {
    ...defaultFilters,
    searchQuery: 'slot #7'
  });
  assert.equal(bySlotSearch.length, 1);
  assert.equal(bySlotSearch[0].id, 'place-7');
});

test('formatRelativeTime: formats real-time timestamps cleanly', () => {
  const now = Date.now();
  assert.equal(formatRelativeTime(undefined, 'Fallback'), 'Fallback');
  assert.equal(formatRelativeTime(now - 10_000), 'Just now');
  assert.equal(formatRelativeTime(now - 5 * 60_000), '5m ago');
  assert.equal(formatRelativeTime(now - 3 * 3600_000), '3h ago');
  assert.equal(formatRelativeTime(now - 2 * 86400_000), '2d ago');
});

test('extractCleanFoodName: strips parenthetical translations and VDD codes cleanly', () => {
  assert.equal(extractCleanFoodName('Cà phê trứng (Egg coffee • VDD SFF-113060)'), 'Cà phê trứng');
  assert.equal(
    extractCleanFoodName('Phở bò tái (Noodle soup with eye round steak & meat balls • VDD HAN-113047)'),
    'Phở bò tái'
  );
  assert.equal(
    extractCleanFoodName('Bún chả (HAN-113016) & Bún nem cua bể (SFF-113017)'),
    'Bún chả & Bún nem cua bể'
  );
  assert.equal(extractCleanFoodName('Chè sen long nhãn'), 'Chè sen long nhãn');
  assert.equal(extractCleanFoodName(''), '');
});

test('deriveSignatureDishOptions & Dessert filter: updates dynamically from added places and supports Dessert', () => {
  const dessertSpot: Place = {
    ...mockPlaces[0],
    id: 'place-7',
    pinNumber: 7,
    name: 'Chè Bốn Mùa',
    featuredDish: 'Chè sen long nhãn (Lotus seed sweet soup)',
    vietnameseDish: 'Chè sen long nhãn (Lotus seed sweet soup)',
    cuisines: ['Dessert', 'Vietnamese'],
    dishes: ['Chè sen long nhãn', 'Tàu hũ'],
    isPlaceholder: false
  };

  const options = deriveSignatureDishOptions([...mockPlaces, dessertSpot]);
  assert.ok(options.some((o) => o.val === 'Phở'));
  assert.ok(options.some((o) => o.val === 'Chè sen long nhãn'));
  assert.ok(options.some((o) => o.val === 'Tàu hũ'));

  const trangMiengSpot: Place = {
    ...mockPlaces[0],
    id: 'place-8',
    pinNumber: 8,
    name: 'Sinh tố Hoa Béo',
    featuredDish: 'Tráng miệng',
    vietnameseDish: 'Tráng miệng',
    cuisines: ['Vietnamese'],
    dishes: ['Tráng miệng'],
    isPlaceholder: false
  };

  const dessertOnly = filterPlaces([...mockPlaces, dessertSpot, trangMiengSpot], {
    ...defaultFilters,
    cuisine: 'Dessert'
  });
  assert.equal(dessertOnly.length, 2);
  assert.ok(dessertOnly.some((p) => p.id === 'place-7'));
  assert.ok(dessertOnly.some((p) => p.id === 'place-8'));

  const dishFiltered = filterPlaces([...mockPlaces, dessertSpot], {
    ...defaultFilters,
    dish: 'Chè sen long nhãn'
  });
  assert.equal(dishFiltered.length, 1);
  assert.equal(dishFiltered[0].id, 'place-7');
});

test('getPlaceEmbedMapUrl & buildGoogleMapsEmbedUrlFromLink: builds exact CID-pinned embeds from place Google Maps links', () => {
  const huyenAnhLink =
    'https://www.google.com/maps/place/B%C3%BAn+Ch%E1%BA%A3+Que+Tre+Huy%E1%BB%81n+Anh/@21.035012,105.851345,17z/data=!3m1!4b1!4m6!3m5!1s0x3135abc0a1b2c3d4:0x1122334455667788!8m2!3d21.035012!4d105.851345!16s%2Fg%2F11c5abc?hl=vi';

  assert.deepEqual(extractCoordsFromGoogleMapsLink(huyenAnhLink), {
    lat: 21.035012,
    lng: 105.851345
  });
  assert.equal(
    extractCidFromGoogleMapsLink(huyenAnhLink),
    '0x3135abc0a1b2c3d4:0x1122334455667788'
  );

  const built = buildGoogleMapsEmbedUrlFromLink(huyenAnhLink, 'Bún Chả Que Tre Huyền Anh');
  assert.ok(built);
  assert.ok(built.startsWith('https://www.google.com/maps/embed?pb='));
  assert.ok(built.includes('0x3135abc0a1b2c3d4%3A0x1122334455667788'));
  assert.ok(built.includes('!2d105.851345!3d21.035012'));

  // getPlaceEmbedMapUrl prioritizes googleMapsUrl CID over fallback query embeds
  const resolved = getPlaceEmbedMapUrl({
    id: 'place-20',
    name: 'Bún Chả Que Tre Huyền Anh',
    address: '33 Hàng Giầy, Hoàn Kiếm',
    geoCoordinates: { lat: 21.035, lng: 105.8513 },
    googleMapsUrl: huyenAnhLink
  });
  assert.equal(resolved, built);

  // place-1 Café Giảng uses accurate 39 Nguyễn Hữu Huân coordinates even without googleMapsUrl
  const cafeGiangEmbed = getPlaceEmbedMapUrl({
    id: 'place-1',
    name: 'Café Giảng',
    address: '39 Nguyễn Hữu Huân, Hoàn Kiếm'
  });
  assert.ok(cafeGiangEmbed.includes('!2d105.8545!3d21.0335'));
  assert.ok(cafeGiangEmbed.includes('0x3135abc06eb9693d%3A0xf4da708044e6fd6c'));

  // Place with coords only (no CID) gets coordinate-centered embed fallback
  const coordFallback = getPlaceEmbedMapUrl({
    id: 'place-99',
    name: 'Custom Spot',
    address: '12 Hàng Buồm',
    geoCoordinates: { lat: 21.0355, lng: 105.8531 }
  });
  assert.ok(coordFallback.includes('ll=21.0355,105.8531'));
  assert.ok(coordFallback.includes('output=embed'));
});

test('isValidGoogleMapsUrl & resolveCoordsFromGoogleMapsLinkOrZone: validates Google Maps URLs and extracts or falls back coords', () => {
  assert.equal(
    isValidGoogleMapsUrl('https://www.google.com/maps/place/Ph%E1%BB%9F+Th%C3%ACn/@21.0285,105.8520,17z'),
    true
  );
  assert.equal(isValidGoogleMapsUrl('https://maps.app.goo.gl/abc123XYZ'), true);
  assert.equal(isValidGoogleMapsUrl('https://goo.gl/maps/abc123'), true);
  assert.equal(isValidGoogleMapsUrl('https://maps.google.com/?q=21.0338,105.8542'), true);

  assert.equal(isValidGoogleMapsUrl(''), false);
  assert.equal(isValidGoogleMapsUrl('not a link'), false);
  assert.equal(isValidGoogleMapsUrl('https://example.com/maps'), false);
  assert.equal(isValidGoogleMapsUrl('https://www.google.com/search?q=pho'), false);
  assert.equal(isValidGoogleMapsUrl('javascript:alert(1)'), false);

  const fromLink = resolveCoordsFromGoogleMapsLinkOrZone(
    'https://www.google.com/maps/place/Test/@21.0335,105.8545,17z',
    'Old Quarter'
  );
  assert.deepEqual(fromLink, { lat: 21.0335, lng: 105.8545 });

  const fromShortLink = resolveCoordsFromGoogleMapsLinkOrZone(
    'https://maps.app.goo.gl/shortExample123',
    'French Quarter'
  );
  assert.deepEqual(fromShortLink, { lat: 21.0235, lng: 105.8555 });
});

test('isRetiredPlace & resolveSafePinNumber: removes #15 and preserves pinNumber 16+', () => {
  assert.equal(isRetiredPlace({ id: 'place-15', pinNumber: 15 }), true);
  assert.equal(isRetiredPlace({ id: 'place-custom', pinNumber: 15 }), true);
  assert.equal(isRetiredPlace({ id: 'place-16', pinNumber: 16 }), false);

  assert.equal(resolveSafePinNumber(16, 14), 16);
  assert.equal(resolveSafePinNumber(undefined, 14), 16);
  assert.equal(resolveSafePinNumber(15, 14), 16);

  const rawInitial = fs.readFileSync(path.join(process.cwd(), 'src/data/initialData.ts'), 'utf8');
  assert.equal(/\bpinNumber:\s*15\b/.test(rawInitial), false);
  assert.equal(/place-15/.test(rawInitial), false);
  assert.equal(/regenerated_image/.test(rawInitial), false);
  assert.equal(/export const INITIAL_REVIEWS: Review\[\] = \[\];/.test(rawInitial), true);
  assert.equal(rawInitial.includes('Tiệm Chay Lá'), true);
  assert.equal(rawInitial.includes('Halal Food Station'), true);
  assert.equal(rawInitial.includes('Kachi Kitchen'), true);
});

test('pickRandomActivePlace: selects non-placeholder spot while avoiding currently selected spot when possible', () => {
  assert.equal(pickRandomActivePlace([]), null);

  const placeholderOnly: Place[] = [
    {
      ...mockPlaces[0],
      id: 'slot-99',
      name: '',
      isPlaceholder: true
    }
  ];
  assert.equal(pickRandomActivePlace(placeholderOnly), null);

  const single = pickRandomActivePlace([mockPlaces[0]], 'place-1', () => 0.5);
  assert.equal(single?.id, 'place-1');

  const mixed = [...mockPlaces, ...placeholderOnly];
  const pickedExcludingFirst = pickRandomActivePlace(mixed, 'place-1', () => 0);
  assert.equal(pickedExcludingFirst?.id, 'place-2');

  const pickedUpperBoundary = pickRandomActivePlace(mixed, 'place-1', () => 0.999);
  assert.equal(pickedUpperBoundary?.id, 'place-6');

  const pickedInvalidRng = pickRandomActivePlace(mixed, 'place-2', () => Number.NaN);
  assert.equal(pickedInvalidRng?.id, 'place-1');
});

test('normalizeLetterBucket & groupPlacesAlphabetically: buckets Vietnamese Đ/đ, diacritics, and open slots cleanly', () => {
  assert.equal(normalizeLetterBucket('Đắc Kim'), 'D');
  assert.equal(normalizeLetterBucket('đồng xuân'), 'D');
  assert.equal(normalizeLetterBucket('Phở Bát Đàn'), 'P');
  assert.equal(normalizeLetterBucket('Ốc Nóng Hà Trang'), 'O');
  assert.equal(normalizeLetterBucket('12 Hàng Muối'), '#');
  assert.equal(normalizeLetterBucket(''), '#');

  const slot: Place = {
    ...mockPlaces[0],
    id: 'slot-10',
    pinNumber: 10,
    name: '',
    isPlaceholder: true
  };
  const dacKim: Place = {
    ...mockPlaces[0],
    id: 'place-dac-kim',
    pinNumber: 4,
    name: 'Đắc Kim Bún Chả'
  };

  const groups = groupPlacesAlphabetically([...mockPlaces, dacKim, slot]);
  assert.deepEqual(
    groups.map((g) => g.letter),
    ['C', 'D', 'N', 'P', '#']
  );
  assert.equal(groups.find((g) => g.letter === 'D')?.places[0].id, 'place-dac-kim');
  assert.equal(groups.find((g) => g.letter === '#')?.places[0].id, 'slot-10');
});

test('searchCommandPaletteSpots: ranks name, dish, and accent-insensitive matches and excludes placeholders', () => {
  const slot: Place = {
    ...mockPlaces[0],
    id: 'slot-99',
    name: '',
    isPlaceholder: true
  };
  const all = [...mockPlaces, slot];

  const defaultList = searchCommandPaletteSpots(all, '', 5);
  assert.equal(defaultList.length, 3);
  assert.equal(defaultList[0].id, 'place-1'); // highest rated 4.8

  const accentFree = searchCommandPaletteSpots(all, 'pho bat dan');
  assert.equal(accentFree.length, 1);
  assert.equal(accentFree[0].id, 'place-2');

  const byDish = searchCommandPaletteSpots(all, 'egg coffee');
  assert.equal(byDish.length, 1);
  assert.equal(byDish[0].id, 'place-1');
});

test('buildZoneStripSummaries: picks top-rated spot per featured zone and skips empty zones', () => {
  const summaries = buildZoneStripSummaries(mockPlaces, [
    'Old Quarter',
    'Lake Area',
    'French Quarter'
  ]);
  assert.equal(summaries.length, 2);
  assert.equal(summaries[0].zone, 'Old Quarter');
  assert.equal(summaries[0].spotCount, 2);
  assert.equal(summaries[0].topPlace.id, 'place-1');
  assert.equal(summaries[1].zone, 'Lake Area');
  assert.equal(summaries[1].spotCount, 1);
});

test('getActiveZoneStripTargets: returns featured zones or appends non-featured active zone', () => {
  assert.deepEqual(getActiveZoneStripTargets('all'), FEATURED_STRIP_ZONES);
  assert.deepEqual(getActiveZoneStripTargets('Lake Area'), FEATURED_STRIP_ZONES);

  const withDongXuan = getActiveZoneStripTargets('Đồng Xuân');
  assert.equal(withDongXuan.length, FEATURED_STRIP_ZONES.length + 1);
  assert.equal(withDongXuan[withDongXuan.length - 1], 'Đồng Xuân');
});

