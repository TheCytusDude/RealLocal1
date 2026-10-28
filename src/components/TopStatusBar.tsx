interface TopStatusBarProps {
  isAuthenticated: boolean;
  isAnonymous?: boolean;
  userEmail?: string | null;
  isSeeding?: boolean;
  onGoogleSignIn: () => void;
  onAnonymousSignIn: () => void;
  onLogout: () => void;
  onSeedPlaces: () => void;
}

export function TopStatusBar({
  isAuthenticated,
  isAnonymous = false,
  userEmail,
  isSeeding = false,
  onGoogleSignIn,
  onAnonymousSignIn,
  onLogout,
  onSeedPlaces
}: TopStatusBarProps) {
  return (
    <section className="w-full bg-white border-b border-[#eee7e3] shadow-xs">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs md:text-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#00aa6c]/15 text-[#006d43] font-semibold text-xs">
            <span className="w-2 h-2 rounded-full bg-[#00aa6c] animate-pulse"></span>
            Live Firestore Community Ledger
          </span>
          <span className="text-[#3d4a41] hidden sm:inline">
            • Public Read &amp; Verified Ownership
          </span>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Auth state badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd]">
            <span className="material-symbols-outlined text-[18px] text-[#006d43]">
              {isAuthenticated && !isAnonymous ? 'verified_user' : 'account_circle'}
            </span>
            <span className="font-semibold text-[#1e1b19] text-xs">
              {isAuthenticated
                ? isAnonymous
                  ? 'Anonymous Diner (Active)'
                  : `Google: ${userEmail || 'Verified Diner'}`
                : 'Public Visitor'}
            </span>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={onLogout}
                className="ml-1 font-bold text-xs text-[#006d43] underline hover:text-[#00aa6c] transition-colors cursor-pointer"
              >
                Sign out
              </button>
            ) : (
              <div className="flex items-center gap-2 ml-1">
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="font-bold text-xs text-[#006d43] underline hover:text-[#00aa6c] transition-colors cursor-pointer"
                >
                  Google Sign-In
                </button>
                <span className="text-[#bccabe]">|</span>
                <button
                  type="button"
                  onClick={onAnonymousSignIn}
                  className="font-bold text-xs text-[#3d4a41] underline hover:text-[#1e1b19] transition-colors cursor-pointer"
                >
                  Anonymous
                </button>
              </div>
            )}
          </div>

          {/* Dev/Admin Seed Initial Places Utility */}
          <button
            type="button"
            onClick={onSeedPlaces}
            disabled={isSeeding}
            data-testid="seed-initial-places-btn"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f4ece8] hover:bg-[#eee7e3] disabled:opacity-60 text-[#1e1b19] font-bold text-xs transition-all shadow-xs border border-[#e9e1dd] cursor-pointer"
            title="Seed initial Hoàn Kiếm places, reviews, and curators into Firestore"
          >
            <span className="material-symbols-outlined text-[16px] text-[#855300]">database</span>
            <span>{isSeeding ? 'Seeding DB...' : 'Seed Initial Places'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
