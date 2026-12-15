"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, PlusCircle, RotateCcw } from "lucide-react";
import {
  circleChoreography,
  DECK_GATHER_START,
  getDeckFrame,
  getDeckImageStop,
  getDeckLayout,
  getLandingFrame,
  ORBIT_START,
  planDeckStep,
  type DeckChoreography,
  type DeckPhoto,
  type DeckSide,
} from "../../utils/liquidGlassCarousel";

export type { DeckPhoto };

export type DeckCarouselItem = DeckPhoto & {
  id?: string;
  badge?: string;
  meta?: string;
  isPlaceholder?: boolean;
  testId?: string;
  badgeVariant?: "must-try" | "open-slot" | "default";
};

export type GalleryDeck = {
  label: string;
  images: readonly DeckCarouselItem[];
};

export type LiquidGlassCirclePlayerProps = DeckCarouselProps;
export type LiquidGlassCircleCarouselProps = {
  galleries: readonly GalleryDeck[];
  /** Total tour duration per deck, in seconds. */
  duration?: number;
  className?: string;
  style?: CSSProperties;
};

/** Browse one or more photo decks. Wheel or swipe to explore, or click to tour them in sequence. */
export function LiquidGlassCircleCarousel(props: LiquidGlassCircleCarouselProps) {
  return (
    <>
      <style>{galleryStyles}</style>
      <GalleryPair {...props} />
    </>
  );
}

/** Embed the individual circle carousel directly, with its own liquid-glass transport controls. */
export function LiquidGlassCirclePlayer(props: LiquidGlassCirclePlayerProps) {
  return (
    <>
      <style>{galleryStyles}</style>
      <CircleCarousel {...props} />
    </>
  );
}

export default LiquidGlassCircleCarousel;

function targetsScrollableChild(event: WheelEvent, stage: HTMLElement, horizontal: boolean) {
  for (const target of event.composedPath()) {
    if (target === stage) break;
    if (!(target instanceof HTMLElement)) continue;
    if (target.isContentEditable || target.matches("input, select, textarea")) return true;
    const overflows = horizontal ? target.scrollWidth > target.clientWidth : target.scrollHeight > target.clientHeight;
    if (!overflows) continue;
    const style = getComputedStyle(target);
    if (/auto|scroll|overlay/.test(horizontal ? style.overflowX : style.overflowY)) return true;
  }
  return false;
}

/** One deliberate wheel or trackpad gesture advances one card on an open gallery. */
function useCarouselWheel<T extends HTMLElement>(
  stageRef: RefObject<T | null>,
  wheelMode: false | "horizontal" | "all",
  onStep: (direction: 1 | -1) => void
) {
  const callback = useRef(onStep);
  useLayoutEffect(() => {
    callback.current = onStep;
  }, [onStep]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !wheelMode) return;
    let lastTime = -Infinity;
    let distance = 0;
    let lockedDirection: -1 | 0 | 1 = 0;
    let steppedAt = -Infinity;
    let peak = 0;

    const wheel = (event: WheelEvent) => {
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.altKey) return;
      const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (wheelMode === "horizontal" && !horizontal) return;
      const raw = horizontal ? event.deltaX : event.deltaY;
      if (!raw || targetsScrollableChild(event, stage, horizontal)) return;
      event.preventDefault();
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
      const delta = raw * scale;
      const now = performance.now();
      if (now - lastTime > 160) {
        distance = 0;
        lockedDirection = 0;
        peak = 0;
      }
      lastTime = now;
      if (Math.sign(delta) === lockedDirection) {
        if (now - steppedAt < 360 || Math.abs(delta) < Math.max(2, peak * 0.33)) return;
      } else if (distance && Math.sign(distance) !== Math.sign(delta)) {
        distance = 0;
      }
      peak = Math.max(Math.abs(delta), peak * 0.96);
      distance += delta;
      if (Math.abs(distance) < (lockedDirection === Math.sign(delta) ? 95 : 26)) return;
      lockedDirection = distance > 0 ? 1 : -1;
      steppedAt = now;
      distance = 0;
      callback.current(lockedDirection);
    };

    stage.addEventListener("wheel", wheel, { passive: false });
    return () => stage.removeEventListener("wheel", wheel);
  }, [stageRef, wheelMode]);
}

export type DeckCarouselProps = {
  images: readonly DeckCarouselItem[];
  label?: string;
  side?: DeckSide;
  direction?: 1 | -1;
  /** Seconds from a resting deck to the end of its landing. */
  duration?: number;
  autoPlay?: boolean;
  /** Called once when the playing deck has landed, including after replay. */
  onComplete?: () => void;
  /** Capture wheel gestures over this stage for browsing individual photos. */
  wheelNavigation?: boolean | "horizontal" | "all";
  /** Advancing past the last photo gathers this deck and calls onComplete. */
  closeAtEnd?: boolean;
  /** Browse opens the complete formation. Turn off autoPlay to hold it for input. */
  presentation?: "cycle" | "browse";
  className?: string;
  style?: CSSProperties;
  sceneTestId?: string;
  prevTestId?: string;
  nextTestId?: string;
  countTestId?: string;
  prevLabel?: string;
  nextLabel?: string;
  playLabel?: string;
  pauseLabel?: string;
  replayLabel?: string;
  emptySlotLabel?: string;
  onCardClick?: (index: number, item: DeckCarouselItem) => void;
  onActiveChange?: (index: number) => void;
  renderCaptionActions?: (item: DeckCarouselItem, index: number) => ReactNode;
  renderCardFooter?: (item: DeckCarouselItem, index: number, isActive: boolean) => ReactNode;
};

type DeckPlayerProps = DeckCarouselProps & {
  choreography: DeckChoreography;
};

const motionQuery = "(prefers-reduced-motion: reduce)";
const prefersStill = () => (typeof window !== "undefined" ? window.matchMedia(motionQuery).matches : true);
const serverMotion = () => true;

