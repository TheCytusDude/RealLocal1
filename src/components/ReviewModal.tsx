import { useState, useEffect } from 'react';
import { Place, Review, ReviewerRole } from '../types';
import { REVIEW_CONSTRAINTS } from '../firebase';
import { clampRating, formatRating } from '../utils/directory';

export interface ReviewFormPayload {
  placeId: string;
  placeName: string;
  authorName: string;
  role: ReviewerRole;
  rating: number;
  comment: string;
}

interface ReviewModalProps {
  isOpen: boolean;
  places: Place[];
  preselectedPlaceId?: string;
  editingReview?: Review | null;
  defaultAuthorName?: string;
  onClose: () => void;
  onSave: (payload: ReviewFormPayload, editingReviewId?: string) => Promise<void>;
}

export function ReviewModal({
  isOpen,
  places,
  preselectedPlaceId,
  editingReview,
  defaultAuthorName = 'Anonymous',
  onClose,
  onSave
}: ReviewModalProps) {
  const [placeId, setPlaceId] = useState<string>(preselectedPlaceId || places[0]?.id || 'place-1');
  const [role, setRole] = useState<ReviewerRole>('Local resident');
  const [rating, setRating] = useState<number>(4.5);
  const [authorName, setAuthorName] = useState<string>(defaultAuthorName);
  const [comment, setComment] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (editingReview) {
      setPlaceId(editingReview.placeId);
      setRole(editingReview.role);
      setRating(clampRating(editingReview.rating));
      setAuthorName(editingReview.authorName || editingReview.author || defaultAuthorName);
      setComment(editingReview.comment);
    } else {
      const targetId = preselectedPlaceId || places[0]?.id || 'place-1';
      const targetPlace = places.find((p) => p.id === targetId);
      setPlaceId(targetId);
      setRole('Local resident');
      setRating(targetPlace ? clampRating(targetPlace.rating) : 4.5);
      setAuthorName(defaultAuthorName || 'Anonymous');
      setComment('');
    }
  }, [isOpen, editingReview, preselectedPlaceId, places, defaultAuthorName]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedComment = comment.trim().slice(0, REVIEW_CONSTRAINTS.COMMENT_MAX_LEN);
    const trimmedAuthor =
      authorName.trim().slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN) || 'Anonymous';

    if (!trimmedComment) {
      setErrorMessage('Please enter your review and tasting observation.');
      return;
    }

    const selectedPlace = places.find((p) => p.id === placeId);
    const targetPlaceName = selectedPlace ? selectedPlace.name : 'Hoàn Kiếm Stall';

    setIsSaving(true);
    try {
      await onSave(
        {
          placeId,
          placeName: targetPlaceName,
          authorName: trimmedAuthor,
          role,
          rating: clampRating(rating),
          comment: trimmedComment
        },
        editingReview?.id
      );
      onClose();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to save review right now. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1e1b19]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      data-testid="review-modal"
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-[#e9e1dd] my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#f4ece8]">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#00aa6c]/15 text-[#006d43] font-bold text-xs mb-1">
              <span className="material-symbols-outlined text-[14px]">rate_review</span>
              Community Taste Ledger
            </span>
            <h3 id="review-modal-title" className="font-extrabold text-xl sm:text-2xl text-[#1e1b19]">
              {editingReview ? 'Edit Your Taste Review' : 'Write a Community Review'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close review modal"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] flex items-center justify-center text-[#1e1b19] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-[#ffdad6] text-[#ba1a1a] text-xs font-bold border border-[#ba1a1a]/20 flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {/* Target Spot Select */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-review-place-select" className="text-xs font-bold text-[#1e1b19]">
              Target Hoàn Kiếm Spot
            </label>
            <select
              id="modal-review-place-select"
              value={placeId}
              onChange={(e) => setPlaceId(e.target.value)}
              disabled={Boolean(editingReview)}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer disabled:opacity-60"
            >
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.featuredDish || p.vietnameseDish})
                </option>
              ))}
            </select>
          </div>

          {/* Self-Declared Identity */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-bold text-[#1e1b19]">Your Perspective</span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('Local resident')}
                className={`min-h-[48px] p-3 rounded-xl text-left transition-colors cursor-pointer border flex items-center gap-2.5 ${
                  role === 'Local resident'
                    ? 'bg-[#00aa6c]/10 border-[#00aa6c] ring-1 ring-[#00aa6c]'
                    : 'bg-[#faf2ee] border-[#e9e1dd] hover:bg-[#f4ece8]'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] text-[#006d43]">home_pin</span>
                <div>
                  <div className="text-xs font-bold text-[#1e1b19]">Local resident</div>
                  <div className="text-[10px] text-[#6d7a70]">Lives in Hanoi</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setRole('Visitor')}
                className={`min-h-[48px] p-3 rounded-xl text-left transition-colors cursor-pointer border flex items-center gap-2.5 ${
                  role === 'Visitor'
                    ? 'bg-[#00aa6c]/10 border-[#00aa6c] ring-1 ring-[#00aa6c]'
                    : 'bg-[#faf2ee] border-[#e9e1dd] hover:bg-[#f4ece8]'
                }`}
              >
                <span className="material-symbols-outlined text-[20px] text-[#006d43]">luggage</span>
                <div>
                  <div className="text-xs font-bold text-[#1e1b19]">Visitor</div>
                  <div className="text-[10px] text-[#6d7a70]">Diner / Traveler</div>
                </div>
              </button>
            </div>
          </div>

          {/* 0.0 - 5.0 Rating Scale */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label htmlFor="modal-review-rating-slider" className="text-xs font-bold text-[#1e1b19]">
                Rating Scale (0.0 to 5.0)
              </label>
              <span className="text-xs font-extrabold text-[#006d43]" data-testid="modal-rating-display">
                {formatRating(rating)} / 5.0
              </span>
            </div>
            <div className="flex items-center gap-3">
              <input
                id="modal-review-rating-slider"
                type="range"
                min="0"
                max="5"
                step="0.1"
                value={rating}
                onChange={(e) => setRating(clampRating(Number(e.target.value)))}
                className="flex-1 accent-[#00aa6c] cursor-pointer h-2 rounded-lg"
                aria-label="Rating from 0.0 to 5.0"
              />
              <input
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={rating}
                onChange={(e) => setRating(clampRating(Number(e.target.value)))}
                aria-label="Exact rating score between 0.0 and 5.0"
                className="w-20 min-h-[40px] px-2.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] font-extrabold text-xs border border-[#e9e1dd] text-center focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[0.0, 1.0, 2.0, 3.0, 4.0, 4.5, 5.0].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setRating(val)}
                  aria-label={`Rate ${val.toFixed(1)} out of 5.0`}
                  className={`min-w-[44px] min-h-[38px] px-2.5 rounded-xl flex items-center justify-center font-bold text-xs transition-all cursor-pointer border ${
                    Math.abs(rating - val) < 0.05
                      ? 'bg-[#00aa6c] text-white border-[#00aa6c] shadow-xs'
                      : 'bg-[#faf2ee] text-[#3d4a41] border-[#e9e1dd] hover:bg-[#f4ece8]'
                  }`}
                >
                  ● {val.toFixed(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Author Name */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-review-author" className="text-xs font-bold text-[#1e1b19]">
              Display Name (or Anonymous)
            </label>
            <input
              id="modal-review-author"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              maxLength={REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN}
              placeholder="e.g. Nguyễn Minh Tuấn or Anonymous"
              className="min-h-[44px] px-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
            />
          </div>

          {/* Review Comment */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-review-comment" className="text-xs font-bold text-[#1e1b19]">
              Tasting Notes &amp; Review *
            </label>
            <textarea
              id="modal-review-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={REVIEW_CONSTRAINTS.COMMENT_MAX_LEN}
              placeholder="Share broth balance, herb freshness, portion value, or best hour to visit..."
              className="p-3.5 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] resize-none"
              required
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#f4ece8] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#f4ece8] hover:bg-[#e9e1dd] text-[#1e1b19] font-bold text-sm transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#00aa6c] hover:bg-[#006d43] disabled:opacity-60 text-white font-bold text-sm transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {isSaving ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[18px]">send</span>
                  <span>{editingReview ? 'Save Changes' : 'Publish Review'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
