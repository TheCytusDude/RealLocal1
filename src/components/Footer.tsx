import { Language } from '../types';
import { getTranslations } from '../utils/i18n';

interface FooterProps {
  lang: Language;
}

export function Footer({ lang }: FooterProps) {
  const t = getTranslations(lang).footer;

  return (
    <footer className="w-full bg-white border-t border-[#e9e1dd] py-8 px-4 md:px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#525e55]">
        <div className="flex items-center gap-2">
          <span className="font-bold text-base text-[#1e1b19]">
            Real<span className="text-[#007a4b]">Local</span>
          </span>
          <span>{t.tagline}</span>
        </div>

        <div className="flex items-center gap-5 font-semibold text-[#3d4a41]">
          <a href="#directory-grid" className="nav-link-underline hover:text-[#006d43] transition-colors">
            {t.places}
          </a>
          <a href="#reviews-section" className="nav-link-underline hover:text-[#006d43] transition-colors">
            {t.reviews}
          </a>
        </div>
      </div>
    </footer>
  );
}
