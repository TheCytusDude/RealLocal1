import { useState } from 'react';
import { Check, Mail, MapPin } from 'lucide-react';
import { ActiveModal, Language, Zone } from '../types';
import { getTranslations } from '../utils/i18n';
import { BrandLogo } from './BrandLogo';
import { LegalTab } from './LegalModal';

interface FooterProps {
  lang: Language;
  onOpenWriteReview?: () => void;
  onOpenAddPlace?: () => void;
  onOpenModal?: (modal: ActiveModal) => void;
  onOpenLegalModal?: (tab: LegalTab) => void;
  onSelectZone?: (zone: Zone) => void;
}

const FEATURED_ZONES: Zone[] = ['Old Quarter', 'Lake Area', 'French Quarter', 'Tạ Hiện'];

export function Footer({
  lang,
  onOpenWriteReview,
  onOpenAddPlace,
  onOpenModal,
  onOpenLegalModal,
  onSelectZone
}: FooterProps) {
  const t = getTranslations(lang).footer;
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'subscribed'>('idle');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus('error');
      return;
    }
    setStatus('subscribed');
    setEmail('');
  };

  return (
    <footer className="ev-footer w-full pt-12 pb-10 px-4 md:px-6 border-t border-white/10">
      <div className="max-w-6xl mx-auto flex flex-col gap-10">
        {/* Top Grid: Brand + Dispatch Form & Multi-Column Links */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Brand & Newsletter Column */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group inline-flex items-center cursor-pointer"
              >
                <BrandLogo variant="dark" size="md" />
              </a>
              <p className="text-xs sm:text-sm text-[#eff3f0]/75 mt-2">{t.tagline}</p>
            </div>

            <form
              onSubmit={handleSubscribe}
              noValidate
              data-testid="footer-newsletter-form"
              className="flex flex-col gap-2.5 max-w-md"
            >
              <label htmlFor="footer-dispatch-email" className="text-xs font-bold text-[#eff3f0]">
                {t.newsletterHeading}
              </label>

              {status === 'subscribed' ? (
                <div
                  data-testid="footer-newsletter-success"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#24483a] border border-[#9bf0bc]/35 text-xs font-bold text-[#9bf0bc]"
                >
                  <Check aria-hidden="true" className="w-4 h-4 shrink-0" />
                  <span>{t.subscribedNotice}</span>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="footer-dispatch-email"
                    type="email"
                    data-testid="footer-newsletter-input"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === 'error') setStatus('idle');
                    }}
                    placeholder={t.emailPlaceholder}
                    className="ev-input-dark flex-1 min-h-[42px] px-4 py-2 rounded-full text-xs sm:text-sm"
                  />
                  <button
                    type="submit"
                    data-testid="footer-newsletter-submit"
                    className="btn-tactile min-h-[42px] px-5 py-2 rounded-full bg-[#eff3f0] hover:bg-white text-[#1e382c] font-bold text-xs sm:text-sm shrink-0 cursor-pointer"
                  >
                    {t.subscribeBtn}
                  </button>
                </div>
              )}

              {status === 'error' ? (
                <p data-testid="footer-newsletter-error" className="text-xs text-[#ffb4a2] font-semibold">
                  {t.invalidEmail}
                </p>
              ) : (
                <p className="text-[11px] text-[#eff3f0]/60">{t.privacyNote}</p>
              )}
            </form>

            {/* Quick Icon Links */}
            <div className="flex items-center gap-2.5 pt-1">
              <a
                href="#directory-grid"
                aria-label={t.places}
                className="btn-tactile w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-[#eff3f0] flex items-center justify-center transition-colors"
              >
                <MapPin aria-hidden="true" className="w-4 h-4" />
              </a>
              <a
                href="#reviews-section"
                aria-label={t.reviews}
                className="btn-tactile w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-[#eff3f0] flex items-center justify-center transition-colors"
              >
                <Mail aria-hidden="true" className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* 3 Link Columns with Sweeping Cream Underlines */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8 text-xs sm:text-sm">
            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9bf0bc]">
                {t.directoryColTitle}
              </h3>
              <ul className="flex flex-col gap-2.5 items-start">
                <li>
                  <a href="#directory-grid" className="ev-nav-link text-[#eff3f0] text-xs sm:text-sm">
                    <span>{t.openDirectory}</span>
                    <span aria-hidden="true" className="ev-nav-line ev-nav-line-light" />
                  </a>
                </li>
                <li>
                  <a href="#reviews-section" className="ev-nav-link text-[#eff3f0] text-xs sm:text-sm">
                    <span>{t.reviews}</span>
                    <span aria-hidden="true" className="ev-nav-line ev-nav-line-light" />
                  </a>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9bf0bc]">
                {t.zonesColTitle}
              </h3>
              <ul className="flex flex-col gap-2.5 items-start">
                {FEATURED_ZONES.map((zone) => (
                  <li key={zone}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectZone?.(zone);
                        document.getElementById('directory-grid')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="ev-nav-link text-[#eff3f0] text-xs sm:text-sm cursor-pointer"
                    >
                      <span>{zone}</span>
                      <span aria-hidden="true" className="ev-nav-line ev-nav-line-light" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3 col-span-2 sm:col-span-1">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#9bf0bc]">
                {t.guideColTitle}
              </h3>
              <ul className="flex flex-col gap-2.5 items-start">
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenWriteReview?.()}
                    className="ev-nav-link text-[#eff3f0] text-xs sm:text-sm cursor-pointer"
                  >
                    <span>{t.writeReview}</span>
                    <span aria-hidden="true" className="ev-nav-line ev-nav-line-light" />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenAddPlace?.()}
                    className="ev-nav-link text-[#eff3f0] text-xs sm:text-sm cursor-pointer"
                  >
                    <span>{t.addSpot}</span>
                    <span aria-hidden="true" className="ev-nav-line ev-nav-line-light" />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal?.('guidelines')}
                    className="ev-nav-link text-[#eff3f0] text-xs sm:text-sm cursor-pointer"
                  >
                    <span>{t.guidelines}</span>
                    <span aria-hidden="true" className="ev-nav-line ev-nav-line-light" />
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenModal?.('street-food')}
                    className="ev-nav-link text-[#eff3f0] text-xs sm:text-sm cursor-pointer"
                  >
                    <span>{t.etiquette}</span>
                    <span aria-hidden="true" className="ev-nav-line ev-nav-line-light" />
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Divider, Data Attribution & Legal Line */}
        <div className="pt-6 border-t border-white/15 flex flex-col gap-2 text-xs text-[#eff3f0]/70">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>{t.copyright}</span>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onOpenLegalModal?.('privacy')}
                data-testid="footer-privacy-btn"
                className="underline decoration-white/30 underline-offset-2 hover:text-white transition-colors cursor-pointer"
              >
                {lang === 'vn' ? 'Chính sách bảo mật' : 'Privacy Policy'}
              </button>
              <span aria-hidden="true" className="opacity-40">·</span>
              <button
                type="button"
                onClick={() => onOpenLegalModal?.('terms')}
                data-testid="footer-terms-btn"
                className="underline decoration-white/30 underline-offset-2 hover:text-white transition-colors cursor-pointer"
              >
                {lang === 'vn' ? 'Điều khoản sử dụng' : 'Terms of Service'}
              </button>
              <span aria-hidden="true" className="opacity-40 hidden sm:inline">·</span>
              <span className="hidden sm:inline">Hoàn Kiếm, Hà Nội</span>
            </div>
          </div>
          <p className="text-[11px] text-[#eff3f0]/55 text-center sm:text-left leading-relaxed">
            {lang === 'vn'
              ? 'Bản đồ © OpenStreetMap contributors · OpenFreeMap. Giờ mở cửa, giá cả, thông tin chay/Halal và đánh giá do cộng đồng tổng hợp — vui lòng xác nhận trực tiếp tại quán nếu bạn có dị ứng thực phẩm.'
              : 'Map data © OpenStreetMap contributors · OpenFreeMap. Hours, prices, dietary tags, and ratings are community-curated and may change — please verify directly with vendors for allergens.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
