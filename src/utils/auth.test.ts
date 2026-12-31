import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAuthErrorMessage,
  getGoogleAuthErrorMessage,
  extractFirebaseErrorCode,
  validateAuthForm,
  formatVerificationMessage,
  isUserEmailVerified,
  AUTH_ERROR_MESSAGES
} from './auth';

test('extractFirebaseErrorCode: extracts code from FirebaseError object or message string', () => {
  assert.equal(extractFirebaseErrorCode({ code: 'auth/invalid-credential' }), 'auth/invalid-credential');
  assert.equal(
    extractFirebaseErrorCode(new Error('Firebase: Error (auth/email-already-in-use).')),
    'auth/email-already-in-use'
  );
  assert.equal(extractFirebaseErrorCode(null), '');
});

test('getAuthErrorMessage: returns "Email or password is incorrect" on invalid sign-in credentials', () => {
  assert.equal(
    getAuthErrorMessage({ code: 'auth/invalid-credential' }, 'signin'),
    'Email or password is incorrect'
  );
  assert.equal(
    getAuthErrorMessage({ code: 'auth/wrong-password' }, 'signin'),
    'Email or password is incorrect'
  );
  assert.equal(
    getAuthErrorMessage({ code: 'auth/user-not-found' }, 'signin'),
    'Email or password is incorrect'
  );
  assert.equal(
    getAuthErrorMessage({ code: 'auth/invalid-email' }, 'signin'),
    'Email or password is incorrect'
  );
});

test('getAuthErrorMessage: returns "User already exists. Please sign in" when email exists on sign-up', () => {
  assert.equal(
    getAuthErrorMessage({ code: 'auth/email-already-in-use' }, 'signup'),
    'User already exists. Please sign in'
  );
  assert.equal(
    getAuthErrorMessage(new Error('Firebase: Error (auth/email-already-in-use).'), 'signup'),
    'User already exists. Please sign in'
  );
});

test('validateAuthForm: requires non-empty email and password', () => {
  assert.equal(validateAuthForm('', 'secret123'), AUTH_ERROR_MESSAGES.EMPTY_FIELDS);
  assert.equal(validateAuthForm('user@example.com', ''), AUTH_ERROR_MESSAGES.EMPTY_FIELDS);
  assert.equal(validateAuthForm('user@example.com', 'secret123'), null);
});

test('formatVerificationMessage: formats the exact required verification prompt', () => {
  assert.equal(
    formatVerificationMessage('diner@hanoi.vn'),
    'We have sent you a verification email to diner@hanoi.vn. Please verify it and log in.'
  );
});

test('isUserEmailVerified: returns true when emailVerified is true or provider is google.com', () => {
  assert.equal(isUserEmailVerified(null), false);
  assert.equal(isUserEmailVerified({ emailVerified: false }), false);
  assert.equal(isUserEmailVerified({ emailVerified: true }), true);
  assert.equal(
    isUserEmailVerified({
      emailVerified: false,
      providerData: [{ providerId: 'google.com' }]
    }),
    true
  );
});

test('getGoogleAuthErrorMessage: maps popup closed and blocked errors accurately', () => {
  assert.equal(
    getGoogleAuthErrorMessage({ code: 'auth/popup-closed-by-user' }),
    AUTH_ERROR_MESSAGES.GOOGLE_POPUP_CLOSED
  );
  assert.equal(
    getGoogleAuthErrorMessage({ code: 'auth/popup-blocked' }),
    AUTH_ERROR_MESSAGES.GOOGLE_POPUP_BLOCKED
  );
  assert.equal(
    getGoogleAuthErrorMessage({ code: 'auth/unknown' }),
    AUTH_ERROR_MESSAGES.GOOGLE_GENERIC
  );
  assert.match(
    getGoogleAuthErrorMessage({ code: 'auth/popup-blocked' }, 'vn'),
    /pop-up/i
  );
  assert.match(
    getGoogleAuthErrorMessage({ code: 'auth/network-request-failed' }, 'vn'),
    /kết nối mạng/i
  );
  assert.match(
    getGoogleAuthErrorMessage({ code: 'auth/operation-not-supported-in-this-environment' }, 'en'),
    /Safari or Chrome/i
  );
});
