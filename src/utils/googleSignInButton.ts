export type GoogleSignInButtonStatus = 'idle' | 'busy' | 'ok';

export interface GoogleSignInTimings {
  minBusyMs: number;
  okHoldMs: number;
  widthResetDelayMs: number;
}

/**
 * Motion timings from Lucian UX/UI Prompt #401, with reduced-motion shortening.
 */
export function getGoogleSignInTimings(reducedMotion: boolean): GoogleSignInTimings {
  if (reducedMotion) {
    return {
      minBusyMs: 500,
      okHoldMs: 900,
      widthResetDelayMs: 0
    };
  }
  return {
    minBusyMs: 1400,
    okHoldMs: 1300,
    widthResetDelayMs: 600
  };
}

/**
 * Resolves the post-auth visual state.
 * - `false` means auth popup closed/cancelled/failed -> settle cleanly back to idle.
 * - `true` or `void` (`undefined`) means auth succeeded or callback is fire-and-forget -> show ok checkmark.
 */
export function resolveNextStatusAfterAuth(
  authResult: boolean | void
): Exclude<GoogleSignInButtonStatus, 'busy'> {
  return authResult === false ? 'idle' : 'ok';
}

export function canActivateGoogleSignIn(
  status: GoogleSignInButtonStatus,
  disabled: boolean
): boolean {
  return !disabled && status === 'idle';
}
