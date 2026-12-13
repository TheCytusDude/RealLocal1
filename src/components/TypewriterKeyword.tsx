/* Lucian UX/UI Prompt #307 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#307 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildTypewriterFrames,
  computeNextWordIndex,
  computeTypeStepDelay,
  deleteLastCodePoint,
  TYPEWRITER_TIMINGS
} from '../utils/typewriterKeyword';
import './TypewriterKeyword.css';

export interface TypewriterKeywordItem {
  word: string;
  colorVar?: string;
}

export interface TypewriterKeywordProps {
  kicker?: string;
  lead: string;
  trailing?: string;
  subtitle?: string;
  keywords: TypewriterKeywordItem[];
  chipsLabel?: string;
  stage?: 'auto' | 'light' | 'dark';
  as?: 'h1' | 'h2' | 'p';
  className?: string;
  dataTestId?: string;
}

const DEFAULT_COLOR_VARS = [
  'var(--u307-c0)',
  'var(--u307-c1)',
  'var(--u307-c2)',
  'var(--u307-c3)'
];

export const TypewriterKeyword: React.FC<TypewriterKeywordProps> = ({
  kicker,
  lead,
  trailing = '.',
  subtitle,
  keywords,
  chipsLabel = 'Choose keyword',
  stage = 'auto',
  as = 'h1',
  className,
  dataTestId = 'typewriter-keyword'
}) => {
  const safeKeywords = useMemo(
    () => (keywords.length > 0 ? keywords : [{ word: '' }]),
    [keywords]
  );

  const [activeIdx, setActiveIdx] = useState(0);
  const [displayedText, setDisplayedText] = useState(() => safeKeywords[0]?.word ?? '');
  const [isTyping, setIsTyping] = useState(false);
  const [announcedWord, setAnnouncedWord] = useState(() => safeKeywords[0]?.word ?? '');

  const currentIdxRef = useRef(0);
  const displayedRef = useRef(safeKeywords[0]?.word ?? '');
  const busyRef = useRef(false);
  const holdRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const clearScheduledTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const prefersReducedMotion = (): boolean =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scheduleNextCycle = useCallback(
    (delayMs: number) => {
      clearScheduledTimer();
      timerRef.current = window.setTimeout(() => {
        if (!mountedRef.current || holdRef.current || busyRef.current) return;
        const nextIdx = computeNextWordIndex(currentIdxRef.current, safeKeywords.length);
        startRewriteRef.current(nextIdx);
      }, delayMs);
    },
    [clearScheduledTimer, safeKeywords.length]
  );

  const startRewrite = useCallback(
    (nextIndex: number) => {
      if (!mountedRef.current || safeKeywords.length === 0) return;
      const boundedIdx = ((nextIndex % safeKeywords.length) + safeKeywords.length) % safeKeywords.length;
      const targetWord = safeKeywords[boundedIdx]?.word ?? '';

      clearScheduledTimer();
      currentIdxRef.current = boundedIdx;
      setActiveIdx(boundedIdx);

      if (prefersReducedMotion()) {
        busyRef.current = false;
        setIsTyping(false);
        displayedRef.current = targetWord;
        setDisplayedText(targetWord);
        setAnnouncedWord(targetWord);
        return;
      }

      busyRef.current = true;
      setIsTyping(true);

      const typeFrames = buildTypewriterFrames(targetWord);
      let frameCursor = 0;

      const stepType = () => {
        if (!mountedRef.current) return;
        if (frameCursor >= typeFrames.length) {
          busyRef.current = false;
          setIsTyping(false);
          setAnnouncedWord(targetWord);
          if (!holdRef.current && safeKeywords.length > 1) {
            scheduleNextCycle(TYPEWRITER_TIMINGS.holdMs);
          }
          return;
        }
        const nextText = typeFrames[frameCursor];
        frameCursor += 1;
        displayedRef.current = nextText;
        setDisplayedText(nextText);
        timerRef.current = window.setTimeout(stepType, computeTypeStepDelay());
      };

      const stepDelete = () => {
        if (!mountedRef.current) return;
        if (displayedRef.current.length > 0) {
          const shortened = deleteLastCodePoint(displayedRef.current);
          displayedRef.current = shortened;
          setDisplayedText(shortened);
          timerRef.current = window.setTimeout(stepDelete, TYPEWRITER_TIMINGS.deleteMs);
        } else {
          timerRef.current = window.setTimeout(stepType, TYPEWRITER_TIMINGS.beforeTypeMs);
        }
      };

      stepDelete();
    },
    [clearScheduledTimer, safeKeywords, scheduleNextCycle]
  );

  const startRewriteRef = useRef(startRewrite);
  startRewriteRef.current = startRewrite;

  // Reset cleanly when language / keyword list changes
  const keywordsSignature = useMemo(
    () => safeKeywords.map((item) => item.word).join('|'),
    [safeKeywords]
  );

  useEffect(() => {
    mountedRef.current = true;
    clearScheduledTimer();
    busyRef.current = false;
    setIsTyping(false);
    currentIdxRef.current = 0;
    setActiveIdx(0);
    const firstWord = safeKeywords[0]?.word ?? '';
    displayedRef.current = firstWord;
    setDisplayedText(firstWord);
    setAnnouncedWord(firstWord);

    if (safeKeywords.length > 1 && !holdRef.current && !prefersReducedMotion()) {
      scheduleNextCycle(TYPEWRITER_TIMINGS.holdMs);
    }

    return () => {
      mountedRef.current = false;
      clearScheduledTimer();
    };
  }, [clearScheduledTimer, keywordsSignature, safeKeywords, scheduleNextCycle]);

  const handlePointerEnter = () => {
    holdRef.current = true;
    if (!busyRef.current) {
      clearScheduledTimer();
    }
  };

  const handlePointerLeave = () => {
    holdRef.current = false;
    if (!busyRef.current && safeKeywords.length > 1 && !prefersReducedMotion()) {
      scheduleNextCycle(TYPEWRITER_TIMINGS.holdMs);
    }
  };

  const handleChipClick = (idx: number) => {
    startRewrite(idx);
  };

  const activeItem = safeKeywords[activeIdx] ?? safeKeywords[0];
  const activeColor =
    activeItem?.colorVar ?? DEFAULT_COLOR_VARS[activeIdx % DEFAULT_COLOR_VARS.length];
  const fullHeadlineLabel = `${lead} ${activeItem?.word ?? ''}${trailing}`.trim();
  const stageAttr = stage === 'auto' ? undefined : stage;

  const HeadingTag = as;

  return (
    <div
      className={['u307', isTyping ? 'is-typing' : '', className ?? ''].filter(Boolean).join(' ')}
      data-stage={stageAttr}
      data-testid={dataTestId}
      data-u307-active={activeIdx}
      data-u307-typing={isTyping ? 'true' : 'false'}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
    >
      <div className="u307-head">
        {kicker && <p className="u307-k">{kicker}</p>}

        <HeadingTag className="u307-line" aria-label={fullHeadlineLabel}>
          <span aria-hidden="true">
            <span className="u307-a">{lead} </span>
            <span
              className="u307-w"
              data-testid="u307-word"
              style={{ '--c': activeColor } as React.CSSProperties}
            >
              {displayedText}
            </span>
            <span
              className="u307-caret"
              aria-hidden="true"
              style={{ '--c': activeColor } as React.CSSProperties}
            />
            {trailing && <span className="u307-a">{trailing}</span>}
          </span>
        </HeadingTag>

        {subtitle && <p className="u307-sub">{subtitle}</p>}
      </div>

      <div className="u307-chips" role="group" aria-label={chipsLabel}>
        {safeKeywords.map((item, idx) => {
          const chipColor =
            item.colorVar ?? DEFAULT_COLOR_VARS[idx % DEFAULT_COLOR_VARS.length];
          const isPressed = idx === activeIdx;
          return (
            <button
              key={`${item.word}-${idx}`}
              type="button"
              className="u307-chip"
              aria-pressed={isPressed}
              data-testid={`u307-chip-${idx}`}
              style={{ '--c': chipColor } as React.CSSProperties}
              onClick={() => handleChipClick(idx)}
            >
              <span className="u307-chip-dot" aria-hidden="true" />
              <span>{item.word}</span>
            </button>
          );
        })}
      </div>

      <span className="u307-sr" role="status" aria-live="polite">
        {`${lead} ${announcedWord}${trailing}`}
      </span>
    </div>
  );
};
