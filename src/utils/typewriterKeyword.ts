export const TYPEWRITER_TIMINGS = {
  deleteMs: 55,
  beforeTypeMs: 220,
  typeMinMs: 70,
  typeJitterMs: 70,
  holdMs: 2300
} as const;

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;

const CHO_JAMO = [
  'ㄱ',
  'ㄲ',
  'ㄴ',
  'ㄷ',
  'ㄸ',
  'ㄹ',
  'ㅁ',
  'ㅂ',
  'ㅃ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅉ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ'
] as const;

/**
 * Splits a keyword into progressive typing frames.
 * Modern Hangul syllables (U+AC00..U+D7A3) decompose into jamo-by-jamo steps
 * matching Korean IME composition: initial consonant -> CV -> CVC.
 */
export function buildTypewriterFrames(word: string): string[] {
  const frames: string[] = [];
  let acc = '';

  for (const ch of Array.from(word)) {
    const code = ch.charCodeAt(0);
    if (code >= HANGUL_START && code <= HANGUL_END) {
      const syllableIndex = code - HANGUL_START;
      const choIdx = Math.floor(syllableIndex / 588);
      const jungIdx = Math.floor((syllableIndex % 588) / 28);
      const jongIdx = syllableIndex % 28;

      frames.push(acc + CHO_JAMO[choIdx]);
      frames.push(acc + String.fromCharCode(HANGUL_START + choIdx * 588 + jungIdx * 28));
      if (jongIdx > 0) {
        frames.push(acc + ch);
      }
      acc += ch;
    } else {
      acc += ch;
      frames.push(acc);
    }
  }

  return frames;
}

export function deleteLastCodePoint(text: string): string {
  const chars = Array.from(text);
  if (chars.length <= 1) return '';
  return chars.slice(0, -1).join('');
}

export function computeNextWordIndex(currentIndex: number, total: number): number {
  if (total <= 0) return 0;
  return (currentIndex + 1) % total;
}

export function computeTypeStepDelay(randomValue = Math.random()): number {
  const clamped = Math.max(0, Math.min(1, randomValue));
  return Math.round(TYPEWRITER_TIMINGS.typeMinMs + clamped * TYPEWRITER_TIMINGS.typeJitterMs);
}
