import { useState, useEffect } from 'react';
import {
  auth,
  googleProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut
} from '../firebase';
import {
  AuthMode,
  getAuthErrorMessage,
  getGoogleAuthErrorMessage,
  validateAuthForm,
  formatVerificationMessage
} from '../utils/auth';

interface AuthScreenProps {
  initialUnverifiedEmail?: string | null;
  onAuthSuccess: () => void;
  onClearUnverifiedUser?: () => void;
}

export function AuthScreen({
  initialUnverifiedEmail = null,
  onAuthSuccess,
  onClearUnverifiedUser
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(() => {
    if (initialUnverifiedEmail) return initialUnverifiedEmail;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const verifyParam = params.get('verify');
      if (verifyParam) return verifyParam;
    }
    return null;
  });

  useEffect(() => {
    if (initialUnverifiedEmail) {
      setVerificationEmail(initialUnverifiedEmail);
    }
  }, [initialUnverifiedEmail]);

  const handleModeSwitch = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const handleBackToLogin = async () => {
    try {
      if (auth.currentUser) {
        await signOut(auth);
      }
    } catch {
      // Ignore sign-out errors when returning to login form
    }
    if (verificationEmail) {
      setEmail(verificationEmail);
    }
    setPassword('');
    setErrorMessage(null);
    setVerificationEmail(null);
    setMode('signin');
    onClearUnverifiedUser?.();
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setIsGoogleSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onAuthSuccess();
    } catch (error) {
      setErrorMessage(getGoogleAuthErrorMessage(error));
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const validationError = validateAuthForm(email, password);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const trimmedEmail = email.trim();
      if (mode === 'signin') {
        const userCredential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        if (!userCredential.user.emailVerified) {
          const targetEmail = userCredential.user.email || trimmedEmail;
          try {
            await sendEmailVerification(userCredential.user);
          } catch {
            // If a verification email was recently sent, Firebase may throttle repeat requests;
            // still show the verification screen as required.
          }
          await signOut(auth);
          setVerificationEmail(targetEmail);
          return;
        }
        onAuthSuccess();
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        const targetEmail = userCredential.user.email || trimmedEmail;
        try {
          await sendEmailVerification(userCredential.user);
        } catch {
          // Ensure user still sees the verification screen even if email dispatch is throttled
        }
        // Do not sign the user in automatically after registration
        await signOut(auth);
        setVerificationEmail(targetEmail);
      }
    } catch (error) {
      const friendlyMessage = getAuthErrorMessage(error, mode);
      setErrorMessage(friendlyMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fff8f5] text-[#1e1b19]">
      {/* Minimal Header bar matching existing app header */}
      <header className="w-full bg-[#fff8f5]/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#e9e1dd]">
        <div className="h-16 max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-bold text-xl md:text-2xl tracking-tight text-[#1e1b19]">
              Real<span className="text-[#00aa6c]">Local</span>
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#00aa6c] text-white text-xs font-bold tracking-wide">
              Hoan Kiem Edition
            </span>
          </div>
          <span className="text-xs font-semibold text-[#3d4a41]">
            Verified Hanoi Culinary Directory
          </span>
        </div>
      </header>

      {/* Main Centered Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        {verificationEmail ? (
          <div
            data-testid="verification-screen"
            className="w-full max-w-md bg-white p-6 sm:p-8 rounded-2xl shadow-md border border-[#e9e1dd] text-center"
          >
            <div className="w-12 h-12 rounded-full bg-[#00aa6c]/15 text-[#006d43] flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[26px]">mark_email_read</span>
            </div>

            <h1 className="font-extrabold text-2xl text-[#1e1b19] mb-3">
              Verify your email
            </h1>

            <p
              data-testid="verification-message"
              className="text-sm text-[#3d4a41] leading-relaxed mb-6 font-medium"
            >
              {formatVerificationMessage(verificationEmail)}
            </p>

            <button
              type="button"
              onClick={handleBackToLogin}
              className="w-full h-12 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">login</span>
              <span>Login</span>
            </button>
          </div>
        ) : (
          <div className="w-full max-w-md bg-white p-6 sm:p-8 rounded-2xl shadow-md border border-[#e9e1dd]">
            {/* Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] mb-6">
              <button
                type="button"
                onClick={() => handleModeSwitch('signin')}
                className={`py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#00aa6c] text-white shadow-xs'
                    : 'text-[#3d4a41] hover:text-[#1e1b19]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('signup')}
                className={`py-2.5 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[#00aa6c] text-white shadow-xs'
                    : 'text-[#3d4a41] hover:text-[#1e1b19]'
                }`}
              >
                Sign Up
              </button>
            </div>

            <div className="mb-6">
              <h1 className="font-extrabold text-2xl text-[#1e1b19]">
                {mode === 'signin' ? 'Sign in to RealLocal' : 'Create your account'}
              </h1>
              <p className="text-xs text-[#3d4a41] mt-1.5 leading-relaxed">
                {mode === 'signin'
                  ? 'Enter your email and password to access the Hoàn Kiếm food directory and taste ledger.'
                  : 'Sign up with your email and password to explore authentic Hoàn Kiếm dining spots.'}
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                data-testid="auth-error-message"
                className="mb-5 p-3.5 rounded-xl bg-[#ffdad6] text-[#ba1a1a] text-xs font-bold border border-[#ba1a1a]/20 flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-email" className="text-xs font-bold text-[#1e1b19]">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                  required
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-password" className="text-xs font-bold text-[#1e1b19]">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="h-11 px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || isGoogleSubmitting}
                className="w-full h-12 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer mt-2"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {mode === 'signin' ? 'login' : 'person_add'}
                </span>
                <span>
                  {isSubmitting
                    ? mode === 'signin'
                      ? 'Signing in...'
                      : 'Creating account...'
                    : mode === 'signin'
                      ? 'Sign In'
                      : 'Sign Up'}
                </span>
              </button>
            </form>

            {/* Divider */}
            <div className="relative my-5 flex items-center justify-center">
              <div className="w-full border-t border-[#e9e1dd]" />
              <span className="bg-white px-3 text-xs font-semibold text-[#6d7a70]">or</span>
              <div className="w-full border-t border-[#e9e1dd]" />
            </div>

            {/* Continue with Google Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting || isGoogleSubmitting}
              className="w-full h-12 rounded-xl bg-white hover:bg-[#faf2ee] disabled:opacity-60 text-[#1e1b19] font-bold text-sm transition-colors flex items-center justify-center gap-2.5 border border-[#e9e1dd] shadow-xs cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  fill="#4285F4"
                />
                <path
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  fill="#34A853"
                />
                <path
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  fill="#FBBC05"
                />
                <path
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  fill="#EA4335"
                />
              </svg>
              <span>
                {isGoogleSubmitting ? 'Connecting to Google...' : 'Continue with Google'}
              </span>
            </button>

            <div className="mt-6 pt-5 border-t border-[#e9e1dd] text-center">
              {mode === 'signin' ? (
                <p className="text-xs text-[#3d4a41]">
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('signup')}
                    className="font-bold text-[#006d43] underline hover:text-[#00aa6c] cursor-pointer"
                  >
                    Sign up
                  </button>
                </p>
              ) : (
                <p className="text-xs text-[#3d4a41]">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => handleModeSwitch('signin')}
                    className="font-bold text-[#006d43] underline hover:text-[#00aa6c] cursor-pointer"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
