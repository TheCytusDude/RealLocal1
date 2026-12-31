import { useState, useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { Language, Place, Review, ReviewerRole } from '../types';
import { REVIEW_CONSTRAINTS, formatFirestoreUserError } from '../firebase';
import { clampRating, extractCleanFoodName, formatRating } from '../utils/directory';
import { getTranslations } from '../utils/i18n';
import { SPRING_CRITICALLY_DAMPED } from '../utils/motion';
import { InteractiveStarRating } from './InteractiveStarRating';
import { GoogleSignInButton } from './GoogleSignInButton';
import { validateReviewText } from '../utils/reviewModeration';

export interface ReviewFormPayload {
  placeId: string;
  placeName: string;
  authorName: string;
  role: ReviewerRole;
  rating: number;
  comment: string;
}

interface ReviewModalProps {
  lang: Language;
  isOpen: boolean;
  places: Place[];
  preselectedPlaceId?: string;
  editingReview?: Review | null;
  defaultAuthorName?: string;
  isAuthenticated?: boolean;
  onGoogleSignIn?: () => Promise<boolean | void> | boolean | void;
  onClose: () => void;
  onSave: (payload: ReviewFormPayload, editingReviewId?: string) => Promise<void>;
  onDelete?: (reviewId: string) => Promise<void> | void;
}

export function ReviewModal({
  lang,
  isOpen,
  places,
  preselectedPlaceId,
  editingReview,
  defaultAuthorName = '',
  isAuthenticated = false,
  onGoogleSignIn,
  onClose,
  onSave,
  onDelete
}: ReviewModalProps) {
  const t = getTranslations(lang).reviewModal;
  const shouldReduceMotion = Boolean(useReducedMotion());
  const panelRef = useRef<HTMLDivElement | null>(null);
  const reviewablePlaces = useMemo(() => {
    const active = places.filter((p) => !p.isPlaceholder && p.name.trim().length > 0);
    return active.length > 0 ? active : places;
  }, [places]);

  const [placeId, setPlaceId] = useState<string>(
    preselectedPlaceId || reviewablePlaces[0]?.id || 'place-1'
  );
  const [role, setRole] = useState<ReviewerRole>('Local resident');
  const [rating, setRating] = useState<number>(4.5);
  const [authorName, setAuthorName] = useState<string>(defaultAuthorName);
  const [comment, setComment] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    const frameId = window.requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    setConfirmingDelete(false);
    setIsDeleting(false);
    if (editingReview) {
      setPlaceId(editingReview.placeId);
      setRole(editingReview.role);
      setRating(clampRating(editingReview.rating));
      setAuthorName(editingReview.authorName || editingReview.author || defaultAuthorName);
      setComment(editingReview.comment);
    } else {
      const targetId =
        reviewablePlaces.find((p) => p.id === preselectedPlaceId)?.id ||
        reviewablePlaces[0]?.id ||
        'place-1';
      const targetPlace = reviewablePlaces.find((p) => p.id === targetId);
      setPlaceId(targetId);
      setRole('Local resident');
      setRating(targetPlace ? clampRating(targetPlace.rating) : 4.5);
      setAuthorName(defaultAuthorName || '');
      setComment('');
    }
  }, [isOpen, editingReview, preselectedPlaceId, reviewablePlaces, defaultAuthorName]);

  const handleConfirmDelete = async () => {
    if (!editingReview || !onDelete || isDeleting || isSaving) return;
    setErrorMessage(null);
    setIsDeleting(true);
    try {
      await onDelete(editingReview.id);
      onClose();
    } catch (err) {
      setErrorMessage(formatFirestoreUserError(err, t.errSave, t.errPermission));
    } finally {
      setIsDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isAuthenticated) {
      setErrorMessage(t.errAuth);
      return;
    }

    const trimmedComment = comment.trim().slice(0, REVIEW_CONSTRAINTS.COMMENT_MAX_LEN);
    const trimmedAuthor = authorName.trim().slice(0, REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN);

    if (!trimmedAuthor) {
      setErrorMessage(t.errAuthor);
      return;
    }
    if (!trimmedComment) {
      setErrorMessage(t.errComment);
      return;
    }
    const moderationErr = validateReviewText(trimmedComment, lang);
    if (moderationErr) {
      setErrorMessage(moderationErr);
      return;
    }

    const selectedPlace = reviewablePlaces.find((p) => p.id === placeId);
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
      setErrorMessage(formatFirestoreUserError(err, t.errSave, t.errPermission));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="review-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0.12 : 0.2 }}
          className="touch-none fixed inset-0 z-50 bg-[#0b1018]/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          data-testid="review-modal"
        >
          <motion.div
            key="review-modal-panel"
            ref={panelRef}
            tabIndex={-1}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            transition={shouldReduceMotion ? { duration: 0.14 } : SPRING_CRITICALLY_DAMPED}
            className="apple-surface-elevated relative overflow-hidden rounded-t-3xl sm:rounded-2xl max-w-xl w-full p-5 sm:p-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] border border-[var(--border-subtle)] my-0 sm:my-8 max-h-[92dvh] overflow-y-auto overscroll-contain outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div aria-hidden="true" className="sm:hidden w-full flex justify-center -mt-2 mb-3">
              <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
            </div>
            {(isSaving || isDeleting) && (
              <div
                className="absolute top-0 left-0 right-0 h-1 bg-[var(--bg-muted)] overflow-hidden"
                aria-hidden="true"
              >
                <div className="h-full w-full bg-[var(--brand-accent)] progress-indeterminate" />
              </div>
            )}
            <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[var(--border-subtle)]">
              <div className="flex flex-col gap-2">
                <span className="self-start inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] font-medium text-xs">
                  <span className="material-symbols-outlined text-[14px]">rate_review</span>
                  {t.badge}
                </span>
                <h3
                  id="review-modal-title"
                  className="font-bold text-xl sm:text-2xl text-[var(--ink-primary)] leading-[1.1]"
                >
                  {editingReview ? t.editTitle : t.writeTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.cancel}
                className="apple-icon-hit btn-tactile min-w-[40px] min-h-[40px] rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--ink-primary)] cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-[var(--danger-soft-bg)] text-[var(--danger-soft-ink)] text-xs font-medium border border-[var(--danger-soft-border)] flex items-center gap-2 text-left"
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">error</span>
            <span>{errorMessage}</span>
          </div>
        )}

        {!isAuthenticated ? (
          <div
            data-testid="review-google-auth-gate"
            className="py-5 flex flex-col items-start text-left gap-4"
          >
            <span className="w-12 h-12 rounded-2xl bg-[var(--brand-soft-bg)] border border-[var(--brand-soft-border)] text-[var(--brand-soft-ink)] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-3.5 max-w-md">
              <h4 className="font-bold text-lg text-[var(--ink-primary)] leading-[1.1]">
                {lang === 'vn'
                  ? 'Đăng nhập Google để viết đánh giá'
                  : 'Sign in with Google to write a review'}
              </h4>
              <p className="text-sm font-normal text-[var(--ink-muted)] leading-relaxed text-left">
                {lang === 'vn'
                  ? 'Để giữ đánh giá minh bạch và hạn chế spam, chỉ tài khoản Google đã xác thực mới có thể đăng bình luận hoặc đánh giá quán.'
                  : 'To keep reviews authentic and spam-free, please sign in with a verified Google account before posting.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {onGoogleSignIn && (
                <GoogleSignInButton
                  dataTestId="review-modal-google-signin-btn"
                  lang={lang}
                  idleLabel={lang === 'vn' ? 'Tiếp tục với Google' : 'Continue with Google'}
                  compactIdleLabel={lang === 'vn' ? 'Đăng nhập Google' : 'Sign in'}
                  onSignIn={onGoogleSignIn}
                />
              )}
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {/* Target Spot Select */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="modal-review-place-select" className="text-xs font-medium text-[var(--ink-primary)]">
                {t.targetSpot}
              </label>
              <select
                id="modal-review-place-select"
                value={placeId}
                onChange={(e) => setPlaceId(e.target.value)}
                disabled={Boolean(editingReview)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] text-base sm:text-sm font-normal border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)] cursor-pointer disabled:opacity-60"
              >
                {reviewablePlaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({extractCleanFoodName(p.featuredDish || p.vietnameseDish)})
                  </option>
                ))}
              </select>
            </div>

            {/* Self-Declared Identity */}
            <fieldset className="flex flex-col gap-2 border-0 p-0 m-0">
              <legend className="text-xs font-medium text-[var(--ink-primary)] mb-1.5">
                {t.perspective}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={role === 'Local resident'}
                  onClick={() => setRole('Local resident')}
                  className={`min-h-[52px] p-3 rounded-xl text-left transition-colors cursor-pointer border flex items-center gap-2.5 ${
                    role === 'Local resident'
                      ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-primary)] text-[var(--brand-soft-ink)] ring-1 ring-[var(--brand-primary)]/40'
                      : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--ink-body)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`material-symbols-outlined text-[20px] shrink-0 ${
                      role === 'Local resident' ? 'text-[var(--brand-soft-ink)]' : 'text-[var(--brand-accent)]'
                    }`}
                  >
                    home_pin
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold">{t.localTitle}</div>
                    <div className={`text-[11px] font-normal ${role === 'Local resident' ? 'opacity-85' : 'text-[var(--ink-muted)]'}`}>
                      {t.localSub}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  aria-pressed={role === 'Visitor'}
                  onClick={() => setRole('Visitor')}
                  className={`min-h-[52px] p-3 rounded-xl text-left transition-colors cursor-pointer border flex items-center gap-2.5 ${
                    role === 'Visitor'
                      ? 'bg-[var(--brand-soft-bg)] border-[var(--brand-primary)] text-[var(--brand-soft-ink)] ring-1 ring-[var(--brand-primary)]/40'
                      : 'bg-[var(--bg-subtle)] border-[var(--border-subtle)] text-[var(--ink-body)] hover:bg-[var(--bg-muted)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`material-symbols-outlined text-[20px] shrink-0 ${
                      role === 'Visitor' ? 'text-[var(--brand-soft-ink)]' : 'text-[var(--brand-accent)]'
                    }`}
                  >
                    luggage
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold">{t.visitorTitle}</div>
                    <div className={`text-[11px] font-normal ${role === 'Visitor' ? 'opacity-85' : 'text-[var(--ink-muted)]'}`}>
                      {t.visitorSub}
                    </div>
                  </div>
                </button>
              </div>
            </fieldset>

            {/* 0.0 - 5.0 Rating Scale */}
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <label htmlFor="modal-review-rating-slider" className="text-xs font-medium text-[var(--ink-primary)]">
                  {t.ratingScale}
                </label>
                <span className="text-sm font-bold text-[var(--brand-accent)] tabular-nums" data-testid="modal-rating-display">
                  {formatRating(rating)} / 5.0
                </span>
              </div>
              <InteractiveStarRating
                value={rating}
                onChange={(val) => setRating(clampRating(val))}
                lang={lang}
                testId="modal-star-rating"
                sliderId="modal-review-rating-slider"
                showScore={false}
              />
            </div>

            {/* Author Name */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="modal-review-author" className="text-xs font-medium text-[var(--ink-primary)]">
                {t.displayName}
              </label>
              <input
                id="modal-review-author"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                maxLength={REVIEW_CONSTRAINTS.AUTHOR_MAX_LEN}
                placeholder={t.displayNamePlaceholder}
                className="min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] text-base sm:text-sm font-normal border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)]"
                required
              />
            </div>

            {/* Review Comment */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="modal-review-comment" className="text-xs font-medium text-[var(--ink-primary)]">
                {t.notesLabel}
              </label>
              <textarea
                id="modal-review-comment"
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={REVIEW_CONSTRAINTS.COMMENT_MAX_LEN}
                placeholder={t.notesPlaceholder}
                className="p-3.5 rounded-xl bg-[var(--bg-subtle)] text-[var(--ink-primary)] placeholder:text-[var(--ink-faint)] text-base sm:text-sm font-normal border border-[var(--border-subtle)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-accent)] resize-none"
                required
              />
            </div>

            {/* Actions — Rule 5: Delete far left, Cancel & Save far right */}
            <div className="pt-4 mt-1 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                {editingReview && onDelete && (
                  confirmingDelete ? (
                    <>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => void handleConfirmDelete()}
                        data-testid="review-modal-confirm-delete-btn"
                        className="btn-tactile rl-btn-md rounded-xl bg-[var(--danger-primary)] hover:bg-[var(--danger-primary-hover)] text-[var(--danger-on-primary)] font-medium cursor-pointer disabled:opacity-60"
                      >
                        {isDeleting
                          ? lang === 'vn'
                            ? 'Đang xóa...'
                            : 'Deleting...'
                          : lang === 'vn'
                          ? 'Xác nhận xóa'
                          : 'Confirm delete'}
                      </button>
                      <button
                        type="button"
                        disabled={isDeleting}
                        onClick={() => setConfirmingDelete(false)}
                        className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                      >
                        {lang === 'vn' ? 'Giữ lại' : 'Keep'}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={isSaving || isDeleting}
                      onClick={() => setConfirmingDelete(true)}
                      data-testid="review-modal-delete-btn"
                      className="btn-tactile rl-btn-md rounded-xl bg-[var(--danger-soft-bg)] hover:bg-[var(--danger-soft-bg-hover)] text-[var(--danger-soft-ink)] border border-[var(--danger-soft-border)] font-medium cursor-pointer disabled:opacity-60"
                    >
                      {lang === 'vn' ? 'Xóa đánh giá' : 'Delete review'}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-tactile rl-btn-md rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-muted)] text-[var(--ink-primary)] border border-[var(--border-subtle)] font-medium cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || isDeleting || !isAuthenticated}
                  className="cc-plunger-btn cta-primary-accent rl-btn-lg rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 text-[var(--brand-on-primary)] font-medium flex items-center justify-center gap-2 cursor-pointer shadow-layered-sm"
                >
                  {isSaving ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-[var(--brand-on-primary)] border-t-transparent animate-spin" />
                      <span>{t.saving}</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[18px]">send</span>
                      <span>
                        {editingReview
                          ? lang === 'vn'
                            ? 'Lưu đánh giá'
                            : 'Save review'
                          : lang === 'vn'
                          ? 'Đăng đánh giá'
                          : 'Publish review'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
