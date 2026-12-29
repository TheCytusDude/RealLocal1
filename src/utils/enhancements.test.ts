import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { FilterState, Place, Review } from '../types';
import {
  countActiveFilters,
  filterPlaces,
  isValidHoanKiemCoords,
  parsePriceRangeVnd,
  sortPlaces
} from './directory';
import {
  formatOpenHours,
  formatPriceLevelLabel,
  formatRelativeTimeLabel,
  formatReviewCountLabel,
  formatVndCompact,
  getTranslations,
  translateGoogleCategory
} from './i18n';
import {
  buildReviewsTabHref,
  isWebUserReview,
  prioritizeWebUserReviews,
  ScrapedGmapsPlace
} from './scraplingGmaps';
import {
  extractMacrosFromText,
  extractVndPriceRangeFromText,
  getHanoiDateKey,
  selectDailySyncBatch
} from '../server/dailySyncService';

const baseFilters: FilterState = {
  zone: 'all',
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
  searchQuery: ''
};

function makePlace(overrides: Partial<Place>): Place {
  return {
    id: 'p-test',
    pinNumber: 90,
    name: 'Test Spot',
    featuredDish: 'Phở bò',
    vietnameseDish: 'Phở bò',
    address: '10 Lý Quốc Sư, Hoàn Kiếm',
    zone: 'Nhà Thờ',
    avgRating: 4.5,
    rating: 4.5,
    reviewCount: 100,
    reviewsCount: 100,
    meals: ['Breakfast', 'Lunch'],
    cuisines: ['Vietnamese'],
    dietary: [],
    badges: [],
    coordinates: { x: 300, y: 300 },
    geoCoordinates: { lat: 21.0295, lng: 105.849 },
    topQuote: '',
    imageUrl: 'https://example.com/a.jpg',
    imagePrompt: 'test',
    priceLevel: 2,
    ...overrides
  };
}

test('Community reviews separation & prioritization: puts web-user reviews ahead of Google Maps spot reviews', () => {
  const sample: Review[] = [
    {
      id: 'gmaps-place-1-0',
      placeId: 'place-1',
      placeName: 'Café Giảng',
      authorName: 'Maps Diner',
      author: 'Maps Diner',
      role: 'Visitor',
      source: 'google-maps',
      rating: 5,
      comment: 'Classic egg coffee.',
      time: 'Google Maps • 2 weeks ago'
    },
    {
      id: 'rev-100',
      placeId: 'place-68',
      placeName: 'Phở 10 Lý Quốc Sư',
      uid: 'uid-visitor-1',
      authorName: 'Anna Traveler',
      author: 'Anna Traveler',
      role: 'Visitor',
      source: 'web-user',
      rating: 4.5,
      comment: 'Visited at 7am, broth was clear and fragrant.',
      time: 'Just now'
    },
    {
      id: 'rev-101',
      placeId: 'place-72',
      placeName: 'Bánh mì Mama',
      uid: 'uid-local-2',
      authorName: 'Minh Hà Nội',
      author: 'Minh Hà Nội',
      role: 'Local resident',
      rating: 4.8,
      comment: 'Bánh mì giòn rụm, pate rất thơm.',
      time: '5m ago'
    }
  ];

  assert.equal(isWebUserReview(sample[0]), false);
  assert.equal(isWebUserReview(sample[1]), true);
  assert.equal(isWebUserReview(sample[2]), true);

  const prioritized = prioritizeWebUserReviews(sample);
  assert.deepEqual(
    prioritized.map((r) => r.id),
    ['rev-100', 'rev-101', 'gmaps-place-1-0']
  );

  const tabHrefWeb = buildReviewsTabHref({ source: 'web-user', languageFilter: 'en' });
  assert.equal(tabHrefWeb, '?reviewsTab=1&source=web-user&reviewLang=en');

  const tabHrefSpot = buildReviewsTabHref({
    source: 'google-maps',
    placeId: 'place-68',
    reviewId: 'gmaps-place-68-0'
  });
  assert.equal(tabHrefSpot, '?reviewsTab=1&source=google-maps&placeId=place-68&reviewId=gmaps-place-68-0');
});

