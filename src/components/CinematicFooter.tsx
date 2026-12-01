import React from 'react';

export function CinematicFooter() {
  return (
    <footer className="relative z-10 w-full py-16 px-4 sm:px-8 border-t border-[#8fa28c]/30 bg-[#13201d] text-[#f5f0e4]">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-8 text-center md:text-left">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-center md:justify-start gap-2.5">
            <span className="w-8 h-8 rounded-full border border-[#8fa28c] flex items-center justify-center font-serif text-sm font-bold text-[#8fa28c]">
              R
            </span>
            <span
              className="text-xl font-bold tracking-tight text-[#f5f0e4]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              RealLocal Hoàn Kiếm
            </span>
          </div>
          <p
            className="text-xs text-[#f5f0e4]/70 max-w-md font-sans leading-relaxed"
          >
            A community-verified culinary directory for the Hoàn Kiếm district, Hanoi. Free student project by a team of 4 dedicated food enthusiasts.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-[#f5f0e4]/80 font-sans">
          <a href="#arrival" className="hover:text-[#8fa28c] transition-colors">
            Arrival
          </a>
          <a href="#dishes" className="hover:text-[#8fa28c] transition-colors">
            Dishes
          </a>
          <a href="#map" className="hover:text-[#8fa28c] transition-colors">
            Map
          </a>
          <a href="#reviews" className="hover:text-[#8fa28c] transition-colors">
            Reviews
          </a>
          <a href="#how-it-works" className="hover:text-[#8fa28c] transition-colors">
            How It Works
          </a>
        </div>

        <div className="text-[11px] text-[#f5f0e4]/50 font-sans">
          <span>&copy; {new Date().getFullYear()} RealLocal Hanoi. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
