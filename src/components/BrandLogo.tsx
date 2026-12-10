import { useEffect, useRef, useState } from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md';
  scrolled?: boolean;
}

export const BRAND_LOGO_SRC =
  '/assets/aistudio/Gemini_Generated_Image_r99is0r99is0r99i_e0cdbdab.png';

export function BrandLogo({
  variant = 'light',
  size = 'md',
  scrolled = false
}: BrandLogoProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, []);

  const sizeClass =
    size === 'sm' ? 'h-9 sm:h-[44px]' : 'h-11 sm:h-[50px]';

  const surfaceClass =
    variant === 'dark'
      ? 'bg-[#f7f8f2] px-3.5 py-1 rounded-full ring-1 ring-[#9bf0bc]/35 group-hover:ring-[#9bf0bc]/85 shadow-[0_6px_18px_-6px_rgba(0,0,0,0.45)]'
      : 'px-1 rounded-full';

  return (
    <span
      data-testid="brand-logo"
      data-scrolled={scrolled ? 'true' : 'false'}
      className={`brand-logo-root relative overflow-hidden inline-flex items-center select-none ${surfaceClass}`}
    >
      <span
        className={`brand-logo-frame relative overflow-hidden aspect-[2.14/1] shrink-0 ${sizeClass} ${
          loaded ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
      >
        <img
          ref={imgRef}
          src={BRAND_LOGO_SRC}
          alt="RealLocal Hoàn Kiếm"
          onLoad={() => setLoaded(true)}
          decoding="async"
          className="brand-logo-lockup-img"
        />
      </span>
      <span aria-hidden="true" className="brand-logo-sheen" />
    </span>
  );
}
