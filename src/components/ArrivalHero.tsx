import React, { useRef, useEffect, useCallback, useState } from 'react';

interface ArrivalHeroProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onSearchSubmit: (val: string) => void;
  totalPlacesCount: number | null;
  totalReviewsCount: number | null;
  filteredPlacesCount: number;
  onAddReviewClick: () => void;
  onSelectCategoryFilter: (categoryKey: 'cuisine' | 'meal' | 'minRating') => void;
  onHeroMediaReady: () => void;
}

const VIDEO_URL = 'https://dnbpvnx065n7k.cloudfront.net/media/d6d6d956-5593-4912-9e2f-dd32409afdfd.mp4';

export function ArrivalHero({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  totalPlacesCount,
  totalReviewsCount,
  filteredPlacesCount,
  onAddReviewClick,
  onSelectCategoryFilter,
  onHeroMediaReady
}: ArrivalHeroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const fadingOutRef = useRef<boolean>(false);
  const currentOpacityRef = useRef<number>(0);
  const [videoError, setVideoError] = useState(false);
  const reserveBtnRef = useRef<HTMLButtonElement | null>(null);

  // Custom plain JS fade animation without CSS transitions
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

    // On ended: opacity set to 0, wait 100ms, currentTime = 0, play, fade back in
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

    onHeroMediaReady();

    if (!fadingOutRef.current && currentOpacityRef.current === 0) {
      video.play().catch(() => {});
      animateOpacity(1, 250);
    }
  }, [animateOpacity, onHeroMediaReady]);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setVideoError(true);
      onHeroMediaReady();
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
        onHeroMediaReady();
        animateOpacity(1, 250);
      })
      .catch(() => {
        setVideoError(true);
        onHeroMediaReady();
      });

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [animateOpacity, onHeroMediaReady]);

  // Subtle translate shift toward pointer on primary button
  const handleButtonMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = reserveBtnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    btn.style.transform = `translate3d(${x * 0.15}px, ${y * 0.15}px, 0)`;
  };

  const handleButtonMouseLeave = () => {
    const btn = reserveBtnRef.current;
    if (!btn) return;
    btn.style.transform = 'translate3d(0, 0, 0)';
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(searchQuery);
    const dishesEl = document.getElementById('dishes');
    if (dishesEl) {
      dishesEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const placesCountText = totalPlacesCount === null ? '…' : `${totalPlacesCount} places`;
  const reviewsCountText = totalReviewsCount === null ? '…' : `${totalReviewsCount} reviews`;

  return (
    <section
      id="arrival"
      className="relative w-full min-h-screen flex flex-col items-center justify-center pt-28 pb-20 px-6 sm:px-10 overflow-hidden isolation-isolate"
    >
      {/* 
        Video Background Component:
        - VIDEO_URL: looping video, 115% size, object-top
        - Plain JS rAF fade system without CSS transitions
        - Static pine fallback on error or prefers-reduced-motion
      */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {!videoError ? (
          <video
            ref={videoRef}
            src={VIDEO_URL}
            muted
            playsInline
            autoPlay
            onError={() => {
              setVideoError(true);
              onHeroMediaReady();
            }}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleVideoEnded}
            onCanPlay={handleVideoCanPlay}
            className="absolute left-1/2 -translate-x-1/2 top-0 object-cover object-top"
            style={{
              width: '115%',
              height: '115%',
              opacity: 0,
              transition: 'none'
            }}
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(180deg, #13201d 0%, #1a2c28 50%, #13201d 100%)'
            }}
          />
        )}

        {/* Ambient Gradient Overlay ensuring >= 4.5:1 text contrast */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(19, 32, 29, 0.4) 0%, rgba(19, 32, 29, 0.75) 70%, rgba(19, 32, 29, 0.95) 100%)'
          }}
        />
      </div>

      {/* Main Copy Frame Container */}
      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center gap-7 text-center text-[#f5f0e4]">
        
        {/* Subtle pill badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#13201d]/75 backdrop-blur-md border border-[#8fa28c]/30 text-xs font-serif tracking-wider text-[#f5f0e4]">
          <span className="w-2 h-2 rounded-full bg-[#8fa28c] animate-pulse" />
          <span>Hanoi Old Quarter Heritage Ledger</span>
        </div>

        {/* 
          Headline: "Eat like a Local"
          - "Eat like a" in Noto Serif
          - "Local" as SVG calligraphy (WindSong font) with stroke draw-on
        */}
        <div className="flex flex-col items-center">
          <h1
            className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#f5f0e4] flex flex-wrap items-center justify-center gap-x-4 gap-y-1"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            <span>Eat like a</span>
            
            {/* SVG Calligraphy Draw-on for "Local" (WindSong, ASCII only) */}
            <span className="relative inline-block h-[60px] sm:h-[84px] md:h-[100px] w-[130px] sm:w-[175px] md:w-[210px] -my-2 sm:-my-4">
              <svg
                viewBox="0 0 220 100"
                className="w-full h-full overflow-visible"
                aria-label="Local"
              >
                <text
                  x="10"
                  y="72"
                  fill="#8fa28c"
                  stroke="#f5f0e4"
                  strokeWidth="1.2"
                  className="calligraphy-stroke"
                  style={{
                    fontFamily: "var(--font-cursive)",
                    fontSize: '92px',
                    fontWeight: 500,
                    ['--glyph' as any]: 0
                  }}
                >
                  Local
                </text>
              </svg>
            </span>
          </h1>
        </div>

        {/* Subtitle */}
        <p
          className="text-base sm:text-lg md:text-xl text-[#f5f0e4]/85 max-w-2xl px-4 leading-relaxed font-normal"
          style={{ fontFamily: "var(--font-body)" }}
        >
          Real reviews from Hanoi residents and visiting diners on the famous dishes around Hoan Kiem.
        </p>

        {/* Primary Reserve Button "Add a review" */}
        <button
          ref={reserveBtnRef}
          type="button"
          onClick={onAddReviewClick}
          onMouseMove={handleButtonMouseMove}
          onMouseLeave={handleButtonMouseLeave}
          className="reserve-button px-7 py-3 text-sm font-semibold tracking-wide flex items-center gap-3 shadow-md"
          style={{ fontFamily: "var(--font-ui)" }}
        >
          <span>Add a review</span>
          <span className="button-orb inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#8fa28c] text-[#13201d]">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
          </span>
        </button>

        {/* 
          Search Card (rounded 18px, backdrop blur, rgba(0,0,0,0.24)):
          - Top row: [N] reviews · [N] places from live Firestore & "Live community data"
          - Input: "Search a dish or street…" with black circular submit (up-arrow)
          - Bottom row: buttons "Cuisine", "Meal", "Rating" & [N] places filtered count
        */}
        <div
          className="w-full max-w-[728px] rounded-[18px] p-5 sm:p-6 backdrop-blur-xl border border-white/15 shadow-2xl flex flex-col gap-4 text-left transition-all mt-3"
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.24)' }}
        >
          {/* Top row */}
          <div className="flex items-center justify-between flex-wrap gap-2 text-[#f5f0e4]">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              <span className="inline-block w-2 h-2 rounded-full bg-[#8fa28c] animate-pulse" />
              <span>
                {reviewsCountText} · {placesCountText}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-[#f5f0e4]/80 font-medium font-sans">
              <svg className="w-3.5 h-3.5 text-[#8fa28c]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
              <span>Live community data</span>
            </div>
          </div>

          {/* Search Form */}
          <form onSubmit={handleFormSubmit} className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search a dish or street…"
              className="w-full bg-[#f5f0e4] text-[#13201d] placeholder-gray-500 text-sm sm:text-base font-normal rounded-[12px] pl-4 pr-12 py-3.5 border-none focus:outline-none focus:ring-2 focus:ring-[#8fa28c]"
              style={{ fontFamily: "var(--font-ui)" }}
            />
            <button
              type="submit"
              aria-label="Submit search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-[36px] h-[36px] rounded-full bg-[#13201d] text-[#f5f0e4] hover:bg-[#8fa28c] hover:text-[#13201d] transition-colors flex items-center justify-center cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
              </svg>
            </button>
          </form>

          {/* Bottom row */}
          <div className="flex items-center justify-between flex-wrap gap-2 pt-1 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectCategoryFilter('cuisine')}
                className="px-3 py-1.5 rounded-lg bg-[#f5f0e4]/90 hover:bg-[#f5f0e4] text-[#13201d] font-semibold transition-colors cursor-pointer"
                style={{ fontFamily: "var(--font-ui)" }}
              >
                Cuisine
              </button>
              <button
                type="button"
                onClick={() => onSelectCategoryFilter('meal')}
                className="px-3 py-1.5 rounded-lg bg-[#f5f0e4]/90 hover:bg-[#f5f0e4] text-[#13201d] font-semibold transition-colors cursor-pointer"
                style={{ fontFamily: "var(--font-ui)" }}
              >
                Meal
              </button>
              <button
                type="button"
                onClick={() => onSelectCategoryFilter('minRating')}
                className="px-3 py-1.5 rounded-lg bg-[#f5f0e4]/90 hover:bg-[#f5f0e4] text-[#13201d] font-semibold transition-colors cursor-pointer"
                style={{ fontFamily: "var(--font-ui)" }}
              >
                Rating
              </button>
            </div>

            <div className="text-[#f5f0e4]/90 font-medium text-xs sm:text-sm font-sans">
              <span>{filteredPlacesCount} places</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
