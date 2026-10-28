import { ActiveModal } from '../types';

interface FooterProps {
  onOpenModal: (modal: ActiveModal) => void;
}

export function Footer({ onOpenModal }: FooterProps) {
  return (
    <footer className="w-full bg-[#faf2ee] border-t border-[#e9e1dd] shadow-[0_1px_8px_rgba(0,0,0,0.02)] mt-auto">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand Col */}
          <div className="md:col-span-2 flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-xl text-[#1e1b19]">
                Real<span className="text-[#00aa6c]">Local</span>
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#00aa6c] text-white font-bold text-xs">
                Hoan Kiem
              </span>
            </div>
            <p className="text-xs text-[#3d4a41] max-w-md leading-relaxed">
              An authoritative, unsponsored culinary registry documenting Hanoi Old Quarter street vendors, heritage pho parlors, and alleyway secrets.
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#aaefc7] text-[#2c6e4f] font-bold text-xs">
                Spark Plan Edition
              </span>
              <span className="text-xs text-[#3d4a41]">Community-supported public guide</span>
            </div>
          </div>

          {/* Nav Col */}
          <div className="flex flex-col gap-2">
            <span className="font-bold text-xs uppercase tracking-wider text-[#1e1b19] mb-1">
              District Navigation
            </span>
            <a
              href="#directory-grid"
              className="text-xs text-[#3d4a41] hover:text-[#006d43] transition-colors"
            >
              Verified Vendors
            </a>
            <button
              type="button"
              onClick={() => onOpenModal('trails')}
              className="text-left text-xs text-[#3d4a41] hover:text-[#006d43] transition-colors cursor-pointer"
            >
              Walking Trails
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('street-food')}
              className="text-left text-xs text-[#3d4a41] hover:text-[#006d43] transition-colors cursor-pointer"
            >
              Morning Markets &amp; Etiquette
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('curator-picks')}
              className="text-left text-xs text-[#3d4a41] hover:text-[#006d43] transition-colors cursor-pointer"
            >
              Editorial Top 20
            </button>
          </div>

          {/* Ethics Col */}
          <div className="flex flex-col gap-2">
            <span className="font-bold text-xs uppercase tracking-wider text-[#1e1b19] mb-1">
              Ethics &amp; Standards
            </span>
            <button
              type="button"
              onClick={() => onOpenModal('guidelines')}
              className="text-left text-xs text-[#3d4a41] hover:text-[#006d43] transition-colors cursor-pointer"
            >
              Community Guidelines
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('guidelines')}
              className="text-left text-xs text-[#3d4a41] hover:text-[#006d43] transition-colors cursor-pointer"
            >
              No-Sponsored Policy
            </button>
            <button
              type="button"
              onClick={() => {
                document.getElementById('reviews-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="text-left text-xs text-[#3d4a41] hover:text-[#006d43] transition-colors cursor-pointer"
            >
              Submit a Stall Note
            </button>
            <span className="text-xs text-[#6d7a70]">Attribution &amp; Creative Commons</span>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-[#e9e1dd] flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#6d7a70]">
            © 2024 RealLocal Hoan Kiem. Hand-curated by independent culinary observers. Powered by Spark Plan.
          </p>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#00aa6c]"></span>
            <span className="text-xs font-bold text-[#1e1b19]">Hanoi • Vietnam</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