test('Bilingual EN/VN formatters remove Vietnamese leaks in EN mode and translate timestamps/categories cleanly', () => {
  assert.equal(formatReviewCountLabel(17841, 'en'), '17,841 reviews');
  assert.equal(formatReviewCountLabel(1, 'en'), '1 review');
  assert.equal(formatReviewCountLabel(17841, 'vn'), '17.841 đánh giá');
  assert.equal(formatReviewCountLabel(0, 'en'), '0 reviews');

  assert.equal(translateGoogleCategory('Nhà hàng phở', 'en'), 'Pho Restaurant');
  assert.equal(translateGoogleCategory('Quán cà phê', 'en'), 'Coffee Shop');
  assert.equal(translateGoogleCategory('Cửa hàng sandwich', 'en'), 'Banh Mi & Sandwich Shop');
  assert.equal(translateGoogleCategory('Nhà hàng phở', 'vn'), 'Nhà hàng phở');
  assert.equal(translateGoogleCategory(undefined, 'en'), '');

  assert.equal(
    formatOpenHours('T2: 07:00–21:00 · Thứ Sáu–CN: 07:00–22:00', 'en'),
    'Mon: 07:00–21:00 · Fri–Sun: 07:00–22:00'
  );
  assert.equal(formatOpenHours('06:00–21:45', 'en'), '06:00–21:45');

  assert.equal(formatRelativeTimeLabel('Google Maps • 2 tuần trước', 'en'), 'Google Maps · 2 weeks ago');
  assert.equal(formatRelativeTimeLabel('Google Maps • một tháng trước', 'en'), 'Google Maps · 1 month ago');
  assert.equal(
    formatRelativeTimeLabel('Google Maps • Thời gian chỉnh sửa: 3 tuần trước', 'en'),
    'Google Maps · 3 weeks ago'
  );
  assert.equal(formatRelativeTimeLabel('Google Maps • 2 weeks ago', 'vn'), 'Google Maps · 2 tuần trước');
  assert.equal(formatRelativeTimeLabel('Google Maps • Cập nhật 2026', 'en'), 'Google Maps · Updated 2026');
  assert.equal(formatRelativeTimeLabel('Google Maps • Updated 2026', 'vn'), 'Google Maps · Cập nhật 2026');
  assert.equal(formatRelativeTimeLabel('Just now', 'vn'), 'Vừa xong');
  assert.equal(formatRelativeTimeLabel('', 'en'), 'Just now');
  assert.equal(getTranslations('en').placeDetail.openGoogleMaps, 'Open in Google Maps');

  assert.equal(formatPriceLevelLabel(1, 'en'), 'Street-Level Value');
  assert.equal(formatPriceLevelLabel(1, 'vn'), 'Bình dân vỉa hè');
  assert.equal(formatVndCompact(45000, 'en'), '45k ₫');
  assert.equal(formatVndCompact(1500000, 'vn'), '1.5tr ₫');
});

