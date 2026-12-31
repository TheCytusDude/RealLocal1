import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Award, ShieldCheck, Utensils, X } from 'lucide-react';
import { ActiveModal, Language } from '../types';
import { getTranslations } from '../utils/i18n';
import { SPRING_CRITICALLY_DAMPED } from '../utils/motion';

interface TrailsModalProps {
  lang: Language;
  modal: ActiveModal;
  onClose: () => void;
  onSelectSpot: (spotId: string) => void;
}

export function TrailsModal({ lang, modal, onClose, onSelectSpot }: TrailsModalProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!modal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const frameId = window.requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [modal, onClose]);

  const t = getTranslations(lang).guideModal;
  const viewDetailsLabel = lang === 'vn' ? 'Xem chi tiết quán' : 'View spot details';
  const closeGuideLabel = lang === 'vn' ? 'Đóng hướng dẫn' : 'Close guide';

  return (
    <AnimatePresence>
      {modal && (
        <motion.div
          key="trails-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.2 }}
          className="touch-none fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0b1018]/60 backdrop-blur-xs"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guide-modal-title"
        >
          <motion.div
            key="trails-modal-panel"
            ref={panelRef}
            tabIndex={-1}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
            transition={shouldReduceMotion ? { duration: 0.14 } : SPRING_CRITICALLY_DAMPED}
            className="apple-surface-elevated rounded-3xl max-w-2xl w-full max-h-[85dvh] overflow-y-auto overscroll-contain border border-[var(--border-subtle)] p-6 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col gap-6 outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                {modal === 'street-food' ? (
                  <Utensils aria-hidden="true" className="w-5 h-5 text-[var(--brand-accent)] shrink-0" />
                ) : modal === 'curator-picks' ? (
                  <Award aria-hidden="true" className="w-5 h-5 text-[var(--brand-accent)] shrink-0" />
                ) : (
                  <ShieldCheck aria-hidden="true" className="w-5 h-5 text-[var(--brand-accent)] shrink-0" />
                )}
                <h3
                  id="guide-modal-title"
                  className="font-bold text-xl text-[var(--ink-primary)] leading-[1.1]"
                >
                  {modal === 'street-food' && t.streetFoodTitle}
                  {modal === 'curator-picks' && t.curatorTitle}
                  {modal === 'guidelines' && t.guidelinesTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="apple-icon-hit btn-tactile w-9 h-9 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--ink-primary)] flex items-center justify-center cursor-pointer shrink-0"
                aria-label={closeGuideLabel}
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            {modal === 'street-food' && (
              <div className="flex flex-col text-sm font-normal text-[var(--ink-body)] text-left">
                <div className="p-4 rounded-2xl bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] flex flex-col gap-3">
                  <h4 className="font-bold text-base leading-[1.1] flex items-center gap-2">
                    <Utensils aria-hidden="true" className="w-4 h-4 shrink-0" />
                    {t.stoolTitle}
                  </h4>
                  <p className="text-sm font-normal leading-relaxed">{t.stoolDesc}</p>
                </div>

                <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-2">
                    <h5 className="font-bold text-sm text-[var(--ink-primary)] leading-[1.1]">{t.garlicTitle}</h5>
                    <p className="text-xs font-normal leading-relaxed text-[var(--ink-body)]">{t.garlicDesc}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-2">
                    <h5 className="font-bold text-sm text-[var(--ink-primary)] leading-[1.1]">{t.quayTitle}</h5>
                    <p className="text-xs font-normal leading-relaxed text-[var(--ink-body)]">{t.quayDesc}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-2">
                    <h5 className="font-bold text-sm text-[var(--ink-primary)] leading-[1.1]">{t.kumquatTitle}</h5>
                    <p className="text-xs font-normal leading-relaxed text-[var(--ink-body)]">{t.kumquatDesc}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex flex-col gap-2">
                    <h5 className="font-bold text-sm text-[var(--ink-primary)] leading-[1.1]">{t.cashTitle}</h5>
                    <p className="text-xs font-normal leading-relaxed text-[var(--ink-body)]">{t.cashDesc}</p>
                  </div>
                </div>
              </div>
            )}

            {modal === 'curator-picks' && (
              <div className="flex flex-col gap-4 text-sm font-normal text-[var(--ink-body)] text-left">
                <p className="leading-relaxed">{t.curatorIntro}</p>
                <div className="space-y-3">
                  {[
                    { id: 'place-2', name: '#1 Phở Bát Đàn', address: '49 P. Bát Đàn' },
                    { id: 'place-1', name: '#2 Café Giảng', address: '39 Nguyễn Hữu Huân' },
                    { id: 'place-68', name: '#3 Phở 10 Lý Quốc Sư', address: '10 P. Lý Quốc Sư' }
                  ].map((spot) => (
                    <div
                      key={spot.id}
                      className="p-4 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex flex-col gap-1">
                        <h5 className="font-bold text-sm text-[var(--ink-primary)] leading-[1.1]">{spot.name}</h5>
                        <p className="text-xs font-normal text-[var(--ink-muted)]">{spot.address}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSpot(spot.id);
                          onClose();
                        }}
                        className="btn-tactile rl-btn-sm rounded-lg bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        {viewDetailsLabel}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {modal === 'guidelines' && (
              <div className="flex flex-col gap-5 text-sm font-normal text-[var(--ink-body)] text-left">
                <div className="p-4 rounded-2xl bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] flex flex-col gap-3">
                  <h4 className="font-bold text-base leading-[1.1]">{t.pledgeTitle}</h4>
                  <p className="text-sm font-normal leading-relaxed">{t.pledgeDesc}</p>
                </div>
                <ul className="list-disc pl-5 space-y-2.5 text-sm font-normal leading-relaxed">
                  <li>
                    <span className="font-medium text-[var(--ink-primary)]">{t.pledgeBullet1Title}</span>{' '}
                    {t.pledgeBullet1Desc}
                  </li>
                  <li>
                    <span className="font-medium text-[var(--ink-primary)]">{t.pledgeBullet2Title}</span>{' '}
                    {t.pledgeBullet2Desc}
                  </li>
                  <li>
                    <span className="font-medium text-[var(--ink-primary)]">{t.pledgeBullet3Title}</span>{' '}
                    {t.pledgeBullet3Desc}
                  </li>
                </ul>
              </div>
            )}

            {/* Modal Close CTA */}
            <div className="flex justify-end pt-3 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer shadow-layered-sm"
              >
                {closeGuideLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
