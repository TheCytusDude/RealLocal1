import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  acquireBodyScrollLock,
  computeScrollbarWidth,
  releaseBodyScrollLock,
  resetBodyScrollLockForTests
} from './useBodyScrollLock.ts';

function createMockDom(innerWidth: number, clientWidth: number) {
  const props = new Map<string, string>();
  const makeStyle = () => ({
    overflow: '',
    overscrollBehavior: '',
    getPropertyValue: (k: string) => props.get(k) || '',
    setProperty: (k: string, v: string) => {
      props.set(k, v);
    },
    removeProperty: (k: string) => {
      props.delete(k);
    }
  });

  const docEl = {
    clientWidth,
    style: makeStyle(),
    dataset: {} as Record<string, string>
  };
  const body = {
    style: makeStyle()
  };

  return {
    doc: { documentElement: docEl, body } as unknown as Document,
    win: { innerWidth } as unknown as Window,
    docEl,
    body,
    props
  };
}

test('computeScrollbarWidth handles Windows, overlay scrollbars, and invalid bounds', () => {
  assert.equal(computeScrollbarWidth(1280, 1263), 17);
  assert.equal(computeScrollbarWidth(1440, 1440), 0);
  assert.equal(computeScrollbarWidth(1280, 1290), 0);
  assert.equal(computeScrollbarWidth(1280, 1200), 0);
  assert.equal(computeScrollbarWidth(Number.NaN, 1200), 0);
});

test('acquire/release body scroll lock is reference-counted and restores inline styles cleanly', () => {
  resetBodyScrollLockForTests();
  const { doc, win, docEl, body, props } = createMockDom(1280, 1263);

  acquireBodyScrollLock(doc, win);
  assert.equal(docEl.dataset.scrollLocked, 'true');
  assert.equal(docEl.style.overflow, 'hidden');
  assert.equal(body.style.overflow, 'hidden');
  assert.equal(props.get('--scrollbar-comp'), '17px');

  // Nested second modal lock should not overwrite saved snapshot or unlock early
  acquireBodyScrollLock(doc, win);
  releaseBodyScrollLock(doc);
  assert.equal(docEl.dataset.scrollLocked, 'true');
  assert.equal(body.style.overflow, 'hidden');

  // Final release restores inline values (empty string preserves CSS `overflow-x: clip`)
  releaseBodyScrollLock(doc);
  assert.equal(docEl.dataset.scrollLocked, undefined);
  assert.equal(docEl.style.overflow, '');
  assert.equal(body.style.overflow, '');
  assert.equal(props.get('--scrollbar-comp'), undefined);
});

test('extra releaseBodyScrollLock calls are safe no-ops', () => {
  resetBodyScrollLockForTests();
  const { doc, docEl } = createMockDom(1280, 1280);
  releaseBodyScrollLock(doc);
  assert.equal(docEl.dataset.scrollLocked, undefined);
});
