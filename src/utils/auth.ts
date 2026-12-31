export type AuthMode = 'signin' | 'signup';

export const AUTH_ERROR_MESSAGES = {
  INVALID_CREDENTIALS: 'Email or password is incorrect',
  USER_EXISTS: 'User already exists. Please sign in',
  EMPTY_FIELDS: 'Please enter both email and password',
  WEAK_PASSWORD: 'Password should be at least 6 characters',
  INVALID_EMAIL: 'Please enter a valid email address',
  PROVIDER_DISABLED:
    'Email/Password authentication is not enabled in the Firebase Console yet. Enable it under Authentication > Sign-in method.',
  GOOGLE_POPUP_CLOSED: 'Google sign-in popup was closed before completing.',
  GOOGLE_POPUP_BLOCKED:
    'Google sign-in popup was blocked by your browser. Please allow popups and try again.',
  GOOGLE_DIFFERENT_CREDENTIAL:
    'An account already exists with this email using a different sign-in method.',
  GOOGLE_GENERIC: 'Unable to sign in with Google. Please try again.'
} as const;

export function formatVerificationMessage(email: string): string {
  const targetEmail = email.trim() || 'your email';
  return `We have sent you a verification email to ${targetEmail}. Please verify it and log in.`;
}

export function isUserEmailVerified(
  user:
    | {
        emailVerified?: boolean;
        providerData?: Array<{ providerId?: string | null }>;
      }
    | null
    | undefined
): boolean {
  if (!user) return false;
  if (user.emailVerified === true) return true;
  if (
    Array.isArray(user.providerData) &&
    user.providerData.some((p) => p?.providerId === 'google.com')
  ) {
    return true;
  }
  return false;
}

export function extractFirebaseErrorCode(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string') {
    return (error as { code: string }).code;
  }
  if (error instanceof Error && typeof error.message === 'string') {
    const match = error.message.match(/\((auth\/[a-z0-9-]+)\)/i);
    if (match) {
      return match[1].toLowerCase();
    }
  }
  return '';
}

export function getAuthErrorMessage(error: unknown, mode: AuthMode): string {
  const code = extractFirebaseErrorCode(error);

  if (code === 'auth/email-already-in-use' || code === 'auth/email-already-exists') {
    return AUTH_ERROR_MESSAGES.USER_EXISTS;
  }

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS;
  }

  if (mode === 'signin' && code === 'auth/invalid-email') {
    return AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS;
  }

  if (mode === 'signup' && code === 'auth/invalid-email') {
    return AUTH_ERROR_MESSAGES.INVALID_EMAIL;
  }

  if (mode === 'signup' && code === 'auth/weak-password') {
    return AUTH_ERROR_MESSAGES.WEAK_PASSWORD;
  }

  if (code === 'auth/operation-not-allowed') {
    return AUTH_ERROR_MESSAGES.PROVIDER_DISABLED;
  }

  if (mode === 'signin') {
    return AUTH_ERROR_MESSAGES.INVALID_CREDENTIALS;
  }

  return 'Unable to complete authentication. Please try again.';
}

export function getGoogleAuthErrorMessage(
  error: unknown,
  lang: 'en' | 'vn' = 'en'
): string {
  const code = extractFirebaseErrorCode(error);
  const isVn = lang === 'vn';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return isVn
      ? 'Cửa sổ đăng nhập Google đã đóng trước khi hoàn tất.'
      : AUTH_ERROR_MESSAGES.GOOGLE_POPUP_CLOSED;
  }

  if (code === 'auth/popup-blocked') {
    return isVn
      ? 'Trình duyệt đang chặn cửa sổ bật lên (pop-up) đăng nhập Google. Vui lòng cho phép pop-up và thử lại.'
      : AUTH_ERROR_MESSAGES.GOOGLE_POPUP_BLOCKED;
  }

  if (code === 'auth/account-exists-with-different-credential') {
    return isVn
      ? 'Email này đã tồn tại với phương thức đăng nhập khác.'
      : AUTH_ERROR_MESSAGES.GOOGLE_DIFFERENT_CREDENTIAL;
  }

  if (code === 'auth/unauthorized-domain') {
    return isVn
      ? 'Tên miền hiện tại chưa được cấp phép đăng nhập Google trên Firebase.'
      : 'This domain is not authorized for Google Sign-In in Firebase.';
  }

  if (code === 'auth/network-request-failed') {
    return isVn
      ? 'Lỗi kết nối mạng khi đăng nhập Google. Vui lòng kiểm tra mạng và thử lại.'
      : 'Network error during Google sign-in. Please check your connection and try again.';
  }

  if (code === 'auth/operation-not-supported-in-this-environment') {
    return isVn
      ? 'Trình duyệt trong ứng dụng này không hỗ trợ đăng nhập Google pop-up. Vui lòng mở bằng Safari hoặc Chrome.'
      : 'This in-app browser does not support Google sign-in popups. Please open in Safari or Chrome.';
  }

  return isVn
    ? 'Không thể đăng nhập bằng Google. Vui lòng thử lại.'
    : AUTH_ERROR_MESSAGES.GOOGLE_GENERIC;
}

export function validateAuthForm(email: string, password: string): string | null {
  if (!email.trim() || !password) {
    return AUTH_ERROR_MESSAGES.EMPTY_FIELDS;
  }
  return null;
}
