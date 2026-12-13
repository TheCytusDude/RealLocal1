import { useState, useEffect } from 'react';
import { ArrowLeft, Globe, MessageSquare, Star } from 'lucide-react';
import { Language, Place, Review } from '../types';
import { formatRating, getRatingBubbles } from '../utils/directory';
import { getTranslations, translateRoleLabel } from '../utils/i18n';
import {
  classifyReviewLanguage,
  computeReviewTierCounts,
  ReviewLanguageFilter,
  ReviewRatingFilter,
  ReviewSortOrder,
  sortAndFilterReviews
} from '../utils/scraplingGmaps';

interface ReviewsTabViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  places: Place[];
  reviews: Review[];
  initialLanguageFilter: ReviewLanguageFilter;
  initialPlaceId: string;
  focusedReviewId: string;
  onOpenWriteReview: (placeId: string) => void;
}

export function ReviewsTabView({
  lang,
  onChangeLang,
  places,
  reviews,
  initialLanguageFilter,
  initialPlaceId,
  focusedReviewId,
  onOpenWriteReview
}: ReviewsTabViewProps) {
  const t = getTranslations(lang).reviews;
  const [placeFilter, setPlaceFilter] = useState<string>(initialPlaceId);
  const [sortBy, setSortBy] = useState<ReviewSortOrder>('recent');
  const [ratingFilter, setRatingFilter] = useState<ReviewRatingFilter>('all');

  useEffect(() => {
    if (initialLanguageFilter === 'vn' || initialLanguageFilter === 'en') {
      if (initialLanguageFilter !== lang) {
        onChangeLang(initialLanguageFilter);
      }
    }
  }, [initialLanguageFilter]);

  const activePlaces = places.filter((p) => !p.isPlaceholder);
  const focusedReview = focusedReviewId
    ? reviews.find((r) => r.id === focusedReviewId)
    : undefined;

  const placeScopedReviews = placeFilter
    ? reviews.filter((r) => r.placeId === placeFilter)
    : reviews;
  const languageScoped = placeScopedReviews.filter(
    (r) => classifyReviewLanguage(r.comment) === lang
  );
  const tierCounts = computeReviewTierCounts(languageScoped);
  const filteredReviews = sortAndFilterReviews(placeScopedReviews, {
    sortBy,
    ratingFilter,
    languageFilter: lang
  });

  const sectionHeading = lang === 'vn' ? t.vnSectionTitle : t.enSectionTitle;

  return (
    <div data-testid="reviews-standalone-tab-view" className="min-h-dvh flex flex-col bg-[#f8faf9] text-[#141a17]">
      {/* Standalone Header Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#dde5e0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <a
            href="/"
            data-testid="reviews-tab-back-link"
            className="btn-tactile min-h-[36px] px-3 py-1.5 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#141a17] border border-[#dde5e0] font-bold text-xs inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#006d43]" aria-hidden="true" />
            <span>{t.backToDirectory}</span>
          </a>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-0.5 rounded-lg bg-[#eaf0ec] border border-[#dde5e0] text-xs font-bold">
              <button
                type="button"
                data-testid="standalone-header-lang-en"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  lang === 'en' ? 'bg-white text-[#141a17] shadow-xs' : 'text-[#525e55]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                data-testid="standalone-header-lang-vn"
                onClick={() => onChangeLang('vn')}
                className={`px-2.5 py-1 rounded-md cursor-pointer ${
                  lang === 'vn' ? 'bg-white text-[#141a17] shadow-xs' : 'text-[#525e55]'
                }`}
              >
                VN
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenWriteReview(placeFilter || activePlaces[0]?.id || 'place-1')}
              className="btn-tactile min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.writeReview}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex-1 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold text-[#006d43] inline-flex items-center gap-1 mb-1">
              {t.liveSync}
            </span>
            <h1 className="font-extrabold text-2xl sm:text-3xl text-[#141a17]">{sectionHeading}</h1>
          </div>
        </div>

        {/* Focused Review Spotlight */}
        {focusedReview && (
          <div
            data-testid="standalone-focused-review"
            className="p-5 rounded-2xl bg-[#f3fbf6] border border-[#007a4b]/35 flex flex-col gap-2"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#007a4b] text-white text-[11px] font-extrabold uppercase">
                  {classifyReviewLanguage(focusedReview.comment).toUpperCase()}
                </span>
                <span className="font-bold text-sm text-[#141a17]">
                  {focusedReview.authorName || focusedReview.author}
                </span>
                <span className="text-xs font-semibold text-[#006d43]">
                  · {translateRoleLabel(focusedReview.role, lang)}
                </span>
              </div>
              <span className="font-extrabold text-xs text-[#006d43] tabular-nums inline-flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-[#007a4b] text-[#007a4b]" aria-hidden="true" />
                {formatRating(focusedReview.rating)} / 5.0
              </span>
            </div>
            <p className="text-sm text-[#141a17] leading-relaxed">
              &ldquo;{focusedReview.comment}&rdquo;
            </p>
            <span className="text-xs text-[#525e55]">
              {t.forPlace} <strong>{focusedReview.placeName}</strong> · {focusedReview.time}
            </span>
          </div>
        )}

        {/* Active Language Indicator + Spot/Sort/Rating Filters */}
        <div className="p-4 rounded-2xl bg-white border border-[#dde5e0] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#eaf0ec] border border-[#dde5e0] text-xs font-extrabold text-[#006d43]">
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {lang === 'vn' ? t.langVn : t.langEn} ({languageScoped.length})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label={t.forPlace}
                data-testid="standalone-place-select"
                value={placeFilter}
                onChange={(e) => setPlaceFilter(e.target.value)}
                className="min-h-[36px] max-w-[260px] px-3 py-1 rounded-xl bg-white text-[#141a17] text-xs font-bold border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
              >
                <option value="">{t.allPlacesLabel}</option>
                {activePlaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.pinNumber} {p.name}
                  </option>
                ))}
              </select>

              <select
                aria-label={t.sortLabel}
                data-testid="standalone-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReviewSortOrder)}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-white text-[#141a17] text-xs font-bold border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
              >
                <option value="recent">{t.sortRecent}</option>
                <option value="worst-to-best">{t.sortWorstToBest}</option>
                <option value="best-to-worst">{t.sortBestToWorst}</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: t.tierAll, count: tierCounts.all },
                { id: 'low', label: t.tierLow, count: tierCounts.low },
                { id: 'mid', label: t.tierMid, count: tierCounts.mid },
                { id: 'high', label: t.tierHigh, count: tierCounts.high }
              ] as const
            ).map((tier) => {
              const active = ratingFilter === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  data-testid={`standalone-tier-${tier.id}`}
                  aria-pressed={active}
                  onClick={() => setRatingFilter(tier.id)}
                  className={`min-h-[30px] px-2.5 py-0.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer border ${
                    active
                      ? tier.id === 'low'
                        ? 'bg-[#8c2d19] text-white border-[#8c2d19]'
                        : 'bg-[#007a4b] text-white border-[#007a4b]'
                      : 'bg-[#f2f5f3] text-[#3d4a41] border-[#dde5e0]'
                  }`}
                >
                  {tier.label} ({tier.count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Review Cards */}
        {filteredReviews.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white text-center text-sm text-[#525e55] border border-[#dde5e0]">
            {t.noLangMatches}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReviews.map((rev) => {
              const revLang = classifyReviewLanguage(rev.comment);
              const bubbles = getRatingBubbles(rev.rating);
              const displayAuthor = rev.authorName || rev.author || t.verifiedDiner;
              const isLocal = rev.role === 'Local resident';

              return (
                <article
                  key={`tab-${rev.id}`}
                  data-testid={`standalone-review-card-${rev.id}`}
                  className="p-4 rounded-2xl bg-white border border-[#dde5e0] flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold shrink-0 ${
                          revLang === 'vn'
                            ? 'bg-[#ffe8e3] text-[#9b2c1a]'
                            : 'bg-[#e6f4ee] text-[#006d43]'
                        }`}
                      >
                        {revLang.toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-[#141a17]">{displayAuthor}</span>
                          <span className={`text-xs font-semibold ${isLocal ? 'text-[#006d43]' : 'text-[#525e55]'}`}>
                            · {translateRoleLabel(rev.role, lang)}
                          </span>
                        </div>
                        <span className="text-xs text-[#525e55]">
                          {t.forPlace} <strong className="text-[#141a17]">{rev.placeName}</strong> · {rev.time}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center gap-0.5" aria-hidden="true">
                        {bubbles.map((b, i) => (
                          <span key={i} className="relative inline-block w-3.5 h-3.5">
                            <Star className="w-3.5 h-3.5 text-[#d6ccc6] fill-[#e5ece7]" />
                            {b === 'full' && (
                              <Star className="w-3.5 h-3.5 text-[#e08e00] fill-[#f59e0b] absolute inset-0" />
                            )}
                            {b === 'half' && (
                              <span className="absolute inset-y-0 left-0 w-[50%] overflow-hidden">
                                <Star className="w-3.5 h-3.5 text-[#e08e00] fill-[#f59e0b] shrink-0" />
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                      <span className="font-bold text-xs text-[#141a17] tabular-nums">
                        {formatRating(rev.rating)} / 5.0
                      </span>
                    </div>
                  </div>

                  <p className="max-w-[65ch] text-sm text-[#3d4a41] leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
