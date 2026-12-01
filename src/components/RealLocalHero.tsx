import React, { useState, useRef, useEffect, useCallback } from 'react';
import { User } from 'firebase/auth';

interface RealLocalHeroProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (val: string) => void;
  totalPlacesCount: number | null;
  totalReviewsCount: number | null;
  filteredPlacesCount: number;
  onAddReviewClick: () => void;
  onSelectCategoryFilter: (categoryKey: 'cuisine' | 'meal' | 'minRating') => void;
  currentUser: User | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
}

const VIDEO_URL = 'https://dnbpvnx065n7k.cloudfront.net/media/d6d6d956-5593-4912-9e2f-dd32409afdfd.mp4';

export function RealLocalHero({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  totalPlacesCount,
  totalReviewsCount,
  filteredPlacesCount,
  onAddReviewClick,
  onSelectCategoryFilter,
  currentUser,
  onGoogleSignIn,
  onSignOut
}: RealLocalHeroProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [videoError, setVideoError] = useState(false);

  // Video Background refs & custom rAF fade system (NO CSS transitions)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const fadingOutRef = useRef<boolean>(false);
  const currentOpacityRef = useRef<number>(0);

  const animateOpacity = useCallback((targetOpacity: number, durationMs: number = 250, onDone?: () => void) => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    const videoEl = videoRef.current;
    if (!videoEl) return;

    const startOpacity = currentOpacityRef.current;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / durationMs));
      // Resumes from current opacity (no snapping)
      const newOpacity = startOpacity + (targetOpacity - startOpacity) * progress;
      currentOpacityRef.current = newOpacity;
      if (videoEl) {
        videoEl.style.opacity = String(newOpacity);
      }

      if (progress < 1) {
        rafIdRef.current = requestAnimationFrame(step);
      } else {
        rafIdRef.current = null;
        if (onDone) onDone();
      }
    };

    rafIdRef.current = requestAnimationFrame(step);
  }, []);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.duration) return;

    // 250ms fade-out when 0.55s remain before video end
    const remainingTime = video.duration - video.currentTime;
    if (!fadingOutRef.current && remainingTime <= 0.55 && remainingTime > 0) {
      fadingOutRef.current = true;
      animateOpacity(0, 250);
    }
  }, [animateOpacity]);

  const handleVideoEnded = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    // On ended: opacity set to 0, 100ms delay, reset to currentTime = 0, play, fade back in
    video.style.opacity = '0';
    currentOpacityRef.current = 0;

    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current
          .play()
          .then(() => {
            fadingOutRef.current = false;
            animateOpacity(1, 250);
          })
          .catch(() => {
            fadingOutRef.current = false;
          });
      }
    }, 100);
  }, [animateOpacity]);

  const handleVideoCanPlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!fadingOutRef.current && currentOpacityRef.current === 0) {
      video.play().catch(() => {});
      animateOpacity(1, 250);
    }
  }, [animateOpacity]);

  useEffect(() => {
    // Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setVideoError(true);
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    video.style.opacity = '0';
    currentOpacityRef.current = 0;
    fadingOutRef.current = false;

    video
      .play()
      .then(() => {
        animateOpacity(1, 250);
      })
      .catch(() => {
        // Fallback to static #f8f8f8 if video fails or blocked
        setVideoError(true);
      });

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [animateOpacity]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
    // Smooth scroll to dishes section
    const dishesEl = document.getElementById('dishes');
    if (dishesEl) {
      dishesEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const placesCountText = totalPlacesCount === null ? '…' : `${totalPlacesCount} places`;
  const reviewsCountText = totalReviewsCount === null ? '…' : `${totalReviewsCount} reviews`;

  return (
    <section id="hero" className="relative w-full overflow-hidden bg-[#f8f8f8] text-black">
      {/* 
        Video Background Component:
        - URL: VIDEO_URL
        - Size: 115% width and height
        - Position: Centered horizontally, anchored to top with object-top focal point
        - Custom JS fade system with NO CSS transitions
        - Static #f8f8f8 fallback when video fails or prefers-reduced-motion
      */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {!videoError ? (
          <video
            ref={videoRef}
            src={VIDEO_URL}
            muted
            playsInline
            autoPlay
            onError={() => setVideoError(true)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnded}
            onCanPlay={handleVideoCanPlay}
            className="absolute left-1/2 -translate-x-1/2 top-0 object-cover object-top"
            style={{
              width: '115%',
              height: '115%',
              opacity: 0,
              transition: 'none' // CRITICAL: NO CSS transitions per specification
            }}
          />
        ) : (
          <div className="absolute inset-0 bg-[#f8f8f8]" />
        )}
        {/* Soft overlay gradient to ensure high readability and TripAdvisor contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-white/20 via-white/5 to-white/70 pointer-events-none" />
      </div>

      {/* 
        1. Fixed Nav over the hero:
        - Logo: "RealLocal" (Schibsted Grotesk SemiBold, 24px, -1.44px tracking)
        - Menu items (Schibsted Grotesk Medium, 16px, -0.2px tracking): Dishes (#dishes), Map (#map), Reviews (#reviews), How it works (#how-it-works)
        - Right side buttons: "Add a review" (transparent), "Sign in with Google" (black bg, white text); when signed in, show avatar and sign out
        - Padding: 120px horizontal, 16px vertical on desktop; hamburger menu below 1024px
      */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-black/5 transition-all">
        <nav
          aria-label="Main Navigation"
          className="w-full flex items-center justify-between px-4 sm:px-8 lg:px-[120px] py-[16px]"
        >
          {/* Logo */}
          <a href="#" className="flex items-center gap-2 group">
            <span className="w-8 h-8 rounded-full bg-[#00aa6c] text-white flex items-center justify-center font-bold text-sm shadow-sm group-hover:scale-105 transition-transform">
              RL
            </span>
            <span
              className="font-semibold text-[24px] text-black tracking-[-1.44px] select-none"
              style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
            >
              RealLocal
            </span>
          </a>

          {/* Desktop Menu Items */}
          <div className="hidden lg:flex items-center gap-8">
            <a
              href="#dishes"
              className="text-[16px] font-medium text-black hover:text-[#00aa6c] tracking-[-0.2px] transition-colors"
              style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
            >
              Dishes
            </a>
            <a
              href="#map"
              className="text-[16px] font-medium text-black hover:text-[#00aa6c] tracking-[-0.2px] transition-colors"
              style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
            >
              Map
            </a>
            <a
              href="#reviews"
              className="text-[16px] font-medium text-black hover:text-[#00aa6c] tracking-[-0.2px] transition-colors"
              style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
            >
              Reviews
            </a>
            <a
              href="#how-it-works"
              className="text-[16px] font-medium text-black hover:text-[#00aa6c] tracking-[-0.2px] transition-colors"
              style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
            >
              How it works
            </a>
          </div>

          {/* Desktop Right Side Buttons */}
          <div className="hidden lg:flex items-center gap-4">
            <button
              type="button"
              onClick={onAddReviewClick}
              className="text-[14px] font-medium text-black hover:text-[#00aa6c] tracking-[-0.2px] px-3 py-2 bg-transparent transition-colors cursor-pointer rounded-lg hover:bg-black/5"
              style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
            >
              Add a review
            </button>

            {currentUser ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/5 border border-black/10">
                  {currentUser.photoURL ? (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || 'User'}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#00aa6c] text-white text-xs font-bold flex items-center justify-center">
                      {(currentUser.displayName || currentUser.email || 'U')[0].toUpperCase()}
                    </div>
                  )}
                  <span className="text-xs font-medium text-gray-800 max-w-[100px] truncate">
                    {currentUser.displayName || (currentUser.isAnonymous ? 'Guest' : 'Member')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-xs font-medium text-red-600 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="text-[14px] font-medium text-white bg-black hover:bg-black/85 tracking-[-0.2px] px-4 py-2 rounded-lg transition-colors cursor-pointer shadow-sm flex items-center gap-2"
                style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
                  />
                </svg>
                <span>Sign in with Google</span>
              </button>
            )}
          </div>

          {/* Mobile Hamburger Button (<1024px) */}
          <div className="lg:hidden flex items-center gap-2">
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-black hover:bg-black/5 rounded-lg cursor-pointer"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </nav>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden px-6 py-4 bg-white/95 backdrop-blur-md border-b border-black/10 flex flex-col gap-3">
            <a
              href="#dishes"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium py-2 text-gray-800 hover:text-[#00aa6c]"
            >
              Dishes
            </a>
            <a
              href="#map"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium py-2 text-gray-800 hover:text-[#00aa6c]"
            >
              Map
            </a>
            <a
              href="#reviews"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium py-2 text-gray-800 hover:text-[#00aa6c]"
            >
              Reviews
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="text-base font-medium py-2 text-gray-800 hover:text-[#00aa6c]"
            >
              How it works
            </a>
            <div className="pt-2 border-t border-black/10 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onAddReviewClick();
                }}
                className="w-full text-left py-2 font-medium text-gray-800 hover:text-[#00aa6c]"
              >
                Add a review
              </button>
              {currentUser ? (
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm font-medium text-gray-700">
                    {currentUser.displayName || 'Signed In'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onSignOut();
                    }}
                    className="text-sm font-semibold text-red-600"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGoogleSignIn();
                  }}
                  className="w-full py-2.5 bg-black text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                >
                  <span>Sign in with Google</span>
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 
        2. Hero Content:
        - Moved up 50px with -mt-[50px]
        - 60px below nav (pt-[110px] accounts for nav height + 60px gap)
        - 34px gaps between elements
        - Badge Component:
            Dark badge #0e1311 with star icon + "New" text
            Light background with text: "Locals and visitors, one honest guide"
            Font: Inter Regular, 14px, rounded corners with subtle shadow
        - Main Headline:
            Text: "Eat Like a Local"
            Font: Fustat Bold, 80px, -4.8px tracking, line-height: none
            Color: Black, center-aligned
        - Subtitle:
            Text: "Real reviews from Hanoi residents and visiting diners on the famous dishes around Hoan Kiem."
            Font: Fustat Medium, 20px, -0.4px tracking
            Color: #505050
            Max-width: 736px
        - Search Input Box:
            Backdrop blur with dark transparent background (rgba(0,0,0,0.24))
            Dimensions: 728px max-width, rounded 18px
            Top row: live Firestore counts "[N] reviews · [N] places", green button "Add a review", right "Live community data"
            Input: white rounded 12px, placeholder "Search a dish or street…", 36px round submit with up-arrow
            Bottom row: gray #f8f8f8 buttons "Cuisine", "Meal", "Rating"; right "[N] places" filtered count
      */}
      <div className="relative z-10 w-full pt-[110px] pb-[80px] px-4 sm:px-6 flex flex-col items-center justify-center -mt-[50px]">
        {/* 34px spacing container */}
        <div className="w-full max-w-4xl flex flex-col items-center gap-[34px] text-center">
          
          {/* Badge Component */}
          <div
            className="inline-flex items-center gap-2 p-1.5 pr-4 rounded-full bg-white/90 backdrop-blur-md border border-black/10 shadow-[0_2px_8px_rgba(0,0,0,0.06)] hover:shadow-md transition-all cursor-default select-none"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0e1311] text-white text-[12px] font-semibold tracking-wide">
              <svg className="w-3 h-3 text-[#fbbb00]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
              </svg>
              <span>New</span>
            </span>
            <span className="text-[14px] font-normal text-black/80">
              Locals and visitors, one honest guide
            </span>
          </div>

          {/* Main Headline */}
          <h1
            className="text-[44px] sm:text-[64px] md:text-[80px] font-bold text-black text-center tracking-[-2.4px] sm:tracking-[-3.6px] md:tracking-[-4.8px] leading-none max-w-4xl"
            style={{ fontFamily: "'Fustat', sans-serif" }}
          >
            Eat Like a Local
          </h1>

          {/* Subtitle */}
          <p
            className="text-[16px] sm:text-[18px] md:text-[20px] font-medium text-[#505050] text-center tracking-[-0.4px] max-w-[736px] px-4"
            style={{ fontFamily: "'Fustat', sans-serif" }}
          >
            Real reviews from Hanoi residents and visiting diners on the famous dishes around Hoan Kiem.
          </p>

          {/* Search Card Container */}
          <div
            className="w-full max-w-[728px] rounded-[18px] p-4 sm:p-6 backdrop-blur-xl border border-white/20 shadow-2xl flex flex-col gap-4 text-left transition-all"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.24)' }}
          >
            {/* Top row: live counts, green button, "Live community data" */}
            <div className="flex items-center justify-between flex-wrap gap-2 text-white">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold tracking-tight">
                <span className="inline-block w-2 h-2 rounded-full bg-[#5ae14c] animate-pulse" />
                <span>
                  {reviewsCountText} · {placesCountText}
                </span>
                <button
                  type="button"
                  onClick={onAddReviewClick}
                  className="ml-1 px-2.5 py-0.5 rounded-full text-xs font-semibold text-black transition-opacity hover:opacity-90 cursor-pointer shadow-sm"
                  style={{ backgroundColor: 'rgba(90, 225, 76, 0.89)' }}
                >
                  Add a review
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-white/80 font-medium">
                <svg className="w-3.5 h-3.5 text-[#5ae14c]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                <span>Live community data</span>
              </div>
            </div>

            {/* Input row: white rounded 12px, placeholder, 36px round submit with up-arrow */}
            <form onSubmit={handleFormSubmit} className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search a dish or street…"
                className="w-full bg-white text-black placeholder-gray-400 text-sm sm:text-base font-normal rounded-[12px] pl-4 pr-12 py-3.5 shadow-md border-none focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                style={{ fontFamily: "'Inter', sans-serif" }}
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-[36px] h-[36px] rounded-full bg-black text-white hover:bg-[#00aa6c] transition-colors flex items-center justify-center shadow cursor-pointer"
              >
                {/* Up-arrow icon */}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                </svg>
              </button>
            </form>

            {/* Bottom row: gray buttons "Cuisine", "Meal", "Rating" + right "[N] places" */}
            <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectCategoryFilter('cuisine')}
                  className="px-3 py-1.5 rounded-lg bg-[#f8f8f8] hover:bg-white text-black font-medium transition-colors shadow-sm cursor-pointer"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Cuisine
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategoryFilter('meal')}
                  className="px-3 py-1.5 rounded-lg bg-[#f8f8f8] hover:bg-white text-black font-medium transition-colors shadow-sm cursor-pointer"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Meal
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategoryFilter('minRating')}
                  className="px-3 py-1.5 rounded-lg bg-[#f8f8f8] hover:bg-white text-black font-medium transition-colors shadow-sm cursor-pointer"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Rating
                </button>
              </div>

              <div className="text-white/90 font-medium text-xs sm:text-sm">
                <span>{filteredPlacesCount} places</span>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
}
