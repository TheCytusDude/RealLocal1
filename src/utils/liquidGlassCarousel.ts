export type DeckPhoto = {
  src: string;
  title: string;
  alt: string;
  credit?: string;
  creditUrl?: string;
};

export type DeckSide = 'left' | 'right';
export type DeckPhase = 'Resting' | 'Lifting' | 'Separating' | 'Orbiting' | 'Gathering' | 'Landing';

export type OrbitPose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
};

export type DeckLayout = {
  width: number;
  height: number;
  count: number;
  cardWidth: number;
  cardHeight: number;
  browse: boolean;
  perspective: number;
  floorX: number;
  floorY: number;
  radiusX: number;
  radiusY: number;
  radiusZ: number;
  coilHeight: number;
};

export type DeckChoreography = {
  name: string;
  circuits: number;
  position: (angle: number, layout: DeckLayout) => OrbitPose;
};

export type Pose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  opacity: number;
  depth: number;
};

export type DeckFrame = {
  poses: Pose[];
  active: number;
  phase: DeckPhase;
  elevation: number;
  unfolded: number;
};

export const TAU = Math.PI * 2;
export const ORBIT_START = 0.315;
export const DECK_GATHER_START = 0.805;
export const ORBIT_END = DECK_GATHER_START;
const MAX_SPREAD = 1.8 * 0.7;

export const clampUnit = (value: number): number => Math.max(0, Math.min(1, value));
export const mixValue = (from: number, to: number, amount: number): number => from + (to - from) * amount;

const normalizeCount = (count: number): number =>
  Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;

const normalizeExtent = (pixels: number): number =>
  Number.isFinite(pixels) ? Math.max(1, pixels) : 1;

export function smoothStepTransition(from: number, to: number, progress: number): number {
  const span = to - from;
  if (span === 0) return progress >= to ? 1 : 0;
  const t = clampUnit((progress - from) / span);
  return t * t * (3 - 2 * t);
}

export function getDeckLayout(
  width: number,
  height: number,
  count: number,
  presentation: 'cycle' | 'browse' = 'cycle'
): DeckLayout {
  const w = normalizeExtent(width);
  const h = normalizeExtent(height);
  const n = normalizeCount(count);
  const wide = smoothStepTransition(460, 1050, w);
  const browse = presentation === 'browse' && n > 1;
  // Cap density scaling divisor so large directories (e.g. 24-36 spots) keep crisp card pixels
  // instead of shrinking to tiny thumbnails and upscaling heavily in front focus.
  const effectiveDensity = Math.min(Math.max(1, n), 7);
  const cardWidth = browse
    ? Math.min(
        w * mixValue(0.36, 0.27, wide) * Math.min(1, 1.5 / Math.sqrt(Math.max(1, effectiveDensity / 3))),
        h * 0.56,
        368
      )
    : Math.min(w * mixValue(0.56, 0.43, wide), h * 0.89, 610);
  const cardHeight = cardWidth * 0.69;

  return {
    width: w,
    height: h,
    count: n,
    cardWidth,
    cardHeight,
    browse,
    perspective: Math.max(540, Math.min(1800, w * 1.4)),
    floorX: w * mixValue(0.163, 0.21, wide),
    floorY: h * 0.215,
    radiusX: w * (browse ? mixValue(0.32, 0.35, wide) : mixValue(0.285, 0.325, wide)),
    radiusY: browse ? Math.min(h * 0.29, w * 0.3) : Math.min(h * 0.105, cardHeight * 0.4),
    radiusZ: cardWidth * 0.3,
    coilHeight: browse ? Math.min(h * 0.2, w * 0.14) : Math.min(h * 0.165, cardHeight * 0.67)
  };
}

export const circleChoreography: DeckChoreography = {
  name: 'circle',
  circuits: 1,
  position(angle, layout) {
    const side = Math.sin(angle);
    const depth = Math.cos(angle);
    const near = (depth + 1) / 2;
    const displayWidth = Math.min(layout.width * 0.54, layout.height * 0.88, 520);
    const radius = Math.min(layout.width * 0.305, displayWidth * 0.66);
    return {
      x: radius * side,
      y: radius * 0.13 * depth,
      z: displayWidth * 0.25 * depth,
      rx: 0,
      ry: -14 * side,
      rz: 0,
      scale: (displayWidth / Math.max(1, layout.cardWidth)) * (0.6 + 0.4 * near ** 3)
    };
  }
};

export function getDeckImageStop(
  index: number,
  count: number,
  choreography: DeckChoreography = circleChoreography
): number {
  const n = normalizeCount(count);
  if (n <= 1) return 0;
  const i = Math.max(0, Math.min(n - 1, Number.isFinite(index) ? Math.floor(index) : 0));
  return mixValue(ORBIT_START, ORBIT_END, i / (n * choreography.circuits));
}

export function planDeckStep(
  from: number,
  index: number,
  by: number,
  count: number,
  choreography: DeckChoreography = circleChoreography
): (t: number) => number {
  const target = getDeckImageStop(index, count, choreography);
  if (from < ORBIT_START || from > ORBIT_END) {
    return (t: number) => mixValue(from, target, t);
  }

  const span = ORBIT_END - ORBIT_START;
  const lap = span / choreography.circuits;
  let next = target + Math.floor((from - ORBIT_START) / lap) * lap;
  if (by > 0 && next < from) next += lap;
  if (by < 0 && next > from) next -= lap;

  return (t: number) => {
    const p = mixValue(from, next, t);
    if (p >= ORBIT_END) return p - span;
    if (p < ORBIT_START) return p + span;
    return p;
  };
}

