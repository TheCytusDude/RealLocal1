import { Review, ReviewerRole } from '../types';
import { getRatingBubbles, formatRating } from '../utils/directory';

interface TasteLedgerProps {
  reviews: Review[];
  isLoading?: boolean;
  currentUserUid?: string | null;
  activeFilter: 'all' | ReviewerRole;
  onChangeFilter: (filter: 'all' | ReviewerRole) => void;
  onOpenWriteReview: () => void;
  onEditReview: (review: Review) => void;
  onDeleteReview: (reviewId: string) => void;
}

export function TasteLedger({
  reviews,
  isLoading = false,
  currentUserUid,
  activeFilter,
  onChangeFilter,
  onOpenWriteReview,
  onEditReview,
  onDeleteReview
}: TasteLedgerProps) {
  const filteredReviews =
    activeFilter === 'all'
      ? reviews
      : reviews.filter((r) => r.role === activeFilter);

  const allCount = reviews.length;
  const localCount = reviews.filter((r) => r.role === 'Local resident').length;
  const visitorCount = reviews.filter((r) => r.role === 'Visitor').length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[#006d43] font-bold text-xs uppercase tracking-wider">
            Real-Time Community Feed
          </span>
          <h2 className="font-extrabold text-2xl md:text-3xl text-[#1e1b19]">
            Community Reviews
          </h2>
          <p className="text-xs text-[#3d4a41] mt-1">
            Compare authentic perspectives from Hanoi local residents and visiting diners.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenWriteReview}
          data-testid="open-write-review-modal-btn"
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-xs md:text-sm transition-colors flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">rate_review</span>
          <span>Write Review</span>
        </button>
      </div>

      {/* Role Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#f4ece8] rounded-xl border border-[#e9e1dd] w-fit">
        <button
          type="button"
          onClick={() => onChangeFilter('all')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeFilter === 'all'
              ? 'bg-white text-[#1e1b19] shadow-xs'
              : 'text-[#3d4a41] hover:text-[#1e1b19]'
          }`}
        >
          All ({allCount})
        </button>
        <button
          type="button"
          onClick={() => onChangeFilter('Local resident')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeFilter === 'Local resident'
              ? 'bg-white text-[#1e1b19] shadow-xs'
              : 'text-[#3d4a41] hover:text-[#1e1b19]'
          }`}
        >
          Local residents&apos; picks ({localCount})
        </button>
        <button
          type="button"
          onClick={() => onChangeFilter('Visitor')}
          className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
            activeFilter === 'Visitor'
              ? 'bg-white text-[#1e1b19] shadow-xs'
              : 'text-[#3d4a41] hover:text-[#1e1b19]'
          }`}
        >
          Diner reviews ({visitorCount})
        </button>
      </div>

      {/* Reviews Cards List */}
      <div className="flex flex-col gap-4" id="reviews-stream">
        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-5 rounded-2xl bg-white border border-[#eee7e3] animate-pulse space-y-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#e9e1dd]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 w-32 bg-[#e9e1dd] rounded" />
                    <div className="h-3 w-48 bg-[#e9e1dd] rounded" />
                  </div>
                </div>
                <div className="h-4 w-full bg-[#f4ece8] rounded" />
              </div>
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#faf2ee] text-center text-[#6d7a70] text-sm border border-[#e9e1dd] flex flex-col items-center gap-3">
            <span className="material-symbols-outlined text-[40px] text-[#006d43]">reviews</span>
            <p className="font-bold text-[#1e1b19]">Be the first to add a review</p>
            <button
              type="button"
              onClick={onOpenWriteReview}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Write Review
            </button>
          </div>
        ) : (
          filteredReviews.map((rev) => {
            const isLocal = rev.role === 'Local resident';
            const bubbles = getRatingBubbles(rev.rating);
            const displayAuthor = rev.authorName || rev.author || 'Anonymous';
            const isOwner = Boolean(
              rev.isCurrentUser || (currentUserUid && rev.uid === currentUserUid)
            );

            return (
              <div
                key={rev.id}
                data-testid={`review-card-${rev.id}`}
                className="p-5 rounded-2xl bg-white shadow-xs border border-[#eee7e3] flex flex-col gap-3 transition-all hover:shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white shrink-0 ${
                        isLocal ? 'bg-[#00aa6c]' : 'bg-[#276a4b]'
                      }`}
                    >
                      {displayAuthor.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#1e1b19]">{displayAuthor}</span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full font-bold text-[11px] ${
                            isLocal
                              ? 'bg-[#00aa6c]/15 text-[#006d43]'
                              : 'bg-[#e9e1dd] text-[#3d4a41]'
                          }`}
                        >
                          {rev.role}
                        </span>
                      </div>
                      <span className="text-xs text-[#6d7a70]">
                        For: <strong className="text-[#1e1b19]">{rev.placeName}</strong> &bull;{' '}
                        {rev.time}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center gap-1">
                      {bubbles.map((b, i) => (
                        <span
                          key={i}
                          className={`w-2.5 h-2.5 rounded-full inline-block ${
                            b === 'full'
                              ? 'bg-[#00aa6c]'
                              : b === 'half'
                              ? 'bg-[#58de9b]'
                              : 'bg-[#e9e1dd]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-xs text-[#1e1b19]">
                      {formatRating(rev.rating)} / 5.0
                    </span>
                  </div>
                </div>

                <p className="text-sm text-[#3d4a41] leading-relaxed">&ldquo;{rev.comment}&rdquo;</p>

                {isOwner && (
                  <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#f4ece8] text-xs">
                    <button
                      type="button"
                      onClick={() => onEditReview(rev)}
                      className="min-h-[38px] px-3 py-1 rounded-lg bg-[#faf2ee] hover:bg-[#f4ece8] text-[#006d43] font-bold flex items-center gap-1 cursor-pointer border border-[#e9e1dd]"
                    >
                      <span className="material-symbols-outlined text-[14px]">edit</span>
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReview(rev.id)}
                      className="min-h-[38px] px-3 py-1 rounded-lg bg-[#ffdad6]/50 hover:bg-[#ffdad6] text-[#ba1a1a] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">delete</span>
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
