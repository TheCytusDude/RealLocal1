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

export function Footer({
  lang,
  onOpenWriteReview,
  onOpenAddPlace,
  onOpenModal,
  onOpenLegalModal
}: FooterProps) {
  const t = getTranslations(lang).footer;

  return (
    <footer className="ev-footer w-full py-10 px-4 md:px-6 bg-[var(--footer-bg)] text-[var(--footer-ink)] border-t border-[var(--footer-muted)]/20">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        {/* Top Row: Brand + Clean Horizontal Links */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-3 items-start text-left">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="group inline-flex items-center cursor-pointer w-fit"
            >
              <BrandLogo variant="dark" size="sm" />
            </a>
            <p className="text-xs font-normal text-[var(--footer-muted)]">{t.tagline}</p>
          </div>

          <nav
            aria-label={lang === 'vn' ? 'Điều hướng chân trang' : 'Footer navigation'}
            className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-normal text-[var(--footer-ink)]/90"
          >
            <a href="#directory-grid" className="hover:text-[var(--footer-ink)] hover:underline underline-offset-4 transition-colors">
              {t.places}
            </a>
            <a href="#reviews-section" className="hover:text-[var(--footer-ink)] hover:underline underline-offset-4 transition-colors">
              {t.reviews}
            </a>
            <button
              type="button"
              onClick={() => onOpenWriteReview?.()}
              className="hover:text-[var(--footer-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              {t.writeReview}
            </button>
            <button
              type="button"
              onClick={() => onOpenAddPlace?.()}
              className="hover:text-[var(--footer-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              {t.addSpot}
            </button>
            <button
              type="button"
              onClick={() => onOpenModal?.('guidelines')}
              className="hover:text-[var(--footer-ink)] hover:underline underline-offset-4 transition-colors cursor-pointer"
            >
              {t.guidelines}
            </button>
          </nav>
        </div>

        {/* Bottom Row: Legal & OSM Attribution */}
        <div className="pt-5 border-t border-[var(--footer-muted)]/20 flex flex-col gap-3 text-xs font-normal text-[var(--footer-muted)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-left">
            <span>{t.copyright}</span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenLegalModal?.('privacy')}
                data-testid="footer-privacy-btn"
                className="underline decoration-[var(--footer-muted)]/50 underline-offset-2 hover:text-[var(--footer-ink)] transition-colors cursor-pointer"
              >
                {lang === 'vn' ? 'Chính sách bảo mật' : 'Privacy policy'}
              </button>
              <span aria-hidden="true" className="opacity-50">·</span>
              <button
                type="button"
                onClick={() => onOpenLegalModal?.('terms')}
                data-testid="footer-terms-btn"
                className="underline decoration-[var(--footer-muted)]/50 underline-offset-2 hover:text-[var(--footer-ink)] transition-colors cursor-pointer"
              >
                {lang === 'vn' ? 'Điều khoản sử dụng' : 'Terms of service'}
              </button>
              <span aria-hidden="true" className="opacity-50 hidden sm:inline">·</span>
              <span className="hidden sm:inline">Hoàn Kiếm, Hà Nội</span>
            </div>
          </div>
          <p className="text-xs font-normal text-[var(--footer-muted)] text-left leading-relaxed max-w-3xl">
            {lang === 'vn'
              ? 'Bản đồ © OpenStreetMap contributors · OpenFreeMap. Giờ mở cửa, giá cả, thông tin chay/Halal và đánh giá do cộng đồng tổng hợp — vui lòng xác nhận trực tiếp tại quán nếu bạn có dị ứng thực phẩm.'
              : 'Map data © OpenStreetMap contributors · OpenFreeMap. Hours, prices, dietary tags, and ratings are community-curated and may change — please verify directly with vendors for allergens.'}
          </p>
        </div>
      </div>
    </footer>
  );
}
