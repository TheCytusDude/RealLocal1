import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Globe, MessageSquare, Pencil, Search, Sparkles, Star, Trash2, X } from 'lucide-react';
import { Language, Place, Review } from '../types';
import { formatRating } from '../utils/directory';
import { getTranslations, translateRoleLabel } from '../utils/i18n';
import {
  classifyReviewLanguage,
  computeReviewTierCounts,
  ReviewRatingFilter,
  ReviewSortOrder,
  sortAndFilterReviews
} from '../utils/scraplingGmaps';

export interface ReviewPopoutTarget {
  open: boolean;
  mode: 'single' | 'place' | 'all';
  placeId?: string;
  reviewId?: string;
}

interface ReviewPopoutModalProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  target: ReviewPopoutTarget;
  places: Place[];
  reviews: Review[];
  currentUserUid?: string | null;
  onClose: () => void;
  onOpenWriteReview: (placeId?: string) => void;
  onEditReview: (review: Review) => void;
  onDeleteReview: (reviewId: string) => void;
}

function renderStarRow(rating: number) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const diff = rating - (starIndex - 1);
        const filled = diff >= 0.75;
        const half = diff >= 0.25 && diff < 0.75;
        return (
          <span key={starIndex} className="relative inline-block w-3.5 h-3.5">
            <Star className="w-3.5 h-3.5 text-[#d6ccc6] fill-[#e5ece7]" />
            {filled && (
              <Star className="w-3.5 h-3.5 text-[#e08e00] fill-[#f59e0b] absolute inset-0" />
            )}
            {half && (
              <span className="absolute inset-y-0 left-0 w-[50%] overflow-hidden">
                <Star className="w-3.5 h-3.5 text-[#e08e00] fill-[#f59e0b] shrink-0" />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

export function ReviewPopoutModal({
  lang,
  onChangeLang,
  target,
  places,
  reviews,
  currentUserUid,
  onClose,
  onOpenWriteReview,
  onEditReview,
  onDeleteReview
}: ReviewPopoutModalProps) {
  const t = getTranslations(lang).reviews;
  const tModal = getTranslations(lang).popoutModal;
  const shouldReduceMotion = useReducedMotion();

  const [placeFilter, setPlaceFilter] = useState<string>(target.placeId || '');
  const [focusedId, setFocusedId] = useState<string>(target.reviewId || '');
  const [sortBy, setSortBy] = useState<ReviewSortOrder>('recent');
  const [ratingFilter, setRatingFilter] = useState<ReviewRatingFilter>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    if (!target.open) return;
    setPlaceFilter(target.mode === 'all' ? '' : target.placeId || '');
    setFocusedId(target.mode === 'single' ? target.reviewId || '' : '');
    setSortBy('recent');
    setRatingFilter('all');
    setSearchTerm('');
  }, [target.open, target.mode, target.placeId, target.reviewId]);

  useEffect(() => {
    if (!target.open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [target.open, onClose]);

  if (!target.open) return null;

  const activePlaces = places.filter((p) => !p.isPlaceholder && p.name.trim().length > 0);
  const focusedReview = focusedId ? reviews.find((r) => r.id === focusedId) : undefined;

  const placeScoped = placeFilter
    ? reviews.filter((r) => r.placeId === placeFilter)
    : reviews;

  const langScoped = placeScoped.filter((r) => classifyReviewLanguage(r.comment) === lang);
  const tierCounts = computeReviewTierCounts(langScoped);

  const queryLower = searchTerm.trim().toLowerCase();
  const sortedReviews = sortAndFilterReviews(placeScoped, {
    sortBy,
    ratingFilter,
    languageFilter: lang
  }).filter((rev) => {
    if (!queryLower) return true;
    return (
      rev.comment.toLowerCase().includes(queryLower) ||
      rev.placeName.toLowerCase().includes(queryLower) ||
      (rev.authorName || rev.author || '').toLowerCase().includes(queryLower)
    );
  });

  const sectionHeading = lang === 'vn' ? t.vnSectionTitle : t.enSectionTitle;

  return (
    <AnimatePresence>
      <motion.div
        key="review-popout-backdrop"
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
        className="fixed inset-0 z-[70] bg-[#141a17]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-popout-title"
        data-testid="review-popout-modal"
      >
        <motion.div
          initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.985 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="bg-[#f8faf9] rounded-3xl max-w-4xl w-full shadow-beautiful-lg border border-[#dde5e0] my-4 max-h-[90vh] flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Pop-out Header */}
          <div className="bg-white px-5 sm:px-6 py-4 border-b border-[#dde5e0] flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e6f4ee] text-[#006d43] text-[11px] font-extrabold">
                  <Globe className="w-3 h-3" aria-hidden="true" />
                  <span>{lang === 'vn' ? t.langVn : t.langEn}</span>
                </span>
                <span className="text-[11px] font-bold text-[#525e55] tabular-nums">
                  {sortedReviews.length} {tModal.totalCountLabel}
                </span>
              </div>
              <h2
                id="review-popout-title"
                className="font-extrabold text-lg sm:text-xl text-[#141a17] truncate"
              >
                {sectionHeading}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div
                role="group"
                aria-label="Language mode"
                className="cc-capsule-track inline-flex p-0.5 rounded-lg bg-[#e4ebe6] border border-[#e3d9d3]"
              >
                <button
                  type="button"
                  data-testid="popout-lang-en"
                  onClick={() => onChangeLang('en')}
                  className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-xs font-extrabold cursor-pointer ${
                    lang === 'en' ? 'bg-[#141a17] text-white' : 'text-[#525e55] hover:text-[#141a17]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  data-testid="popout-lang-vn"
                  onClick={() => onChangeLang('vn')}
                  className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-xs font-extrabold cursor-pointer ${
                    lang === 'vn' ? 'bg-[#141a17] text-white' : 'text-[#525e55] hover:text-[#141a17]'
                  }`}
                >
                  VN
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWriteReview(placeFilter || activePlaces[0]?.id || 'place-1');
                }}
                className="cc-plunger-btn hidden sm:inline-flex min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.writeReview}</span>
              </button>

              <button
                type="button"
                data-testid="review-popout-close-btn"
                onClick={onClose}
                aria-label={tModal.close}
                className="btn-tactile min-w-[40px] min-h-[40px] rounded-full bg-[#eaf0ec] hover:bg-[#dde5e0] text-[#141a17] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4">
            {/* Focused Individual Review Spotlight */}
            {focusedReview && (
              <div
                data-testid="popout-focused-review"
                className="p-4 sm:p-5 rounded-2xl bg-[#f3fbf6] border-2 border-[#007a4b]/35 flex flex-col gap-2.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#007a4b] text-white text-[11px] font-extrabold">
                      <Sparkles className="w-3 h-3" aria-hidden="true" />
                      <span>{tModal.focusBadge}</span>
                    </span>
                    <span className="font-bold text-sm text-[#141a17]">
                      {focusedReview.authorName || focusedReview.author || t.verifiedDiner}
                    </span>
                    <span className="text-xs font-semibold text-[#006d43]">
                      · {translateRoleLabel(focusedReview.role, lang)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {renderStarRow(focusedReview.rating)}
                    <span className="font-extrabold text-xs text-[#006d43] tabular-nums">
                      {formatRating(focusedReview.rating)} / 5.0
                    </span>
                  </div>
                </div>
                <p className="text-sm text-[#141a17] leading-relaxed">
                  &ldquo;{focusedReview.comment}&rdquo;
                </p>
                <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-[#525e55]">
                  <span>
                    {t.forPlace} <strong className="text-[#141a17]">{focusedReview.placeName}</strong> ·{' '}
                    {focusedReview.time}
                  </span>
                  <button
                    type="button"
                    data-testid="popout-clear-focus-btn"
                    onClick={() => {
                      setFocusedId('');
                      setPlaceFilter('');
                    }}
                    className="font-bold text-[#006d43] hover:underline cursor-pointer"
                  >
                    {tModal.clearFocus}
                  </button>
                </div>
              </div>
            )}

            {/* Filter & Search Bar */}
            <div className="p-3.5 rounded-2xl bg-white border border-[#dde5e0] flex flex-col gap-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5 relative flex items-center">
                  <Search
                    className="w-4 h-4 text-[#525e55] absolute left-3 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    data-testid="popout-search-input"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={tModal.searchPlaceholder}
                    className="w-full min-h-[38px] pl-9 pr-3 rounded-xl bg-[#f2f5f3] text-xs font-semibold text-[#141a17] placeholder:text-[#525e55] border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                  />
                </div>

                <div className="sm:col-span-4">
                  <select
                    aria-label={t.forPlace}
                    data-testid="popout-place-select"
                    value={placeFilter}
                    onChange={(e) => setPlaceFilter(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs font-bold border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
                  >
                    <option value="">{tModal.allSpots}</option>
                    {activePlaces.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.pinNumber} {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <select
                    aria-label={t.sortLabel}
                    data-testid="popout-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as ReviewSortOrder)}
                    className="w-full min-h-[38px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs font-bold border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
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
                      data-testid={`popout-tier-${tier.id}`}
                      aria-pressed={active}
                      onClick={() => setRatingFilter(tier.id)}
                      className={`min-h-[30px] px-2.5 py-0.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer border ${
                        active
                          ? tier.id === 'low'
                            ? 'bg-[#8c2d19] text-white border-[#8c2d19]'
                            : 'bg-[#007a4b] text-white border-[#007a4b]'
                          : 'bg-[#f2f5f3] text-[#3d4a41] border-[#dde5e0] hover:border-[#007a4b]/40'
                      }`}
                    >
                      {tier.label} ({tier.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Review Cards Grid */}
            {sortedReviews.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white text-center text-sm text-[#525e55] border border-[#dde5e0] flex flex-col items-center gap-3">
                <p className="font-semibold">{tModal.noMatches}</p>
                <button
                  type="button"
                  onClick={() => {
                    setPlaceFilter('');
                    setRatingFilter('all');
                    setSearchTerm('');
                  }}
                  className="btn-tactile px-4 py-2 rounded-xl bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#006d43] border border-[#dde5e0] text-xs font-bold cursor-pointer"
                >
                  {tModal.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {sortedReviews.map((rev) => {
                  const revLang = classifyReviewLanguage(rev.comment);
                  const displayAuthor = rev.authorName || rev.author || t.verifiedDiner;
                  const isLocal = rev.role === 'Local resident';
                  const isFocused = rev.id === focusedId;
                  const isOwner = Boolean(
                    currentUserUid && (rev.isCurrentUser || rev.uid === currentUserUid)
                  );

                  return (
                    <article
                      key={`popout-${rev.id}`}
                      data-testid={`popout-review-card-${rev.id}`}
                      className={`p-4 rounded-2xl bg-white border flex flex-col gap-2.5 transition-colors ${
                        isFocused
                          ? 'border-[#007a4b] ring-2 ring-[#00aa6c]/30'
                          : 'border-[#dde5e0]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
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
                              <span className="font-bold text-sm text-[#141a17] truncate">
                                {displayAuthor}
                              </span>
                              <span
                                className={`text-xs font-semibold ${
                                  isLocal ? 'text-[#006d43]' : 'text-[#525e55]'
                                }`}
                              >
                                · {translateRoleLabel(rev.role, lang)}
                              </span>
                            </div>
                            <span className="text-xs text-[#525e55]">
                              {t.forPlace} <strong className="text-[#141a17]">{rev.placeName}</strong>{' '}
                              · {rev.time}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {renderStarRow(rev.rating)}
                          <span className="font-bold text-xs text-[#141a17] tabular-nums">
                            {formatRating(rev.rating)}
                          </span>
                        </div>
                      </div>

                      <p className="max-w-[52ch] text-sm text-[#3d4a41] leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>

                      {isOwner && (
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#eaf0ec]">
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onEditReview(rev);
                            }}
                            className="btn-tactile min-h-[32px] px-2.5 py-1 rounded-lg bg-[#f2f5f3] hover:bg-[#eaf0ec] text-[#006d43] text-xs font-bold inline-flex items-center gap-1 cursor-pointer border border-[#dde5e0]"
                          >
                            <Pencil className="w-3 h-3" aria-hidden="true" />
                            <span>{t.edit}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteReview(rev.id)}
                            className="btn-tactile min-h-[32px] px-2.5 py-1 rounded-lg bg-[#ffdad6]/50 hover:bg-[#ffdad6] text-[#ba1a1a] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>{t.delete}</span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
