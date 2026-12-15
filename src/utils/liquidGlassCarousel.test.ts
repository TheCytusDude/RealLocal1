import test from 'node:test';
import assert from 'node:assert/strict';
import {
  circleChoreography,
  DECK_GATHER_START,
  getDeckFrame,
  getDeckImageStop,
  getDeckLayout,
  getLandingFrame,
  getPhase,
  ORBIT_END,
  ORBIT_START,
  planDeckStep
} from './liquidGlassCarousel';

test('getDeckLayout scales browse card dimensions sensibly for small and large directories', () => {
  const small = getDeckLayout(1200, 500, 5, 'browse');
  const large = getDeckLayout(1200, 500, 36, 'browse');

  assert.equal(small.browse, true);
  assert.equal(large.browse, true);
  assert.ok(large.cardWidth >= 210 && large.cardWidth <= 368);
  assert.ok(Math.abs(large.cardHeight - large.cardWidth * 0.69) < 0.01);
  assert.ok(large.perspective >= 540 && large.perspective <= 1800);
});

test('getDeckImageStop maps indices monotonically across the orbital span', () => {
  assert.equal(getDeckImageStop(0, 1, circleChoreography), 0);
  const stop0 = getDeckImageStop(0, 6, circleChoreography);
  const stop2 = getDeckImageStop(2, 6, circleChoreography);
  const stop5 = getDeckImageStop(5, 6, circleChoreography);

  assert.equal(stop0, ORBIT_START);
  assert.ok(stop2 > stop0 && stop2 < ORBIT_END);
  assert.ok(stop5 > stop2 && stop5 < ORBIT_END);
});

test('planDeckStep wraps cleanly forward and backward across the orbital seam', () => {
  const count = 8;
  const lastStop = getDeckImageStop(count - 1, count, circleChoreography);
  const firstStop = getDeckImageStop(0, count, circleChoreography);

  // Moving forward from last item to index 0 crosses ORBIT_END and wraps cleanly to ORBIT_START
  const forwardAcrossSeam = planDeckStep(lastStop, 0, 1, count, circleChoreography);
  assert.ok(Math.abs(forwardAcrossSeam(0) - lastStop) < 1e-6);
  assert.ok(Math.abs(forwardAcrossSeam(1) - firstStop) < 1e-6);

  // Moving backward from index 0 to last item crosses ORBIT_START and wraps cleanly to lastStop
  const backwardAcrossSeam = planDeckStep(firstStop, count - 1, -1, count, circleChoreography);
  assert.ok(Math.abs(backwardAcrossSeam(0) - firstStop) < 1e-6);
  assert.ok(Math.abs(backwardAcrossSeam(1) - lastStop) < 1e-6);
});

test('getDeckFrame places active card centered forward in circle orbit', () => {
  const layout = getDeckLayout(1100, 480, 6, 'browse');
  const frame = getDeckFrame(ORBIT_START, layout, circleChoreography, 'left', 1);

  assert.equal(frame.phase, 'Orbiting');
  assert.equal(frame.active, 0);
  assert.equal(frame.unfolded, 1);
  assert.equal(frame.poses.length, 6);

  const front = frame.poses[0];
  const next = frame.poses[1];
  const prev = frame.poses[5];

  assert.ok(Math.abs(front.x) < 1e-4);
  assert.ok(front.z > next.z);
  assert.ok(next.x > 0);
  assert.ok(prev.x < 0);
  assert.ok(Math.abs(next.ry + prev.ry) < 1e-4);
});

test('getDeckFrame dims far-rear cards gently when count > 12 without dropping foreground opacity', () => {
  const layout = getDeckLayout(1100, 480, 24, 'browse');
  const frame = getDeckFrame(ORBIT_START, layout, circleChoreography, 'left', 1);

  assert.equal(frame.poses[0].opacity, 1);
  assert.ok(frame.poses[12].opacity < 0.3);
  assert.ok(frame.poses[12].opacity >= 0.16);
});

test('getPhase and getLandingFrame handle resting, orbiting, and folding phases', () => {
  assert.equal(getPhase(0), 'Resting');
  assert.equal(getPhase(ORBIT_START), 'Orbiting');
  assert.equal(getPhase(0.85), 'Gathering');
  assert.equal(getPhase(0.95), 'Landing');

  const layout = getDeckLayout(1000, 460, 5, 'browse');
  const landing = getLandingFrame(DECK_GATHER_START + 0.04, 0.5, layout, circleChoreography, 'left', 1);
  assert.equal(landing.phase, 'Gathering');
  assert.equal(landing.poses.length, 5);
});