test('Upgraded VND Price & Macro filtering handles precision ranges, low-carb, balanced, and sorting', () => {
  const cheapLight = makePlace({
    id: 'p-cheap-light',
    priceLevel: 1,
    priceRange: '25.000 – 40.000 ₫',
    simpleMacros: { dishName: 'Cà phê trứng', calories: 230, protein: 9, carbs: 12, fat: 16 }
  });
  const midBalanced = makePlace({
    id: 'p-mid-balanced',
    priceLevel: 2,
    priceRange: '50.000 – 75.000 ₫',
    simpleMacros: { dishName: 'Phở gà đùi', calories: 430, protein: 32, carbs: 56, fat: 8 }
  });
  const priceyLowCarb = makePlace({
    id: 'p-pricey-lowcarb',
    priceLevel: 3,
    priceRange: '180.000 – 260.000 ₫',
    simpleMacros: { dishName: 'Chả cá lăng', calories: 520, protein: 38, carbs: 24, fat: 28 }
  });

  const all = [priceyLowCarb, midBalanced, cheapLight];

  assert.deepEqual(parsePriceRangeVnd(cheapLight), {
    minVnd: 25000,
    maxVnd: 40000,
    avgVnd: 32500,
    hasExplicitRange: true
  });

  assert.deepEqual(
    sortPlaces(all, 'price-asc').map((p) => p.id),
    ['p-cheap-light', 'p-mid-balanced', 'p-pricey-lowcarb']
  );

  // Max budget <= 60k matches 25k-40k and 50k-75k (minVnd <= 60k), excludes 180k-260k
  const under60k = filterPlaces(all, { ...baseFilters, maxPriceVnd: 60000 });
  assert.deepEqual(
    under60k.map((p) => p.id).sort(),
    ['p-cheap-light', 'p-mid-balanced']
  );

  // Low carb <= 35g
  const lowCarb = filterPlaces(all, { ...baseFilters, macroFocus: 'low-carb' });
  assert.deepEqual(
    lowCarb.map((p) => p.id).sort(),
    ['p-cheap-light', 'p-pricey-lowcarb']
  );

  // Balanced: 350..550 kcal & >= 18g protein
  const balanced = filterPlaces(all, { ...baseFilters, macroFocus: 'balanced' });
  assert.deepEqual(
    balanced.map((p) => p.id).sort(),
    ['p-mid-balanced', 'p-pricey-lowcarb']
  );

  // Combined precision maxCalories <= 450 & minProtein >= 25
  const leanProtein = filterPlaces(all, {
    ...baseFilters,
    maxCalories: 450,
    minProtein: 25
  });
  assert.deepEqual(
    leanProtein.map((p) => p.id),
    ['p-mid-balanced']
  );

  assert.equal(
    countActiveFilters({
      ...baseFilters,
      maxPriceVnd: 60000,
      maxCalories: 450,
      minProtein: 25
    }),
    3
  );

  // Comma-decimal k-notation parsing
  assert.deepEqual(parsePriceRangeVnd(makePlace({ priceRange: '35,5k – 50k' })), {
    minVnd: 35500,
    maxVnd: 50000,
    avgVnd: 42750,
    hasExplicitRange: true
  });

  // Combined macro constraints must hold on the SAME dish (not split across dishes)
  const multiDishPlace = makePlace({
    id: 'place-1',
    name: 'Café Giảng',
    featuredDish: 'Cà phê trứng',
    simpleMacros: undefined
  });
  // place-1 has light/low-protein coffee dishes (~230 kcal, 9g protein), so maxCalories=300 & minProtein=25 must exclude it
  assert.equal(
    filterPlaces([multiDishPlace], {
      ...baseFilters,
      maxCalories: 300,
      minProtein: 25
    }).length,
    0
  );
});