function watchPreference(change: () => void) {
  if (typeof window === "undefined") return () => {};
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

type Playback = "opening" | "ready" | "playing" | "paused" | "complete";
type Glyph = "previous" | "next" | "play" | "pause" | "replay";

function TransportIcon({ name }: { name: Glyph }) {
  switch (name) {
    case "previous":
      return <ChevronLeft aria-hidden="true" className="w-[18px] h-[18px]" strokeWidth={1.85} />;
    case "next":
      return <ChevronRight aria-hidden="true" className="w-[18px] h-[18px]" strokeWidth={1.85} />;
    case "play":
      return <Play aria-hidden="true" className="w-[17px] h-[17px] translate-x-[0.5px]" strokeWidth={1.9} />;
    case "pause":
      return <Pause aria-hidden="true" className="w-[17px] h-[17px]" strokeWidth={1.9} />;
    case "replay":
      return <RotateCcw aria-hidden="true" className="w-[17px] h-[17px]" strokeWidth={1.85} />;
  }
}

function DeckCarousel(props: DeckPlayerProps) {
  if (!props.images.length) return null;
  return (
    <DeckPlayer
      key={[
        props.images.length,
        props.images[0]?.id ?? props.images[0]?.src ?? "",
        props.choreography.name,
        props.side,
        props.direction,
        props.autoPlay,
        props.presentation,
      ].join("/")}
      {...props}
    />
  );
}

function DeckPlayer({
  images,
  label = "Gallery",
  choreography,
  side = "left",
  direction = 1,
  duration = 16,
  autoPlay = true,
  onComplete,
  wheelNavigation = false,
  closeAtEnd = false,
  presentation = "cycle",
  className,
  style,
  sceneTestId,
  prevTestId,
  nextTestId,
  countTestId,
  prevLabel = "Previous photo",
  nextLabel = "Next photo",
  playLabel = "Play tour",
  pauseLabel = "Pause tour",
  replayLabel = "Replay tour",
  emptySlotLabel = "Open slot",
  onCardClick,
  onActiveChange,
  renderCaptionActions,
  renderCardFooter,
}: DeckPlayerProps) {
  const root = useRef<HTMLElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const elapsed = useRef(0);
  const complete = useRef(onComplete);
  const activeChangeRef = useRef(onActiveChange);
  const closingFrom = useRef<number | null>(null);
  const completionSent = useRef(false);
  const seek = useRef(0);
  const seekIndex = useRef<number | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const pointerDrag = useRef<{ down: boolean; moved: boolean; startX: number; startY: number }>({
    down: false,
    moved: false,
    startX: 0,
    startY: 0,
  });
  const suppressCardClick = useRef(false);
  const activeRef = useRef(0);
  const id = useId();
  const count = images.length;
  const browse = presentation === "browse" && count > 1;
  const openStop = getDeckImageStop(0, count, choreography);
  const [active, setActive] = useState(0);
  const [mode, setMode] = useState<Playback>(browse ? "opening" : autoPlay ? "playing" : "ready");
  const [inView, setInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [coverReady, setCoverReady] = useState(() => Boolean(images[0]?.isPlaceholder || !images[0]?.src));
  const [motionOptIn, setMotionOptIn] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<number, boolean>>({});
  const [isDraggingScene, setIsDraggingScene] = useState(false);

  const reduceMotion = useSyncExternalStore(watchPreference, prefersStill, serverMotion);
  const still = count === 1 || (reduceMotion && !motionOptIn);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const layout = useMemo(
    () => getDeckLayout(size.width, size.height, count, presentation),
    [size, count, presentation]
  );

  useLayoutEffect(() => {
    complete.current = onComplete;
    activeChangeRef.current = onActiveChange;
  }, [onComplete, onActiveChange]);

  const finish = useCallback(() => {
    closingFrom.current = null;
    setMode("complete");
    if (!completionSent.current) {
      completionSent.current = true;
      complete.current?.();
    }
  }, []);

  useLayoutEffect(() => {
    const stage = scene.current;
    if (!stage) return;
    const measure = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      setSize((last) => (last.width === width && last.height === height ? last : { width, height }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const stage = scene.current;
    if (!stage) return;
    const visibility = () => setPageVisible(!document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting && entry.intersectionRatio >= 0.25);
      },
      { threshold: [0, 0.25, 0.4] }
    );
    observer.observe(stage);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const paint = useCallback(
    (progress: number, stillIndex = activeRef.current) => {
      if (!root.current || !size.width || !size.height) return;
      const single = still && !browse;
      const display = still && browse ? getDeckImageStop(stillIndex, count, choreography) : progress;
      const frame =
        closingFrom.current === null
          ? getDeckFrame(display, layout, choreography, side, direction)
          : getLandingFrame(progress, closingFrom.current, layout, choreography, side, direction);
      const index = still ? stillIndex : frame.active;
      root.current.dataset.phase = single ? "Still" : frame.phase;
      root.current.dataset.progress = display.toFixed(5);
      root.current.dataset.motion = still ? "reduced" : "full";

      const backToFront = frame.poses.map((_, i) => i).sort((a, b) => frame.poses[a].depth - frame.poses[b].depth);
      backToFront.forEach((i, rank) => {
        const card = cards.current[i];
        if (card) card.style.zIndex = String(still && i === index ? count + 1 : rank + 1);
      });

      cards.current.forEach((card, i) => {
        if (!card) return;
        const pose = frame.poses[i];
        card.style.transform = single
          ? "translate3d(0px, 0px, 0px) scale(1)"
          : `translate3d(${pose.x}px,${pose.y}px,${pose.z}px) rotateZ(${pose.rz}deg) rotateY(${pose.ry}deg) rotateX(${pose.rx}deg) scale(${pose.scale})`;
        card.style.opacity = String(single ? Number(i === index) : pose.opacity);
        card.dataset.active = String(i === index);
        card.style.setProperty("--lgcircle-dc-bearing", `${120 + pose.ry * 0.62 + pose.rz * 0.3}deg`);
        card.setAttribute("aria-hidden", String(i !== index && !(browse && frame.phase === "Orbiting")));
      });

      if (shadow.current) {
        const lift = frame.elevation;
        const x = (side === "left" ? -1 : 1) * layout.floorX * (1 - lift);
        shadow.current.style.transform = `translate(-50%, -50%) translate(${x}px,${
          layout.floorY + layout.cardHeight * 0.19
        }px) scale(${1 + lift * 0.45})`;
        shadow.current.style.opacity = String(still ? 0.22 : 0.31 * (1 - lift));
      }

      if (activeRef.current !== index && index >= 0 && index < count) {
        activeRef.current = index;
        setActive(index);
        activeChangeRef.current?.(index);
      }
    },
    [browse, choreography, count, direction, layout, side, size, still]
  );

  useLayoutEffect(() => {
    if (still && closingFrom.current !== null) {
      elapsed.current = 1;
      paint(1, 0);
      finish();
    } else {
      paint(elapsed.current);
    }
  }, [paint, still, finish]);

  useEffect(() => {
    const opening = mode === "opening";
    if (opening && still) {
      elapsed.current = openStop;
      setMode(autoPlay ? "playing" : "ready");
      return;
    }
    if ((!opening && mode !== "playing") || still || !inView || !pageVisible || !coverReady || !size.width) return;

    const milliseconds = (Number.isFinite(duration) && duration > 0 ? duration : 16) * 1000;
    let previous: number | undefined;
    let request = 0;
    let held = 0;

    function tick(now: number) {
      const delta = previous === undefined ? 0 : now - previous;
      previous = now;
      if (opening) {
        elapsed.current = Math.min(openStop, elapsed.current + (delta * openStop) / 740);
        paint(elapsed.current);
        if (elapsed.current === openStop) {
          held += delta;
          if (!autoPlay || held >= 420) {
            setMode(autoPlay ? "playing" : "ready");
            return;
          }
        }
      } else {
        const speed = !browse
          ? 1 / milliseconds
          : elapsed.current >= DECK_GATHER_START
            ? (1 - DECK_GATHER_START) / 790
            : (DECK_GATHER_START - openStop) / Math.max(800, milliseconds * 0.8);
        elapsed.current = Math.min(1, elapsed.current + delta * speed);
        paint(elapsed.current);
      }

      if (elapsed.current === 1) {
        if (!closeAtEnd && browse) {
          elapsed.current = openStop;
          paint(openStop, 0);
        } else {
          finish();
        }
      } else {
        request = requestAnimationFrame(tick);
      }
    }

    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [mode, still, inView, pageVisible, coverReady, size.width, duration, paint, finish, autoPlay, browse, openStop, closeAtEnd]);

  useEffect(() => {
    if (!browse || !still || mode !== "playing" || !inView || !pageVisible || !coverReady) return;
    const milliseconds = (Number.isFinite(duration) && duration > 0 ? duration : 16) * 1000;
    const timer = window.setInterval(() => {
      const next = activeRef.current + 1;
      if (next >= count) {
        if (closeAtEnd) {
          finish();
        } else {
          elapsed.current = getDeckImageStop(0, count, choreography);
          paint(elapsed.current, 0);
        }
      } else {
        elapsed.current = getDeckImageStop(next, count, choreography);
        paint(elapsed.current, next);
      }
    }, Math.max(450, milliseconds / count));
    return () => window.clearInterval(timer);
  }, [browse, still, mode, inView, pageVisible, coverReady, duration, count, choreography, paint, finish, closeAtEnd]);

  useEffect(
    () => () => {
      cancelAnimationFrame(seek.current);
      seekIndex.current = null;
    },
    [paint, pageVisible, inView]
  );

  function toggle() {
    cancelAnimationFrame(seek.current);
    seekIndex.current = null;
    if (still && !browse) {
      completionSent.current = false;
      elapsed.current = browse ? getDeckImageStop(activeRef.current, count, choreography) : 0;
      setMotionOptIn(true);
      setMode("playing");
    } else if (mode === "playing" || mode === "opening") {
      if (mode === "opening") {
        elapsed.current = openStop;
        paint(openStop);
      }
      setMode("paused");
    } else {
      if (mode === "complete") {
        completionSent.current = false;
        elapsed.current = browse ? openStop : 0;
        paint(elapsed.current, 0);
      }
      setMode("playing");
    }
  }

  const jumpTo = useCallback(
    (targetIndex: number, hintDirection?: 1 | -1) => {
      if (closingFrom.current !== null || count <= 1) return;
      const current = seekIndex.current ?? activeRef.current;
      const normalized = ((targetIndex % count) + count) % count;
      if (normalized === current) return;

      cancelAnimationFrame(seek.current);
      completionSent.current = false;
      setMode("paused");

      if (still) {
        elapsed.current = getDeckImageStop(normalized, count, choreography);
        paint(elapsed.current, normalized);
        return;
      }

      let signedSteps = normalized - current;
      if (hintDirection === undefined) {
        if (signedSteps > count / 2) signedSteps -= count;
        if (signedSteps < -count / 2) signedSteps += count;
      }
      const dir = hintDirection ?? (signedSteps >= 0 ? 1 : -1);
      const from = browse && elapsed.current < openStop ? openStop : elapsed.current;
      const position = planDeckStep(from, normalized, dir, count, choreography);
      const started = performance.now();
      seekIndex.current = normalized;

      function glide(now: number) {
        const t = Math.min(1, (now - started) / 570);
        elapsed.current = position(t * t * (3 - 2 * t));
        paint(elapsed.current);
        if (t < 1) {
          seek.current = requestAnimationFrame(glide);
        } else {
          seekIndex.current = null;
        }
      }
      seek.current = requestAnimationFrame(glide);
    },
    [browse, choreography, count, paint, still]
  );

  const step = useCallback(
    (by: number) => {
      if (closingFrom.current !== null || count <= 1) return;
      const current = seekIndex.current ?? activeRef.current;
      if (browse && current === 0 && by < 0 && closeAtEnd) {
        if (mode === "opening") {
          elapsed.current = openStop;
          paint(openStop, 0);
        }
        setMode("paused");
        return;
      }
      cancelAnimationFrame(seek.current);
      if (closeAtEnd && by > 0 && current === count - 1) {
        seekIndex.current = null;
        if (still) {
          elapsed.current = 1;
          paint(1, 0);
          finish();
        } else {
          closingFrom.current = elapsed.current;
          elapsed.current = DECK_GATHER_START;
          paint(elapsed.current);
          setMode("playing");
        }
        return;
      }
      const index = (current + by + count) % count;
      jumpTo(index, by >= 0 ? 1 : -1);
    },
    [browse, closeAtEnd, count, finish, jumpTo, mode, openStop, paint, still]
  );

  const resolvedWheelMode: false | "horizontal" | "all" =
    count <= 1
      ? false
      : wheelNavigation === true
        ? "all"
        : wheelNavigation === "horizontal" || wheelNavigation === "all"
          ? wheelNavigation
          : false;

  useCarouselWheel(scene, resolvedWheelMode, step);

  const safeActive = Math.max(0, Math.min(count - 1, active));
  const photo = images[safeActive] ?? images[0];
  const transport =
    (still && !browse) || mode === "ready"
      ? { name: playLabel, icon: "play" as const }
      : mode === "complete"
        ? { name: replayLabel, icon: "replay" as const }
        : mode === "playing" || mode === "opening"
          ? { name: pauseLabel, icon: "pause" as const }
          : { name: playLabel, icon: "play" as const };

  return (
    <section
      ref={root}
      className={["lgcircle-dc-carousel", className].filter(Boolean).join(" ")}
      style={style}
      aria-roledescription="carousel"
      aria-labelledby={id}
      data-side={side}
      data-direction={direction}
      data-path={choreography.name}
      data-mode={mode}
      data-presentation={presentation}
      onKeyDown={(event) => {
        if (count < 2 || event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          step(event.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <div
        ref={scene}
        data-testid={sceneTestId}
        className={`lgcircle-dc-scene ${isDraggingScene ? "cursor-grabbing" : count > 1 ? "cursor-grab" : ""}`}
        style={{ perspective: layout.perspective }}
        onPointerDown={(event) => {
          if (event.button !== 0 || count <= 1) return;
          pointerDrag.current = {
            down: true,
            moved: false,
            startX: event.clientX,
            startY: event.clientY,
          };
          setIsDraggingScene(false);
        }}
        onPointerMove={(event) => {
          const drag = pointerDrag.current;
          if (!drag.down) return;
          const dx = event.clientX - drag.startX;
          const dy = event.clientY - drag.startY;
          if (!drag.moved && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
            drag.moved = true;
            suppressCardClick.current = true;
            setIsDraggingScene(true);
          }
          if (drag.moved && Math.abs(dx) >= 48) {
            step(dx < 0 ? 1 : -1);
            drag.startX = event.clientX;
            drag.startY = event.clientY;
          }
        }}
        onPointerUp={() => {
          const wasMoved = pointerDrag.current.moved;
          pointerDrag.current.down = false;
          pointerDrag.current.moved = false;
          setIsDraggingScene(false);
          if (wasMoved) {
            window.setTimeout(() => {
              suppressCardClick.current = false;
            }, 80);
          } else {
            suppressCardClick.current = false;
          }
        }}
        onPointerCancel={() => {
          pointerDrag.current.down = false;
          pointerDrag.current.moved = false;
          setIsDraggingScene(false);
          suppressCardClick.current = false;
        }}
        onTouchStart={(event) => {
          const finger = event.touches[0];
          touchStart.current = event.touches.length === 1 ? { x: finger.clientX, y: finger.clientY } : null;
        }}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          const end = event.changedTouches[0];
          touchStart.current = null;
          if (!start || !end || count <= 1 || event.touches.length > 0) return;
          const dx = end.clientX - start.x;
          const dy = end.clientY - start.y;
          if (browse) {
            const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
            if (Math.abs(delta) > 42) step(delta < 0 ? 1 : -1);
          } else if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            step(dx < 0 ? 1 : -1);
          }
        }}
      >
        <div
          className="lgcircle-dc-shadow"
          aria-hidden="true"
          ref={shadow}
          style={{ width: layout.cardWidth, height: layout.cardHeight * 0.45 }}
        />

        {images.map((image, i) => {
          const isCurrent = i === safeActive;
          const isBroken = Boolean(brokenImages[i]);
          const hasImage = Boolean(image.src) && !image.isPlaceholder && !isBroken;
          const isClickable = count > 1 || Boolean(onCardClick);

          return (
            <figure
              className={`lgcircle-dc-card ${isClickable ? "lgcircle-dc-card-interactive" : ""}`}
              key={image.id ?? `${i}-${image.src}`}
              data-testid={image.testId}
              ref={(node) => {
                cards.current[i] = node;
              }}
              style={{
                width: layout.cardWidth,
                height: layout.cardHeight,
                marginLeft: -layout.cardWidth / 2,
                marginTop: -layout.cardHeight / 2,
              }}
              onClick={() => {
                if (suppressCardClick.current) return;
                if (!isCurrent && count > 1) {
                  jumpTo(i);
                  return;
                }
                onCardClick?.(i, image);
              }}
            >
              {hasImage ? (
                <>
                  <img
                    className="lgcircle-dc-image"
                    src={image.src}
                    alt={image.alt}
                    draggable={false}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onLoad={i === 0 ? () => setCoverReady(true) : undefined}
                    onError={() => {
                      if (i === 0) setCoverReady(true);
                      setBrokenImages((prev) => ({ ...prev, [i]: true }));
                    }}
                  />
                  <span className="lgcircle-dc-lens" aria-hidden="true">
                    <img src={image.src} alt="" draggable={false} decoding="async" referrerPolicy="no-referrer" />
                  </span>
                </>
              ) : (
                <div className="lgcircle-dc-placeholder">
                  <div className="lgcircle-dc-placeholder-inner">
                    <PlusCircle aria-hidden="true" className="w-7 h-7 text-[#9bf0bc]" />
                    <span className="lgcircle-dc-placeholder-kicker">{image.badge || emptySlotLabel}</span>
                    <strong className="lgcircle-dc-placeholder-title">{image.title}</strong>
                    {image.meta && <span className="lgcircle-dc-placeholder-meta">{image.meta}</span>}
                  </div>
                </div>
              )}

              {renderCardFooter ? renderCardFooter(image, i, isCurrent) : null}
            </figure>
          );
        })}
      </div>

      <div className="lgcircle-dc-bar">
        <div className="lgcircle-dc-caption">
          <h2 id={id}>{photo?.title || label}</h2>
          <p>
            {photo?.credit ? (
              <>
                {photo.creditUrl ? (
                  <a href={photo.creditUrl} target="_blank" rel="noreferrer">
                    {photo.credit}
                  </a>
                ) : (
                  photo.credit
                )}
                {photo.meta && (
                  <>
                    {" "}
                    <span aria-hidden="true">/</span> {photo.meta}
                  </>
                )}
              </>
            ) : (
              photo?.meta || label
            )}
          </p>
          {renderCaptionActions ? <div className="lgcircle-dc-actions">{renderCaptionActions(photo, safeActive)}</div> : null}
        </div>

        {count > 1 && (
          <div className="lgcircle-dc-controls" role="group" aria-label="Gallery controls">
            <button
              type="button"
              data-testid={prevTestId}
              aria-label={prevLabel}
              title={prevLabel}
              disabled={browse && closeAtEnd && safeActive === 0 && seekIndex.current === null}
              onClick={() => step(-1)}
            >
              <TransportIcon name="previous" />
            </button>
            <span
              data-testid={countTestId}
              className="lgcircle-dc-count"
              aria-label={`Item ${safeActive + 1} of ${count}`}
            >
              {safeActive + 1} / {count}
            </span>
            <button
              type="button"
              data-testid={nextTestId}
              aria-label={nextLabel}
              title={nextLabel}
              onClick={() => step(1)}
            >
              <TransportIcon name="next" />
            </button>
            <button
              type="button"
              className="lgcircle-dc-play"
              aria-label={transport.name}
              title={transport.name}
              onClick={toggle}
            >
              <TransportIcon name={transport.icon} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function CircleCarousel({ label = "Hoàn Kiếm Circle", side = "left", ...props }: DeckCarouselProps) {
  return <DeckCarousel {...props} label={label} side={side} choreography={circleChoreography} />;
}

/** Scope gesture activation to the pictured decks; everything else retains native scrolling. */
function useDeckOpener(
  root: RefObject<HTMLElement | null>,
  open: (index: number) => void,
  releasedDeck: RefObject<number | null>,
  quietUntil: RefObject<number>,
  enabled: boolean
) {
  const latestOpen = useRef(open);
  useLayoutEffect(() => {
    latestOpen.current = open;
  }, [open]);

  useEffect(() => {
    const element = root.current;
    if (!element || !enabled) return;
    let accumulated = 0;
    let lastDeck = -1;
    let lastWheel = 0;
    let finger: { index: number; id: number; x: number; y: number } | null = null;
    const choice = (target: EventTarget | null) =>
      target instanceof Element ? target.closest<HTMLButtonElement>("button[data-deck-index]") : null;

    const wheel = (event: WheelEvent) => {
      if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.metaKey || event.altKey) return;
      const now = performance.now();
      const button = choice(event.target);
      if (element.dataset.sequence === "handoff") {
        event.preventDefault();
        quietUntil.current = now + 140;
        return;
      }
      if (!button) {
        if (now < quietUntil.current && event.target instanceof Element && event.target.closest(".lgcircle-gp-view")) {
          event.preventDefault();
        }
        return;
      }
      const index = Number(button.dataset.deckIndex);
      const raw = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (!raw || (releasedDeck.current === index && raw > 0)) return;
      event.preventDefault();
      const delta = raw * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientHeight : 1);
      if (now - lastWheel > 180 || index !== lastDeck) accumulated = 0;
      lastDeck = index;
      lastWheel = now;
      accumulated += delta;
      if (Math.abs(accumulated) < 10) return;
      accumulated = 0;
      quietUntil.current = now + 240;
      latestOpen.current(index);
    };

    const touchStart = (event: TouchEvent) => {
      const button = choice(event.target);
      const first = event.touches[0];
      finger =
        button && event.touches.length === 1
          ? { index: Number(button.dataset.deckIndex), id: first.identifier, x: first.clientX, y: first.clientY }
          : null;
    };
    const touchMove = (event: TouchEvent) => {
      if (!finger || event.touches.length !== 1 || !event.cancelable) {
        finger = null;
        return;
      }
      const touch = event.touches[0];
      if (touch.identifier !== finger.id) return;
      const dy = finger.y - touch.clientY;
      const dx = finger.x - touch.clientX;
      if (releasedDeck.current === finger.index && dy > 0 && Math.abs(dy) >= Math.abs(dx)) return;
      if (Math.max(Math.abs(dy), Math.abs(dx)) < 8) return;
      event.preventDefault();
      const index = finger.index;
      finger = null;
      latestOpen.current(index);
    };
    const touchEnd = () => {
      finger = null;
    };
    element.addEventListener("wheel", wheel, { capture: true, passive: false });
    element.addEventListener("touchstart", touchStart, { passive: true });
    element.addEventListener("touchmove", touchMove, { passive: false });
    element.addEventListener("touchend", touchEnd);
    element.addEventListener("touchcancel", touchEnd);
    return () => {
      element.removeEventListener("wheel", wheel, true);
      element.removeEventListener("touchstart", touchStart);
      element.removeEventListener("touchmove", touchMove);
      element.removeEventListener("touchend", touchEnd);
      element.removeEventListener("touchcancel", touchEnd);
    };
  }, [root, releasedDeck, quietUntil, enabled]);
}

type Session = { index: number; intent: "scroll" | "tour"; phase: "open" | "handoff" };

function DeckCover({ gallery }: { gallery: GalleryDeck }) {
  return (
    <span className="lgcircle-gp-stack" aria-hidden="true">
      {gallery.images.slice(0, 4).map((photo, i) => (
        <span key={photo.src || i} className="lgcircle-gp-print" style={{ "--sheet": i, zIndex: 4 - i } as CSSProperties}>
          <img src={photo.src} alt="" draggable={false} decoding="async" referrerPolicy="no-referrer" />
        </span>
      ))}
    </span>
  );
}

function GalleryPair({ galleries, duration, className, style }: LiquidGlassCircleCarouselProps) {
  const decks = useMemo(() => galleries.filter((gallery) => gallery.images.length > 0), [galleries]);
  const [session, setSession] = useState<Session | null>(null);
  const deck = session?.phase === "open" ? decks[session.index] : undefined;
  const root = useRef<HTMLElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const table = useRef<HTMLDivElement>(null);
  const choices = useRef<(HTMLButtonElement | null)[]>([]);
  const restoreFocus = useRef<number | null>(null);
  const focusPlayer = useRef(true);
  const releasedDeck = useRef<number | null>(null);
  const quietUntil = useRef(0);
  const heading = useId();

  function start(index: number, intent: Session["intent"]) {
    if (!decks[index]) return;
    releasedDeck.current = null;
    restoreFocus.current = null;
    focusPlayer.current = true;
    const scroller = table.current;
    if (scroller) {
      scroller.scrollTop = ((scroller.scrollHeight - scroller.clientHeight) * index) / Math.max(1, decks.length - 1);
    }
    setSession({ index, intent, phase: "open" });
  }

  useDeckOpener(root, (index) => start(index, "scroll"), releasedDeck, quietUntil, decks.length > 0);

  function close(finished: boolean) {
    if (!session) return;
    const ownedFocus = Boolean(root.current?.contains(document.activeElement));
    if (finished && session.phase === "open" && session.index + 1 < decks.length) {
      focusPlayer.current = ownedFocus;
      if (ownedFocus) restoreFocus.current = session.index + 1;
      setSession({ ...session, phase: "handoff" });
      return;
    }
    releasedDeck.current = session.index;
    quietUntil.current = 0;
    if (ownedFocus) restoreFocus.current = session.index;
    setSession(null);
  }

  useLayoutEffect(() => {
    if (session?.phase !== "handoff" || !table.current) return;
    const scroller = table.current;
    const next = session.index + 1;
    if (!decks[next]) {
      setSession(null);
      return;
    }
    const from = scroller.scrollTop;
    const to = ((scroller.scrollHeight - scroller.clientHeight) * next) / Math.max(1, decks.length - 1);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = 0;
    const travel = (now: number) => {
      const elapsedTime = now - began;
      const t = reduce ? 1 : Math.max(0, Math.min(1, (elapsedTime - 160) / 520));
      scroller.scrollTop = from + (to - from) * t * t * (3 - 2 * t);
      if (elapsedTime >= (reduce ? 140 : 820)) {
        setSession({ index: next, intent: session.intent, phase: "open" });
      } else {
        frame = requestAnimationFrame(travel);
      }
    };
    frame = requestAnimationFrame(travel);
    return () => cancelAnimationFrame(frame);
  }, [session, decks]);

  useLayoutEffect(() => {
    if (deck && focusPlayer.current) {
      const player = view.current?.querySelector<HTMLElement>('[aria-roledescription="carousel"]');
      if (player) {
        player.tabIndex = -1;
        player.focus({ preventScroll: true });
      }
    } else if (restoreFocus.current !== null) {
      choices.current[restoreFocus.current]?.focus({ preventScroll: true });
      restoreFocus.current = null;
    }
  }, [session, deck]);

  if (!decks.length) return null;

  return (
    <section
      ref={root}
      className={["lgcircle-gp-pair", className].filter(Boolean).join(" ")}
      style={style}
      data-style="circle"
      data-sequence={session?.phase ?? "idle"}
      aria-label="Circle galleries"
      onKeyDown={(event) => {
        if (session && event.key === "Escape") {
          event.preventDefault();
          close(false);
        }
      }}
    >
      {deck && session && (
        <div key={session.index} ref={view} className="lgcircle-gp-view">
          <CircleCarousel
            duration={duration}
            images={deck.images}
            label={deck.label}
            side={session.index % 2 === 0 ? "left" : "right"}
            presentation="browse"
            autoPlay={session.intent === "tour"}
            wheelNavigation
            closeAtEnd
            onComplete={() => close(true)}
          />
          <button className="lgcircle-gp-back" type="button" onClick={() => close(false)}>
            <ArrowLeft aria-hidden="true" className="w-4 h-4" /> Back to decks
          </button>
        </div>
      )}
      <div ref={table} className="lgcircle-gp-scroll" aria-hidden={deck ? true : undefined}>
        <div className="lgcircle-gp-table">
          <header className="lgcircle-gp-heading">
            <h1 id={heading}>Circle galleries</h1>
            <p>
              <span className="lgcircle-gp-wheel-hint">Scroll over a deck to explore, or click to play.</span>
              <span className="lgcircle-gp-touch-hint">Swipe a deck to explore, or tap to play.</span>
            </p>
          </header>
          <div className="lgcircle-gp-choices" role="group" aria-labelledby={heading}>
            {decks.map((gallery, i) => (
              <button
                key={i}
                ref={(node) => {
                  choices.current[i] = node;
                }}
                className="lgcircle-gp-choice"
                type="button"
                data-deck-index={i}
                aria-label={`Open ${gallery.label}, ${gallery.images.length} photos`}
                onPointerLeave={() => {
                  if (releasedDeck.current === i) releasedDeck.current = null;
                }}
                onClick={() => start(i, "tour")}
              >
                <DeckCover gallery={gallery} />
                <span className="lgcircle-gp-legend">
                  <span className="lgcircle-gp-name">{gallery.label}</span>
                  <span className="lgcircle-gp-detail">
                    {gallery.images.length} {gallery.images.length === 1 ? "photo" : "photos"}
                  </span>
                  <span className="lgcircle-gp-open" aria-hidden="true">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const galleryStyles = `
.lgcircle-dc-carousel {
  --lgcircle-dc-field: #081c25;
  --lgcircle-dc-floor: #254d5a;
  --lgcircle-dc-ink: #f2f9f9;
  --lgcircle-dc-muted: #b6ccd1;
  --lgcircle-dc-focus: #a1f8ed;
  box-sizing: border-box;
  container: lgcircle-deck / inline-size;
  isolation: isolate;
  position: relative;
  width: 100%;
  min-width: 0;
  overflow: clip;
  color: var(--lgcircle-dc-ink);
  background: radial-gradient(ellipse at 28% 78%, var(--lgcircle-dc-floor), transparent 66%), var(--lgcircle-dc-field);
  color-scheme: dark;
  font-family: var(--font-body, "Manrope", -apple-system, BlinkMacSystemFont, sans-serif);
  -webkit-font-smoothing: antialiased;
}
.lgcircle-dc-carousel *, .lgcircle-dc-carousel *::before, .lgcircle-dc-carousel *::after { box-sizing: border-box; }
.lgcircle-dc-scene {
  position: relative;
  width: 100%;
  height: var(--lgcircle-dc-stage-height, clamp(265px, 44cqw, 520px));
  overflow: clip;
  isolation: isolate;
  perspective-origin: center;
  touch-action: pan-y pinch-zoom;
  user-select: none;
}
.lgcircle-dc-card, .lgcircle-dc-shadow { position: absolute; top: 50%; left: 50%; pointer-events: none; }
.lgcircle-dc-card.lgcircle-dc-card-interactive { pointer-events: auto; cursor: pointer; }
.lgcircle-dc-carousel[data-presentation="browse"] .lgcircle-dc-scene { touch-action: pan-y pinch-zoom; }
.lgcircle-dc-controls button:disabled { opacity: .38; cursor: default; }
.lgcircle-dc-card {
  --lgcircle-dc-rim: clamp(5px, .65cqw, 9px);
  --lgcircle-dc-radius: clamp(14px, 2cqw, 28px);
  margin: 0;
  isolation: isolate;
  overflow: hidden;
  border-radius: var(--lgcircle-dc-radius);
  background: linear-gradient(var(--lgcircle-dc-bearing, 125deg), #ffffff7d 0%, #f5ffff0a 26%, #0000001f 55%, #e6ffff3d 79%, #ffffff9c);
  box-shadow: 0 4px 10px -5px #0008, 0 16px 35px -18px #0009;
  -webkit-backdrop-filter: blur(5px) saturate(143%);
  backdrop-filter: blur(5px) saturate(143%);
}
.lgcircle-dc-carousel[data-mode="playing"] .lgcircle-dc-card { will-change: transform; }
.lgcircle-dc-card::after {
  content: "";
  position: absolute;
  inset: 0;
  border: 1px solid #ffffff6a;
  border-radius: inherit;
  box-shadow: inset 1px 2px 2px #fffffff0, inset -1px -2px 2px #d4ffffa3, inset -2px 2px 4px #fff2, inset 3px -2px 4px #0b152574;
  pointer-events: none;
  z-index: 4;
}
.lgcircle-dc-card .lgcircle-dc-image {
  position: absolute;
  inset: var(--lgcircle-dc-rim);
  z-index: 2;
  display: block;
  width: calc(100% - var(--lgcircle-dc-rim) * 2);
  height: calc(100% - var(--lgcircle-dc-rim) * 2);
  border-radius: calc(var(--lgcircle-dc-radius) - var(--lgcircle-dc-rim));
  object-fit: cover;
  user-select: none;
  box-shadow: 0 0 0 1px #e6f7fa75, 0 1px 4px #0008;
}
.lgcircle-dc-placeholder {
  position: absolute;
  inset: var(--lgcircle-dc-rim);
  z-index: 2;
  border-radius: calc(var(--lgcircle-dc-radius) - var(--lgcircle-dc-rim));
  background: radial-gradient(circle at 30% 25%, #24483a, #0e241c 80%);
  border: 1px dashed rgba(155, 240, 188, 0.45);
  display: grid;
  place-items: center;
  padding: 14px;
  text-align: center;
  color: #f2f9f9;
}
.lgcircle-dc-placeholder-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  max-width: 90%;
}
.lgcircle-dc-placeholder-kicker {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .09em;
  color: #9bf0bc;
}
.lgcircle-dc-placeholder-title {
  font-size: clamp(13px, 1.4cqw, 17px);
  line-height: 1.2;
}
.lgcircle-dc-placeholder-meta {
  font-size: 11px;
  color: rgba(242, 249, 249, 0.72);
}
/* Displaced, saturated image reflection visible inside the curved liquid-glass rim. */
.lgcircle-dc-lens { position: absolute; inset: 0; z-index: 1; border-radius: inherit; overflow: hidden; opacity: .72; }
.lgcircle-dc-lens img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  transform: scale(1.12, 1.18);
  filter: blur(2px) saturate(1.7) brightness(1.25);
}
.lgcircle-dc-lens::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(var(--lgcircle-dc-bearing, 125deg), #fff9, transparent 18%, #0005 42%, transparent 61%, #fffc 90%, #fff1);
}
.lgcircle-dc-shadow {
  border-radius: 50%;
  background: radial-gradient(ellipse closest-side, #01070a 0%, #000a 52%, transparent 100%);
  transform-origin: center;
}
.lgcircle-dc-bar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 10px max(18px, 3.2cqw) max(20px, env(safe-area-inset-bottom));
}
.lgcircle-dc-caption { min-width: 0; flex: 1 1 auto; }
.lgcircle-dc-caption h2 {
  margin: 0;
  color: var(--lgcircle-dc-ink);
  font-family: var(--font-display, "Bricolage Grotesque", sans-serif);
  font-size: clamp(20px, 2.35cqw, 34px);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -.03em;
  overflow-wrap: anywhere;
}
.lgcircle-dc-caption p {
  margin: 5px 0 0;
  color: var(--lgcircle-dc-muted);
  font-size: 13px;
  line-height: 1.4;
  text-wrap: pretty;
}
.lgcircle-dc-caption p span { padding-inline: 4px; opacity: .65; }
.lgcircle-dc-caption a { color: inherit; text-decoration-color: currentColor; text-underline-offset: 3px; }
.lgcircle-dc-caption a:hover { color: var(--lgcircle-dc-ink); }
.lgcircle-dc-actions {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.lgcircle-dc-controls {
  display: flex;
  flex: none;
  align-items: center;
  padding: 2px 5px;
  border: 1px solid #ffffff38;
  border-radius: 99px;
  color: var(--lgcircle-dc-ink);
  background: linear-gradient(145deg, #ffffff21 1%, #ffffff08 43%, #06111930 64%, #ffffff15);
  box-shadow: inset 0 1px 1px #ffffffe0, inset 0 -1px 1px #e7ffff61, 0 5px 10px -5px #0007;
  -webkit-backdrop-filter: blur(12px) saturate(155%);
  backdrop-filter: blur(12px) saturate(155%);
}
.lgcircle-dc-controls button {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  color: inherit;
  background: transparent;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 140ms ease;
}
.lgcircle-dc-controls button:hover:not(:disabled) { background: #ffffff1c; }
.lgcircle-dc-controls .lgcircle-dc-play { position: relative; margin-inline-start: 5px; }
.lgcircle-dc-controls .lgcircle-dc-play::before {
  content: "";
  position: absolute;
  left: -3px;
  height: 18px;
  border-inline-start: 1px solid #ffffff40;
}
.lgcircle-dc-count { min-width: 44px; text-align: center; white-space: nowrap; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
.lgcircle-dc-bar :focus-visible { outline: 2px solid var(--lgcircle-dc-focus); outline-offset: 3px; }
@container lgcircle-deck (max-width: 620px) {
  .lgcircle-dc-bar { flex-wrap: wrap; align-items: center; gap: 12px 10px; padding: 10px 16px max(18px, env(safe-area-inset-bottom)); }
  .lgcircle-dc-caption { flex: 1 1 220px; }
  .lgcircle-dc-caption h2 { font-size: 21px; }
  .lgcircle-dc-caption p { font-size: 12px; }
  .lgcircle-dc-controls { padding-inline: 3px; }
  .lgcircle-dc-controls button { width: 38px; height: 40px; }
}
@container lgcircle-deck (max-width: 340px) {
  .lgcircle-dc-caption { flex-basis: 100%; }
}

.lgcircle-gp-pair {
  --lgcircle-gp-height: var(--gallery-preview-height, clamp(380px, 63vw, 760px));
  --lgcircle-gp-air: #1d414a;
  --lgcircle-gp-dark: #071c22;
  --lgcircle-gp-soft: #b7d2d0;
  position: relative;
  isolation: isolate;
  width: 100%;
  height: var(--lgcircle-gp-height);
  min-height: 320px;
  overflow: hidden;
  container: lgcircle-pair / size;
  color: #f4f5f1;
  background: radial-gradient(ellipse at 45% 84%, var(--lgcircle-gp-air), var(--lgcircle-gp-dark) 80%);
  font-family: var(--font-body, "Manrope", sans-serif);
  color-scheme: dark;
}
.lgcircle-gp-pair *, .lgcircle-gp-pair *::before, .lgcircle-gp-pair *::after { box-sizing: border-box; }
.lgcircle-gp-scroll, .lgcircle-gp-view { position: absolute; inset: 0; }
.lgcircle-gp-scroll {
  --lgcircle-gp-travel: clamp(48px, 12cqh, 104px);
  overflow: auto;
  scrollbar-width: none;
}
.lgcircle-gp-scroll::-webkit-scrollbar { display: none; }
.lgcircle-gp-scroll[aria-hidden="true"] { visibility: hidden; }
.lgcircle-gp-view { z-index: 1; }
.lgcircle-gp-table {
  position: relative;
  display: flex;
  flex-direction: column;
  height: calc(100% + var(--lgcircle-gp-travel));
  padding: clamp(19px, 4cqw, 64px);
}
.lgcircle-gp-heading { position: sticky; top: clamp(13px, 2.6cqw, 38px); z-index: 1; pointer-events: none; }
.lgcircle-gp-heading h1 { margin: 0; font-size: clamp(23px, 2.7cqw, 46px); font-weight: 500; line-height: 1.05; letter-spacing: -.055em; }
.lgcircle-gp-heading p { margin: 8px 0 0; color: var(--lgcircle-gp-soft); font-size: clamp(13px, 1.1cqw, 17px); }
.lgcircle-gp-touch-hint { display: none; }
@media (pointer: coarse) {
  .lgcircle-gp-wheel-hint { display: none; }
  .lgcircle-gp-touch-hint { display: inline; }
}
.lgcircle-gp-choices {
  flex: 1;
  min-height: 0;
  width: min(100%, 1320px);
  margin-inline: auto;
  display: flex;
  align-items: center;
  justify-content: space-around;
  gap: 4%;
}
.lgcircle-gp-choice {
  --tilt: -8deg;
  --splay: -1.8deg;
  flex: 1 1 0;
  min-width: 0;
  max-width: 530px;
  display: grid;
  justify-items: center;
  border: 0;
  border-radius: 12px;
  padding: clamp(6px, 1.5cqw, 22px);
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
  -webkit-tap-highlight-color: transparent;
  transform: translateY(calc(-.24 * var(--lgcircle-gp-travel)));
}
.lgcircle-gp-choice:nth-child(even) { --tilt: 8deg; --splay: 1.8deg; transform: translateY(calc(.24 * var(--lgcircle-gp-travel))); }
.lgcircle-gp-choice:focus-visible, .lgcircle-gp-back:focus-visible { outline: 2px solid #d3f6ff; outline-offset: 3px; }
.lgcircle-gp-stack {
  position: relative;
  display: block;
  width: min(88%, 430px, 68cqh);
  aspect-ratio: 1.6;
  perspective: 1000px;
  pointer-events: none;
}
.lgcircle-gp-stack::before {
  content: "";
  position: absolute;
  inset: 50% -2% -1%;
  border-radius: 50%;
  transform: rotate(var(--tilt)) scale(.97, .7);
  background: #030509;
  opacity: .52;
  filter: blur(14px);
}
.lgcircle-gp-print {
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: block;
  padding: 2px;
  border-radius: clamp(5px, .8cqw, 14px);
  background: linear-gradient(130deg, #fffd, #a6c8d280 40%, #3a4548 72%, #e9fcff);
  box-shadow: 0 1px 0 #e7feffb8, 0 3px 5px #070b0e73;
  transform: translateY(calc(var(--sheet) * 4px)) rotate(var(--tilt)) rotateX(46deg) rotateZ(calc(var(--sheet) * var(--splay)));
  transition: transform .26s ease;
}
.lgcircle-gp-print img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
.lgcircle-gp-print::after {
  content: "";
  position: absolute;
  inset: 2px;
  border-radius: inherit;
  box-shadow: inset 0 1px 1px #fffe, inset 0 -2px 3px #a0c1cc80;
  background: linear-gradient(145deg, #d4f5ff1c, transparent 34%);
}
@media (hover: hover) {
  .lgcircle-gp-choice:hover .lgcircle-gp-print {
    transform: translateY(calc(var(--sheet) * 4px - 5px)) rotate(var(--tilt)) rotateX(36deg) rotateZ(calc(var(--sheet) * var(--splay)));
  }
}
.lgcircle-gp-legend {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 3px 16px;
  width: min(88%, 430px, 68cqh);
  margin-top: clamp(23px, min(4cqw, 7cqh), 48px);
  text-align: left;
}
.lgcircle-gp-name { font-size: clamp(17px, 2.2cqw, 32px); font-weight: 500; line-height: 1.12; letter-spacing: -.045em; }
.lgcircle-gp-detail { grid-row: 2; grid-column: 1; font-size: clamp(11px, 1cqw, 14px); color: var(--lgcircle-gp-soft); }
.lgcircle-gp-open {
  grid-column: 2;
  grid-row: 1 / 3;
  border: 1px solid #e1f3ff65;
  border-radius: 50%;
  display: grid;
  place-items: center;
  width: clamp(30px, 3.1cqw, 43px);
  aspect-ratio: 1;
  background: #d6ebee0d;
}
.lgcircle-gp-view > .lgcircle-dc-carousel { display: grid; grid-template-rows: minmax(0, 1fr) auto; height: 100%; --lgcircle-dc-stage-height: 100%; }
.lgcircle-gp-view > section:focus { outline: none; }
.lgcircle-gp-back {
  position: absolute;
  z-index: 2;
  top: clamp(12px, 3.4cqw, 42px);
  right: clamp(12px, 3.4cqw, 42px);
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 42px;
  padding: 0 15px;
  border: 1px solid #ebf5ff5c;
  border-radius: 999px;
  background: #0b1119a6;
  backdrop-filter: blur(12px);
  color: #f4f6f8;
  font-family: inherit;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
}
.lgcircle-gp-back:hover { background: #18232bea; }
@container lgcircle-pair (max-width: 650px) and (min-height: 470px) {
  .lgcircle-gp-choices { flex-direction: column; justify-content: center; align-items: start; gap: clamp(10px, 3cqh, 36px); }
  .lgcircle-gp-choice { width: 74%; align-self: start; flex: 0 1 auto; padding: 3px; }
  .lgcircle-gp-choice:nth-child(even) { align-self: end; }
  .lgcircle-gp-stack, .lgcircle-gp-legend { width: min(94%, 33cqh, 310px); }
  .lgcircle-gp-name { font-size: clamp(18px, 4.5cqw, 25px); }
  .lgcircle-gp-open { width: 32px; }
}
@container lgcircle-pair (max-width: 480px) and (max-height: 469px) {
  .lgcircle-gp-choices { gap: 12px; }
  .lgcircle-gp-choice { padding: 3px; }
  .lgcircle-gp-stack, .lgcircle-gp-legend { width: 100%; }
  .lgcircle-gp-legend { grid-template-columns: 1fr; }
  .lgcircle-gp-open { display: none; }
}
@media (prefers-reduced-motion: no-preference) {
  .lgcircle-gp-table, .lgcircle-gp-view { animation: lgcircle-gp-appear .2s ease-out both; }
  @keyframes lgcircle-gp-appear { from { opacity: 0; } to { opacity: 1; } }
}
@media (prefers-reduced-motion: reduce) { .lgcircle-gp-print { transition: none; } }
`;
