import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTypewriterFrames,
  computeNextWordIndex,
  computeTypeStepDelay,
  deleteLastCodePoint,
  TYPEWRITER_TIMINGS
} from './typewriterKeyword';

test('buildTypewriterFrames builds Latin and Vietnamese character frames cleanly', () => {
  assert.deepEqual(buildTypewriterFrames('phở'), ['p', 'ph', 'phở']);
  assert.deepEqual(buildTypewriterFrames('bún chả'), [
    'b',
    'bú',
    'bún',
    'bún ',
    'bún c',
    'bún ch',
    'bún chả'
  ]);
  assert.deepEqual(buildTypewriterFrames(''), []);
});

test('buildTypewriterFrames decomposes Hangul syllables jamo by jamo like an IME', () => {
  // '한글' -> ㅎ, 하, 한, 한ㄱ, 한그, 한글
  assert.deepEqual(buildTypewriterFrames('한글'), [
    'ㅎ',
    '하',
    '한',
    '한ㄱ',
    '한그',
    '한글'
  ]);

  // Syllable without final jongseong ('가') -> ㄱ, 가 (2 frames)
  assert.deepEqual(buildTypewriterFrames('가'), ['ㄱ', '가']);
});

test('deleteLastCodePoint removes one character at a time', () => {
  assert.equal(deleteLastCodePoint('phở bò'), 'phở b');
  assert.equal(deleteLastCodePoint('a'), '');
  assert.equal(deleteLastCodePoint(''), '');
});

test('computeNextWordIndex wraps cleanly across keyword list', () => {
  assert.equal(computeNextWordIndex(0, 4), 1);
  assert.equal(computeNextWordIndex(3, 4), 0);
  assert.equal(computeNextWordIndex(0, 0), 0);
});

test('computeTypeStepDelay stays inside Lucian #307 70..140ms range', () => {
  assert.equal(computeTypeStepDelay(0), TYPEWRITER_TIMINGS.typeMinMs);
  assert.equal(
    computeTypeStepDelay(1),
    TYPEWRITER_TIMINGS.typeMinMs + TYPEWRITER_TIMINGS.typeJitterMs
  );
  assert.equal(TYPEWRITER_TIMINGS.deleteMs, 55);
  assert.equal(TYPEWRITER_TIMINGS.beforeTypeMs, 220);
  assert.equal(TYPEWRITER_TIMINGS.holdMs, 2300);
});
