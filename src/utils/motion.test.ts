import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScrollProgress,
  computeCarouselProgress,
  computeParallaxOffset,
  computeHeroScrollTransform,
  computeCardSpotlight,
  runViewTransition,
  splitWordsForReveal,
  computeFlashlightSample,
  wrapRingIndex,
  computeShortestRingDelta,
  computeCurvedRingCardStyle,
  projectMomentum,
  rubberband,
  shouldDismissFromGesture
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

test('computeHeroScrollTransform: calculates bounded vertical parallax and optical scale', () => {
  assert.deepEqual(computeHeroScrollTransform(0), { translateY: 0, scale: 1.03 });
  assert.deepEqual(computeHeroScrollTransform(-50), { translateY: 0, scale: 1.03 });
  const mid = computeHeroScrollTransform(200, { factor: 0.12, maxTranslatePx: 48, baseScale: 1.03, maxScale: 1.07 });
  assert.equal(mid.translateY, 24);
  assert.equal(mid.scale, 1.05);
  const clamped = computeHeroScrollTransform(1500, { factor: 0.12, maxTranslatePx: 48, baseScale: 1.03, maxScale: 1.07 });
  assert.equal(clamped.translateY, 48);
  assert.equal(clamped.scale, 1.07);
});

test('computeCardSpotlight: clamps pointer percentages inside [0, 100] and handles degenerate rects', () => {
  assert.deepEqual(computeCardSpotlight(150, 200, { left: 100, top: 100, width: 200, height: 200 }), {
    xPct: 25,
    yPct: 50
  });
  assert.deepEqual(computeCardSpotlight(50, 500, { left: 100, top: 100, width: 200, height: 200 }), {
    xPct: 0,
    yPct: 100
  });
  assert.deepEqual(computeCardSpotlight(100, 100, { left: 0, top: 0, width: 0, height: 200 }), {
    xPct: 50,
    yPct: 50
  });
});

test('runViewTransition: executes update callback synchronously when reducedMotion is true or API unavailable', () => {
  let called = 0;
  runViewTransition(() => {
    called += 1;
  }, true);
  runViewTransition(() => {
    called += 1;
  }, false);
  assert.equal(called, 2);
});

test('splitWordsForReveal: splits phrases cleanly and ignores extra whitespace', () => {
  assert.deepEqual(splitWordsForReveal('  Hoàn Kiếm   Food Guide '), [
    'Hoàn',
    'Kiếm',
    'Food',
    'Guide'
  ]);
  assert.deepEqual(splitWordsForReveal('   '), []);
});

test('computeFlashlightSample: tracks unclamped coordinates across card gutters', () => {
  const card = { left: 100, top: 100, width: 200, height: 150 };
  // Inside card
  assert.deepEqual(computeFlashlightSample(150, 140, card, 255), { x: 50, y: 40, lit: true });
  // Nearby outside left edge (gutter illumination)
  assert.deepEqual(computeFlashlightSample(80, 140, card, 255), { x: -20, y: 40, lit: true });
  // Far outside radius
  assert.deepEqual(computeFlashlightSample(700, 800, card, 255), { x: 600, y: 700, lit: false });
  // Degenerate rect
  assert.deepEqual(computeFlashlightSample(100, 100, { left: 0, top: 0, width: 0, height: 100 }, 255), {
    x: 0,
    y: 0,
    lit: false
  });
});

test('computeCardTilt: computes bounded perspective tilt and resets safely on degenerate rects', async () => {
  const { computeCardTilt } = await import('./motion');
  const rect = { left: 100, top: 100, width: 200, height: 100 };
  assert.deepEqual(computeCardTilt(200, 150, rect, 3), { rotateX: 0, rotateY: 0 });
  assert.deepEqual(computeCardTilt(300, 100, rect, 3), { rotateX: 3, rotateY: 3 });
  assert.deepEqual(computeCardTilt(100, 200, rect, 3), { rotateX: -3, rotateY: -3 });
  assert.deepEqual(computeCardTilt(900, 900, rect, 3), { rotateX: -3, rotateY: 3 });
  assert.deepEqual(computeCardTilt(100, 100, { left: 0, top: 0, width: 0, height: 100 }, 3), {
    rotateX: 0,
    rotateY: 0
  });
});

