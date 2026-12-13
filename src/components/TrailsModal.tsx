import { useEffect } from 'react';
import { Award, ShieldCheck, Utensils, X } from 'lucide-react';
import { ActiveModal, Language } from '../types';
import { getTranslations } from '../utils/i18n';

interface TrailsModalProps {
  lang: Language;
  modal: ActiveModal;
  onClose: () => void;
  onSelectSpot: (spotId: string) => void;
}

export function TrailsModal({ lang, modal, onClose, onSelectSpot }: TrailsModalProps) {
  useEffect(() => {
    if (!modal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modal, onClose]);

  if (!modal) return null;
  const t = getTranslations(lang).guideModal;

  return (
    <div
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div
        className="modal-panel-enter bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto border border-[#dde5e0] p-6 sm:p-8 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#eaf0ec] pb-4">
          <div className="flex items-center gap-2.5">
            {modal === 'street-food' ? (
              <Utensils aria-hidden="true" className="w-6 h-6 text-[#24483a]" />
            ) : modal === 'curator-picks' ? (
              <Award aria-hidden="true" className="w-6 h-6 text-[#24483a]" />
            ) : (
              <ShieldCheck aria-hidden="true" className="w-6 h-6 text-[#24483a]" />
            )}
            <h3 id="guide-modal-title" className="font-extrabold text-xl text-[#1e382c]">
              {modal === 'street-food' && t.streetFoodTitle}
              {modal === 'curator-picks' && t.curatorTitle}
              {modal === 'guidelines' && t.guidelinesTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile w-9 h-9 rounded-full bg-[#eff3f0] hover:bg-[#e3eae5] text-[#1e382c] flex items-center justify-center cursor-pointer"
            aria-label={t.closeGuide}
          >
            <X aria-hidden="true" className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        {modal === 'street-food' && (
          <div className="flex flex-col gap-5 text-sm text-[#3d4a41]">
            <div className="p-4 rounded-2xl bg-[#eff3f0] border border-[#1e382c]/12 flex flex-col gap-2">
              <h4 className="font-bold text-base text-[#1e382c] flex items-center gap-2">
                <Utensils aria-hidden="true" className="w-4 h-4 text-[#24483a]" />
                {t.stoolTitle}
              </h4>
              <p className="text-xs leading-relaxed">{t.stoolDesc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-white border border-[#dde5e0] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#24483a]">{t.garlicTitle}</span>
                <p className="text-xs">{t.garlicDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#dde5e0] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#24483a]">{t.quayTitle}</span>
                <p className="text-xs">{t.quayDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#dde5e0] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#24483a]">{t.kumquatTitle}</span>
                <p className="text-xs">{t.kumquatDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#dde5e0] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#24483a]">{t.cashTitle}</span>
                <p className="text-xs">{t.cashDesc}</p>
              </div>
            </div>
          </div>
        )}

        {modal === 'curator-picks' && (
          <div className="flex flex-col gap-4 text-sm text-[#3d4a41]">
            <p>{t.curatorIntro}</p>
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#eff3f0] border border-[#1e382c]/12 flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e382c]">#1 Phở Bát Đàn</h5>
                  <p className="text-xs text-[#43574c]">49 P. Bát Đàn</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-2');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#24483a] text-[#eff3f0] font-bold text-xs hover:bg-[#173529] cursor-pointer"
                >
                  {t.viewBtn}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#eff3f0] border border-[#1e382c]/12 flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e382c]">#2 Café Giảng</h5>
                  <p className="text-xs text-[#43574c]">39 Nguyễn Hữu Huân</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-1');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#24483a] text-[#eff3f0] font-bold text-xs hover:bg-[#173529] cursor-pointer"
                >
                  {t.viewBtn}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#eff3f0] border border-[#1e382c]/12 flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e382c]">#3 Bánh mì 25</h5>
                  <p className="text-xs text-[#43574c]">25 P. Hàng Cá</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-5');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#24483a] text-[#eff3f0] font-bold text-xs hover:bg-[#173529] cursor-pointer"
                >
                  {t.viewBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {modal === 'guidelines' && (
          <div className="flex flex-col gap-4 text-sm text-[#3d4a41]">
            <div className="p-4 rounded-2xl bg-[#eff3f0] border border-[#1e382c]/12 flex flex-col gap-2">
              <h4 className="font-bold text-base text-[#1e382c]">{t.pledgeTitle}</h4>
              <p className="text-xs leading-relaxed">{t.pledgeDesc}</p>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-xs">
              <li>
                <strong>{t.pledgeBullet1Title}</strong> {t.pledgeBullet1Desc}
              </li>
              <li>
                <strong>{t.pledgeBullet2Title}</strong> {t.pledgeBullet2Desc}
              </li>
              <li>
                <strong>{t.pledgeBullet3Title}</strong> {t.pledgeBullet3Desc}
              </li>
            </ul>
          </div>
        )}

        {/* Modal Close CTA */}
        <div className="flex justify-end pt-2 border-t border-[#eaf0ec]">
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile px-5 py-2.5 rounded-xl bg-[#1e382c] text-[#eff3f0] font-bold text-xs hover:bg-[#24483a] cursor-pointer"
          >
            {t.closeGuide}
          </button>
        </div>
      </div>
    </div>
  );
}
