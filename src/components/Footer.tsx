import { Language } from '../types';
import { getTranslations } from '../utils/i18n';

interface FooterProps {
  lang: Language;
}

export function Footer({ lang }: FooterProps) {
  const t = getTranslations(lang).footer;

  return (
    <footer className="w-full bg-white border-t border-[#e9e1dd] py-8 px-4 md:px-6">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6d7a70]">
        <div className="flex items-center gap-2">
          <span className="font-bold text-base text-[#1e1b19]">
            Real<span className="text-[#00aa6c]">Local</span>
          </span>
          <span>{t.tagline}</span>
        </div>

        <div className="flex items-center gap-5 font-semibold text-[#3d4a41]">
          <a href="#directory-grid" className="hover:text-[#00aa6c] transition-colors">
            {t.places}
          </a>
          <a href="#reviews-section" className="hover:text-[#00aa6c] transition-colors">
            {t.reviews}
          </a>
        </div>
      </div>
    </footer>
  );
}
