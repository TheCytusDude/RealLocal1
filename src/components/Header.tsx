import { useEffect, useRef, useState } from 'react';
import { ActiveModal, Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { computeScrollProgress } from '../utils/motion';

interface HeaderProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  isAuthenticated: boolean;
  userEmail?: string | null;
  isBusy?: boolean;
  onGoogleSignIn: () => void;
  onLogout: () => void;
  onOpenModal: (modal: ActiveModal) => void;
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
  onOpenModal,
  onOpenAddPlace
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const t = getTranslations(lang).header;

  // Real-time 1:1 scroll progress hairline (direct DOM transform via rAF, no re-renders)
  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;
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
    <header className="fixed top-0 left-0 right-0 w-full z-40 bg-[#fff8f5]/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#e9e1dd]">
      <div className="h-16 max-w-7xl mx-auto px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 sm:gap-3">
        {/* Logo and Edition Badge */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href="#"
            className="flex items-center gap-2 group cursor-pointer btn-tactile"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <span className="font-bold text-xl md:text-2xl tracking-tight text-[#1e1b19]">
              Real<span className="text-[#00aa6c] transition-colors group-hover:text-[#006d43]">Local</span>
            </span>
            <span className="hidden md:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#00aa6c] text-white text-xs font-bold tracking-wide whitespace-nowrap">
              {t.edition}
            </span>
          </a>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6" aria-label="Main Navigation">
          <a
            href="#directory-grid"
            data-active="true"
            className="nav-link-underline transition-colors text-[#00aa6c] font-bold text-sm whitespace-nowrap"
          >
            {t.places}
          </a>
          <a
            href="#reviews-section"
            className="nav-link-underline text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm whitespace-nowrap"
          >
            {t.reviews}
          </a>
          <button
            type="button"
            onClick={() => onOpenModal('trails')}
            className="nav-link-underline text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm cursor-pointer whitespace-nowrap"
          >
            {t.trails}
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('guidelines')}
            className="nav-link-underline text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm cursor-pointer whitespace-nowrap"
          >
            {t.guidelines}
          </button>
        </nav>

        {/* Language Toggle + Auth & Quick Add Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* EN / VN 2-Mode Toggle with Smooth Sliding Active Pill */}
          <div
            role="group"
            aria-label="Language mode"
            className="relative inline-grid grid-cols-2 p-0.5 rounded-xl bg-[#f4ece8] border border-[#e9e1dd] shrink-0"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-lg bg-[#1e1b19] shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              style={{
                transform: lang === 'vn' ? 'translateX(100%)' : 'translateX(0%)'
              }}
            />
            <button
              type="button"
              data-testid="lang-toggle-en"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`relative z-10 min-h-[36px] min-w-[36px] px-2.5 py-1 rounded-lg text-xs font-extrabold transition-colors duration-150 cursor-pointer whitespace-nowrap active:scale-95 ${
                lang === 'en' ? 'text-white' : 'text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              data-testid="lang-toggle-vn"
              onClick={() => onChangeLang('vn')}
              aria-pressed={lang === 'vn'}
              className={`relative z-10 min-h-[36px] min-w-[36px] px-2.5 py-1 rounded-lg text-xs font-extrabold transition-colors duration-150 cursor-pointer whitespace-nowrap active:scale-95 ${
                lang === 'vn' ? 'text-white' : 'text-[#3d4a41] hover:text-[#1e1b19]'
              }`}
            >
              VN
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAddPlace}
            className="btn-tactile hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white text-xs font-bold shadow-xs cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">add_location_alt</span>
            <span>{t.addSpot}</span>
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {userEmail && (
                <span className="hidden xl:inline text-xs font-semibold text-[#3d4a41] max-w-[140px] truncate">
                  {userEmail}
                </span>
              )}

              <button
                type="button"
                onClick={onLogout}
                className="btn-tactile min-h-[44px] flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white hover:bg-[#f4ece8] text-[#1e1b19] shadow-[0_1px_4px_rgba(0,0,0,0.05)] border border-[#e9e1dd] text-xs font-bold cursor-pointer whitespace-nowrap"
                aria-label={t.logout}
              >
                <span className="material-symbols-outlined text-[16px] text-[#006d43]">logout</span>
                <span className="hidden sm:inline">{t.logout}</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onGoogleSignIn}
              data-testid="header-google-signin-btn"
              className="btn-tactile min-h-[44px] flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl bg-white hover:bg-[#f4ece8] text-[#1e1b19] shadow-[0_1px_4px_rgba(0,0,0,0.05)] border border-[#e9e1dd] text-xs font-bold cursor-pointer whitespace-nowrap"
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
              <span className="hidden sm:inline">{t.signInGoogle}</span>
              <span className="sm:hidden">{t.signInShort}</span>
            </button>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="btn-tactile lg:hidden min-w-[44px] min-h-[44px] rounded-xl text-[#3d4a41] hover:bg-[#f4ece8] flex items-center justify-center cursor-pointer"
            aria-label={t.menuLabel}
            aria-expanded={mobileMenuOpen}
          >
            <span className="material-symbols-outlined text-[24px] transition-transform duration-200">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Real-time Scroll Progress & Loading Hairline */}
      <div
        aria-hidden="true"
        className="w-full h-[2.5px] bg-[#e9e1dd]/60 overflow-hidden relative"
      >
        {isBusy ? (
          <div
            data-testid="global-loading-bar"
            className="h-full w-1/2 bg-[#00aa6c] progress-indeterminate"
          />
        ) : (
          <div
            ref={progressBarRef}
            data-testid="page-scroll-progress"
            className="h-full w-full bg-gradient-to-r from-[#00aa6c] to-[#006d43] origin-left will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="drawer-enter lg:hidden bg-[#fff8f5] border-b border-[#e9e1dd] px-4 py-3 flex flex-col gap-2 shadow-lg">
          <a
            href="#directory-grid"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#00aa6c] font-bold text-sm"
          >
            {t.places}
          </a>
          <a
            href="#reviews-section"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#1e1b19] font-semibold text-sm"
          >
            {t.reviews}
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAddPlace();
            }}
            className="text-left py-2 text-[#006d43] font-bold text-sm"
          >
            + {t.addSpot}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenModal('trails');
            }}
            className="text-left py-2 text-[#3d4a41] font-semibold text-sm"
          >
            {t.trails}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenModal('guidelines');
            }}
            className="text-left py-2 text-[#3d4a41] font-semibold text-sm"
          >
            {t.guidelines}
          </button>
        </div>
      )}
    </header>
  );
}

