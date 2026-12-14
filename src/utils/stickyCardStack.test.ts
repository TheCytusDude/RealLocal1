import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStickyCardTransforms,
  getStickyCardTopPx,
  selectStickyStackPlaces
} from './stickyCardStack';
import { Place } from '../types';

test('getStickyCardTopPx computes exact 14 + i * 12 step offsets', () => {
  assert.equal(getStickyCardTopPx(0), 14);
  assert.equal(getStickyCardTopPx(1), 26);
  assert.equal(getStickyCardTopPx(2), 38);
  assert.equal(getStickyCardTopPx(3), 50);
});

test('computeStickyCardTransforms shrinks and darkens underlying cards as subsequent cards stick', () => {
  // Initial resting positions before scrolling
  const initial = computeStickyCardTransforms([60, 414, 768, 1122]);
  assert.deepEqual(initial[0], { depth: 0, scale: 1, shadeOpacity: 0 });
  assert.deepEqual(initial[3], { depth: 0, scale: 1, shadeOpacity: 0 });

  // Fully stacked at final scroll step (each card resting at its stickTop)
  const stacked = computeStickyCardTransforms([14, 26, 38, 50]);
  // Card 0 has 3 cards on top -> depth = 3 -> scale = 1 - 0.18 = 0.82, shade = 0.54
  assert.equal(stacked[0].depth, 3);
  assert.equal(stacked[0].scale, 0.82);
  assert.equal(stacked[0].shadeOpacity, 0.54);
  // Card 2 has 1 card on top -> depth = 1 -> scale = 0.94, shade = 0.18
  assert.equal(stacked[2].scale, 0.94);
  assert.equal(stacked[2].shadeOpacity, 0.18);
  // Top-most card 3 remains full size and unshaded
  assert.deepEqual(stacked[3], { depth: 0, scale: 1, shadeOpacity: 0 });
});

test('computeStickyCardTransforms preserves unscaled neutral state under reduced motion', () => {
  const reduced = computeStickyCardTransforms([14, 26, 38, 50], true);
  assert.deepEqual(
    reduced,
    [0, 1, 2, 3].map(() => ({ depth: 0, scale: 1, shadeOpacity: 0 }))
  );
});

function makePlace(overrides: Partial<Place>): Place {
  return {
    id: 'p-default',
    pinNumber: 1,
    name: 'Spot',
    featuredDish: 'Phở',
    vietnameseDish: 'Phở',
    zone: 'Old Quarter',
    address: '1 A',
    avgRating: 4.5,
    rating: 4.5,
    reviewCount: 100,
    reviewsCount: 100,
    meals: ['Lunch'],
    cuisines: ['Street Food'],
    dietary: [],
    badges: [],
    coordinates: { x: 50, y: 50 },
    geoCoordinates: { lat: 21.03, lng: 105.85 },
    topQuote: '',
    imageUrl: '',
    imagePrompt: '',
    priceLevel: 1,
    isPlaceholder: false,
    ...overrides
  };
}

test('selectStickyStackPlaces filters out placeholders and selects top-rated spots', () => {
  const sample: Place[] = [
    makePlace({
      id: 'slot-1',
      pinNumber: 31,
      name: '',
      featuredDish: '',
      rating: 0,
      reviewsCount: 0,
      isPlaceholder: true
    }),
    makePlace({
      id: 'p1',
      pinNumber: 1,
      name: 'Spot A',
      featuredDish: 'Phở',
      rating: 4.4,
      reviewsCount: 1000
    }),
    makePlace({
      id: 'p2',
      pinNumber: 2,
      name: 'Spot B',
      featuredDish: 'Chả cá',
      zone: 'Lake Area',
      rating: 4.9,
      reviewsCount: 500
    })
  ];

  const picked = selectStickyStackPlaces(sample, 4);
  assert.equal(picked.length, 2);
  assert.equal(picked[0].id, 'p2');
  assert.equal(picked[1].id, 'p1');
});
