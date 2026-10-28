import { useState, useEffect } from 'react';
import { Place, ReviewerRole, Review } from '../types';
import { REVIEW_CONSTRAINTS } from '../firebase';
import { clampRating, formatRating } from '../utils/directory';

interface TasteNoteFormProps {
  places: Place[];
  selectedPlaceId: string;
  isGoogleAuth: boolean;
  userDisplayName?: string | null;
  onSubmitReview: (
    newReview: Omit<Review, 'id' | 'time' | 'isCurrentUser' | 'authorName'>
  ) => void;
}

export function TasteNoteForm({
  places,
  selectedPlaceId,
  isGoogleAuth,
  userDisplayName,
  onSubmitReview
}: TasteNoteFormProps) {
  const [placeId, setPlaceId] = useState<string>(selectedPlaceId);
  const [role, setRole] = useState<ReviewerRole>(isGoogleAuth ? 'Local resident' : 'Visitor');
  const [rating, setRating] = useState<number>(4.5);
  const [authorName, setAuthorName] = useState<string>(
    isGoogleAuth ? userDisplayName || 'Hùng Nguyễn (Hàng Bạc)' : 'Hanoi Food Explorer'
  );
  const [comment, setComment] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Keep target spot synced if parent changes selectedPlaceId
  useEffect(() => {
    if (selectedPlaceId) {
      setPlaceId(selectedPlaceId);
      const selected = places.find((p) => p.id === selectedPlaceId);
      if (selected) {
        setRating(clampRating(selected.rating));
      }
    }
  }, [selectedPlaceId, places]);

  // Sync author name if Google Auth changes
  useEffect(() => {
    if (isGoogleAuth) {
      setAuthorName(
        (userDisplayName || 'Hùng Nguyễn (Hàng Bạc)').slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN)
      );
      setRole('Local resident');
    } else {
      setAuthorName('Hanoi Food Explorer');
    }
  }, [isGoogleAuth, userDisplayName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedComment = comment.trim().slice(0, REVIEW_CONSTRAINTS.COMMENT_MAX_LEN);
    const trimmedAuthor = authorName.trim().slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN);

    if (!trimmedComment) {
      setErrorMessage('Please enter tasting notes or observation.');
      return;
    }
    if (!trimmedAuthor) {
      setErrorMessage('Please enter your name or alias.');
      return;
    }
    if (!REVIEW_CONSTRAINTS.ID_PATTERN.test(placeId)) {
      setErrorMessage('Invalid target restaurant identifier.');
      return;
    }

    setErrorMessage('');
    const place = places.find((p) => p.id === placeId);
    onSubmitReview({
      placeId: placeId.slice(0, REVIEW_CONSTRAINTS.PLACE_ID_MAX_LEN),
      placeName: (place ? place.name : 'Hoàn Kiếm Stall').slice(
        0,
        REVIEW_CONSTRAINTS.PLACE_NAME_MAX_LEN
      ),
      author: trimmedAuthor,
      role,
      rating: clampRating(rating),
      comment: trimmedComment
    });

    setComment('');
  };

  return (
    <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-md border border-[#e9e1dd] sticky top-36">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-extrabold text-xl text-[#1e1b19]">Quick Taste Note</h3>
        <span className="material-symbols-outlined text-[#00aa6c] text-[24px]">rate_review</span>
      </div>

      <p className="text-xs text-[#3d4a41] mb-6 leading-relaxed">
        Help protect culinary heritage. Rate authentically from 0.0 to 5.0 based on broth balance, temperature, and value.
      </p>

      {errorMessage && (
        <div className="mb-4 p-3 rounded-lg bg-[#ffdad6] text-[#ba1a1a] text-xs font-semibold">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Target Spot Select */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-place-select" className="text-xs font-bold text-[#1e1b19]">
            Target Restaurant
          </label>
          <select
            id="review-place-select"
            value={placeId}
            onChange={(e) => setPlaceId(e.target.value)}
            className="min-h-[44px] px-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-xs md:text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer"
            required
          >
            {places.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatRating(p.rating)} / 5.0 • {p.featuredDish || p.vietnameseDish})
              </option>
            ))}
          </select>
        </div>

        {/* Self-Declared Role Radio */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-[#1e1b19]">Your Perspective</span>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-colors border ${
                role === 'Local resident'
                  ? 'bg-[#faf2ee] border-[#00aa6c] ring-1 ring-[#00aa6c]'
                  : 'bg-[#faf2ee] border-[#e9e1dd] hover:bg-[#f4ece8]'
              }`}
            >
              <input
                type="radio"
                name="reviewer-role"
                value="Local resident"
                checked={role === 'Local resident'}
                onChange={() => setRole('Local resident')}
                className="accent-[#00aa6c] w-4 h-4 cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[#1e1b19]">Local Resident</span>
                <span className="text-[10px] text-[#6d7a70]">Lives in Hanoi</span>
              </div>
            </label>

            <label
              className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-colors border ${
                role === 'Visitor'
                  ? 'bg-[#faf2ee] border-[#00aa6c] ring-1 ring-[#00aa6c]'
                  : 'bg-[#faf2ee] border-[#e9e1dd] hover:bg-[#f4ece8]'
              }`}
            >
              <input
                type="radio"
                name="reviewer-role"
                value="Visitor"
                checked={role === 'Visitor'}
                onChange={() => setRole('Visitor')}
                className="accent-[#00aa6c] w-4 h-4 cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[#1e1b19]">Diner / Visitor</span>
                <span className="text-[10px] text-[#6d7a70]">Culinary traveler</span>
              </div>
            </label>
          </div>
        </div>

        {/* Rating Score Selector (0.0 to 5.0) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label htmlFor="inline-rating-slider" className="text-xs font-bold text-[#1e1b19]">
              Rating Score (0.0 to 5.0)
            </label>
            <span className="text-xs font-extrabold text-[#006d43]" id="form-rating-text">
              {formatRating(rating)} / 5.0
            </span>
          </div>
          <input
            id="inline-rating-slider"
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={rating}
            onChange={(e) => setRating(clampRating(Number(e.target.value)))}
            className="w-full accent-[#00aa6c] cursor-pointer h-2 rounded-lg"
            aria-label="Rating score from 0.0 to 5.0"
          />
          <div className="flex flex-wrap items-center gap-1.5 py-0.5">
            {[0.0, 1.0, 2.0, 3.0, 4.0, 4.5, 5.0].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setRating(val)}
                className={`min-w-[40px] min-h-[36px] px-2 rounded-xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer text-xs font-bold ${
                  Math.abs(rating - val) < 0.05
                    ? 'bg-[#00aa6c] text-white shadow-xs'
                    : 'bg-[#e9e1dd] text-[#3d4a41]'
                }`}
                aria-label={`Rate ${val.toFixed(1)} out of 5.0`}
              >
                {val.toFixed(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Author Name / Alias */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-author-name" className="text-xs font-bold text-[#1e1b19]">
            Your Name or Alias
          </label>
          <input
            id="review-author-name"
            type="text"
            value={authorName}
            maxLength={REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="e.g. Thu Hằng (Phố Hàng Bông)"
            className="min-h-[44px] px-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-xs md:text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
            required
          />
        </div>

        {/* Comment Box */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-comment" className="text-xs font-bold text-[#1e1b19]">
            Authenticity Notes &amp; Tasting Observation
          </label>
          <textarea
            id="review-comment"
            rows={3}
            value={comment}
            maxLength={REVIEW_CONSTRAINTS.COMMENT_MAX_LEN}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Mention broth clarity, herb freshness, service speed, or best hour to visit without long queue..."
            className="p-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-xs md:text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] resize-none"
            required
          />
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-[#00aa6c] hover:bg-[#006d43] text-white font-bold text-sm transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer mt-1"
        >
          <span className="material-symbols-outlined text-[20px]">send</span>
          <span>Publish Taste Note</span>
        </button>
      </form>
    </div>
  );
}
