import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ExternalLink,
  Globe,
  MessageSquarePlus,
  Pencil,
  Star,
  Trash2,
  Users
} from 'lucide-react';
import { Language, Review, ReviewerRole } from '../types';
import { getRatingBubbles, formatRating } from '../utils/directory';
import {
  formatRelativeTimeLabel,
  getTranslations,
  translateRoleLabel
} from '../utils/i18n';
import {
  computeCardSpotlight,
  MOTION_CURVE_OUT_EXPO,
  SPRING_SNAPPY
} from '../utils/motion';
import {
  buildReviewsTabHref,
  classifyReviewLanguage,
  computeReviewTierCounts,
  isWebUserReview,
  ReviewLanguageFilter,
  ReviewRatingFilter,
  ReviewSortOrder,
  sortAndFilterReviews
} from '../utils/scraplingGmaps';
import { useFlashlightGroup } from '../utils/useFlashlightGroup';

interface TasteLedgerProps {
  lang: Language;
  reviews: Review[];
  totalAllReviewsCount?: number;
  isLoading?: boolean;
  currentUserUid?: string | null;
  activeFilter: 'all' | ReviewerRole;
  onChangeFilter: (filter: 'all' | ReviewerRole) => void;
  onOpenWriteReview: () => void;
  onEditReview: (review: Review) => void;
  onDeleteReview: (reviewId: string) => void;
}

