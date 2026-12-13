import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canActivateGoogleSignIn,
  getGoogleSignInTimings,
  resolveNextStatusAfterAuth
} from './googleSignInButton';

test('getGoogleSignInTimings returns standard #401 delays and reduced-motion delays', () => {
  assert.deepEqual(getGoogleSignInTimings(false), {
    minBusyMs: 1400,
    okHoldMs: 1300,
    widthResetDelayMs: 600
  });

  assert.deepEqual(getGoogleSignInTimings(true), {
    minBusyMs: 500,
    okHoldMs: 900,
    widthResetDelayMs: 0
  });
});

test('resolveNextStatusAfterAuth handles true, false, and void', () => {
  assert.equal(resolveNextStatusAfterAuth(true), 'ok');
  assert.equal(resolveNextStatusAfterAuth(undefined), 'ok');
  assert.equal(resolveNextStatusAfterAuth(false), 'idle');
});

test('canActivateGoogleSignIn allows activation only when idle and enabled', () => {
  assert.equal(canActivateGoogleSignIn('idle', false), true);
  assert.equal(canActivateGoogleSignIn('busy', false), false);
  assert.equal(canActivateGoogleSignIn('ok', false), false);
  assert.equal(canActivateGoogleSignIn('idle', true), false);
});
