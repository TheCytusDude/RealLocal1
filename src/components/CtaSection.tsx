import { ArrowRight, MapPinPlus } from 'lucide-react';
import ctaEveningBg from '../assets/images/cta_hanoi_evening_1796900376582.jpg';
import { Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { useScrollReveal } from '../utils/motion';

interface CtaSectionProps {
  lang: Language;
  onOpenWriteReview: () => void;
  onOpenAddPlace: () => void;
}

export function CtaSection({ lang, onOpenWriteReview, onOpenAddPlace }: CtaSectionProps) {
  const t = getTranslations(lang).cta;
  const reveal = useScrollReveal(0.15);

  return (
    <section
      id="cta-section"
      data-testid="cta-section"
      className="ev-cta-section w-full py-20 sm:py-28 md:py-32"
    >
      {/* Background Photo + Top Cream to Deep Forest Gradient Blend */}
      <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
        <img
          src={ctaEveningBg}
          alt={
            lang === 'vn'
              ? 'Ban công buổi tối nhìn ra Hồ Hoàn Kiếm, Hà Nội'
              : 'Evening tea table overlooking Hoàn Kiếm Lake, Hanoi'
          }
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center opacity-75"
        />
        <div className="ev-cta-overlay absolute inset-0" />
      </div>

      {/* Centered Content */}
      <div
        ref={reveal.ref}
        data-visible={reveal.isVisible ? 'true' : 'false'}
        className="ev-reveal-blur relative z-10 max-w-3xl mx-auto px-4 md:px-6 text-center flex flex-col items-center gap-5"
      >
        <p className="hz-eyebrow text-[11px] font-semibold uppercase text-[#9bf0bc]">
          {t.badge}
        </p>

        <h2 className="font-extrabold text-3xl sm:text-4xl md:text-5xl text-white tracking-tight leading-[1.08]">
          {t.heading}
        </h2>

        <p className="text-sm sm:text-base text-[#f5f4ec]/90 max-w-xl leading-relaxed">
          {t.lead}
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 pt-2">
          <button
            type="button"
            onClick={onOpenWriteReview}
            data-testid="cta-write-review-btn"
            className="ev-fancy-btn cursor-pointer text-sm sm:text-base shadow-lg"
          >
            <span aria-hidden="true" className="ev-fancy-btn-overlay" />
            <span className="relative z-10">{t.primaryBtn}</span>
            <span aria-hidden="true" className="ev-fancy-btn-badge">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAddPlace}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#f5f4ec]/90 hover:text-white underline underline-offset-4 cursor-pointer"
          >
            <MapPinPlus aria-hidden="true" className="w-4 h-4 text-[#9bf0bc]" />
            <span>{t.secondaryBtn}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
