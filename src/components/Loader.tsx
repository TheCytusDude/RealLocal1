import { useEffect, useState } from 'react';

interface LoaderProps {
  fontsReady: boolean;
  heroMediaReady: boolean;
  firestoreReady: boolean;
  onFinish: () => void;
}

export function Loader({
  fontsReady,
  heroMediaReady,
  firestoreReady,
  onFinish
}: LoaderProps) {
  const [progress, setProgress] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    // Increment based on gates
    let target = 20;
    if (fontsReady) target += 25;
    if (firestoreReady) target += 30;
    if (heroMediaReady) target += 25;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev < target) {
          const next = prev + 2;
          return next > target ? target : next;
        }
        return prev;
      });
    }, 30);

    return () => clearInterval(interval);
  }, [fontsReady, heroMediaReady, firestoreReady]);

  // When all 3 gates are true or hard timeout triggers, accelerate to 100
  useEffect(() => {
    const allReady = fontsReady && firestoreReady;

    if (allReady) {
      const finishTimer = setTimeout(() => {
        setProgress(100);
      }, 400);
      return () => clearTimeout(finishTimer);
    }
  }, [fontsReady, firestoreReady]);

  // Hard timeout 6s
  useEffect(() => {
    const hardTimeout = setTimeout(() => {
      setProgress(100);
    }, 6000);

    return () => clearTimeout(hardTimeout);
  }, []);

  // When progress reaches 100, fade out
  useEffect(() => {
    if (progress >= 100) {
      const fadeTimer = setTimeout(() => {
        setIsFadingOut(true);
      }, 300);

      const finishTimer = setTimeout(() => {
        onFinish();
      }, 700);

      return () => {
        clearTimeout(fadeTimer);
        clearTimeout(finishTimer);
      };
    }
  }, [progress, onFinish]);

  const formattedCounter = progress.toString().padStart(2, '0');

  return (
    <div
      role="progressbar"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#d9ded8] text-[#13201d] transition-opacity duration-500 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center gap-6 max-w-xs w-full px-6 text-center">
        {/* Circular seal with letter 'R' */}
        <div className="relative w-16 h-16 rounded-full border-2 border-[#13201d] flex items-center justify-center passage-seal-animated shadow-sm">
          <span
            className="text-2xl font-bold tracking-tight text-[#13201d]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            R
          </span>
          <div className="absolute -inset-1 rounded-full border border-[#8fa28c]/40 pointer-events-none" />
        </div>

        <div className="flex flex-col items-center gap-1">
          <span
            className="text-sm font-semibold tracking-widest uppercase text-[#13201d]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            RealLocal Hoàn Kiếm
          </span>
          <span
            className="text-xs text-[#13201d]/65 tracking-wider font-sans"
          >
            Verified Hanoi Culinary Heritage
          </span>
        </div>

        {/* Progress Bar & 00-100 counter */}
        <div className="w-full flex flex-col items-center gap-2 mt-2">
          <div className="w-full h-1 bg-[#13201d]/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#13201d] transition-all duration-150 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between w-full text-[11px] font-mono text-[#13201d]/75">
            <span>Entering Old Quarter</span>
            <span>{formattedCounter}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
