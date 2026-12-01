import React from 'react';

export function HowItWorksPassage() {
  const passages = [
    {
      num: '01',
      title: 'Find a heritage dish',
      desc: 'Explore the 36 ancient guild streets of Hoàn Kiếm by neighborhood, meal type, or traditional culinary specialty.',
      image: 'https://images.unsplash.com/photo-1503764654157-727109b6a151?auto=format&fit=crop&w=600&q=80',
      alt: 'Hanoi Old Quarter street life'
    },
    {
      num: '02',
      title: 'Compare perspectives',
      desc: 'Every dish balances honest reviews from multi-generational Hanoi neighborhood locals alongside adventurous world travelers.',
      image: 'https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&w=600&q=80',
      alt: 'Vietnamese traditional culinary spread'
    },
    {
      num: '03',
      title: 'Contribute your note',
      desc: 'Leave an authentic taste impression with ratings, broth balance observations, and recommendations for fellow diners.',
      image: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?auto=format&fit=crop&w=600&q=80',
      alt: 'Steaming bowl of pho soup'
    }
  ];

  return (
    <section
      id="how-it-works"
      className="relative z-10 w-full py-24 px-4 sm:px-8 lg:px-16"
    >
      <div className="max-w-6xl mx-auto p-6 sm:p-10 lg:p-12 rounded-3xl bg-[#f5f0e4]/95 backdrop-blur-xl border border-[#8fa28c]/30 shadow-xl text-[#13201d] flex flex-col gap-10">
        {/* Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#8fa28c]/20 pb-6">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-serif uppercase tracking-widest text-[#8fa28c] font-semibold mb-1">
              <span>Chapter V</span>
              <span>•</span>
              <span>The Ritual</span>
            </div>
            <h2
              className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#13201d]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              How RealLocal Works
            </h2>
            <p
              className="text-sm sm:text-base text-[#13201d]/75 mt-1.5 max-w-xl font-normal"
              style={{ fontFamily: "var(--font-body)" }}
            >
              A community food guide stewarded by Hanoi food lovers for genuine culinary encounters.
            </p>
          </div>

          <div className="w-14 h-14 rounded-full border border-[#8fa28c] flex items-center justify-center passage-seal-animated shadow-sm self-start sm:self-auto">
            <span
              className="text-xl font-bold text-[#8fa28c]"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              RL
            </span>
          </div>
        </div>

        {/* 3-Column Passage List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {passages.map((item) => (
            <div
              key={item.num}
              className="passage-item flex flex-col gap-4 group cursor-pointer"
            >
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#8fa28c]/30 shadow-sm bg-black/10">
                <img
                  src={item.image}
                  alt={item.alt}
                  className="w-full h-full object-cover transition-all duration-500"
                  loading="lazy"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#13201d]/85 text-[#f5f0e4] text-[11px] font-sans font-bold">
                  Step {item.num}
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <h3
                  className="text-xl font-bold text-[#13201d] group-hover:text-[#8fa28c] transition-colors"
                  style={{ fontFamily: "var(--font-serif)" }}
                >
                  {item.title}
                </h3>
                <p
                  className="text-xs sm:text-sm text-[#13201d]/75 leading-relaxed"
                  style={{ fontFamily: "var(--font-body)" }}
                >
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
