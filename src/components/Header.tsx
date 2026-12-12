import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LogOut, MapPinPlus, Menu, X } from 'lucide-react';
import { Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { computeScrollProgress, MOTION_CURVE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motion';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isAuthenticated: boolean;
  userEmail?: string | null;
  isBusy?: boolean;
  onGoogleSignIn: () => void;
  onLogout: () => void;
  onOpenAddPlace: () => void;
}

export function Header({
  lang,
  onChangeLang,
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
    <header className="fixed top-0 left-0 right-0 z-40 px-2.5 sm:px-5 pt-2 sm:pt-3 pointer-events-none">
      <div
        className={`ev-nav-pill max-w-6xl mx-auto rounded-full px-3 sm:px-5 h-12 sm:h-14 flex items-center justify-between gap-2 pointer-events-auto relative overflow-hidden transition-shadow duration-300 ${
          isScrolled ? 'shadow-[0_14px_34px_-14px_rgba(23,53,41,0.34)]' : ''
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
          <BrandLogo variant="light" size="sm" scrolled={isScrolled} />
        </a>

        {/* Zone 2: Primary Links with Sweeping Forest Underline + Scroll Spy */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Main Navigation">
          <a
            href="#directory-grid"
            data-active={activeSection === 'places' ? 'true' : undefined}
            className="ev-nav-link text-sm whitespace-nowrap shrink-0"
          >
            <span>{t.places}</span>
            <span aria-hidden="true" className="ev-nav-line" />
          </a>
          <a
            href="#reviews-section"
            data-active={activeSection === 'reviews' ? 'true' : undefined}
            className="ev-nav-link text-sm whitespace-nowrap shrink-0"
          >
            <span>{t.reviews}</span>
            <span aria-hidden="true" className="ev-nav-line" />
          </a>
        </nav>

        {/* Zone 3: Language Switcher + Rolling Add Spot Pill + Google Auth */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="Language mode"
            className="cc-capsule-track inline-flex p-0.5 rounded-full bg-[#1e382c]/8 border border-[#1e382c]/12 shrink-0"
          >
            <button
              type="button"
              data-testid="lang-toggle-en"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`relative min-h-[28px] px-2.5 py-0.5 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
                lang === 'en' ? 'text-[#f5f4ec]' : 'text-[#1e382c] hover:text-[#24483a]'
              }`}
            >
              {lang === 'en' && (
                <motion.span
                  layoutId="header-lang-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#24483a] shadow-xs"
                />
              )}
              <span className="relative z-10">EN</span>
            </button>
            <button
              type="button"
              data-testid="lang-toggle-vn"
              onClick={() => onChangeLang('vn')}
              aria-pressed={lang === 'vn'}
              className={`relative min-h-[28px] px-2.5 py-0.5 rounded-full text-xs font-extrabold cursor-pointer transition-colors ${
                lang === 'vn' ? 'text-[#f5f4ec]' : 'text-[#1e382c] hover:text-[#24483a]'
              }`}
            >
              {lang === 'vn' && (
                <motion.span
                  layoutId="header-lang-pill"
                  transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-[#24483a] shadow-xs"
                />
              )}
              <span className="relative z-10">VN</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAddPlace}
            className="ev-btn-roll hidden sm:inline-flex min-h-[36px] items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#24483a] hover:bg-[#173529] text-[#f5f4ec] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <MapPinPlus aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
            <span className="ev-btn-text-holder">
              <span>{t.addSpot}</span>
              <span aria-hidden="true">{t.addSpot}</span>
            </span>
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-1.5">
              {userEmail && (
                <span className="hidden xl:inline text-xs font-semibold text-[#5a7165] max-w-[120px] truncate">
                  {userEmail}
                </span>
              )}
              <button
                type="button"
                onClick={onLogout}
                className="btn-tactile min-h-[34px] flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/85 hover:bg-white text-[#1e382c] border border-[#1e382c]/15 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                aria-label={t.logout}
              >
                <LogOut aria-hidden="true" className="w-3.5 h-3.5 text-[#24483a]" />
                <span className="hidden sm:inline">{t.logout}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onGoogleSignIn}
              data-testid="header-google-signin-btn"
              className="btn-tactile min-h-[34px] flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white/85 hover:bg-white text-[#1e382c] border border-[#1e382c]/15 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
              </svg>
              <span className="hidden sm:inline">{t.signInGoogle}</span>
              <span className="sm:hidden">{t.signInShort}</span>
            </button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-w-[36px] min-h-[36px] rounded-full text-[#1e382c] hover:bg-[#1e382c]/10 flex items-center justify-center cursor-pointer shrink-0"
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
            <div data-testid="global-loading-bar" className="h-full w-1/2 bg-[#24483a] progress-indeterminate" />
          ) : (
            <div
              ref={progressBarRef}
              data-testid="page-scroll-progress"
              className="h-full w-full bg-[#24483a] origin-left will-change-transform"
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
            className="md:hidden mt-2 max-w-6xl mx-auto rounded-2xl bg-[#f5f4ec]/95 backdrop-blur-md border border-[#1e382c]/15 px-4 py-3 flex flex-col gap-2 shadow-xl pointer-events-auto origin-top"
          >
            <a
              href="#directory-grid"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-[#24483a] font-bold text-sm"
            >
              {t.places}
            </a>
            <a
              href="#reviews-section"
              onClick={() => setMobileMenuOpen(false)}
              className="py-1.5 text-[#1e382c] font-semibold text-sm"
            >
              {t.reviews}
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAddPlace();
              }}
              className="text-left py-1.5 text-[#24483a] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MapPinPlus aria-hidden="true" className="w-4 h-4" />
              <span>{t.addSpot}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
