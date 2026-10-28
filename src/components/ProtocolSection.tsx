export function ProtocolSection() {
  return (
    <section className="w-full bg-[#faf2ee] py-16 border-t border-[#e9e1dd]">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-[#006d43] font-bold text-xs uppercase tracking-wider">
            Independent Audit
          </span>
          <h2 className="font-extrabold text-2xl md:text-3xl text-[#1e1b19] mt-1">
            How RealLocal Protects True Food
          </h2>
          <p className="text-sm text-[#3d4a41] mt-2">
            We maintain a zero-commercial relationship policy with all vendors across the Hoàn Kiếm district.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white shadow-xs border border-[#eee7e3] flex flex-col gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#aaefc7] text-[#2c6e4f] flex items-center justify-center font-extrabold text-lg">
              01
            </div>
            <h3 className="font-bold text-lg text-[#1e1b19]">Filter Craving &amp; Guild Zone</h3>
            <p className="text-sm text-[#3d4a41] leading-relaxed">
              Explore by specialized Hanoi craftsmanship (Phở, Bún chả, Bánh cuốn) segmented by the exact historic street quarters.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white shadow-xs border border-[#eee7e3] flex flex-col gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#00aa6c]/20 text-[#006d43] flex items-center justify-center font-extrabold text-lg">
              02
            </div>
            <h3 className="font-bold text-lg text-[#1e1b19]">Local vs. Visitor Split</h3>
            <p className="text-sm text-[#3d4a41] leading-relaxed">
              See dual-verified ratings. If a spot only attracts tourists, locals' score drops, warning you of modified sweetness or tourist pricing.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-white shadow-xs border border-[#eee7e3] flex flex-col gap-3">
            <div className="w-12 h-12 rounded-xl bg-[#ffddb8] text-[#855300] flex items-center justify-center font-extrabold text-lg">
              03
            </div>
            <h3 className="font-bold text-lg text-[#1e1b19]">Unsponsored Contributions</h3>
            <p className="text-sm text-[#3d4a41] leading-relaxed">
              Every dining score is committed to our public ledger. No vendor can purchase badge endorsements or pay to remove critical reviews.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
