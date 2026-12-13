import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Globe,
  Maximize2,
  MessageSquarePlus,
  Pencil,
  RefreshCw,
  Star,
  Trash2
} from 'lucide-react';
import { Language, Review, ReviewerRole } from '../types';
import { getRatingBubbles, formatRating } from '../utils/directory';
import { getTranslations, translateRoleLabel } from '../utils/i18n';
import {
  computeCardSpotlight,
  MOTION_CURVE_OUT_EXPO,
  SPRING_SNAPPY
} from '../utils/motion';
import {
  classifyReviewLanguage,
  computeReviewTierCounts,
  ReviewRatingFilter,
  ReviewSortOrder,
  sortAndFilterReviews
} from '../utils/scraplingGmaps';
import { useFlashlightGroup } from '../utils/useFlashlightGroup';

interface TasteLedgerProps {
  lang: Language;
  reviews: Review[];
  isLoading?: boolean;
  currentUserUid?: string | null;
  activeFilter: 'all' | ReviewerRole;
  onChangeFilter: (filter: 'all' | ReviewerRole) => void;
  onOpenWriteReview: () => void;
  onOpenPopout: (opts: { mode: 'single' | 'all'; placeId?: string; reviewId?: string }) => void;
  onEditReview: (review: Review) => void;
  onDeleteReview: (reviewId: string) => void;
}

