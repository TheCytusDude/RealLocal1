import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LogOut, MapPinPlus, Menu, Moon, Sun, X } from 'lucide-react';
import { Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { computeScrollProgress, MOTION_CURVE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motion';
import { BrandLogo } from './BrandLogo';
import { GoogleSignInButton } from './GoogleSignInButton';

interface HeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  isAuthenticated: boolean;
  userEmail?: string | null;
  isBusy?: boolean;
  onGoogleSignIn: () => Promise<boolean | void> | boolean | void;
  onLogout: () => void;
  onOpenAddPlace: () => void;
}

export function Header({
  lang,
  onChangeLang,
  theme = 'light',
  onToggleTheme,
  isAuthenticated,
  userEmail,
  isBusy = false,
  onGoogleSignIn,
  onLogout,
  onOpenAddPlace
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<'places' | 'reviews' | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = Boolean(useReducedMotion());
  const t = getTranslations(lang).header;

  const themeToggleLabel =
    theme === 'dark'
      ? lang === 'vn'
        ? 'Chuyển sang giao diện sáng'
        : 'Switch to light mode'
      : lang === 'vn'
      ? 'Chuyển sang giao diện tối'
      : 'Switch to dark mode';

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
      const nextScrolled = window.scrollY > 24;
      setIsScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));

      const reviewsEl = document.getElementById('reviews-section');
      const placesEl = document.getElementById('directory-grid');
      let nextSection: 'places' | 'reviews' | null = null;
      if (reviewsEl && reviewsEl.getBoundingClientRect().top <= 180) {
        nextSection = 'reviews';
      } else if (placesEl && placesEl.getBoundingClientRect().top <= 240) {
        nextSection = 'places';
      }
      setActiveSection((prev) => (prev === nextSection ? prev : nextSection));

      if (!progressBarRef.current) return;
      const doc = document.documentElement;
      const ratio = computeScrollProgress(window.scrollY, doc.scrollHeight, doc.clientHeight);
      progressBarRef.current.style.transform = `scaleX(${ratio})`;
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 z-40 px-2.5 sm:px-5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:pt-[max(0.75rem,env(safe-area-inset-top))] pointer-events-none">
      <div
        className={`max-w-6xl mx-auto rounded-full px-3 sm:px-5 h-12 sm:h-14 flex items-center justify-between gap-2 pointer-events-auto relative overflow-hidden bg-[var(--bg-elevated)] backdrop-blur-md border border-[var(--border-subtle)] transition-shadow duration-200 ${
          isScrolled ? 'shadow-layered-md' : 'shadow-layered-sm'
        }`}
      >
        {/* Zone 1: Brand Wordmark + Smooth Logo Emblem */}
        <a
          href="#"
          aria-label="RealLocal Hoàn Kiếm"
          className="group flex items-center cursor-pointer whitespace-nowrap shrink-0 pl-0.5"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          <BrandLogo variant={theme === 'dark' ? 'dark' : 'light'} size="sm" scrolled={isScrolled} />
        </a>

        {/* Zone 2: Primary Links with Sweeping Emerald Underline + Scroll Spy */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
          <a
            href="#directory-grid"
            data-active={activeSection === 'places' ? 'true' : undefined}
            className="ev-nav-link text-sm font-normal text-[var(--ink-primary)] whitespace-nowrap shrink-0"
          >
            <span>{t.places}</span>
            <span aria-hidden="true" className="ev-nav-line" />
          </a>
          <a
            href="#reviews-section"
            data-active={activeSection === 'reviews' ? 'true' : undefined}
            className="ev-nav-link text-sm font-normal text-[var(--ink-primary)] whitespace-nowrap shrink-0"
          >
            <span>{t.reviews}</span>
            <span aria-hidden="true" className="ev-nav-line" />
          </a>
        </nav>

        {/* Zone 3: Language Switcher + Theme Toggle + Add Spot Pill + Google Auth */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="Language mode"
            className="inline-flex items-center p-0.5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] shrink-0 h-8 sm:h-9"
          >
            <button
              type="button"
              data-testid="lang-toggle-en"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`relative h-7 sm:h-8 min-w-[36px] px-2.5 sm:px-3 rounded-full text-[13px] leading-none flex items-center justify-center cursor-pointer transition-colors ${
                lang === 'en'
                  ? 'text-[var(--brand-on-primary)] font-semibold'
                  : 'text-[var(--ink-body)] font-normal hover:text-[var(--ink-primary)]'
              }`}
            >
              {lang === 'en' && (
                <motion.span
                  layoutId="header-lang-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[var(--brand-primary)] shadow-layered-sm"
                />
              )}
              <span className="relative z-10">EN</span>
            </button>
            <button
              type="button"
              data-testid="lang-toggle-vn"
              onClick={() => onChangeLang('vn')}
              aria-pressed={lang === 'vn'}
              className={`relative h-7 sm:h-8 min-w-[36px] px-2.5 sm:px-3 rounded-full text-[13px] leading-none flex items-center justify-center cursor-pointer transition-colors ${
                lang === 'vn'
                  ? 'text-[var(--brand-on-primary)] font-semibold'
                  : 'text-[var(--ink-body)] font-normal hover:text-[var(--ink-primary)]'
              }`}
            >
              {lang === 'vn' && (
                <motion.span
                  layoutId="header-lang-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[var(--brand-primary)] shadow-layered-sm"
                />
              )}
              <span className="relative z-10">VN</span>
            </button>
          </div>

          {onToggleTheme && (
            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={onToggleTheme}
              aria-label={themeToggleLabel}
              aria-pressed={theme === 'dark'}
              title={themeToggleLabel}
              className="btn-tactile w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--border-subtle)] text-[var(--ink-primary)] border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun aria-hidden="true" className="w-4 h-4 text-[var(--amber-accent-ink)]" />
              ) : (
                <Moon aria-hidden="true" className="w-4 h-4 text-[var(--ink-body)]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddPlace}
            className="ev-btn-roll rl-btn-md hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <MapPinPlus aria-hidden="true" className="w-4 h-4 shrink-0" />
            <span className="ev-btn-text-holder">
              <span>{t.addSpot}</span>
              <span aria-hidden="true">{t.addSpot}</span>
            </span>
          </button>

          <div className="hidden sm:flex items-center">
            {isAuthenticated ? (
              <div className="flex items-center gap-1.5">
                {userEmail && (
                  <span className="hidden xl:inline text-xs font-normal text-[var(--ink-muted)] max-w-[120px] truncate">
                    {userEmail}
                  </span>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  className="btn-tactile rl-btn-md flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer whitespace-nowrap shrink-0"
                  aria-label={t.logout}
                >
                  <LogOut aria-hidden="true" className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                  <span>{t.logout}</span>
                </button>
              </div>
            ) : (
              <GoogleSignInButton
                dataTestId="header-google-signin-btn"
                lang={lang}
                stage={theme}
                idleLabel={t.signInGoogle}
                compactIdleLabel={t.signInShort}
                variant="header"
                onSignIn={onGoogleSignIn}
              />
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-w-[36px] min-h-[36px] rounded-full text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] flex items-center justify-center cursor-pointer shrink-0"
            aria-label={t.menuLabel}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X aria-hidden="true" className="w-5 h-5" />
            ) : (
              <Menu aria-hidden="true" className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Integrated Pill Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 left-6 right-6 h-[2px] bg-transparent overflow-hidden pointer-events-none"
        >
          {isBusy ? (
            <div data-testid="global-loading-bar" className="h-full w-1/2 bg-[var(--brand-primary)] progress-indeterminate" />
          ) : (
            <div
              ref={progressBarRef}
              data-testid="page-scroll-progress"
              className="h-full w-full bg-[var(--brand-primary)] origin-left will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          )}
        </div>
      </div>

      {/* Compact Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-nav-drawer"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: MOTION_CURVE_OUT_EXPO }}
            className="md:hidden mt-2 max-w-6xl mx-auto rounded-2xl bg-[var(--bg-elevated)] backdrop-blur-md border border-[var(--border-subtle)] px-5 py-3.5 flex flex-col gap-2 shadow-layered-lg pointer-events-auto origin-top"
          >
            <a
              href="#directory-grid"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-[var(--ink-primary)] font-semibold text-sm"
            >
              {t.places}
            </a>
            <a
              href="#reviews-section"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-[var(--ink-body)] font-normal text-sm"
            >
              {t.reviews}
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAddPlace();
              }}
              className="text-left py-1.5 text-[var(--brand-accent)] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MapPinPlus aria-hidden="true" className="w-4 h-4" />
              <span>{t.addSpot}</span>
            </button>

            <div className="pt-2.5 mt-1 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
              {isAuthenticated ? (
                <>
                  <span className="text-xs font-normal text-[var(--ink-muted)] truncate">
                    {userEmail || (lang === 'vn' ? 'Đã đăng nhập' : 'Signed in')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onLogout();
                    }}
                    className="rl-btn-md inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-surface)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer shrink-0"
                  >
                    <LogOut aria-hidden="true" className="w-3.5 h-3.5 text-[var(--brand-primary)]" />
                    <span>{t.logout}</span>
                  </button>
                </>
              ) : (
                <GoogleSignInButton
                  dataTestId="mobile-google-signin-btn"
                  lang={lang}
                  stage={theme}
                  idleLabel={t.signInGoogle}
                  compactIdleLabel={t.signInShort}
                  variant="header"
                  onSignIn={onGoogleSignIn}
                />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