export function getPhase(t: number): DeckPhase {
  if (t <= 0.055 || t >= 0.965) return 'Resting';
  if (t < 0.14) return 'Lifting';
  if (t < ORBIT_START) return 'Separating';
  if (t <= ORBIT_END) return 'Orbiting';
  return t < 0.89 ? 'Gathering' : 'Landing';
}

function travel(t: number, frames: number): number {
  const position = clampUnit((t - ORBIT_START) / (ORBIT_END - ORBIT_START)) * frames;
  const stop = Math.floor(position);
  return stop + smoothStepTransition(0.035, 0.965, position - stop);
}

export function getDeckFrame(
  progress: number,
  layout: DeckLayout,
  choreography: DeckChoreography = circleChoreography,
  side: DeckSide = 'left',
  direction: 1 | -1 = 1
): DeckFrame {
  const { count, perspective, cardWidth, cardHeight } = layout;
  const t = count > 1 && Number.isFinite(progress) ? clampUnit(progress) : 0;
  const hand = side === 'right' ? 1 : -1;
  const elevation = smoothStepTransition(0.055, 0.185, t) * (1 - smoothStepTransition(0.865, 0.965, t));
  const spread = smoothStepTransition(0.14, 0.235, t) * (1 - smoothStepTransition(0.845, 0.912, t));
  const unfolded = smoothStepTransition(0.235, ORBIT_START, t) * (1 - smoothStepTransition(ORBIT_END, 0.865, t));
  const steps = layout.browse
    ? clampUnit((t - ORBIT_START) / (ORBIT_END - ORBIT_START)) * count * choreography.circuits
    : travel(t, count * choreography.circuits);
  const turns = count > 0 ? steps / count : 0;
  const active = count > 0 ? Math.round(steps) % count : -1;

  const poses: Pose[] = Array.from({ length: count }, (_, i) => {
    const slot = count > 1 ? i / (count - 1) : 0;
    const edge = slot * Math.min(7, count - 1) * Math.min(3.5, cardWidth * 0.0105);
    const floorX = hand * (layout.floorX + edge * 0.25);
    const floorY = layout.floorY + edge - cardHeight * 0.06;
    const signed = slot * 2 - 1;
    const deckZ = mixValue(100, -50, slot) * MAX_SPREAD * Math.min(1.15, cardWidth / 460) * spread;
    const deckX =
      mixValue(floorX, hand * layout.floorX * 0.4, elevation) +
      (-hand * signed * cardWidth * 0.26 - hand * layout.floorX * 0.4) * spread;
    const deckY =
      mixValue(floorY, -layout.radiusY * 0.37, elevation) - signed * cardHeight * 0.18 * spread;
    const deckRX = mixValue(65, 13, elevation);
    const deckRY = hand * mixValue(-9, 15, elevation) + hand * 28 * spread;
    const deckRZ = hand * mixValue(10 - slot * 1.3, 1, elevation) + hand * 6 * spread;

    const angle = (i / count - turns) * TAU;
    const orbit = choreography.position(angle, layout);
    const z = mixValue(deckZ, orbit.z, unfolded);
    const correction = (perspective - z) / perspective;

    // Gentle rear fade only when there are many items around the ring so the front arc stays crisp.
    const orbitDepthNorm = (Math.cos(angle) + 1) / 2;
    const orbitOpacity =
      count > 12 && orbitDepthNorm < 0.32
        ? Math.max(0.16, 0.16 + (orbitDepthNorm / 0.32) * 0.84)
        : 1;

    return {
      x: mixValue(deckX, direction * orbit.x, unfolded) * correction,
      y: mixValue(deckY, orbit.y, unfolded) * correction,
      z,
      rx: mixValue(deckRX, orbit.rx, unfolded),
      ry: mixValue(deckRY, direction * orbit.ry, unfolded),
      rz: mixValue(deckRZ, direction * orbit.rz, unfolded),
      scale: mixValue(mixValue(1, 0.88, spread), orbit.scale, unfolded) * correction,
      opacity: mixValue(1, orbitOpacity, unfolded),
      depth: z + (1 - slot) * 0.001
    };
  });

  return {
    poses,
    active,
    phase: getPhase(t),
    elevation,
    unfolded
  };
}

export function getLandingFrame(
  progress: number,
  from: number,
  layout: DeckLayout,
  choreography: DeckChoreography = circleChoreography,
  side: DeckSide = 'left',
  direction: 1 | -1 = 1
): DeckFrame {
  const frame = getDeckFrame(progress, layout, choreography, side, direction);
  const fold = smoothStepTransition(DECK_GATHER_START, 0.89, progress);
  if (fold === 1) return frame;

  const origin = getDeckFrame(from, layout, choreography, side, direction);
  const poses = frame.poses.map((target, i) => {
    const start = origin.poses[i];
    return {
      x: mixValue(start.x, target.x, fold),
      y: mixValue(start.y, target.y, fold),
      z: mixValue(start.z, target.z, fold),
      rx: mixValue(start.rx, target.rx, fold),
      ry: mixValue(start.ry, target.ry, fold),
      rz: mixValue(start.rz, target.rz, fold),
      scale: mixValue(start.scale, target.scale, fold),
      depth: mixValue(start.depth, target.depth, fold),
      opacity: mixValue(start.opacity, target.opacity, fold)
    };
  });
  const active = poses.length
    ? poses.reduce((front, pose, i) => (pose.depth > poses[front].depth ? i : front), 0)
    : -1;

  return {
    poses,
    active,
    phase: 'Gathering',
    elevation: mixValue(origin.elevation, frame.elevation, fold),
    unfolded: mixValue(origin.unfolded, frame.unfolded, fold)
  };
}
