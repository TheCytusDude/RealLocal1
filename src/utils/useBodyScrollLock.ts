import { useEffect } from 'react';

interface ScrollLockSnapshot {
  htmlOverflow: string;
  bodyOverflow: string;
  htmlOverscroll: string;
  bodyOverscroll: string;
  scrollbarComp: string;
}

let activeLockCount = 0;
let savedSnapshot: ScrollLockSnapshot | null = null;

/**
 * Pure helper exported for unit testing and cross-platform scrollbar width math.
 */
export function computeScrollbarWidth(innerWidth: number, clientWidth: number): number {
  if (!Number.isFinite(innerWidth) || !Number.isFinite(clientWidth)) return 0;
  const diff = Math.round(innerWidth - clientWidth);
  return diff > 0 && diff <= 32 ? diff : 0;
}

export function acquireBodyScrollLock(doc: Document = document, win: Window = window): void {
  activeLockCount += 1;
  if (activeLockCount > 1) return;

  const docEl = doc.documentElement;
  const body = doc.body;
  if (!docEl || !body) return;

  savedSnapshot = {
    htmlOverflow: docEl.style.overflow,
    bodyOverflow: body.style.overflow,
    htmlOverscroll: docEl.style.overscrollBehavior,
    bodyOverscroll: body.style.overscrollBehavior,
    scrollbarComp: docEl.style.getPropertyValue('--scrollbar-comp')
  };

  const scrollbarWidth = computeScrollbarWidth(win.innerWidth, docEl.clientWidth);
  docEl.style.setProperty('--scrollbar-comp', scrollbarWidth > 0 ? `${scrollbarWidth}px` : '0px');
  docEl.dataset.scrollLocked = 'true';
  docEl.style.overflow = 'hidden';
  docEl.style.overscrollBehavior = 'none';
  body.style.overflow = 'hidden';
  body.style.overscrollBehavior = 'none';
}

export function releaseBodyScrollLock(doc: Document = document): void {
  if (activeLockCount === 0) return;
  activeLockCount -= 1;
  if (activeLockCount > 0) return;

  const docEl = doc.documentElement;
  const body = doc.body;
  if (docEl && body && savedSnapshot) {
    // Restore inline styles only so stylesheet rules like `body { overflow-x: clip; }` remain intact.
    docEl.style.overflow = savedSnapshot.htmlOverflow;
    body.style.overflow = savedSnapshot.bodyOverflow;
    docEl.style.overscrollBehavior = savedSnapshot.htmlOverscroll;
    body.style.overscrollBehavior = savedSnapshot.bodyOverscroll;
    if (savedSnapshot.scrollbarComp) {
      docEl.style.setProperty('--scrollbar-comp', savedSnapshot.scrollbarComp);
    } else {
      docEl.style.removeProperty('--scrollbar-comp');
    }
    delete docEl.dataset.scrollLocked;
  }
  savedSnapshot = null;
}

export function resetBodyScrollLockForTests(): void {
  activeLockCount = 0;
  savedSnapshot = null;
}

/**
 * Reference-counted cross-platform body scroll lock for modals and sheets.
 * Prevents background scroll bleed on mobile iOS/Android and avoids Windows
 * horizontal layout shift by publishing `--scrollbar-comp` on `:root`.
 */
export function useBodyScrollLock(isLocked: boolean): void {
  useEffect(() => {
    if (!isLocked || typeof document === 'undefined' || typeof window === 'undefined') {
      return;
    }
    acquireBodyScrollLock(document, window);
    return () => {
      releaseBodyScrollLock(document);
    };
  }, [isLocked]);
}