test('wrapRingIndex & computeShortestRingDelta: wraps circular indices cleanly', () => {
  assert.equal(wrapRingIndex(-1, 36), 35);
  assert.equal(wrapRingIndex(36, 36), 0);
  assert.equal(wrapRingIndex(37, 36), 1);
  assert.equal(wrapRingIndex(5, 0), 0);

  // Shortest circular arc across seam between index 35 and 0
  assert.equal(computeShortestRingDelta(35, 0, 36), -1);
  assert.equal(computeShortestRingDelta(0, 35, 36), 1);
  assert.equal(computeShortestRingDelta(1, 0, 36), 1);

  // Small filtered sets (<= 4) stay linear instead of wrapping behind viewer
  assert.equal(computeShortestRingDelta(2, 0, 3), 2);
  assert.equal(computeShortestRingDelta(0, 2, 3), -2);
});

test('computeCurvedRingCardStyle: places center card forward and recedes peripheral cards along a 3D ring', () => {
  const center = computeCurvedRingCardStyle(0, { radiusPx: 820, angleStepDeg: 23.5, maxVisibleArc: 3.35 });
  assert.equal(center.xPx, 0);
  assert.equal(center.zPx, 0);
  assert.equal(center.rotateYDeg, 0);
  assert.equal(center.opacity, 1);
  assert.equal(center.isCenter, true);
  assert.equal(center.isVisible, true);

  const right1 = computeCurvedRingCardStyle(1, { radiusPx: 820, angleStepDeg: 23.5, maxVisibleArc: 3.35 });
  const left1 = computeCurvedRingCardStyle(-1, { radiusPx: 820, angleStepDeg: 23.5, maxVisibleArc: 3.35 });
  assert.ok(right1.xPx > 250 && right1.zPx < 0);
  assert.equal(left1.xPx, -right1.xPx);
  assert.equal(left1.zPx, right1.zPx);
  assert.equal(right1.rotateYDeg, 23.5);
  assert.equal(left1.rotateYDeg, -23.5);
  assert.ok(right1.zIndex < center.zIndex);
  assert.equal(right1.isCenter, false);

  const farBack = computeCurvedRingCardStyle(4.2, { radiusPx: 820, angleStepDeg: 23.5, maxVisibleArc: 3.35 });
  assert.equal(farBack.isVisible, false);
  assert.equal(farBack.opacity, 0);
});

test('projectMomentum: matches Apple exponential-decay formula and guards invalid inputs', () => {
  assert.equal(projectMomentum(0), 0);
  const projected = projectMomentum(1000, 0.998);
  assert.ok(Math.abs(projected - 499) < 0.01);
  assert.ok(Math.abs(projectMomentum(-500, 0.99) - -49.5) < 0.01);
  assert.equal(projectMomentum(Number.NaN), 0);
  assert.equal(projectMomentum(500, 1), 0);
  assert.equal(projectMomentum(500, 0), 0);
});

test('rubberband: applies progressive diminishing resistance and preserves sign', () => {
  assert.equal(rubberband(0, 500), 0);
  const small = rubberband(20, 500, 0.55);
  const large = rubberband(200, 500, 0.55);
  assert.ok(small > 0 && small < 20);
  assert.ok(large > small && large < 200);
  assert.ok(Math.abs(rubberband(-100, 500) + rubberband(100, 500)) < 0.0001);
  assert.equal(rubberband(100, 0), 0);
  assert.equal(rubberband(Number.POSITIVE_INFINITY, 500), 0);
});

test('shouldDismissFromGesture: projects momentum against threshold and blocks backward flicks', () => {
  // Small drag with strong forward flick dismisses
  assert.equal(shouldDismissFromGesture(40, 800, 600), true);
  // Small drag with low velocity stays open
  assert.equal(shouldDismissFromGesture(40, 50, 600), false);
  // Past threshold with zero velocity dismisses
  assert.equal(shouldDismissFromGesture(260, 0, 600), true);
  // Dragging backward or flicking strongly back cancels dismissal
  assert.equal(shouldDismissFromGesture(-20, 1000, 600), false);
  assert.equal(shouldDismissFromGesture(300, -600, 600), false);
  assert.equal(shouldDismissFromGesture(100, 100, 0), false);
});