export function TasteLedger({
  lang,
  reviews,
  isLoading = false,
  currentUserUid,
  activeFilter,
  onOpenWriteReview,
  onOpenPopout,
  onEditReview,
  onDeleteReview
}: TasteLedgerProps) {
  const t = getTranslations(lang).reviews;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [sortBy, setSortBy] = useState<ReviewSortOrder>('recent');
  const [ratingFilter, setRatingFilter] = useState<ReviewRatingFilter>('all');

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { xPct, yPct } = computeCardSpotlight(e.clientX, e.clientY, rect);
    e.currentTarget.style.setProperty('--spot-x', `${xPct}%`);
    e.currentTarget.style.setProperty('--spot-y', `${yPct}%`);
  };

  // Automatically sync review comment language with active site toggle (EN -> English, VN -> Vietnamese)
  const langScopedReviews = reviews.filter(
    (r) => classifyReviewLanguage(r.comment) === lang
  );

  const roleFiltered =
    activeFilter === 'all'
      ? langScopedReviews
      : langScopedReviews.filter((r) => r.role === activeFilter);

  const tierCounts = computeReviewTierCounts(roleFiltered);
  const filteredReviews = sortAndFilterReviews(roleFiltered, {
    sortBy,
    ratingFilter,
    languageFilter: lang
  });

  const visibleReviews = filteredReviews.slice(0, 10);
  const remainingCount = Math.max(0, filteredReviews.length - visibleReviews.length);

  const allCount = langScopedReviews.length;
  const ledgerStreamRef = useRef<HTMLDivElement | null>(null);
  useFlashlightGroup(ledgerStreamRef, !isLoading && visibleReviews.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span aria-hidden="true" className="chapter-index shrink-0">02</span>
          <h2 className="font-extrabold text-lg sm:text-xl md:text-2xl text-[#1e382c] leading-snug">
            {t.heading}
          </h2>
          <span
            data-testid="reviews-live-badge"
            className="inline-flex items-center gap-1 text-[#24483a] font-semibold text-xs"
          >
            <RefreshCw aria-hidden="true" className="w-3.5 h-3.5" />
            <span>{t.liveSync}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenWriteReview}
            data-testid="open-write-review-modal-btn"
            className="cc-plunger-btn min-h-[38px] px-3.5 py-2 rounded-xl bg-[#24483a] hover:bg-[#173529] text-[#eff3f0] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <MessageSquarePlus aria-hidden="true" className="w-4 h-4" />
            <span>{t.writeReview}</span>
          </button>
        </div>
      </div>

      {/* Auto-Synced Language Section Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          data-testid="active-language-section-label"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#eff3f0] border border-[#1e382c]/12 text-xs font-extrabold text-[#24483a]"
        >
          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{lang === 'vn' ? t.vnSectionTitle : t.enSectionTitle}</span>
          <span className="text-[#43574c] font-bold tabular-nums">({allCount})</span>
        </div>
      </div>

      {/* Rating Range Controls + Sort */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t.sortLabel}>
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
                data-testid={`review-tier-${tier.id}`}
                aria-pressed={active}
                onClick={() => setRatingFilter(tier.id)}
                className={`relative btn-tactile min-h-[30px] px-2.5 py-0.5 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer border ${
                  active
                    ? tier.id === 'low'
                      ? 'text-white border-[#8c2d19]'
                      : 'text-[#eff3f0] border-[#24483a]'
                    : 'bg-[#eff3f0] text-[#1e382c] border-[#1e382c]/15 hover:border-[#24483a]/40'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="review-tier-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-[7px] ${
                      tier.id === 'low' ? 'bg-[#8c2d19]' : 'bg-[#24483a]'
                    }`}
                  />
                )}
                <span className="relative z-10">
                  {tier.label} ({tier.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="review-sort-select" className="sr-only">
            {t.sortLabel}
          </label>
          <select
            id="review-sort-select"
            data-testid="review-sort-select"
            aria-label={t.sortLabel}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ReviewSortOrder)}
            className="min-h-[36px] px-3 py-1 rounded-xl bg-white text-[#1e382c] text-xs font-bold border border-[#1e382c]/15 focus:outline-none focus:ring-2 focus:ring-[#24483a] cursor-pointer"
          >
            <option value="recent">{t.sortRecent}</option>
            <option value="worst-to-best">{t.sortWorstToBest}</option>
            <option value="best-to-worst">{t.sortBestToWorst}</option>
          </select>
        </div>
      </div>

      {/* Reviews Cards List */}
      <div ref={ledgerStreamRef} className="flex flex-col gap-3" id="reviews-stream">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-4 rounded-2xl bg-white border border-[#1e382c]/10 space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#dde5e0] shimmer-surface" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-32 bg-[#dde5e0] rounded shimmer-surface" />
                    <div className="h-3 w-48 bg-[#eff3f0] rounded shimmer-surface" />
                  </div>
                </div>
                <div className="h-4 w-full bg-[#eff3f0] rounded shimmer-surface" />
              </div>
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-6 rounded-2xl bg-[#eff3f0] text-center text-[#43574c] text-sm border border-[#1e382c]/12 flex flex-col items-center gap-2.5">
            <p className="font-bold text-[#1e382c]">
              {ratingFilter !== 'all' ? t.noTierMatches : t.emptyPrompt}
            </p>
            {ratingFilter !== 'all' ? (
              <button
                type="button"
                onClick={() => setRatingFilter('all')}
                className="btn-tactile min-h-[36px] px-4 py-1.5 rounded-xl bg-white hover:bg-[#e3eae5] text-[#24483a] border border-[#1e382c]/15 font-bold text-xs cursor-pointer"
              >
                {t.tierAll}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWriteReview}
                className="btn-tactile min-h-[38px] px-4 py-2 rounded-xl bg-[#24483a] hover:bg-[#173529] text-[#eff3f0] font-bold text-xs cursor-pointer"
              >
                {t.writeReview}
              </button>
            )}
          </div>
        ) : (
          visibleReviews.map((rev, idx) => {
            const isLocal = rev.role === 'Local resident';
            const bubbles = getRatingBubbles(rev.rating);
            const displayAuthor = rev.authorName || rev.author || t.verifiedDiner;
            const isOwner = Boolean(
              currentUserUid && (rev.isCurrentUser || rev.uid === currentUserUid)
            );

            return (
              <motion.div
                key={rev.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.28,
                  delay: shouldReduceMotion ? 0 : Math.min(idx * 0.035, 0.18),
                  ease: MOTION_CURVE_OUT_EXPO
                }}
                onPointerMove={handleCardPointerMove}
                data-testid={`review-card-${rev.id}`}
                className="card-interactive flashlight-card shadow-beautiful-md overflow-hidden p-4 rounded-2xl bg-white border border-[#1e382c]/12 hover:border-[#24483a]/40 flex flex-col gap-2.5"
              >
                <span aria-hidden="true" className="flashlight-overlay" />
                <button
                  type="button"
                  onClick={() =>
                    onOpenPopout({
                      mode: 'single',
                      placeId: rev.placeId,
                      reviewId: rev.id
                    })
                  }
                  data-testid={`review-card-popout-${rev.id}`}
                  className="w-full text-left flex flex-col gap-2.5 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#24483a] rounded-xl cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        aria-hidden="true"
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-[#eff3f0] shrink-0 ${
                          isLocal ? 'bg-[#24483a]' : 'bg-[#3e6454]'
                        }`}
                      >
                        {displayAuthor.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-[#1e382c] group-hover:text-[#24483a] transition-colors">
                            {displayAuthor}
                          </span>
                          <span aria-hidden="true" className="text-[#8a968d]">·</span>
                          <span
                            className={`text-xs font-semibold ${
                              isLocal ? 'text-[#24483a]' : 'text-[#43574c]'
                            }`}
                          >
                            {translateRoleLabel(rev.role, lang)}
                          </span>
                        </div>
                        <span className="text-xs text-[#43574c]">
                          {t.forPlace} <strong className="text-[#1e382c]">{rev.placeName}</strong>{' '}
                          <span aria-hidden="true">·</span> {rev.time}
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
                      <span className="font-bold text-xs text-[#1e382c] tabular-nums">
                        {formatRating(rev.rating)} / 5.0
                      </span>
                    </div>
                  </div>

                  <p className="max-w-[65ch] text-sm text-[#3d4a41] leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>
                </button>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#e5ece7] text-xs flex-wrap">
                  <div className="flex items-center gap-2.5 text-[#43574c]">
                    <span className="font-bold text-[11px] uppercase tracking-wide text-[#24483a]">
                      {lang.toUpperCase()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPopout({
                          mode: 'single',
                          placeId: rev.placeId,
                          reviewId: rev.id
                        })
                      }
                      data-testid={`review-popout-${rev.id}`}
                      className="btn-tactile min-h-[30px] px-2.5 py-1 rounded-lg bg-[#eff3f0] hover:bg-[#e3eae5] text-[#24483a] font-bold inline-flex items-center gap-1 border border-[#1e382c]/12 cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" aria-hidden="true" />
                      <span>{t.popoutReview}</span>
                    </button>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditReview(rev)}
                        className="btn-tactile min-h-[34px] px-3 py-1 rounded-lg bg-[#eff3f0] hover:bg-[#e3eae5] text-[#24483a] font-bold flex items-center gap-1 cursor-pointer border border-[#1e382c]/12"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.edit}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteReview(rev.id)}
                        className="btn-tactile min-h-[34px] px-3 py-1 rounded-lg bg-[#ffdad6]/50 hover:bg-[#ffdad6] text-[#ba1a1a] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.delete}</span>
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })
        )}

        {filteredReviews.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenPopout({ mode: 'all' })}
              data-testid="reviews-show-more-btn"
              className="btn-tactile min-h-[42px] px-5 py-2 rounded-xl bg-[#eff3f0] hover:bg-[#e3eae5] border border-[#1e382c]/15 text-[#24483a] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t.showMore} ({remainingCount > 0 ? `+${remainingCount} · ` : ''}{filteredReviews.length})
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