export function TasteLedger({
  lang,
  reviews,
  totalAllReviewsCount = 0,
  isLoading = false,
  currentUserUid,
  activeFilter,
  onChangeFilter,
  onOpenWriteReview,
  onEditReview,
  onDeleteReview
}: TasteLedgerProps) {
  const t = getTranslations(lang).reviews;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [sortBy, setSortBy] = useState<ReviewSortOrder>('recent');
  const [ratingFilter, setRatingFilter] = useState<ReviewRatingFilter>('all');
  const [reviewLang, setReviewLang] = useState<ReviewLanguageFilter>('all');

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const { xPct, yPct } = computeCardSpotlight(e.clientX, e.clientY, rect);
    e.currentTarget.style.setProperty('--spot-x', `${xPct}%`);
    e.currentTarget.style.setProperty('--spot-y', `${yPct}%`);
  };

  // Community Reviews strictly shows website-user reviews (all users of this site, not shop/Google Maps reviews)
  const webUserReviews = reviews.filter((r) => isWebUserReview(r));

  const roleFiltered =
    activeFilter === 'all'
      ? webUserReviews
      : webUserReviews.filter((r) => r.role === activeFilter);

  const langScopedReviews =
    reviewLang === 'all'
      ? roleFiltered
      : roleFiltered.filter((r) => classifyReviewLanguage(r.comment) === reviewLang);

  const tierCounts = computeReviewTierCounts(langScopedReviews);
  const filteredReviews = sortAndFilterReviews(roleFiltered, {
    sortBy,
    ratingFilter,
    languageFilter: reviewLang
  });

  const visibleReviews = filteredReviews.slice(0, 8);
  const remainingCount = Math.max(0, filteredReviews.length - visibleReviews.length);

  const ledgerStreamRef = useRef<HTMLDivElement | null>(null);
  useFlashlightGroup(ledgerStreamRef, !isLoading && visibleReviews.length > 0);

  const moreWebReviewsHref = buildReviewsTabHref({
    source: 'web-user',
    languageFilter: reviewLang
  });
  const allDirectoryReviewsHref = buildReviewsTabHref({
    source: 'all',
    languageFilter: 'all'
  });

  const hasActiveFilters =
    ratingFilter !== 'all' || reviewLang !== 'all' || activeFilter !== 'all';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-3.5">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span aria-hidden="true" className="chapter-index shrink-0">02</span>
            <h2 className="font-bold text-xl sm:text-2xl text-[var(--ink-primary)] leading-[1.1]">
              {t.heading}
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] text-xs font-normal tabular-nums">
              <Users className="w-3 h-3" aria-hidden="true" />
              <span>{webUserReviews.length}</span>
            </span>
          </div>
          <p className="text-sm font-normal text-[var(--ink-muted)] leading-relaxed max-w-2xl text-left">
            {t.webUsersPriorityNote}
          </p>
        </div>

        {webUserReviews.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenWriteReview}
              data-testid="open-write-review-modal-btn"
              className="cc-plunger-btn rl-btn-md rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shadow-layered-sm"
            >
              <MessageSquarePlus aria-hidden="true" className="w-4 h-4" />
              <span>{t.writeReview}</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter rows — hidden when there are no web-user reviews yet */}
      {webUserReviews.length > 0 && (
        <>
          {/* Role Filter + Language Filter */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              role="group"
              aria-label={t.heading}
              className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]"
            >
              {(
                [
                  { id: 'all', label: t.allTab },
                  { id: 'Local resident', label: t.localPicksTab },
                  { id: 'Visitor', label: t.dinerReviewsTab }
                ] as const
              ).map((roleTab) => {
                const active = activeFilter === roleTab.id;
                return (
                  <button
                    key={roleTab.id}
                    type="button"
                    aria-pressed={active}
                    data-testid={`community-role-filter-${roleTab.id}`}
                    onClick={() => onChangeFilter(roleTab.id)}
                    className={`rl-btn-sm rounded-lg font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-layered-sm'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {roleTab.label}
                  </button>
                );
              })}
            </div>

            <div
              data-testid="active-language-section-label"
              className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs font-medium"
            >
              <Globe className="w-3.5 h-3.5 ml-2 text-[var(--brand-accent)]" aria-hidden="true" />
              {(
                [
                  { id: 'all', label: t.allTab },
                  { id: 'en', label: 'EN' },
                  { id: 'vn', label: 'VN' }
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={reviewLang === opt.id}
                  onClick={() => setReviewLang(opt.id)}
                  className={`rl-btn-sm rounded-lg font-medium cursor-pointer transition-colors ${
                    reviewLang === opt.id
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Rating Range Controls + Sort with Visible Label Above */}
          <div className="flex flex-wrap items-end justify-between gap-3">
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
                    className={`relative btn-tactile rl-btn-sm rounded-lg font-medium tabular-nums transition-colors cursor-pointer border ${
                      active
                        ? tier.id === 'low'
                          ? 'text-[var(--danger-on-primary)] border-[var(--danger-primary)]'
                          : 'text-[var(--brand-on-primary)] border-[var(--brand-primary)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-normal'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="review-tier-pill"
                        transition={shouldReduceMotion ? { duration: 0 } : SPRING_SNAPPY}
                        aria-hidden="true"
                        className={`absolute inset-0 rounded-[7px] ${
                          tier.id === 'low'
                            ? 'bg-[var(--danger-primary)]'
                            : 'bg-[var(--brand-primary)]'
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

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="review-sort-select"
                className="text-xs font-medium text-[var(--ink-muted)]"
              >
                {t.sortLabel}
              </label>
              <select
                id="review-sort-select"
                data-testid="review-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReviewSortOrder)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] text-[var(--ink-primary)] text-base sm:text-xs font-normal border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)] cursor-pointer"
              >
                <option value="recent">{t.sortRecent}</option>
                <option value="worst-to-best">{t.sortWorstToBest}</option>
                <option value="best-to-worst">{t.sortBestToWorst}</option>
              </select>
            </div>
          </div>
        </>
      )}

      {/* Reviews Cards List */}
      <div ref={ledgerStreamRef} className="flex flex-col gap-3.5" id="reviews-stream">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[var(--bg-muted)] shimmer-surface" />
                  <div className="space-y-1.5 flex-1">
                    <div className="h-3.5 w-32 bg-[var(--bg-muted)] rounded shimmer-surface" />
                    <div className="h-3 w-48 bg-[var(--bg-subtle)] rounded shimmer-surface" />
                  </div>
                </div>
                <div className="h-4 w-full bg-[var(--bg-subtle)] rounded shimmer-surface" />
              </div>
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div
            data-testid="community-reviews-empty-state"
            className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-subtle)] text-left text-[var(--ink-body)] border border-[var(--border-subtle)] flex flex-col items-start gap-3 shadow-layered-sm"
          >
            <h3 className="font-bold text-base sm:text-lg text-[var(--ink-primary)] leading-[1.2]">
              {hasActiveFilters ? t.noTierMatches : t.webUserEmptyTitle}
            </h3>
            <p className="text-sm font-normal text-[var(--ink-muted)] max-w-xl leading-relaxed">
              {t.webUserEmptyBody}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={onOpenWriteReview}
                data-testid="open-write-review-modal-btn"
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium inline-flex items-center gap-1.5 cursor-pointer shadow-layered-sm"
              >
                <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
                <span>{t.writeReview}</span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setRatingFilter('all');
                    setReviewLang('all');
                    onChangeFilter('all');
                  }}
                  className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                >
                  {lang === 'vn' ? 'Hiện tất cả đánh giá' : 'Show all reviews'}
                </button>
              )}

              {totalAllReviewsCount > 0 && (
                <a
                  href={allDirectoryReviewsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="browse-all-reviews-new-tab"
                  className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-muted)] text-[var(--brand-accent)] border border-[var(--border-subtle)] font-medium inline-flex items-center gap-1.5"
                >
                  <span>
                    {t.browsePlaceReviewsNewTab} ({totalAllReviewsCount})
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        ) : (
          visibleReviews.map((rev, idx) => {
            const isLocal = rev.role === 'Local resident';
            const bubbles = getRatingBubbles(rev.rating);
            const displayAuthor = rev.authorName || rev.author || t.verifiedDiner;
            const revLang = classifyReviewLanguage(rev.comment);
            const isOwner = Boolean(
              currentUserUid && (rev.isCurrentUser || rev.uid === currentUserUid)
            );
            const singleReviewTabHref = buildReviewsTabHref({
              source: 'web-user',
              placeId: rev.placeId,
              reviewId: rev.id
            });

            return (
              <motion.article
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
                style={{ contentVisibility: 'auto', containIntrinsicSize: '160px' }}
                className="card-interactive flashlight-card shadow-layered-md overflow-hidden p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex flex-col gap-3"
              >
                <span aria-hidden="true" className="flashlight-overlay" />
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      aria-hidden="true"
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-[var(--brand-on-primary)] shrink-0 ${
                        isLocal ? 'bg-[var(--brand-primary)]' : 'bg-[var(--brand-accent)]'
                      }`}
                    >
                      {displayAuthor.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex flex-col gap-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[var(--ink-primary)] truncate">
                          {displayAuthor}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] text-[11px] font-medium shrink-0">
                          {t.webUserBadge}
                        </span>
                        <span aria-hidden="true" className="text-[var(--ink-faint)]">·</span>
                        <span className="text-xs font-normal text-[var(--ink-muted)]">
                          {translateRoleLabel(rev.role, lang)}
                        </span>
                      </div>
                      <span className="text-xs font-normal text-[var(--ink-muted)]">
                        {t.forPlace} <span className="text-[var(--ink-body)]">{rev.placeName}</span>{' '}
                        <span aria-hidden="true">·</span> {formatRelativeTimeLabel(rev.time, lang)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-1.5 shrink-0">
                    <div className="flex items-center gap-0.5 self-center" aria-hidden="true">
                      {bubbles.map((b, i) => (
                        <span key={i} className="relative inline-block w-3.5 h-3.5">
                          <Star className="w-3.5 h-3.5 text-[var(--border-strong)] fill-[var(--bg-muted)]" />
                          {b === 'full' && (
                            <Star className="w-3.5 h-3.5 text-[var(--amber-star-stroke)] fill-[var(--amber-star)] absolute inset-0" />
                          )}
                          {b === 'half' && (
                            <span className="absolute inset-y-0 left-0 w-[50%] overflow-hidden">
                              <Star className="w-3.5 h-3.5 text-[var(--amber-star-stroke)] fill-[var(--amber-star)] shrink-0" />
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                    <span className="font-normal text-xs text-[var(--ink-primary)] tabular-nums">
                      {formatRating(rev.rating)} / 5.0
                    </span>
                  </div>
                </div>

                <p className="max-w-[60ch] text-sm font-normal text-[var(--ink-body)] leading-relaxed text-left">
                  &ldquo;{rev.comment}&rdquo;
                </p>

                {/* Rule 5: Edit on the left group, Delete pushed to the far opposite edge */}
                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[var(--border-subtle)] text-xs flex-wrap">
                  <div className="flex flex-wrap items-center gap-2 text-[var(--ink-muted)]">
                    <span className="font-medium text-[11px] text-[var(--brand-accent)]">
                      {revLang === 'vn' ? 'VN' : 'EN'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <a
                      href={singleReviewTabHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`review-open-tab-${rev.id}`}
                      className="btn-tactile rl-btn-sm rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] font-medium inline-flex items-center gap-1 border border-[var(--border-subtle)]"
                    >
                      <span>{t.openMoreInNewTab}</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => onEditReview(rev)}
                        className="btn-tactile rl-btn-sm rounded-lg bg-[var(--brand-soft-bg)] hover:bg-[var(--brand-soft-border)]/45 text-[var(--brand-soft-ink)] font-medium flex items-center gap-1.5 cursor-pointer border border-[var(--brand-soft-border)]"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{lang === 'vn' ? 'Sửa đánh giá' : 'Edit review'}</span>
                      </button>
                    )}
                  </div>

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => onDeleteReview(rev.id)}
                      className="btn-tactile rl-btn-sm ml-auto rounded-lg bg-[var(--danger-soft-bg)] hover:bg-[var(--danger-soft-bg-hover)] text-[var(--danger-soft-ink)] border border-[var(--danger-soft-border)] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{lang === 'vn' ? 'Xóa đánh giá' : 'Delete review'}</span>
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })
        )}

        {/* Open More Reviews in New Tab Bar */}
        {filteredReviews.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <a
              href={moreWebReviewsHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="reviews-show-more-btn"
              className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--brand-accent)] font-medium inline-flex items-center gap-1.5"
            >
              <span>
                {t.openMoreInNewTab} ({remainingCount > 0 ? `+${remainingCount} · ` : ''}{filteredReviews.length})
              </span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>

            {totalAllReviewsCount > filteredReviews.length && (
              <a
                href={allDirectoryReviewsHref}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="reviews-all-new-tab-btn"
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--ink-body)] font-medium inline-flex items-center gap-1.5"
              >
                <span>
                  {t.browsePlaceReviewsNewTab} ({totalAllReviewsCount})
                </span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