test('Daily Firecrawl Sync parsers extract valid VND ranges & macros and reject junk/phone numbers', () => {
  const dateKey = getHanoiDateKey(new Date('2026-12-29T18:30:00Z')); // 01:30 Dec 30 in UTC+7
  assert.equal(dateKey, '2026-12-30');

  const parsedRange = extractVndPriceRangeFromText(
    'Menu Phở 10 Lý Quốc Sư cập nhật 2026: Giá từ 65.000 - 95.000 đ/bát. Liên hệ 02438257338.'
  );
  assert.deepEqual(parsedRange, {
    priceRange: '65.000 – 95.000 ₫',
    priceLevel: 2
  });

  const parsedK = extractVndPriceRangeFromText('Giá bán chỉ 30k–45k / phần ăn sáng.');
  assert.deepEqual(parsedK, {
    priceRange: '30.000 – 45.000 ₫',
    priceLevel: 1
  });

  // Vietnamese single-price forms with non-ASCII `đ` / `vnđ` and 7-digit ranges
  assert.deepEqual(extractVndPriceRangeFromText('Giá 55.000 đ mỗi bát.'), {
    priceRange: '55.000 ₫',
    priceLevel: 1
  });
  assert.deepEqual(extractVndPriceRangeFromText('Giá 55.000đ'), {
    priceRange: '55.000 ₫',
    priceLevel: 1
  });
  assert.deepEqual(extractVndPriceRangeFromText('Một suất 60k đ rất ngon'), {
    priceRange: '60.000 ₫',
    priceLevel: 2
  });
  assert.deepEqual(extractVndPriceRangeFromText('Giá 65.000 vnđ'), {
    priceRange: '65.000 ₫',
    priceLevel: 2
  });
  assert.deepEqual(extractVndPriceRangeFromText('Set ăn 150.000 - 1.200.000 đ'), {
    priceRange: '150.000 – 1.200.000 ₫',
    priceLevel: 3
  });

  // Phone numbers & years without VND cues must return null
  assert.equal(extractVndPriceRangeFromText('Open since 1979. Call 0989 385 607.'), null);

  // Label-first nutrition text
  const parsedMacros = extractMacrosFromText(
    '1 bát phở gà chứa khoảng 430 kcal, protein: 32g, carbs: 56g, chất béo: 8g.',
    'Phở gà'
  );
  assert.deepEqual(parsedMacros, {
    dishName: 'Phở gà',
    calories: 430,
    protein: 32,
    carbs: 56,
    fat: 8
  });

  // Number-first nutrition text (must NOT swap carbs into protein or fat into carbs)
  assert.deepEqual(
    extractMacrosFromText('Phở bò: 450 kcal, 28g protein, 55g carbs, 12g fat', 'Phở bò'),
    {
      dishName: 'Phở bò',
      calories: 450,
      protein: 28,
      carbs: 55,
      fat: 12
    }
  );
  assert.deepEqual(
    extractMacrosFromText('420 kcal, 30g đạm, 50g tinh bột, 10g chất béo', 'Bún chả'),
    {
      dishName: 'Bún chả',
      calories: 420,
      protein: 30,
      carbs: 50,
      fat: 10
    }
  );

  // Daily batch rotation covers spots across the full 45-spot catalog across consecutive days
  const fakeCatalog = Array.from({ length: 45 }, (_, i) => ({ id: `place-${i + 1}` }));
  const day1 = selectDailySyncBatch(fakeCatalog, 12, '2026-12-29');
  const day2 = selectDailySyncBatch(fakeCatalog, 12, '2026-12-30');
  const day3 = selectDailySyncBatch(fakeCatalog, 12, '2026-12-31');
  const day4 = selectDailySyncBatch(fakeCatalog, 12, '2027-01-01');
  const covered = new Set([...day1, ...day2, ...day3, ...day4].map((p) => p.id));
  assert.equal(covered.size, 45, '4 consecutive daily batches of 12 must cover all 45 spots');

  // Unbounded bogus calories rejected
  assert.equal(extractMacrosFromText('99999 kcal protein 10g'), null);
});

test('New Cathedral & Hoan Kiem spots (place-68..place-77) are present with valid coords, photos, reviews & bilingual metadata', () => {
  const jsonPath = path.resolve(process.cwd(), 'src/data/scrapedOwnedPlaces.json');
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as ScrapedGmapsPlace[];
  assert.ok(raw.length >= 45, `Expected >= 45 places, got ${raw.length}`);

  const newIds = [
    'place-68',
    'place-69',
    'place-70',
    'place-71',
    'place-72',
    'place-73',
    'place-74',
    'place-75',
    'place-76',
    'place-77'
  ];

  for (const id of newIds) {
    const spot = raw.find((p) => p.id === id);
    assert.ok(spot, `Missing new spot ${id}`);
    assert.ok(isValidHoanKiemCoords(spot.lat, spot.lng), `${id} coords out of Hoan Kiem bounds`);
    assert.ok(spot.imageUrl && spot.imageUrl.startsWith('https://lh'), `${id} missing real Google photo`);
    assert.ok(Array.isArray(spot.images) && spot.images.length >= 3, `${id} needs >= 3 real photos`);
    assert.ok(Array.isArray(spot.recentReviews) && spot.recentReviews.length >= 3, `${id} needs >= 3 real reviews`);
    assert.ok(spot.description && spot.descriptionVn, `${id} missing bilingual description`);
    assert.ok(spot.history && spot.historyVn, `${id} missing bilingual history`);
    assert.ok(spot.priceRange, `${id} missing priceRange`);
    assert.ok(spot.simpleMacros && Number(spot.simpleMacros.calories) > 0, `${id} missing simpleMacros`);
    for (const rev of spot.recentReviews) {
      assert.equal(/https?:\/\/|youtu\.be/i.test(rev.comment), false, `${id} review contains link spam`);
    }
  }
});
