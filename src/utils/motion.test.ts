import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScrollProgress,
  computeCarouselProgress,
  computeParallaxOffset
} from './motion';

test('computeScrollProgress: clamps between 0 and 1 and handles non-scrollable pages', () => {
  assert.equal(computeScrollProgress(0, 2000, 900), 0);
  assert.equal(computeScrollProgress(-40, 2000, 900), 0);
  assert.equal(computeScrollProgress(550, 2000, 900), 0.5);
  assert.equal(computeScrollProgress(1100, 2000, 900), 1);
  assert.equal(computeScrollProgress(1500, 2000, 900), 1);
  assert.equal(computeScrollProgress(100, 900, 900), 0);
});

test('computeCarouselProgress: computes 1:1 horizontal scroll progress accurately', () => {
  assert.equal(computeCarouselProgress(0, 3000, 1000), 0);
  assert.equal(computeCarouselProgress(500, 3000, 1000), 0.25);
  assert.equal(computeCarouselProgress(2000, 3000, 1000), 1);
  assert.equal(computeCarouselProgress(2500, 3000, 1000), 1);
  assert.equal(computeCarouselProgress(0, 800, 1000), 0);
});

test('computeParallaxOffset: bounds scroll parallax displacement safely', () => {
  assert.equal(computeParallaxOffset(-10), 0);
  assert.equal(computeParallaxOffset(0), 0);
  assert.equal(computeParallaxOffset(100, 0.14, 48), 14);
  assert.equal(computeParallaxOffset(1000, 0.14, 48), 48);
});
