import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FileText, ShieldCheck, X } from 'lucide-react';
import { Language } from '../types';
import { SPRING_CRITICALLY_DAMPED } from '../utils/motion';

export type LegalTab = 'privacy' | 'terms';

interface LegalModalProps {
  lang: Language;
  activeTab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
}

export function LegalModal({ lang, activeTab, onChangeTab, onClose }: LegalModalProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeTab) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const frameId = window.requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeTab, onClose]);

  const isVn = lang === 'vn';
  const copy = isVn
    ? {
        privacyTab: 'Chính sách bảo mật',
        termsTab: 'Điều khoản sử dụng',
        close: 'Đóng',
        updated: 'Cập nhật lần cuối: 29/12/2026',
        privacyTitle: 'Chính sách bảo mật — RealLocal Hoàn Kiếm',
        privacySections: [
          {
            heading: '1. Dữ liệu chúng tôi lưu trữ',
            body: 'RealLocal Hoàn Kiếm là cẩm nang ẩm thực cộng đồng. Khi bạn đăng nhập bằng Google để viết đánh giá hoặc thêm quán, tên hiển thị, email (chỉ dùng để xác thực tài khoản), nội dung đánh giá và mốc thời gian sẽ được lưu trên Google Firebase (Auth & Firestore).'
          },
          {
            heading: '2. Bộ nhớ cục bộ (localStorage)',
            body: 'Trình duyệt của bạn chỉ lưu tùy chọn ngôn ngữ (EN/VN) và bản nháp/quán bạn tự thêm ở thiết bị cá nhân để cải thiện trải nghiệm. Chúng tôi không bán dữ liệu cá nhân cho bên thứ ba.'
          },
          {
            heading: '3. Dịch vụ bên thứ ba',
            body: 'Trang web sử dụng các dịch vụ bên ngoài gồm: Firebase (xác thực & cơ sở dữ liệu đánh giá), OpenStreetMap / OpenFreeMap (hiển thị bản đồ vector MapLibre GL), Google Maps (embed bản đồ & liên kết chỉ đường/ảnh địa điểm), và Google Fonts. Các dịch vụ này áp dụng chính sách bảo mật riêng.'
          },
          {
            heading: '4. Biểu mẫu bản tin ở Footer',
            body: 'Biểu mẫu đăng ký bản tin ở chân trang hiện hoạt động ở chế độ demo cục bộ (chỉ hiển thị thông báo đã đăng ký trên trình duyệt, chưa gửi email sang máy chủ bên ngoài).'
          },
          {
            heading: '5. Quyền của bạn',
            body: 'Bạn có thể chỉnh sửa hoặc xóa các đánh giá do chính mình đăng khi đang đăng nhập. Nếu muốn gỡ nội dung hoặc báo cáo thông tin quán sai lệch, hãy dùng nút đóng góp/báo lỗi trên kho mã nguồn GitHub của dự án.'
          }
        ],
        termsTitle: 'Điều khoản sử dụng — RealLocal Hoàn Kiếm',
        termsSections: [
          {
            heading: '1. Tính chất thông tin & Miễn trừ trách nhiệm',
            body: 'Toàn bộ địa chỉ, giờ mở cửa, khoảng giá, điểm đánh giá, món ăn, macro dinh dưỡng và lịch sử/fun fact được tổng hợp từ nguồn công khai và cộng đồng, có thể thay đổi bất cứ lúc nào. Thông tin chỉ mang tính tham khảo — RealLocal không bảo đảm tuyệt đối tính chính xác tại thời điểm bạn ghé quán.'
          },
          {
            heading: '2. Dị ứng thực phẩm, Chay & Halal',
            body: 'Nhãn Vegetarian Friendly, Vegan Options và Halal chỉ phản ánh thông tin cộng đồng/nguồn công khai. Nếu bạn bị dị ứng thực phẩm hoặc có yêu cầu tôn giáo nghiêm ngặt, vui lòng xác nhận trực tiếp nguyên liệu và chứng nhận với quán trước khi ăn.'
          },
          {
            heading: '3. Nội dung do người dùng đóng góp',
            body: 'Người dùng chịu trách nhiệm về tính trung thực và lịch sự của đánh giá mình đăng. Chúng tôi có quyền ẩn hoặc xóa nội dung spam, quảng cáo trá hình, xúc phạm hoặc vi phạm pháp luật.'
          },
          {
            heading: '4. Bản quyền & Ghi công dữ liệu',
            body: 'Dữ liệu bản đồ thuộc © OpenStreetMap contributors và được phục vụ qua OpenFreeMap (hoặc Mapbox khi có token cấu hình). Ảnh địa điểm và liên kết bản đồ dẫn tới nguồn bên thứ ba (Google Maps) và thuộc bản quyền của chủ sở hữu tương ứng.'
          }
        ]
      }
    : {
        privacyTab: 'Privacy policy',
        termsTab: 'Terms of service',
        close: 'Close legal notice',
        updated: 'Last updated: December 29, 2026',
        privacyTitle: 'Privacy policy — RealLocal Hoàn Kiếm',
        privacySections: [
          {
            heading: '1. Data we collect',
            body: 'RealLocal Hoàn Kiếm is a community-curated food guide. When you sign in with Google to submit a review or add a spot, your display name, authentication email, review content, and timestamp are stored in Google Firebase (Auth & Firestore).'
          },
          {
            heading: '2. Local browser storage',
            body: 'Your browser stores language preference (EN/VN) and any local drafts or spots you edit in localStorage to preserve your experience. We do not sell personal data to third parties.'
          },
          {
            heading: '3. Third-party services',
            body: 'This site integrates Firebase (authentication & review storage), OpenStreetMap / OpenFreeMap (vector map tiles rendered with MapLibre GL), Google Maps (embedded maps, direction links, and place photos), and Google Fonts. Each provider applies its own privacy policy.'
          },
          {
            heading: '4. Footer newsletter form',
            body: 'The newsletter signup form in the footer currently runs in local preview mode (confirming subscription in your browser session without transmitting your email to an external mailing server).'
          },
          {
            heading: '5. Your controls',
            body: 'You may edit or delete your own reviews while signed in. To request content removal or report inaccurate listings, please open an issue on the project GitHub repository.'
          }
        ],
        termsTitle: 'Terms of service — RealLocal Hoàn Kiếm',
        termsSections: [
          {
            heading: '1. Informational purpose & disclaimer',
            body: 'Addresses, opening hours, price ranges, ratings, dish macros, and origin/history notes are compiled from public sources and community contributions and may change without notice. Content is provided “as is” for informational purposes with no warranty of completeness or real-time accuracy.'
          },
          {
            heading: '2. Allergens, vegetarian & Halal notices',
            body: 'Dietary tags such as Vegetarian friendly, Vegan options, and Halal are community-curated indicators only. If you have food allergies or strict dietary/religious requirements, always verify ingredients and certification directly with the vendor.'
          },
          {
            heading: '3. User-generated content',
            body: 'Contributors are responsible for keeping reviews honest, lawful, and respectful. Spam, promotional links, harassment, or misleading entries may be edited or removed.'
          },
          {
            heading: '4. Attribution & third-party media',
            body: 'Map data is © OpenStreetMap contributors and delivered via OpenFreeMap (or Mapbox when configured). Place photos and map links originate from third-party sources (Google Maps) and remain the property of their respective owners.'
          }
        ]
      };

  const sections = activeTab === 'privacy' ? copy.privacySections : copy.termsSections;
  const title = activeTab === 'privacy' ? copy.privacyTitle : copy.termsTitle;

  return (
    <AnimatePresence>
      {activeTab && (
        <motion.div
          key="legal-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.2 }}
          className="touch-none fixed inset-0 z-50 bg-[#0b1018]/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          data-testid="legal-modal"
        >
          <motion.div
            key="legal-modal-panel"
            ref={panelRef}
            tabIndex={-1}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
            transition={shouldReduceMotion ? { duration: 0.14 } : SPRING_CRITICALLY_DAMPED}
            className="apple-surface-elevated rounded-2xl max-w-2xl w-full max-h-[86dvh] flex flex-col border border-[var(--border-subtle)] overflow-hidden outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 pt-4 pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0 bg-[var(--bg-subtle)]">
              <div className="min-w-0 flex flex-col gap-1">
                <h2
                  id="legal-modal-title"
                  className="font-bold text-lg text-[var(--ink-primary)] leading-[1.1] truncate"
                >
                  {title}
                </h2>
                <p className="text-xs font-normal text-[var(--ink-muted)]">{copy.updated}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={copy.close}
                data-testid="close-legal-modal"
                className="apple-icon-hit btn-tactile w-9 h-9 rounded-full bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--ink-primary)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Switch Tabs */}
            <div className="px-5 py-2.5 border-b border-[var(--border-subtle)] flex items-center gap-2 bg-[var(--bg-surface)] shrink-0">
              <button
                type="button"
                onClick={() => onChangeTab('privacy')}
                aria-pressed={activeTab === 'privacy'}
                data-testid="legal-tab-privacy"
                className={`btn-tactile rl-btn-sm inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === 'privacy'
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] hover:bg-[var(--bg-muted)]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.privacyTab}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTab('terms')}
                aria-pressed={activeTab === 'terms'}
                data-testid="legal-tab-terms"
                className={`btn-tactile rl-btn-sm inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                  activeTab === 'terms'
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] hover:bg-[var(--bg-muted)]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.termsTab}</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 overflow-y-auto overscroll-contain flex-1 space-y-6 text-sm font-normal leading-relaxed text-[var(--ink-body)] text-left">
              {sections.map((section) => (
                <section key={section.heading} className="space-y-2.5">
                  <h3 className="font-bold text-base text-[var(--ink-primary)] leading-[1.1]">
                    {section.heading}
                  </h3>
                  <p className="font-normal">{section.body}</p>
                </section>
              ))}
            </div>

            {/* Footer Action */}
            <div className="px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)] flex justify-end shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer transition-colors shadow-layered-sm"
              >
                {isVn ? 'Đóng thông báo pháp lý' : copy.close}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
