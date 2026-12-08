import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyViewHit,
  computeLiveSyncCounts,
  formatMacroInline,
  formatViewCount,
  getBasePlaceViews,
  resolvePlaceViews,
  type LiveViewsState
} from './views';
import type { Place, Review } from '../types';

function makePlace(overrides: Partial<Place> = {}): Place {
  return {
    id: 'place-2',
    pinNumber: 2,
    name: 'Phở Gia Truyền Bát Đàn',
    featuredDish: 'Phở bò tái',
    vietnameseDish: 'Phở bò tái',
    address: '49 P. Bát Đàn, Hoàn Kiếm, Hà Nội',
    zone: 'Old Quarter',
    avgRating: 4.3,
    rating: 4.3,
    reviewCount: 5714,
    reviewsCount: 5714,
    meals: ['Breakfast', 'Dinner'],
    cuisines: ['Vietnamese'],
    dietary: [],
    dishes: ['Phở bò tái'],
    badges: [],
    coordinates: { x: 250, y: 160 },
    geoCoordinates: { lat: 21.0336, lng: 105.8465 },
    topQuote: '',
    imageUrl: 'https://example.com/pho.jpg',
    imagePrompt: 'Pho',
    priceLevel: 2,
    priceRange: '50,000 - 70,000 VND',
    isPlaceholder: false,
    ...overrides
  };
}

const SAMPLE_REVIEWS: Review[] = [
  {
    id: 'rev-1',
    placeId: 'place-2',
    placeName: 'Phở Gia Truyền Bát Đàn',
    authorName: 'Lan',
    author: 'Lan',
    role: 'Local resident',
    rating: 4.5,
    comment: 'Broth is clear and savory.',
    time: 'Just now'
  },
  {
    id: 'rev-2',
    placeId: 'place-22',
    placeName: 'Cửa hàng bánh gối Lý Quốc Sư',
    authorName: 'Minh',
    author: 'Minh',
    role: 'Local resident',
    rating: 5,
    comment: 'Crispy pillow dumplings.',
    time: '1 day ago'
  }
];

test('getBasePlaceViews & resolvePlaceViews return 0 for placeholders and seeded views for active places', () => {
  const placeholder = makePlace({ id: 'place-25', pinNumber: 25, isPlaceholder: true, reviewsCount: 0 });
  const active = makePlace({ id: 'place-1', pinNumber: 1, reviewsCount: 207 });

  assert.equal(getBasePlaceViews(placeholder), 0);
  assert.equal(resolvePlaceViews(placeholder, { [placeholder.id]: 999 }), 0);

  const base = getBasePlaceViews(active);
  assert.ok(base >= 120);
  assert.equal(resolvePlaceViews(active, {}), base);
  assert.equal(resolvePlaceViews(active, { [active.id]: base + 25 }), base + 25);
});

test('applyViewHit increments totalViews and valid placeId view counts cleanly', () => {
  const initial: LiveViewsState = {
    totalViews: 500,
    activeViewers: 4,
    placeViews: { 'place-1': 210 },
    updatedAt: '2026-12-07T00:00:00.000Z'
  };

  const afterGuideHit = applyViewHit(initial);
  assert.equal(afterGuideHit.totalViews, 501);
  assert.equal(afterGuideHit.placeViews['place-1'], 210);

  const afterPlaceHit = applyViewHit(afterGuideHit, 'place-1');
  assert.equal(afterPlaceHit.totalViews, 502);
  assert.equal(afterPlaceHit.placeViews['place-1'], 211);

  const afterNewPlaceHit = applyViewHit(afterPlaceHit, 'place-2', 320);
  assert.equal(afterNewPlaceHit.totalViews, 503);
  assert.equal(afterNewPlaceHit.placeViews['place-2'], 321);
});

test('formatViewCount formats compact view readouts cleanly', () => {
  assert.equal(formatViewCount(0), '0');
  assert.equal(formatViewCount(342), '342');
  assert.equal(formatViewCount(1250), '1.3k');
  assert.equal(formatViewCount(18400), '18.4k');
  assert.equal(formatViewCount(10000), '10k');
});

test('formatMacroInline returns clean single-line macros for canonical & custom places and null for empty placeholders', () => {
  const pho = makePlace({ id: 'place-2' });
  const banhGoi = makePlace({
    id: 'place-22',
    pinNumber: 22,
    name: 'Cửa hàng bánh gối Lý Quốc Sư',
    simpleMacros: {
      dishName: 'Bánh gối Lý Quốc Sư (2 chiếc)',
      calories: 465,
      protein: 14.5,
      carbs: 48.2,
      fat: 23.8
    }
  });
  const placeholder = makePlace({ id: 'place-25', isPlaceholder: true });

  const phoLine = formatMacroInline(pho);
  assert.ok(phoLine && phoLine.includes('kcal') && phoLine.includes('P ') && phoLine.includes('C ') && phoLine.includes('F '));
  const bgLine = formatMacroInline(banhGoi);
  assert.equal(bgLine, '465 kcal · P 15g · C 48g · F 24g');
  assert.equal(formatMacroInline(placeholder), null);
});

test('computeLiveSyncCounts aggregates all 5 real-time data dimensions accurately', () => {
  const activePlaces = [
    makePlace({ id: 'place-1', pinNumber: 1, reviewsCount: 207 }),
    makePlace({
      id: 'place-22',
      pinNumber: 22,
      priceRange: '~14.000 ₫',
      priceLevel: 1,
      simpleMacros: { dishName: 'Bánh gối', calories: 465, protein: 14.5, carbs: 48.2, fat: 23.8 }
    }),
    makePlace({ id: 'place-25', pinNumber: 25, isPlaceholder: true, reviewsCount: 0 })
  ];
  const state: LiveViewsState = {
    totalViews: 1200,
    activeViewers: 7,
    placeViews: { 'place-1': 500 },
    updatedAt: '2026-12-07T00:00:00.000Z'
  };

  const summary = computeLiveSyncCounts(activePlaces, SAMPLE_REVIEWS, state);

  assert.equal(summary.placesCount, 2);
  assert.equal(summary.pricedPlacesCount, 2);
  assert.equal(summary.commentsCount, SAMPLE_REVIEWS.length);
  assert.ok(summary.totalViews >= 1200);
  assert.equal(summary.activeViewers, 7);
  assert.equal(summary.macroPlacesCount, 2);
});
