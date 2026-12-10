import { useState, useEffect, useMemo } from 'react';
import { Language, Place, ReviewerRole, Review } from '../types';
import { REVIEW_CONSTRAINTS, formatFirestoreUserError } from '../firebase';
import { clampRating, extractCleanFoodName, formatRating } from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { InteractiveStarRating } from './InteractiveStarRating';

interface TasteNoteFormProps {
  lang: Language;
  places: Place[];
  selectedPlaceId: string;
  isGoogleAuth: boolean;
  userDisplayName?: string | null;
  onGoogleSignIn: () => void;
  onSubmitReview: (
    newReview: Omit<Review, 'id' | 'time' | 'isCurrentUser' | 'authorName'>
  ) => Promise<void> | void;
}

export function TasteNoteForm({
  lang,
  places,
  selectedPlaceId,
  isGoogleAuth,
  userDisplayName,
  onGoogleSignIn,
  onSubmitReview
}: TasteNoteFormProps) {
  const t = getTranslations(lang).tasteForm;
  const reviewablePlaces = useMemo(() => {
    const active = places.filter((p) => !p.isPlaceholder && p.name.trim().length > 0);
    return active.length > 0 ? active : places;
  }, [places]);

  const [placeId, setPlaceId] = useState<string>(
    reviewablePlaces.find((p) => p.id === selectedPlaceId)?.id ||
      reviewablePlaces[0]?.id ||
      'place-1'
  );
  const [role, setRole] = useState<ReviewerRole>('Local resident');
  const [rating, setRating] = useState<number>(4.5);
  const [authorName, setAuthorName] = useState<string>(userDisplayName || '');
  const [comment, setComment] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Keep target spot synced if parent changes selectedPlaceId
  useEffect(() => {
    const match = reviewablePlaces.find((p) => p.id === selectedPlaceId);
    if (match) {
      setPlaceId(match.id);
      setRating(clampRating(match.rating));
    }
  }, [selectedPlaceId, reviewablePlaces]);

  // Sync author name with Google Auth user
  useEffect(() => {
    if (isGoogleAuth && userDisplayName) {
      setAuthorName(userDisplayName.slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN));
    } else if (!isGoogleAuth) {
      setAuthorName('');
    }
  }, [isGoogleAuth, userDisplayName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isGoogleAuth) {
      onGoogleSignIn();
      return;
    }

    const trimmedComment = comment.trim().slice(0, REVIEW_CONSTRAINTS.COMMENT_MAX_LEN);
    const trimmedAuthor = authorName.trim().slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN);

    if (!trimmedComment) {
      setErrorMessage(t.errComment);
      return;
    }
    if (!trimmedAuthor) {
      setErrorMessage(t.errAuthor);
      return;
    }
    if (!REVIEW_CONSTRAINTS.ID_PATTERN.test(placeId)) {
      setErrorMessage(t.errPlaceId);
      return;
    }

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const place = reviewablePlaces.find((p) => p.id === placeId);
      await onSubmitReview({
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
    } catch (err) {
      setErrorMessage(formatFirestoreUserError(err, t.errSubmit, t.errSubmit));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="relative overflow-hidden bg-white p-5 rounded-2xl border border-[#e9e1dd] sticky top-20">
      {isSubmitting && (
        <div
          data-testid="taste-form-progress"
          className="absolute top-0 left-0 right-0 h-1 bg-[#e9e1dd] overflow-hidden"
          aria-hidden="true"
        >
          <div className="h-full w-full bg-[#00aa6c] progress-indeterminate" />
        </div>
      )}
      <div className="flex items-center justify-between mb-3.5">
        <h3 className="font-extrabold text-lg text-[#1e1b19]">{t.heading}</h3>
        <span aria-hidden="true" className="material-symbols-outlined text-[#007a4b] text-[20px]">rate_review</span>
      </div>

      {!isGoogleAuth && (
        <div
          data-testid="taste-note-auth-gate"
          className="mb-5 p-4 rounded-xl bg-[#faf2ee] border border-[#e9e1dd] flex flex-col gap-3"
        >
          <div className="text-xs font-bold text-[#1e1b19] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-[#006d43]">
              verified_user
            </span>
            <span>{t.signInPrompt}</span>
          </div>
          <button
            type="button"
            onClick={onGoogleSignIn}
            data-testid="taste-note-google-signin-btn"
            className="btn-tactile w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#007a4b] hover:bg-[#006d43] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs cursor-pointer"
          >
            <span>{t.signInBtn}</span>
          </button>
        </div>
      )}

      {errorMessage && (
        <div role="alert" className="mb-4 p-3 rounded-lg bg-[#ffdad6] text-[#ba1a1a] text-xs font-semibold">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Target Spot Select */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-place-select" className="text-xs font-bold text-[#1e1b19]">
            {t.targetRestaurant}
          </label>
          <select
            id="review-place-select"
            value={placeId}
            onChange={(e) => setPlaceId(e.target.value)}
            disabled={!isGoogleAuth}
            className="min-h-[44px] px-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-xs md:text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer disabled:opacity-60"
            required
          >
            {reviewablePlaces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatRating(p.rating)} / 5.0 • {extractCleanFoodName(p.featuredDish || p.vietnameseDish)})
              </option>
            ))}
          </select>
        </div>

        {/* Self-Declared Role Radio */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-[#1e1b19]">{t.perspective}</span>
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
                disabled={!isGoogleAuth}
                className="accent-[#00aa6c] w-4 h-4 cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[#1e1b19]">{t.localTitle}</span>
                <span className="text-[11px] text-[#525e55]">{t.localSub}</span>
              </div>
            </label>

            <label
              className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-colors border ${
                role === 'Visitor'
                  ? 'bg-[#faf2ee] border-[#007a4b] ring-1 ring-[#007a4b]'
                  : 'bg-[#faf2ee] border-[#e9e1dd] hover:bg-[#f4ece8]'
              }`}
            >
              <input
                type="radio"
                name="reviewer-role"
                value="Visitor"
                checked={role === 'Visitor'}
                onChange={() => setRole('Visitor')}
                disabled={!isGoogleAuth}
                className="accent-[#007a4b] w-4 h-4 cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold text-[#1e1b19]">{t.visitorTitle}</span>
                <span className="text-[11px] text-[#525e55]">{t.visitorSub}</span>
              </div>
            </label>
          </div>
        </div>

        {/* Rating Score Selector (0.0 to 5.0) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label htmlFor="inline-rating-slider" className="text-xs font-bold text-[#1e1b19]">
              {t.ratingLabel}
            </label>
            <span className="text-xs font-extrabold text-[#006d43] tabular-nums" id="form-rating-text">
              {formatRating(rating)} / 5.0
            </span>
          </div>
          <InteractiveStarRating
            value={rating}
            onChange={(val) => setRating(clampRating(val))}
            lang={lang}
            disabled={!isGoogleAuth}
            size="sm"
            testId="inline-star-rating"
          />
          <input
            id="inline-rating-slider"
            type="range"
            min="0"
            max="5"
            step="0.1"
            value={rating}
            disabled={!isGoogleAuth}
            onChange={(e) => setRating(clampRating(Number(e.target.value)))}
            className="w-full accent-[#007a4b] cursor-pointer h-2 rounded-lg"
            aria-label={t.ratingLabel}
          />
          <div className="flex flex-wrap items-center gap-1.5 py-0.5">
            {[0.0, 1.0, 2.0, 3.0, 4.0, 4.5, 5.0].map((val) => (
              <button
                key={val}
                type="button"
                disabled={!isGoogleAuth}
                aria-pressed={Math.abs(rating - val) < 0.05}
                onClick={() => setRating(val)}
                className={`btn-tactile min-w-[40px] min-h-[36px] px-2 rounded-xl flex items-center justify-center cursor-pointer text-xs font-bold disabled:opacity-60 tabular-nums ${
                  Math.abs(rating - val) < 0.05
                    ? 'bg-[#007a4b] text-white shadow-xs'
                    : 'bg-[#e9e1dd] text-[#3d4a41]'
                }`}
                aria-label={`${val.toFixed(1)} / 5.0`}
              >
                {val.toFixed(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Display Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-author-name" className="text-xs font-bold text-[#1e1b19]">
            {t.displayName}
          </label>
          <input
            id="review-author-name"
            type="text"
            value={authorName}
            maxLength={REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN}
            disabled={!isGoogleAuth}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder={t.displayNamePlaceholder}
            className="min-h-[44px] px-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-xs md:text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] disabled:opacity-60"
            required
          />
        </div>

        {/* Comment Box */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-comment" className="text-xs font-bold text-[#1e1b19]">
            {t.reviewNotes}
          </label>
          <textarea
            id="review-comment"
            rows={3}
            value={comment}
            maxLength={REVIEW_CONSTRAINTS.COMMENT_MAX_LEN}
            disabled={!isGoogleAuth}
            onChange={(e) => setComment(e.target.value)}
            placeholder={t.reviewNotesPlaceholder}
            className="p-3 rounded-xl bg-[#faf2ee] text-[#1e1b19] text-xs md:text-sm border border-[#e9e1dd] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] resize-none disabled:opacity-60"
            required
          />
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={!isGoogleAuth || isSubmitting}
          className="btn-tactile cta-primary-accent w-full min-h-[48px] rounded-xl bg-[#007a4b] hover:bg-[#006d43] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer mt-1"
        >
          {isSubmitting ? (
            <span aria-hidden="true" className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">send</span>
          )}
          <span>{isSubmitting ? t.publishing : t.publish}</span>
        </button>
      </form>
    </div>
  );
}
