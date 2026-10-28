import { useState } from 'react';
import { ActiveModal } from '../types';

interface HeaderProps {
  isAuthenticated: boolean;
  isAnonymous?: boolean;
  userEmail?: string | null;
  onGoogleSignIn: () => void;
  onAnonymousSignIn: () => void;
  onLogout: () => void;
  onOpenModal: (modal: ActiveModal) => void;
  onOpenAddPlace: () => void;
}

export function Header({
  isAuthenticated,
  isAnonymous = false,
  userEmail,
  onGoogleSignIn,
  onAnonymousSignIn,
  onLogout,
  onOpenModal,
  onOpenAddPlace
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 w-full z-40 bg-[#fff8f5]/95 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#e9e1dd]">
      <div className="h-16 max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between gap-3">
        {/* Logo and Edition Badge */}
        <div className="flex items-center gap-3">
          <a
            href="#"
            className="flex items-center gap-2 group cursor-pointer"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <span className="font-bold text-xl md:text-2xl tracking-tight text-[#1e1b19]">
              Real<span className="text-[#00aa6c]">Local</span>
            </span>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#00aa6c] text-white text-xs font-bold tracking-wide">
              Hoan Kiem Edition
            </span>
          </a>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-5" aria-label="Main Navigation">
          <a
            href="#directory-grid"
            className="transition-colors text-[#00aa6c] font-bold text-sm"
          >
            Famous Places
          </a>
          <a
            href="#macro-tracker-section"
            className="text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm"
          >
            Macro Tracker
          </a>
          <a
            href="#reviews-section"
            className="text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm"
          >
            Community Reviews
          </a>
          <a
            href="#curators-section"
            className="text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm"
          >
            Curators
          </a>
          <button
            type="button"
            onClick={() => onOpenModal('trails')}
            className="text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm cursor-pointer"
          >
            Old Quarter Trails
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('guidelines')}
            className="text-[#3d4a41] hover:text-[#1e1b19] transition-colors font-semibold text-sm cursor-pointer"
          >
            Guidelines
          </button>
        </nav>

        {/* Auth & Quick Add Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAddPlace}
            className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white text-xs font-bold transition-colors shadow-xs cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_location_alt</span>
            <span>Add Spot</span>
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {isAnonymous ? (
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="min-h-[44px] flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white hover:bg-[#f4ece8] text-[#1e1b19] transition-colors border border-[#e9e1dd] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  <span className="hidden sm:inline">Upgrade to Google</span>
                  <span className="sm:hidden">Google</span>
                </button>
              ) : (
                <span className="hidden xl:inline text-xs font-semibold text-[#3d4a41] max-w-[150px] truncate">
                  {userEmail}
                </span>
              )}

              <button
                type="button"
                onClick={onLogout}
                className="min-h-[44px] flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white hover:bg-[#f4ece8] text-[#1e1b19] transition-colors shadow-[0_1px_4px_rgba(0,0,0,0.05)] border border-[#e9e1dd] text-xs font-bold cursor-pointer whitespace-nowrap"
                aria-label="Log out"
              >
                <span className="material-symbols-outlined text-[16px] text-[#006d43]">logout</span>
                <span>Log out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-[#f4ece8] text-[#1e1b19] transition-colors shadow-[0_1px_4px_rgba(0,0,0,0.05)] border border-[#e9e1dd] text-xs font-bold cursor-pointer"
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
                <span className="hidden sm:inline">Sign in with Google</span>
                <span className="sm:hidden">Google</span>
              </button>

              <button
                type="button"
                onClick={onAnonymousSignIn}
                className="hidden md:inline-flex min-h-[44px] items-center gap-1 px-3 py-2 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] text-xs font-bold transition-colors border border-[#e9e1dd] cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px] text-[#006d43]">person</span>
                <span>Guest Auth</span>
              </button>
            </div>
          )}

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl text-[#3d4a41] hover:bg-[#f4ece8] flex items-center justify-center"
            aria-label="Toggle navigation menu"
          >
            <span className="material-symbols-outlined text-[24px]">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#fff8f5] border-b border-[#e9e1dd] px-4 py-3 flex flex-col gap-2 shadow-lg">
          <a
            href="#directory-grid"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#00aa6c] font-bold text-sm"
          >
            1. Famous Places
          </a>
          <a
            href="#macro-tracker-section"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#1e1b19] font-semibold text-sm"
          >
            2. Macro &amp; Nutrition Tracker
          </a>
          <a
            href="#reviews-section"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#1e1b19] font-semibold text-sm"
          >
            3. Community Reviews
          </a>
          <a
            href="#curators-section"
            onClick={() => setMobileMenuOpen(false)}
            className="py-2 text-[#1e1b19] font-semibold text-sm"
          >
            4. Curators &amp; Contributors
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAddPlace();
            }}
            className="text-left py-2 text-[#006d43] font-bold text-sm"
          >
            + Add Hoàn Kiếm Food Spot
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenModal('trails');
            }}
            className="text-left py-2 text-[#3d4a41] font-semibold text-sm"
          >
            Old Quarter Trails
          </button>
        </div>
      )}
    </header>
  );
}
