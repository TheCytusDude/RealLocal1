import React from 'react';

export function ProtocolSection() {
  return (
    <section id="how-it-works" className="w-full bg-[#f7f5f2] py-20 px-4 sm:px-8 lg:px-[120px] border-t border-gray-200/70">
      <div className="max-w-7xl mx-auto flex flex-col gap-12">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto flex flex-col items-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#00aa6c] font-bold text-xs uppercase tracking-wider mb-2">
            <span>Community Protocol</span>
          </div>
          <h2
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-black tracking-tight"
            style={{ fontFamily: "'Fustat', sans-serif" }}
          >
            How RealLocal Works
          </h2>
          <p className="text-sm text-[#505050] mt-2 max-w-xl" style={{ fontFamily: "'Inter', sans-serif" }}>
            Three transparent steps ensuring authentic Vietnamese culinary discovery across the 36 guild streets of Hoàn Kiếm.
          </p>
        </div>

        {/* 3 Steps */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Step 1 */}
          <div className="p-8 rounded-2xl bg-white shadow-xs border border-gray-200/80 flex flex-col gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-[#00aa6c] flex items-center justify-center font-extrabold text-lg">
              01
            </div>
            <h3
              className="font-bold text-lg text-black"
              style={{ fontFamily: "'Fustat', sans-serif" }}
            >
              Curated Hoàn Kiếm Heritage
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed" style={{ fontFamily: "'Inter', sans-serif" }}>
              Every stall in our directory is verified for authentic culinary heritage. No sponsored placements, no paid listings, and zero commercial partnerships with restaurants.
            </p>
          </div>

          {/* Step 2 */}
          <div className="p-8 rounded-2xl bg-white shadow-xs border border-gray-200/80 flex flex-col gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-extrabold text-lg">
              02
            </div>
            <h3
              className="font-bold text-lg text-black"
              style={{ fontFamily: "'Fustat', sans-serif" }}
            >
              Dual-Audited Resident &amp; Visitor Reviews
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed" style={{ fontFamily: "'Inter', sans-serif" }}>
              We split every dining score between generational Hanoi residents and visiting travelers so you instantly know if a spot has drifted toward tourist catering.
            </p>
          </div>

          {/* Step 3 */}
          <div className="p-8 rounded-2xl bg-white shadow-xs border border-gray-200/80 flex flex-col gap-4 hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-extrabold text-lg">
              03
            </div>
            <h3
              className="font-bold text-lg text-black"
              style={{ fontFamily: "'Fustat', sans-serif" }}
            >
              Public Community Ledger
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed" style={{ fontFamily: "'Inter', sans-serif" }}>
              Every review connects directly to our public Firestore ledger. Ratings and counts compute live with complete mathematical transparency.
            </p>
          </div>

        </div>

      </div>
    </section>
  );
}
