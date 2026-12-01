import React, { useState, useRef, useEffect, useCallback } from 'react';

interface TransformDataHeroProps {
  onBackToApp?: () => void;
  isStandalonePage?: boolean;
}

export function TransformDataHero({ onBackToApp, isStandalonePage = false }: TransformDataHeroProps) {
  const [inputText, setInputText] = useState('');
  const [credits] = useState('60/450');
  const maxChars = 3000;

  // Video Background refs & fade animation system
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
      // Linear interpolation from start to target (resumes from current opacity, no snapping)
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

    // 250ms fade-out when 0.55 seconds remain before video end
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
    const video = videoRef.current;
    if (!video) return;

    // Start with opacity 0, fade in 250ms
    video.style.opacity = '0';
    currentOpacityRef.current = 0;
    fadingOutRef.current = false;

    video.play().then(() => {
      animateOpacity(1, 250);
    }).catch(() => {});

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [animateOpacity]);

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value.slice(0, maxChars);
    setInputText(text);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    setInputText('');
  };

  return (
    <div
      id="transform-data-hero"
      data-testid="transform-data-hero-section"
      className="relative w-full min-h-screen overflow-hidden bg-white text-black font-['Schibsted_Grotesk',sans-serif] selection:bg-[#00aa6c]/20"
    >
      {/* 
        Video Background Component:
        - URL: https://dnbpvnx065n7k.cloudfront.net/media/d6d6d956-5593-4912-9e2f-dd32409afdfd.mp4
        - Size: 115% width and height
        - Position: Centered horizontally, anchored to top with object-top focal point
        - Custom JS fade system with NO CSS transitions
      */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        <video
          ref={videoRef}
          src="https://dnbpvnx065n7k.cloudfront.net/media/d6d6d956-5593-4912-9e2f-dd32409afdfd.mp4"
          muted
          playsInline
          autoPlay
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
        {/* Subtle transparent ambient veil to keep contrast pristine */}
        <div className="absolute inset-0 bg-white/10 pointer-events-none" />
      </div>

      {/* Top Banner / Template Switcher Bar */}
      {onBackToApp && (
        <aside
          aria-label="Template switcher"
          className="relative z-30 w-full bg-[#0e1311] text-white px-4 py-2 text-xs flex items-center justify-between border-b border-white/10"
        >
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-[#aaefc7] text-[#0e1311] font-bold text-[10px] uppercase tracking-wider">
              Template: Transform Data
            </span>
            <span className="hidden sm:inline text-white/70">
              ID: transform-data-hero · Hero Section · Free
            </span>
          </div>
          <button
            type="button"
            onClick={onBackToApp}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[14px]">arrow_back</span>
            <span>Return to RealLocal Hoàn Kiếm</span>
          </button>
        </aside>
      )}

      {/* 
        Navigation Bar:
        - Logo: "Logoipsum" (Schibsted Grotesk SemiBold, 24px, -1.44px tracking)
        - Menu items (Schibsted Grotesk Medium, 16px, -0.2px tracking): Platform, Features, Projects, Community, Contact
        - Right buttons: "Sign Up" (transparent, 82px), "Log In" (black bg, white text, 101px)
        - Padding: 120px horizontal, 16px vertical
      */}
      <nav
        aria-label="Main Navigation"
        className="relative z-20 w-full flex items-center justify-between px-6 sm:px-12 lg:px-[120px] py-[16px]"
      >
        {/* Logo */}
        <div className="flex items-center gap-3">
          <span
            className="font-semibold text-[24px] text-black tracking-[-1.44px] select-none"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            Logoipsum
          </span>
        </div>

        {/* Menu Items */}
        <div className="hidden md:flex items-center gap-8">
          <a
            href="#platform"
            className="text-[16px] font-medium text-black hover:text-[#505050] tracking-[-0.2px] transition-colors"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            Platform
          </a>
          <button
            type="button"
            className="flex items-center gap-1.5 text-[16px] font-medium text-black hover:text-[#505050] tracking-[-0.2px] transition-colors cursor-pointer"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            <span>Features</span>
            {/* Chevron down arrow SVG */}
            <svg
              className="w-4 h-4 text-black"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <a
            href="#projects"
            className="text-[16px] font-medium text-black hover:text-[#505050] tracking-[-0.2px] transition-colors"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            Projects
          </a>
          <a
            href="#community"
            className="text-[16px] font-medium text-black hover:text-[#505050] tracking-[-0.2px] transition-colors"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            Community
          </a>
          <a
            href="#contact"
            className="text-[16px] font-medium text-black hover:text-[#505050] tracking-[-0.2px] transition-colors"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            Contact
          </a>
        </div>

        {/* Right Side Buttons */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="w-[82px] h-[40px] bg-transparent text-black font-medium text-[15px] hover:text-[#505050] transition-colors cursor-pointer text-center"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            Sign Up
          </button>
          <button
            type="button"
            className="w-[101px] h-[40px] bg-black hover:bg-[#222222] text-white font-medium text-[15px] rounded-lg transition-colors cursor-pointer flex items-center justify-center shadow-xs"
            style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
          >
            Log In
          </button>
        </div>
      </nav>

      {/* 
        Gap between navigation and hero: 60px
        Hero content moved up 50px with -mt-[50px]
        Net margin-top: 10px (60px - 50px)
      */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center px-4 sm:px-8 lg:px-[120px] mt-[10px] pb-24">
        {/* Hero Content Container (centered, max-width constraints) */}
        <div className="flex flex-col items-center text-center max-w-[900px] w-full">
          {/* 
            Badge Component:
            - Dark badge (#0e1311) with star icon + "New" text
            - Light background with text: "Discover what's possible"
            - Font: Inter Regular, 14px
            - Rounded corners with subtle shadow
          */}
          <div
            className="inline-flex items-center p-1 pl-1.5 pr-4 rounded-full bg-white/90 backdrop-blur-xs border border-[#f0f0f0] shadow-sm mb-[34px]"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0e1311] text-white text-[12px] font-semibold">
              {/* Star Icon SVG */}
              <svg className="w-3.5 h-3.5 text-yellow-400 fill-current" viewBox="0 0 20 20" aria-hidden="true">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span>New</span>
            </div>
            <span className="text-[14px] text-[#000000] font-normal ml-2.5">
              Discover what&apos;s possible
            </span>
          </div>

          {/* 
            Main Headline:
            - Text: "Transform Data Quickly"
            - Font: Fustat Bold, 80px, -4.8px tracking, line-height: none
            - Color: Black, center-aligned
            (responsive scale on mobile: 44px -> 64px -> 80px)
          */}
          <h1
            className="font-bold text-[44px] sm:text-[64px] lg:text-[80px] text-[#000000] tracking-[-2px] sm:tracking-[-3.5px] lg:tracking-[-4.8px] leading-none mb-[34px] text-center"
            style={{ fontFamily: "'Fustat', sans-serif" }}
          >
            Transform Data Quickly
          </h1>

          {/* 
            Subtitle:
            - Text: "Upload your information and get powerful insights right away. Work smarter and achieve goals effortlessly."
            - Font: Fustat Medium, 20px, -0.4px tracking
            - Color: #505050
            - Max-width: 736px, width: 542px
          */}
          <p
            className="text-[18px] sm:text-[20px] font-medium text-[#505050] tracking-[-0.4px] max-w-[736px] w-full sm:w-[542px] leading-relaxed mb-[44px]"
            style={{ fontFamily: "'Fustat', sans-serif" }}
          >
            Upload your information and get powerful insights right away. Work smarter and achieve goals effortlessly.
          </p>

          {/* 
            Search Input Box:
            - Backdrop blur with dark transparent background: rgba(0,0,0,0.24)
            - Dimensions: 728px max-width, 200px height (min-h-[200px]), rounded 18px
            - Gap between header and search box: 44px
          */}
          <div
            className="w-full max-w-[728px] min-h-[200px] rounded-[18px] p-4 flex flex-col justify-between shadow-2xl relative"
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.24)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)'
            }}
          >
            {/* Top row: Credit info */}
            <div
              className="flex items-center justify-between text-white text-[12px] font-medium px-1 mb-2.5"
              style={{ fontFamily: "'Schibsted Grotesk', sans-serif" }}
            >
              {/* Left: "60/450 credits" with green "Upgrade" button */}
              <div className="flex items-center gap-2">
                <span>{credits} credits</span>
                <button
                  type="button"
                  className="px-2.5 py-0.5 rounded text-[11px] font-bold text-black transition-opacity hover:opacity-90 cursor-pointer shadow-xs"
                  style={{ backgroundColor: 'rgba(90, 225, 76, 0.89)' }}
                >
                  Upgrade
                </button>
              </div>

              {/* Right: AI icon + "Powered by GPT-4o" */}
              <div className="flex items-center gap-1.5 text-white/90">
                {/* AI sparkle icon */}
                <svg className="w-3.5 h-3.5 fill-current text-emerald-300" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2L14.4 7.6L20 10L14.4 12.4L12 18L9.6 12.4L4 10L9.6 7.6L12 2Z" />
                </svg>
                <span>Powered by GPT-4o</span>
              </div>
            </div>

            {/* Main input area */}
            <form onSubmit={handleSubmit} className="w-full">
              <div className="w-full bg-white rounded-[12px] shadow-sm p-2.5 sm:p-3 flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={inputText}
                  onChange={handleTextChange}
                  placeholder="Type question..."
                  className="w-full bg-transparent text-[16px] text-black placeholder-[rgba(0,0,0,0.6)] focus:outline-none px-2"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                />
                {/* Black circular submit button with up arrow icon (36px size) */}
                <button
                  type="submit"
                  aria-label="Submit question"
                  className="w-[36px] h-[36px] rounded-full bg-black hover:bg-[#222] text-white flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 shadow-sm"
                >
                  {/* Up arrow icon */}
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                  </svg>
                </button>
              </div>
            </form>

            {/* Bottom row */}
            <div className="flex items-center justify-between mt-3 px-1">
              {/* Left: Three action buttons (gray backgrounds #f8f8f8, rounded 6px) */}
              <div className="flex items-center gap-2">
                {/* "Attach" with paperclip icon */}
                <button
                  type="button"
                  className="h-[28px] px-2.5 rounded-[6px] bg-[#f8f8f8] hover:bg-[#ebebeb] text-[#505050] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  <svg className="w-3.5 h-3.5 text-[#505050]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                  </svg>
                  <span>Attach</span>
                </button>

                {/* "Voice" with microphone icon */}
                <button
                  type="button"
                  className="h-[28px] px-2.5 rounded-[6px] bg-[#f8f8f8] hover:bg-[#ebebeb] text-[#505050] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  <svg className="w-3.5 h-3.5 text-[#505050]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                  </svg>
                  <span>Voice</span>
                </button>

                {/* "Prompts" with search icon */}
                <button
                  type="button"
                  className="h-[28px] px-2.5 rounded-[6px] bg-[#f8f8f8] hover:bg-[#ebebeb] text-[#505050] text-[12px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  <svg className="w-3.5 h-3.5 text-[#505050]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span>Prompts</span>
                </button>
              </div>

              {/* Right: Character counter "0/3,000" (12px, gray) */}
              <div className="text-[12px] text-white/80 tabular-nums">
                {inputText.length.toLocaleString()}/{maxChars.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
