import { useState, useEffect } from 'react';
import { ArrowLeft, ExternalLink, Globe, MessageSquare, Moon, Search, Star, Sun } from 'lucide-react';
import { Language, Place, Review } from '../types';
import { buildGoogleMapsPlaceUrl, formatRating, getRatingBubbles } from '../utils/directory';
import {
  formatRelativeTimeLabel,
  getTranslations,
  toSentenceCaseLabel,
  translateRoleLabel
} from '../utils/i18n';
import {
  classifyReviewLanguage,
  computeReviewTierCounts,
  isWebUserReview,
  prioritizeWebUserReviews,
  ReviewLanguageFilter,
  ReviewRatingFilter,
  ReviewSortOrder,
  ReviewSourceFilter,
  sortAndFilterReviews
} from '../utils/scraplingGmaps';

interface ReviewsTabViewProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  places: Place[];
  reviews: Review[];
  initialLanguageFilter: ReviewLanguageFilter;
  initialSourceFilter?: ReviewSourceFilter;
  initialPlaceId: string;
  focusedReviewId: string;
  onOpenWriteReview: (placeId: string) => void;
}

export function ReviewsTabView({
  lang,
  onChangeLang,
  theme = 'light',
  onToggleTheme,
  places,
  reviews,
  initialLanguageFilter,
  initialSourceFilter = 'all',
  initialPlaceId,
  focusedReviewId,
  onOpenWriteReview
}: ReviewsTabViewProps) {
  const t = getTranslations(lang).reviews;
  const tModal = getTranslations(lang).popoutModal;
  const [placeFilter, setPlaceFilter] = useState<string>(initialPlaceId);
  const [sourceFilter, setSourceFilter] = useState<ReviewSourceFilter>(initialSourceFilter);
  const [reviewLang, setReviewLang] = useState<ReviewLanguageFilter>(initialLanguageFilter);
  const [sortBy, setSortBy] = useState<ReviewSortOrder>('recent');
  const [ratingFilter, setRatingFilter] = useState<ReviewRatingFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    setSourceFilter(initialSourceFilter);
  }, [initialSourceFilter]);

  useEffect(() => {
    setReviewLang(initialLanguageFilter);
  }, [initialLanguageFilter]);

  const activePlaces = places.filter((p) => !p.isPlaceholder);
  const selectedPlaceObj = placeFilter
    ? activePlaces.find((p) => p.id === placeFilter)
    : undefined;
  const focusedReview = focusedReviewId
    ? reviews.find((r) => r.id === focusedReviewId)
    : undefined;

  const placeScopedReviews = placeFilter
    ? reviews.filter((r) => r.placeId === placeFilter)
    : reviews;

  const webUserCount = placeScopedReviews.filter((r) => isWebUserReview(r)).length;
  const placeDishCount = placeScopedReviews.length - webUserCount;

  const sourceScoped =
    sourceFilter === 'web-user'
      ? placeScopedReviews.filter((r) => isWebUserReview(r))
      : sourceFilter === 'google-maps'
      ? placeScopedReviews.filter((r) => !isWebUserReview(r))
      : prioritizeWebUserReviews(placeScopedReviews);

  const languageScoped =
    reviewLang === 'all'
      ? sourceScoped
      : sourceScoped.filter((r) => classifyReviewLanguage(r.comment) === reviewLang);

  const tierCounts = computeReviewTierCounts(languageScoped);
  const sorted = sortAndFilterReviews(sourceScoped, {
    sortBy,
    ratingFilter,
    languageFilter: reviewLang
  });
  const prioritized =
    sourceFilter === 'all' && sortBy === 'recent'
      ? prioritizeWebUserReviews(sorted)
      : sorted;

  const q = searchQuery.trim().toLowerCase();
  const filteredReviews = q
    ? prioritized.filter(
        (rev) =>
          rev.comment.toLowerCase().includes(q) ||
          rev.placeName.toLowerCase().includes(q) ||
          (rev.authorName || rev.author || '').toLowerCase().includes(q)
      )
    : prioritized;

  const hasActiveFilters =
    sourceFilter !== 'all' ||
    reviewLang !== 'all' ||
    ratingFilter !== 'all' ||
    placeFilter !== '' ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setSourceFilter('all');
    setReviewLang('all');
    setRatingFilter('all');
    setPlaceFilter('');
    setSearchQuery('');
    setSortBy('recent');
  };

  const pageHeading =
    sourceFilter === 'web-user'
      ? `${t.heading} — ${t.sourceWebUsersTab}`
      : sourceFilter === 'google-maps'
      ? `${t.placeDishReviewsTitle}${selectedPlaceObj ? ` · ${selectedPlaceObj.name}` : ''}`
      : `${t.heading}${selectedPlaceObj ? ` · ${selectedPlaceObj.name}` : ''}`;

  const themeToggleLabel =
    theme === 'dark'
      ? lang === 'vn'
        ? 'Chuyển sang giao diện sáng'
        : 'Switch to light mode'
      : lang === 'vn'
      ? 'Chuyển sang giao diện tối'
      : 'Switch to dark mode';

  return (
    <div
      data-testid="reviews-standalone-tab-view"
      className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]"
    >
      <a href="#reviews-main-content" className="skip-link">
        {lang === 'vn' ? 'Chuyển đến nội dung chính' : 'Skip to main content'}
      </a>

      {/* Standalone Header Bar */}
      <header className="apple-material-chrome sticky top-0 z-40 border-b border-[var(--border-subtle)] shadow-layered-sm">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 min-w-0">
          <a
            href="/"
            data-testid="reviews-tab-back-link"
            className="btn-tactile rl-btn-sm rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium inline-flex items-center gap-1.5 min-w-0 shrink whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0" aria-hidden="true" />
            <span className="truncate">{t.backToDirectory}</span>
          </a>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                data-testid="theme-toggle-btn"
                onClick={onToggleTheme}
                aria-label={themeToggleLabel}
                title={themeToggleLabel}
                className="apple-icon-hit btn-tactile h-8 w-8 rounded-lg bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] text-[var(--ink-primary)] flex items-center justify-center cursor-pointer transition-colors"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[var(--amber-accent-ink)]" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-[var(--ink-body)]" aria-hidden="true" />
                )}
              </button>
            )}

            <div className="flex items-center p-0.5 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-xs font-medium">
              <button
                type="button"
                data-testid="standalone-header-lang-en"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  lang === 'en'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-layered-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                data-testid="standalone-header-lang-vn"
                onClick={() => onChangeLang('vn')}
                className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                  lang === 'vn'
                    ? 'bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-layered-sm'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                VN
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenWriteReview(placeFilter || activePlaces[0]?.id || 'place-1')}
              aria-label={lang === 'vn' ? 'Viết đánh giá' : 'Write a review'}
              className="btn-tactile rl-btn-sm rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-layered-sm shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{lang === 'vn' ? 'Viết đánh giá' : 'Write a review'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="reviews-main-content" tabIndex={-1} className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-10 flex-1 flex flex-col gap-6 outline-none">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="text-left">
            <span className="text-xs font-normal text-[var(--brand-accent)] inline-flex items-center gap-1">
              {t.liveSync}
            </span>
            <h1 className="mt-2 font-bold text-2xl sm:text-3xl text-[var(--ink-primary)] leading-[1.1]">
              {pageHeading}
            </h1>
            <p className="mt-3.5 text-sm font-normal text-[var(--ink-muted)] max-w-2xl leading-relaxed text-left">
              {t.webUsersPriorityNote}
            </p>
          </div>

          {selectedPlaceObj && (
            <a
              href={buildGoogleMapsPlaceUrl(selectedPlaceObj)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--brand-accent)] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 whitespace-nowrap"
            >
              <span>{t.openGoogleMapsReviews}</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* Focused Review Spotlight */}
        {focusedReview && (
          <div
            data-testid="standalone-focused-review"
            className="p-5 rounded-2xl bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] flex flex-col gap-3 shadow-layered-sm text-left"
          >
            <div className="flex items-baseline justify-between gap-2 flex-wrap">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-[var(--brand-primary)] text-[var(--brand-on-primary)] text-[11px] font-medium self-center">
                  {isWebUserReview(focusedReview)
                    ? t.webUserBadge
                    : classifyReviewLanguage(focusedReview.comment) === 'vn'
                    ? 'VN'
                    : 'EN'}
                </span>
                <span className="font-bold text-sm">
                  {focusedReview.authorName || focusedReview.author}
                </span>
                <span className="text-xs font-normal opacity-85">
                  · {toSentenceCaseLabel(translateRoleLabel(focusedReview.role, lang), lang)}
                </span>
              </div>
              <span className="font-normal text-xs tabular-nums inline-flex items-baseline gap-1">
                <Star className="w-3.5 h-3.5 self-center fill-[var(--amber-star)] text-[var(--amber-star-stroke)]" aria-hidden="true" />
                {formatRating(focusedReview.rating)} / 5.0
              </span>
            </div>
            <p className="text-sm font-normal leading-relaxed">
              &ldquo;{focusedReview.comment}&rdquo;
            </p>
            <span className="text-xs font-normal opacity-80">
              {t.forPlace} {focusedReview.placeName} · {formatRelativeTimeLabel(focusedReview.time, lang)}
            </span>
          </div>
        )}

        {/* Source Tabs + Search + Spot / Sort / Language / Rating Filters */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-layered-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Source Separation Switcher */}
            <div
              role="tablist"
              aria-label={t.heading}
              className="inline-flex flex-wrap items-center p-0.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)] gap-0.5"
            >
              {(
                [
                  { id: 'all', label: `${t.sourceAllTab} (${placeScopedReviews.length})` },
                  { id: 'web-user', label: `${t.sourceWebUsersTab} (${webUserCount})` },
                  { id: 'google-maps', label: `${t.sourcePlaceDishTab} (${placeDishCount})` }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={sourceFilter === tab.id}
                  data-testid={`standalone-source-${tab.id}`}
                  onClick={() => setSourceFilter(tab.id)}
                  className={`rl-btn-sm rounded-lg font-medium cursor-pointer transition-colors ${
                    sourceFilter === tab.id
                      ? 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] shadow-layered-sm'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Language Scope */}
            <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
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

          {/* Visible Labels Above All 3 Filter Inputs (Rule 11) */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-5 flex flex-col gap-1.5">
              <label
                htmlFor="standalone-search-input"
                className="text-xs font-medium text-[var(--ink-muted)]"
              >
                {lang === 'vn' ? 'Tìm kiếm đánh giá' : 'Search reviews'}
              </label>
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-[var(--ink-muted)] absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="standalone-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tModal.searchPlaceholder}
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[var(--bg-subtle)] text-base sm:text-xs font-normal text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
                />
              </div>
            </div>

            <div className="sm:col-span-4 flex flex-col gap-1.5">
              <label
                htmlFor="standalone-place-select"
                className="text-xs font-medium text-[var(--ink-muted)]"
              >
                {lang === 'vn' ? 'Lọc theo quán' : 'Filter by spot'}
              </label>
              <select
                id="standalone-place-select"
                data-testid="standalone-place-select"
                value={placeFilter}
                onChange={(e) => setPlaceFilter(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-base sm:text-xs font-normal border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)] cursor-pointer"
              >
                <option value="">{t.allPlacesLabel}</option>
                {activePlaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.pinNumber} {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3 flex flex-col gap-1.5">
              <label
                htmlFor="standalone-sort-select"
                className="text-xs font-medium text-[var(--ink-muted)]"
              >
                {t.sortLabel}
              </label>
              <select
                id="standalone-sort-select"
                data-testid="standalone-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ReviewSortOrder)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-base sm:text-xs font-normal border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)] cursor-pointer"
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
                  className={`rl-btn-sm rounded-lg tabular-nums cursor-pointer border transition-colors ${
                    active
                      ? tier.id === 'low'
                        ? 'bg-[var(--danger-primary)] text-[var(--danger-on-primary)] border-[var(--danger-primary)] font-medium'
                        : 'bg-[var(--brand-primary)] text-[var(--brand-on-primary)] border-[var(--brand-primary)] font-medium'
                      : 'bg-[var(--bg-subtle)] text-[var(--ink-body)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-normal'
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
          <div className="p-7 rounded-2xl bg-[var(--bg-surface)] text-left text-sm text-[var(--ink-muted)] border border-[var(--border-subtle)] shadow-layered-sm flex flex-col items-start gap-3.5">
            <h2 className="font-bold text-lg text-[var(--ink-primary)] leading-[1.1]">
              {sourceFilter === 'web-user' ? t.webUserEmptyTitle : t.noLangMatches}
            </h2>
            <p className="text-sm font-normal text-[var(--ink-muted)] max-w-lg leading-relaxed">
              {t.webUserEmptyBody}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                >
                  {lang === 'vn' ? 'Đặt lại bộ lọc' : 'Reset filters'}
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenWriteReview(placeFilter || activePlaces[0]?.id || 'place-1')}
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-[var(--brand-on-primary)] font-medium cursor-pointer shadow-layered-sm"
              >
                {lang === 'vn' ? 'Viết đánh giá' : 'Write a review'}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReviews.map((rev) => {
              const revLang = classifyReviewLanguage(rev.comment);
              const isWeb = isWebUserReview(rev);
              const bubbles = getRatingBubbles(rev.rating);
              const displayAuthor = rev.authorName || rev.author || t.verifiedDiner;

              return (
                <article
                  key={`tab-${rev.id}`}
                  data-testid={`standalone-review-card-${rev.id}`}
                  style={{ contentVisibility: 'auto', containIntrinsicSize: '150px' }}
                  className={`p-4 sm:p-5 rounded-2xl bg-[var(--bg-surface)] border shadow-layered-sm flex flex-col gap-3 text-left ${
                    isWeb
                      ? 'border-[var(--brand-primary)]/45 ring-1 ring-[var(--brand-primary)]/15'
                      : 'border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium shrink-0 mt-0.5 border ${
                          isWeb
                            ? 'bg-[var(--brand-primary)] border-transparent text-[var(--brand-on-primary)]'
                            : revLang === 'vn'
                            ? 'bg-[var(--danger-soft-bg)] border-[var(--danger-soft-border)] text-[var(--danger-soft-ink)]'
                            : 'bg-[var(--brand-soft-bg)] border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)]'
                        }`}
                      >
                        {isWeb ? t.webUserBadge : revLang === 'vn' ? 'VN' : 'EN'}
                      </span>
                      <div className="min-w-0 flex flex-col gap-0.5">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="font-bold text-sm text-[var(--ink-primary)]">
                            {displayAuthor}
                          </span>
                          <span className="text-xs font-normal text-[var(--ink-muted)]">
                            · {toSentenceCaseLabel(translateRoleLabel(rev.role, lang), lang)}
                          </span>
                        </div>
                        <span className="text-xs font-normal text-[var(--ink-muted)]">
                          {t.forPlace} <span className="text-[var(--ink-body)]">{rev.placeName}</span> ·{' '}
                          {formatRelativeTimeLabel(rev.time, lang)}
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

                  <p className="max-w-[58ch] text-sm font-normal text-[var(--ink-body)] leading-relaxed text-left">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
