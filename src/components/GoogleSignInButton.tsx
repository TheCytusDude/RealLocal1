/* Lucian UX/UI Prompt #401 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#401 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getTranslations, Language } from '../utils/i18n';
import {
  canActivateGoogleSignIn,
  getGoogleSignInTimings,
  GoogleSignInButtonStatus,
  resolveNextStatusAfterAuth
} from '../utils/googleSignInButton';
import './GoogleSignInButton.css';

export interface GoogleSignInButtonProps {
  lang?: Language;
  idleLabel?: string;
  compactIdleLabel?: string;
  onSignIn?: () => Promise<boolean | void> | boolean | void;
  stage?: 'auto' | 'light' | 'dark';
  variant?: 'default' | 'header';
  fullWidth?: boolean;
  disabled?: boolean;
  dataTestId?: string;
  ariaLabel?: string;
  className?: string;
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  lang = 'en',
  idleLabel,
  compactIdleLabel,
  onSignIn,
  stage = 'auto',
  variant = 'default',
  fullWidth = false,
  disabled = false,
  dataTestId,
  ariaLabel,
  className
}) => {
  const t = getTranslations(lang);
  const resolvedIdleLabel = idleLabel ?? t.header.signInGoogle;
  const connectingLabel = t.googleButton.connecting;
  const signedInLabel = t.googleButton.signedIn;

  const [status, setStatus] = useState<GoogleSignInButtonStatus>('idle');
  const [labelWidth, setLabelWidth] = useState<number | null>(null);
  const [liveMessage, setLiveMessage] = useState('');

  const labelBoxRef = useRef<HTMLSpanElement | null>(null);
  const idleFullRef = useRef<HTMLSpanElement | null>(null);
  const idleShortRef = useRef<HTMLSpanElement | null>(null);
  const busyRef = useRef<HTMLSpanElement | null>(null);
  const okRef = useRef<HTMLSpanElement | null>(null);
  const mountedRef = useRef(true);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const timerId of timersRef.current) {
      window.clearTimeout(timerId);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const wait = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        scheduleTimeout(resolve, ms);
      }),
    [scheduleTimeout]
  );

  const measureWidth = (el: HTMLElement | null): number => {
    if (!el) return 0;
    const rectWidth = el.getBoundingClientRect().width;
    const offsetWidth = el.offsetWidth;
    return Math.ceil(Math.max(rectWidth, offsetWidth));
  };

  const getActiveIdleWidth = (): number => {
    if (compactIdleLabel && idleShortRef.current) {
      const display = window.getComputedStyle(idleShortRef.current).display;
      if (display !== 'none') {
        const shortWidth = measureWidth(idleShortRef.current);
        if (shortWidth > 0) return shortWidth;
      }
    }
    return measureWidth(idleFullRef.current);
  };

  const handleClick = async () => {
    if (!canActivateGoogleSignIn(status, disabled)) return;

    clearTimers();

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timings = getGoogleSignInTimings(prefersReducedMotion);

    const w0 = getActiveIdleWidth();
    const w1 = measureWidth(busyRef.current);
    const w2 = measureWidth(okRef.current);

    if (w0 > 0) {
      setLabelWidth(w0);
      if (labelBoxRef.current) {
        void labelBoxRef.current.offsetWidth;
      }
    }

    setStatus('busy');
    setLiveMessage(t.googleButton.connectingLive);

    if (w1 > 0) {
      window.requestAnimationFrame(() => {
        if (mountedRef.current) {
          setLabelWidth(w1);
        }
      });
    }

    let authResult: boolean | void = undefined;
    try {
      const maybePromise = onSignIn ? onSignIn() : undefined;
      const [resolved] = await Promise.all([
        Promise.resolve(maybePromise),
        wait(timings.minBusyMs)
      ]);
      authResult = resolved;
    } catch {
      authResult = false;
      await wait(timings.minBusyMs);
    }

    if (!mountedRef.current) return;

    const nextStatus = resolveNextStatusAfterAuth(authResult);

    if (nextStatus === 'ok') {
      setStatus('ok');
      setLiveMessage(t.googleButton.signedInLive);
      if (w2 > 0) {
        setLabelWidth(w2);
      }
      await wait(timings.okHoldMs);
      if (!mountedRef.current) return;
    }

    setStatus('idle');
    setLiveMessage('');
    if (w0 > 0) {
      setLabelWidth(w0);
    }

    scheduleTimeout(() => {
      if (mountedRef.current) {
        setLabelWidth(null);
      }
    }, timings.widthResetDelayMs);
  };

  const wrapperClasses = [
    'u401',
    variant === 'header' ? 'u401-header' : '',
    fullWidth ? 'u401-full' : '',
    className ?? ''
  ]
    .filter(Boolean)
    .join(' ');

  const buttonClasses = [
    'u401-b',
    status === 'busy' ? 'is-busy' : '',
    status === 'ok' ? 'is-ok' : ''
  ]
    .filter(Boolean)
    .join(' ');

  const stageAttr = stage === 'auto' ? undefined : stage;

  return (
    <span className={wrapperClasses} data-stage={stageAttr}>
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-busy={status === 'busy'}
        aria-label={ariaLabel}
        data-testid={dataTestId}
        data-u401-status={status}
        className={buttonClasses}
      >
        <span className="u401-ic" aria-hidden="true">
          <svg className="u401-g" viewBox="0 0 48 48">
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
          </svg>
          <svg className="u401-arc" viewBox="0 0 20 20">
            <circle
              cx="10"
              cy="10"
              r="7.5"
              fill="none"
              stroke="#4285F4"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="10 38"
              strokeDashoffset="0"
            />
            <circle
              cx="10"
              cy="10"
              r="7.5"
              fill="none"
              stroke="#EA4335"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="10 38"
              strokeDashoffset="-11.78"
            />
            <circle
              cx="10"
              cy="10"
              r="7.5"
              fill="none"
              stroke="#FBBC05"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="10 38"
              strokeDashoffset="-23.56"
            />
            <circle
              cx="10"
              cy="10"
              r="7.5"
              fill="none"
              stroke="#34A853"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="10 38"
              strokeDashoffset="-35.34"
            />
          </svg>
          <svg className="u401-ck" viewBox="0 0 20 20">
            <path d="M5 10.5l3.5 3.5L15 7" />
          </svg>
        </span>

        <span
          ref={labelBoxRef}
          className="u401-lb"
          style={labelWidth !== null ? { width: `${labelWidth}px` } : undefined}
        >
          {compactIdleLabel ? (
            <>
              <span ref={idleFullRef} className="u401-s0 u401-s0-full">
                {resolvedIdleLabel}
              </span>
              <span ref={idleShortRef} className="u401-s0 u401-s0-short">
                {compactIdleLabel}
              </span>
            </>
          ) : (
            <span ref={idleFullRef} className="u401-s0">
              {resolvedIdleLabel}
            </span>
          )}
          <span ref={busyRef} className="u401-s1" aria-hidden="true">
            {connectingLabel}
          </span>
          <span ref={okRef} className="u401-s2" aria-hidden="true">
            {signedInLabel}
          </span>
        </span>
      </button>

      <span className="u401-sr" role="status" aria-live="polite">
        {liveMessage}
      </span>
    </span>
  );
};
