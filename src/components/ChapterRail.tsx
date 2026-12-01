import React from 'react';

interface ChapterRailProps {
  activeChapter: number;
  onSelectChapter: (index: number) => void;
  scrollCueVisible: boolean;
}

const CHAPTERS = [
  { index: 1, id: 'arrival', label: 'Arrival' },
  { index: 2, id: 'dishes', label: 'Dishes' },
  { index: 3, id: 'map', label: 'Map' },
  { index: 4, id: 'reviews', label: 'Reviews' },
  { index: 5, id: 'how-it-works', label: 'How it works' }
];

export function ChapterRail({
  activeChapter,
  onSelectChapter,
  scrollCueVisible
}: ChapterRailProps) {
  return (
    <>
      {/* Chapter Rail - fixed on right */}
      <nav
        aria-label="Chapter navigation"
        className="fixed right-4 sm:right-8 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col items-center gap-4 p-2 rounded-full bg-[#13201d]/30 backdrop-blur-md border border-[#8fa28c]/20"
      >
        {CHAPTERS.map((ch) => {
          const isActive = activeChapter === ch.index;
          return (
            <button
              key={ch.id}
              type="button"
              aria-label={`Jump to chapter ${ch.index}: ${ch.label}`}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => onSelectChapter(ch.index)}
              className="group relative flex items-center justify-center w-6 h-6 rounded-full cursor-pointer transition-transform"
            >
              {/* Dot */}
              <span
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-3 h-3 bg-[#f5f0e4] ring-2 ring-[#8fa28c]'
                    : 'bg-[#f5f0e4]/40 group-hover:bg-[#f5f0e4]/80'
                }`}
                style={{ transitionTimingFunction: 'var(--ease)' }}
              />

              {/* Tooltip on hover */}
              <span className="absolute right-8 px-2.5 py-1 rounded bg-[#13201d]/90 text-[#f5f0e4] text-[11px] font-sans font-medium opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-200 whitespace-nowrap shadow-sm border border-[#8fa28c]/20">
                {ch.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Scroll cue (fades out after first scroll) */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 transition-opacity duration-500 pointer-events-none ${
          scrollCueVisible ? 'opacity-85' : 'opacity-0'
        }`}
      >
        <span
          className="text-[10px] tracking-[0.2em] uppercase text-[#f5f0e4]/80 font-medium font-sans"
        >
          Scroll to Explore
        </span>
        <div className="w-5 h-8 rounded-full border border-[#f5f0e4]/40 flex items-start justify-center p-1">
          <div className="w-1 h-2 rounded-full bg-[#f5f0e4] animate-bounce" />
        </div>
      </div>
    </>
  );
}
