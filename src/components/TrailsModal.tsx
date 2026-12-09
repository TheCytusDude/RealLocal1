import { useEffect } from 'react';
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
  const t = getTranslations(lang).trailsModal;

  return (
    <div
      className="modal-backdrop-enter fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="trails-modal-title"
    >
      <div
        className="modal-panel-enter bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto border border-[#e9e1dd] p-6 sm:p-8 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#f4ece8] pb-4">
          <div className="flex items-center gap-2.5">
            <span aria-hidden="true" className="material-symbols-outlined text-[#006d43] text-[28px]">
              {modal === 'trails'
                ? 'directions_walk'
                : modal === 'street-food'
                ? 'soup_kitchen'
                : modal === 'curator-picks'
                ? 'stars'
                : 'policy'}
            </span>
            <h3 id="trails-modal-title" className="font-extrabold text-xl text-[#1e1b19]">
              {modal === 'trails' && t.trailsTitle}
              {modal === 'street-food' && t.streetFoodTitle}
              {modal === 'curator-picks' && t.curatorTitle}
              {modal === 'guidelines' && t.guidelinesTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile w-9 h-9 rounded-full bg-[#f4ece8] hover:bg-[#eee7e3] text-[#3d4a41] flex items-center justify-center cursor-pointer"
            aria-label={t.closeGuide}
          >
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        {modal === 'trails' && (
          <div className="flex flex-col gap-6 text-sm text-[#3d4a41]">
            <p>{t.trailsIntro}</p>

            {/* Trail 1 */}
            <div className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#006d43] text-xs uppercase tracking-wider">
                  {t.morningTag}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#aaefc7] text-[#2c6e4f] text-xs font-bold">
                  {t.morningStats}
                </span>
              </div>
              <h4 className="font-bold text-base text-[#1e1b19]">{t.morningName}</h4>
              <p className="text-xs">{t.morningDesc}</p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-2');
                    onClose();
                  }}
                  className="btn-tactile px-3 py-1.5 rounded-lg bg-[#007a4b] text-white font-bold text-xs hover:bg-[#006d43] cursor-pointer"
                >
                  {t.locatePho}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-1');
                    onClose();
                  }}
                  className="btn-tactile px-3 py-1.5 rounded-lg bg-white border border-[#e9e1dd] text-[#1e1b19] font-bold text-xs hover:bg-[#f4ece8] cursor-pointer"
                >
                  {t.locateCafe}
                </button>
              </div>
            </div>

            {/* Trail 2 */}
            <div className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#855300] text-xs uppercase tracking-wider">
                  {t.afternoonTag}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#ffddb8] text-[#855300] text-xs font-bold">
                  {t.afternoonStats}
                </span>
              </div>
              <h4 className="font-bold text-base text-[#1e1b19]">{t.afternoonName}</h4>
              <p className="text-xs">{t.afternoonDesc}</p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-4');
                    onClose();
                  }}
                  className="btn-tactile px-3 py-1.5 rounded-lg bg-[#007a4b] text-white font-bold text-xs hover:bg-[#006d43] cursor-pointer"
                >
                  {t.locateBunCha}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-6');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#e9e1dd] text-[#1e1b19] font-bold text-xs hover:bg-[#f4ece8] transition-colors cursor-pointer"
                >
                  {t.locateNom}
                </button>
              </div>
            </div>
          </div>
        )}

        {modal === 'street-food' && (
          <div className="flex flex-col gap-5 text-sm text-[#3d4a41]">
            <div className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-2">
              <h4 className="font-bold text-base text-[#1e1b19] flex items-center gap-2">
                <span className="material-symbols-outlined text-[#006d43]">chair</span>
                {t.stoolTitle}
              </h4>
              <p className="text-xs leading-relaxed">{t.stoolDesc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">{t.garlicTitle}</span>
                <p className="text-xs">{t.garlicDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">{t.quayTitle}</span>
                <p className="text-xs">{t.quayDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">{t.kumquatTitle}</span>
                <p className="text-xs">{t.kumquatDesc}</p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">{t.cashTitle}</span>
                <p className="text-xs">{t.cashDesc}</p>
              </div>
            </div>
          </div>
        )}

        {modal === 'curator-picks' && (
          <div className="flex flex-col gap-4 text-sm text-[#3d4a41]">
            <p>{t.curatorIntro}</p>
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e1b19]">#1 Phở Bát Đàn</h5>
                  <p className="text-xs text-[#6d7a70]">49 P. Bát Đàn</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-2');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43] cursor-pointer"
                >
                  {t.viewBtn}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e1b19]">#2 Café Giảng</h5>
                  <p className="text-xs text-[#6d7a70]">39 Nguyễn Hữu Huân</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-1');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43] cursor-pointer"
                >
                  {t.viewBtn}
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e1b19]">#3 Bánh mì 25</h5>
                  <p className="text-xs text-[#6d7a70]">25 P. Hàng Cá</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-5');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43] cursor-pointer"
                >
                  {t.viewBtn}
                </button>
              </div>
            </div>
          </div>
        )}

        {modal === 'guidelines' && (
          <div className="flex flex-col gap-4 text-sm text-[#3d4a41]">
            <div className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-2">
              <h4 className="font-bold text-base text-[#1e1b19]">{t.pledgeTitle}</h4>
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
        <div className="flex justify-end pt-2 border-t border-[#f4ece8]">
          <button
            type="button"
            onClick={onClose}
            className="btn-tactile px-5 py-2.5 rounded-xl bg-[#1e1b19] text-white font-bold text-xs hover:bg-[#3d4a41] cursor-pointer"
          >
            {t.closeGuide}
          </button>
        </div>
      </div>
    </div>
  );
}
