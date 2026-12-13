import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PLACES, INITIAL_REVIEWS } from '../data/initialData';
import {
  buildSpotlightDispatches,
  getSkeletonLoadDelayMs,
  pickNextSpotlightIndex
} from './skeletonCard';

test('getSkeletonLoadDelayMs matches #439 1500ms default and 500ms reduced motion', () => {
  assert.equal(getSkeletonLoadDelayMs(false), 1500);
  assert.equal(getSkeletonLoadDelayMs(true), 500);
});

test('pickNextSpotlightIndex wraps cleanly and handles empty/single lists', () => {
  assert.equal(pickNextSpotlightIndex(0, 0), 0);
  assert.equal(pickNextSpotlightIndex(0, 1), 0);
  assert.equal(pickNextSpotlightIndex(0, 5), 1);
  assert.equal(pickNextSpotlightIndex(4, 5), 0);
  assert.equal(pickNextSpotlightIndex(-1, 5), 0);
});

test('buildSpotlightDispatches excludes placeholders and resolves real titles and authors', () => {
  const enItems = buildSpotlightDispatches(INITIAL_PLACES, INITIAL_REVIEWS, 'en', 'Local Curator');
  assert.ok(enItems.length > 0);
  for (const item of enItems) {
    assert.equal(Boolean(item.place.isPlaceholder), false);
    assert.ok(item.title.length > 0);
    assert.ok(item.zoneTag.length > 0);
    assert.ok(item.authorMeta.includes('★'));
  }

  const vnItems = buildSpotlightDispatches(INITIAL_PLACES, INITIAL_REVIEWS, 'vn', 'Thành viên');
  assert.equal(vnItems.length, enItems.length);
});
