import { ActiveModal } from '../types';

interface TrailsModalProps {
  modal: ActiveModal;
  onClose: () => void;
  onSelectSpot: (spotId: string) => void;
}

export function TrailsModal({ modal, onClose, onSelectSpot }: TrailsModalProps) {
  if (!modal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto border border-[#e9e1dd] p-6 sm:p-8 flex flex-col gap-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#f4ece8] pb-4">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[#006d43] text-[28px]">
              {modal === 'trails'
                ? 'directions_walk'
                : modal === 'street-food'
                ? 'soup_kitchen'
                : modal === 'curator-picks'
                ? 'stars'
                : 'policy'}
            </span>
            <h3 className="font-extrabold text-xl text-[#1e1b19]">
              {modal === 'trails' && 'Old Quarter Self-Guided Trails'}
              {modal === 'street-food' && 'Hanoi Street Food Etiquette & Condiments'}
              {modal === 'curator-picks' && 'Editorial Curator Picks 2024'}
              {modal === 'guidelines' && 'RealLocal Ethics & No-Sponsored Manifesto'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#f4ece8] hover:bg-[#eee7e3] text-[#3d4a41] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Modal Body */}
        {modal === 'trails' && (
          <div className="flex flex-col gap-6 text-sm text-[#3d4a41]">
            <p>
              Take these authentic, hand-curated walking itineraries through Hanoi's ancient 36 guild streets. Every spot is timed to when the broth and charcoal burners are at their peak freshness.
            </p>

            {/* Trail 1 */}
            <div className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#006d43] text-xs uppercase tracking-wider">
                  Morning Trail • 6:30 AM - 9:00 AM
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#aaefc7] text-[#2c6e4f] text-xs font-bold">
                  1.4 km • 3 Stops
                </span>
              </div>
              <h4 className="font-bold text-base text-[#1e1b19]">The Dawn Broth &amp; Roast Walk</h4>
              <p className="text-xs">
                Start at <strong>Phở Bát Đàn</strong> when the marrow stock is golden and clear. Stroll down Hàng Bút to <strong>Bánh mì 25</strong> for fresh warm pate baguette, then conclude hidden in the sunlit alley courtyard of <strong>Café Giảng</strong> with whipped egg coffee.
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-2');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43] transition-colors"
                >
                  Locate Phở Bát Đàn
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-1');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#e9e1dd] text-[#1e1b19] font-bold text-xs hover:bg-[#f4ece8] transition-colors"
                >
                  Locate Café Giảng
                </button>
              </div>
            </div>

            {/* Trail 2 */}
            <div className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#cf8400] text-xs uppercase tracking-wider">
                  Afternoon &amp; Dusk • 11:30 AM - 14:00 PM
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#ffddb8] text-[#855300] text-xs font-bold">
                  950 m • 2 Stops
                </span>
              </div>
              <h4 className="font-bold text-base text-[#1e1b19]">Charcoal &amp; Sizzling Dill Route</h4>
              <p className="text-xs">
                Lunch at <strong>Bún chả Hàng Mành</strong> for smoky charcoal grilled pork patties and crispy square crab rolls. Walk around the lake perimeter for afternoon dessert at <strong>Nộm Long Vi Dung</strong>.
              </p>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-4');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43] transition-colors"
                >
                  Locate Bún Chả
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-6');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white border border-[#e9e1dd] text-[#1e1b19] font-bold text-xs hover:bg-[#f4ece8] transition-colors"
                >
                  Locate Nộm Hồ Gươm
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
                The Ghế Nhựa (Low Plastic Stool) Philosophy
              </h4>
              <p className="text-xs leading-relaxed">
                Hanoi's most authentic kitchens operate on sidewalk corners and in narrow tubular house alleys (nhà ống). Do not wait to be seated by a host; nod to the cooking matriarch, find an open plastic stool, and place your order directly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">Giấm Tỏi (Garlic Vinegar)</span>
                <p className="text-xs">
                  Crucial for Northern Beef Pho. Add 1-2 spoons of pickled garlic vinegar rather than lime to preserve broth clarity without cloudiness.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">Quẩy (Crispy Fried Crullers)</span>
                <p className="text-xs">
                  Always order a side plate of <em>quẩy</em> to dip into the boiling pho broth. Let it absorb the bone marrow flavors for 10 seconds.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">Chanh Quất (Kumquats)</span>
                <p className="text-xs">
                  In Bun Cha and Nom stalls, squeeze small fresh kumquats instead of regular limes for an aromatic floral citrus tang.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#e9e1dd] flex flex-col gap-1.5">
                <span className="font-bold text-xs text-[#006d43]">Tiền Lẻ (Small Cash)</span>
                <p className="text-xs">
                  Carry small denominations (20k, 50k VND). Most heritage stalls are cash-only or accept VietQR instant transfers.
                </p>
              </div>
            </div>
          </div>
        )}

        {modal === 'curator-picks' && (
          <div className="flex flex-col gap-4 text-sm text-[#3d4a41]">
            <p>
              Hand-selected highlights from our independent culinary panel based on generational consistency over 40+ years of uninterrupted operation.
            </p>
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e1b19]">#1 Phở Bát Đàn (Heritage Beef Phở)</h5>
                  <p className="text-xs text-[#6d7a70]">Pure simmered beef leg bones, zero MSG, hand-sliced rare flank.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-2');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43]"
                >
                  View
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e1b19]">#2 Café Giảng (Original 1946 Egg Coffee)</h5>
                  <p className="text-xs text-[#6d7a70]">Invented by Mr. Nguyen Van Giang when fresh milk was scarce.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-1');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43]"
                >
                  View
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex items-center justify-between">
                <div>
                  <h5 className="font-bold text-sm text-[#1e1b19]">#3 Bánh mì 25 (Hàng Cá Crust)</h5>
                  <p className="text-xs text-[#6d7a70]">Signature liver pate recipe passed down across 3 generations.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSpot('place-5');
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#00aa6c] text-white font-bold text-xs hover:bg-[#006d43]"
                >
                  View
                </button>
              </div>
            </div>
          </div>
        )}

        {modal === 'guidelines' && (
          <div className="flex flex-col gap-4 text-sm text-[#3d4a41]">
            <div className="p-4 rounded-2xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-2">
              <h4 className="font-bold text-base text-[#1e1b19]">
                Zero-Commercial Independence Pledge
              </h4>
              <p className="text-xs leading-relaxed">
                RealLocal Hoàn Kiếm operates under a strict anti-sponsored charter. No restaurant owner can buy preferred rankings, pay to remove legitimate reviews, or sponsor editorial badges.
              </p>
            </div>
            <ul className="list-disc pl-5 space-y-2 text-xs">
              <li>
                <strong>Local Weighting:</strong> Reviews from verified Hanoi residents carry algorithmic weight to counterbalance tourist traps that alter traditional seasoning to cater to foreign palates.
              </li>
              <li>
                <strong>Proof of Dining:</strong> We audit time-of-day, itemized observations (broth clarity, crunch of quẩy, temperature of skillet) to deter automated review farming.
              </li>
              <li>
                <strong>Community Maintained:</strong> Data is open and freely accessible to preserve Hanoi's UNESCO intangible culinary heritage.
              </li>
            </ul>
          </div>
        )}

        {/* Modal Close CTA */}
        <div className="flex justify-end pt-2 border-t border-[#f4ece8]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-[#1e1b19] text-white font-bold text-xs hover:bg-[#3d4a41] transition-colors cursor-pointer"
          >
            Close Guide
          </button>
        </div>
      </div>
    </div>
  );
}
