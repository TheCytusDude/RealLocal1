import { useState, useEffect, useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MapPinPlus } from 'lucide-react';
import ctaEveningBg from '../assets/images/cta_hanoi_evening_1796900376582.jpg';
import { Language, Place, ReviewerRole, Review } from '../types';
import { REVIEW_CONSTRAINTS, formatFirestoreUserError } from '../firebase';
import { clampRating, extractCleanFoodName, formatRating } from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { MOTION_CURVE_OUT_EXPO } from '../utils/motion';
import { InteractiveStarRating } from './InteractiveStarRating';
import { GoogleSignInButton } from './GoogleSignInButton';
import { validateReviewText } from '../utils/reviewModeration';

interface TasteNoteFormProps {
  lang: Language;
  places: Place[];
  selectedPlaceId: string;
  isGoogleAuth: boolean;
  userDisplayName?: string | null;
  onGoogleSignIn: () => Promise<boolean | void> | boolean | void;
  onSubmitReview: (
    newReview: Omit<Review, 'id' | 'time' | 'isCurrentUser' | 'authorName'>
  ) => Promise<void> | void;
  onOpenAddPlace?: () => void;
}

export function TasteNoteForm({
  lang,
  places,
  selectedPlaceId,
  isGoogleAuth,
  userDisplayName,
  onGoogleSignIn,
  onSubmitReview,
  onOpenAddPlace
}: TasteNoteFormProps) {
  const t = getTranslations(lang).tasteForm;
  const tCta = getTranslations(lang).cta;
  const shouldReduceMotion = Boolean(useReducedMotion());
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
    const moderationErr = validateReviewText(trimmedComment, lang);
    if (moderationErr) {
      setErrorMessage(moderationErr);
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
    <div
      id="cta-section"
      data-testid="cta-section"
      className="relative overflow-hidden bg-white rounded-2xl border border-[#dde5e0] shadow-beautiful-md lg:sticky lg:top-24 flex flex-col"
    >
      {isSubmitting && (
        <div
          data-testid="taste-form-progress"
          className="absolute top-0 left-0 right-0 h-1 bg-[#dde5e0] overflow-hidden z-20"
          aria-hidden="true"
        >
          <div className="h-full w-full bg-[#00aa6c] progress-indeterminate" />
        </div>
      )}

      {/* Atmospheric Evening CTA Header (merged from CtaSection) */}
      <div className="photo-frame-inset relative overflow-hidden bg-[#173529] px-5 pt-5 pb-4 text-white">
        <div className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
          <img
            src={ctaEveningBg}
            alt={
              lang === 'vn'
                ? 'Ban công buổi tối nhìn ra Hồ Hoàn Kiếm, Hà Nội'
                : 'Evening tea table overlooking Hoàn Kiếm Lake, Hanoi'
            }
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#173529]/75 via-[#173529]/85 to-[#173529]/95" />
        </div>

        <div className="relative z-10 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="chapter-index text-[#9bf0bc]">04</span>
              <span className="hz-eyebrow cut-corner-chip inline-flex items-center px-2.5 py-1 bg-[#24483a] text-[#9bf0bc] text-[11px] font-bold uppercase tracking-wider">
                {tCta.badge}
              </span>
            </div>
            <span aria-hidden="true" className="material-symbols-outlined text-[#9bf0bc] text-[20px]">
              rate_review
            </span>
          </div>
          <h3 className="font-extrabold text-xl text-white tracking-tight leading-snug">
            {tCta.heading}
          </h3>
          <p className="text-xs text-[#eff3f0]/90 leading-relaxed">
            {tCta.lead}
          </p>
        </div>
      </div>

      <div className="p-5 flex flex-col">
        {!isGoogleAuth && (
          <div
            data-testid="taste-note-auth-gate"
            className="pb-5 mb-5 border-b border-[#dde5e0] flex flex-col gap-3"
          >
          <div className="text-xs font-bold text-[#141a17] flex items-center gap-1.5">
            <span aria-hidden="true" className="material-symbols-outlined text-[18px] text-[#005c36]">
              verified_user
            </span>
            <span>{t.signInPrompt}</span>
          </div>
          <GoogleSignInButton
            dataTestId="taste-note-google-signin-btn"
            lang={lang}
            idleLabel={t.signInBtn}
            onSignIn={onGoogleSignIn}
            fullWidth
          />
        </div>
      )}

      <AnimatePresence>
        {errorMessage && (
          <motion.div
            key="taste-form-error"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: MOTION_CURVE_OUT_EXPO }}
            role="alert"
            className="mb-4 p-3 rounded-lg bg-[#ffdad6] text-[#ba1a1a] text-xs font-semibold"
          >
            {errorMessage}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Target Spot Select */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-place-select" className="text-xs font-bold text-[#141a17]">
            {t.targetRestaurant}
          </label>
          <select
            id="review-place-select"
            value={placeId}
            onChange={(e) => setPlaceId(e.target.value)}
            disabled={!isGoogleAuth}
            className="min-h-[44px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs md:text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] cursor-pointer disabled:opacity-60"
            required
          >
            {reviewablePlaces.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({extractCleanFoodName(p.featuredDish || p.vietnameseDish)})
              </option>
            ))}
          </select>
        </div>

        {/* Self-Declared Role Radio */}
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold text-[#141a17]">{t.perspective}</span>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-colors border ${
                role === 'Local resident'
                  ? 'bg-[#f2f5f3] border-[#00aa6c] ring-1 ring-[#00aa6c]'
                  : 'bg-[#f2f5f3] border-[#dde5e0] hover:bg-[#eaf0ec]'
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
                <span className="text-xs font-bold text-[#141a17]">{t.localTitle}</span>
                <span className="text-[11px] text-[#525e55]">{t.localSub}</span>
              </div>
            </label>

            <label
              className={`flex items-center gap-2 p-3 rounded-xl cursor-pointer transition-colors border ${
                role === 'Visitor'
                  ? 'bg-[#f2f5f3] border-[#007a4b] ring-1 ring-[#007a4b]'
                  : 'bg-[#f2f5f3] border-[#dde5e0] hover:bg-[#eaf0ec]'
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
                <span className="text-xs font-bold text-[#141a17]">{t.visitorTitle}</span>
                <span className="text-[11px] text-[#525e55]">{t.visitorSub}</span>
              </div>
            </label>
          </div>
        </div>

        {/* Rating Score Selector (0.0 to 5.0) — Single Combined Star Scrub Control */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="inline-rating-slider" className="text-xs font-bold text-[#141a17]">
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
            sliderId="inline-rating-slider"
            showScore={false}
          />
        </div>

        {/* Display Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-author-name" className="text-xs font-bold text-[#141a17]">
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
            className="min-h-[44px] px-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs md:text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] disabled:opacity-60"
            required
          />
        </div>

        {/* Comment Box */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-comment" className="text-xs font-bold text-[#141a17]">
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
            className="p-3 rounded-xl bg-[#f2f5f3] text-[#141a17] text-xs md:text-sm border border-[#dde5e0] focus:outline-none focus:ring-2 focus:ring-[#00aa6c] resize-none disabled:opacity-60"
            required
          />
        </div>

        {/* Submit CTA */}
        <button
          type="submit"
          disabled={!isGoogleAuth || isSubmitting}
          className="cc-plunger-btn cta-primary-accent w-full min-h-[48px] rounded-xl bg-[#007a4b] hover:bg-[#006d43] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer mt-1"
        >
          {isSubmitting ? (
            <span aria-hidden="true" className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
          ) : (
            <span aria-hidden="true" className="material-symbols-outlined text-[20px]">send</span>
          )}
          <span>{isSubmitting ? t.publishing : t.publish}</span>
        </button>

        {/* Secondary Action from CtaSection */}
        {onOpenAddPlace && (
          <div className="pt-3 border-t border-[#dde5e0] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="text-[#43574c] font-medium">
              {lang === 'vn'
                ? 'Quán ngon chưa có trên bản đồ?'
                : 'Missing a local culinary gem?'}
            </span>
            <button
              type="button"
              onClick={onOpenAddPlace}
              data-testid="cta-add-spot-btn"
              className="inline-flex items-center gap-1.5 font-bold text-[#007a4b] hover:text-[#005c36] cursor-pointer hover:underline underline-offset-2 transition-colors self-start sm:self-auto"
            >
              <MapPinPlus aria-hidden="true" className="w-3.5 h-3.5 text-[#00aa6c]" />
              <span>{tCta.secondaryBtn}</span>
            </button>
          </div>
        )}
      </form>
      </div>
    </div>
  );
}
