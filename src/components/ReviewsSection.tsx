import React, { useState } from 'react';
import { Place, Review } from '../types';
import { User } from 'firebase/auth';

interface ReviewsSectionProps {
  places: Place[];
  reviews: Review[];
  selectedPlaceId: string | null;
  currentUser: User | null;
  onGoogleSignIn: () => void;
  onAnonymousSignIn: () => Promise<void>;
  onSubmitReview: (data: {
    placeId: string;
    placeName: string;
    authorName: string;
    authorType: 'local' | 'visitor';
    rating: number;
    text: string;
  }) => Promise<void>;
  onDeleteReview?: (reviewId: string) => Promise<void>;
  isLoading?: boolean;
}

export function ReviewsSection({
  places,
  reviews,
  selectedPlaceId,
  currentUser,
  onGoogleSignIn,
  onAnonymousSignIn,
  onSubmitReview,
  onDeleteReview,
  isLoading = false
}: ReviewsSectionProps) {
  const [activeTab, setActiveTab] = useState<'local' | 'visitor'>('local');

  // Form State
  const [formPlaceId, setFormPlaceId] = useState<string>(selectedPlaceId || places[0]?.id || '');
  const [authorName, setAuthorName] = useState<string>('');
  const [authorType, setAuthorType] = useState<'local' | 'visitor'>('local');
  const [rating, setRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<boolean>(false);

  // Sync place selection when changed externally
  React.useEffect(() => {
    if (selectedPlaceId) {
      setFormPlaceId(selectedPlaceId);
    }
  }, [selectedPlaceId]);

  // Set default display name from auth user
  React.useEffect(() => {
    if (currentUser?.displayName && !authorName) {
      setAuthorName(currentUser.displayName);
    }
  }, [currentUser, authorName]);

  const localReviews = reviews.filter((r) => {
    const type = (r as any).authorType || (r.role === 'Local resident' ? 'local' : 'visitor');
    return type === 'local';
  });

  const visitorReviews = reviews.filter((r) => {
    const type = (r as any).authorType || (r.role === 'Local resident' ? 'local' : 'visitor');
    return type === 'visitor';
  });

  const displayedReviews = activeTab === 'local' ? localReviews : visitorReviews;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedText = reviewText.trim();
    if (!trimmedText) {
      setFormError('Please enter your review text.');
      return;
    }
    if (trimmedText.length > 1000) {
      setFormError('Review text must be within 1,000 characters.');
      return;
    }
    if (!formPlaceId) {
      setFormError('Please select a dining establishment.');
      return;
    }

    const selectedPlace = places.find((p) => p.id === formPlaceId);
    const placeName = selectedPlace ? selectedPlace.name : 'Hoàn Kiếm Establishment';
    const finalAuthorName = authorName.trim() || (currentUser?.displayName ?? 'Community Diner');

    setIsSubmitting(true);
    try {
      // Auto-authenticate anonymously if user has not logged in yet
      if (!currentUser) {
        await onAnonymousSignIn();
      }

      await onSubmitReview({
        placeId: formPlaceId,
        placeName,
        authorName: finalAuthorName,
        authorType,
        rating,
        text: trimmedText
      });

      setReviewText('');
      setFormSuccess(true);
      setTimeout(() => setFormSuccess(false), 4000);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to publish review. Please retry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="w-full bg-[#fbfaf8] py-16 px-4 sm:px-8 lg:px-[120px] border-t border-gray-100">
      <div className="max-w-7xl mx-auto flex flex-col gap-10">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[#00aa6c] font-bold text-xs uppercase tracking-wider mb-1">
              <span className="w-2 h-2 rounded-full bg-[#00aa6c]" />
              <span>Independent Community Feedback</span>
            </div>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-black tracking-tight"
              style={{ fontFamily: "'Fustat', sans-serif" }}
            >
              Reviews &amp; Dining Notes
            </h2>
            <p className="text-sm text-[#505050] mt-1" style={{ fontFamily: "'Inter', sans-serif" }}>
              Honest assessments split by Hanoi neighborhood residents and visiting diners.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="#review-form"
              className="px-4 py-2 bg-[#00aa6c] hover:bg-[#008f5a] text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              + Add Your Review
            </a>
          </div>
        </div>

        {/* 2-Column Layout: Reviews Feed (Tabs) + Review Submission Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Review Feed with 2 Tabs */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            
            {/* Tabs: "Local residents' picks" and "Diner reviews" */}
            <div className="flex items-center gap-2 p-1 bg-white rounded-xl border border-gray-200 shadow-xs self-start">
              <button
                type="button"
                onClick={() => setActiveTab('local')}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'local'
                    ? 'bg-[#00aa6c] text-white shadow-xs'
                    : 'text-gray-600 hover:text-black hover:bg-gray-50'
                }`}
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <span>Local residents&apos; picks</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === 'local' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                }`}>
                  {localReviews.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('visitor')}
                className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
                  activeTab === 'visitor'
                    ? 'bg-[#00aa6c] text-white shadow-xs'
                    : 'text-gray-600 hover:text-black hover:bg-gray-50'
                }`}
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                <span>Diner reviews</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  activeTab === 'visitor' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'
                }`}>
                  {visitorReviews.length}
                </span>
              </button>
            </div>

            {/* Reviews Stream */}
            {isLoading ? (
              <div className="flex flex-col gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-2xl p-5 border border-gray-100 shimmer-surface space-y-3">
                    <div className="h-4 w-40 bg-gray-200 rounded" />
                    <div className="h-3 w-full bg-gray-200 rounded" />
                    <div className="h-3 w-3/4 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
            ) : displayedReviews.length === 0 ? (
              <div className="p-8 text-center bg-white rounded-2xl border border-gray-200 shadow-xs flex flex-col items-center gap-2">
                <span className="w-10 h-10 rounded-full bg-gray-50 text-gray-400 flex items-center justify-center font-bold">
                  !
                </span>
                <h4 className="font-bold text-gray-900 text-base">
                  No {activeTab === 'local' ? 'local resident' : 'visiting diner'} reviews yet
                </h4>
                <p className="text-xs text-gray-500 max-w-sm">
                  Be the first to share your authentic dining notes using the form on the right.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {displayedReviews.map((rev) => {
                  const author = rev.authorName || rev.author || (rev as any).displayName || 'Anonymous Diner';
                  const comment = rev.comment || (rev as any).text || '';
                  const revRating = Math.round(rev.rating || 5);
                  const isAuthor =
                    currentUser &&
                    (rev.uid === currentUser.uid || (rev as any).authorUid === currentUser.uid);

                  return (
                    <article
                      key={rev.id}
                      className="bg-white rounded-2xl p-5 border border-gray-200 shadow-xs hover:border-gray-300 transition-all flex flex-col gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-black">
                              {author}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              activeTab === 'local'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {activeTab === 'local' ? 'Hanoi Resident' : 'Visiting Diner'}
                            </span>
                            {rev.time && (
                              <span className="text-[11px] text-gray-400">
                                {rev.time}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-semibold text-[#00aa6c] mt-0.5 block">
                            {rev.placeName}
                          </span>
                        </div>

                        {/* TripAdvisor-style rating bubbles */}
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((bubble) => (
                            <span
                              key={bubble}
                              className={`w-3 h-3 rounded-full ${
                                bubble <= revRating ? 'bg-[#00aa6c]' : 'bg-gray-200'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Comment text */}
                      <p className="text-xs sm:text-sm text-gray-700 leading-relaxed font-normal">
                        {comment}
                      </p>

                      {/* Author Delete Action */}
                      {isAuthor && onDeleteReview && (
                        <div className="pt-2 border-t border-gray-100 flex justify-end">
                          <button
                            type="button"
                            onClick={() => onDeleteReview(rev.id)}
                            className="text-[11px] font-semibold text-red-600 hover:text-red-700 cursor-pointer"
                          >
                            Delete my review
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

          </div>

          {/* Right Column: Review Submission Form */}
          <div
            id="review-form"
            className="lg:col-span-5 bg-white rounded-2xl p-6 sm:p-7 border border-gray-200 shadow-md sticky top-24"
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3
                  className="font-extrabold text-xl text-black"
                  style={{ fontFamily: "'Fustat', sans-serif" }}
                >
                  Add a Review
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Your feedback helps keep the Hoàn Kiếm guide 100% honest.
                </p>
              </div>
              <span className="w-8 h-8 rounded-full bg-emerald-50 text-[#00aa6c] flex items-center justify-center font-bold text-sm">
                ★
              </span>
            </div>

            {formSuccess && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                <span>Review published live to the community feed!</span>
              </div>
            )}

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              
              {/* Select Place */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Food Establishment *
                </label>
                <select
                  value={formPlaceId}
                  onChange={(e) => setFormPlaceId(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                  required
                >
                  <option value="" disabled>Select a place…</option>
                  {places.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.featuredDish || (p as any).dish}
                    </option>
                  ))}
                </select>
              </div>

              {/* Author Type Radio: Local Resident vs Visitor */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Are you a local or visitor? *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAuthorType('local')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                      authorType === 'local'
                        ? 'bg-emerald-50 border-[#00aa6c] text-[#00aa6c]'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    Hanoi Local Resident
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthorType('visitor')}
                    className={`py-2 px-3 rounded-xl text-xs font-semibold border text-center transition-all cursor-pointer ${
                      authorType === 'visitor'
                        ? 'bg-blue-50 border-blue-600 text-blue-600'
                        : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    Visiting Diner
                  </button>
                </div>
              </div>

              {/* Rating Selector (1 to 5 bubbles) */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Rating: {rating} / 5
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRating(val)}
                      className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center font-bold text-xs ${
                        val <= rating
                          ? 'bg-[#00aa6c] border-[#00aa6c] text-white scale-105'
                          : 'bg-gray-100 border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>

              {/* Display Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Your Display Name (or Neighborhood)
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder={currentUser?.displayName || 'e.g., Linh (Hàng Bạc)'}
                  className="w-full text-xs sm:text-sm p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#00aa6c]"
                />
              </div>

              {/* Review Text */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-gray-700">
                    Your Review Notes *
                  </label>
                  <span className="text-[10px] text-gray-400">
                    {reviewText.length}/1000
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value.slice(0, 1000))}
                  placeholder="Share details on broth temperature, freshness of herbs, authenticity, and price…"
                  className="w-full text-xs sm:text-sm p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-black focus:outline-none focus:ring-2 focus:ring-[#00aa6c] resize-none"
                  required
                />
              </div>

              {/* Auth Prompt info if anonymous */}
              {!currentUser && (
                <div className="p-2.5 bg-gray-50 rounded-xl border border-gray-100 text-[11px] text-gray-600 flex items-center justify-between">
                  <span>Posting as guest contributor.</span>
                  <button
                    type="button"
                    onClick={onGoogleSignIn}
                    className="text-[#00aa6c] font-semibold hover:underline cursor-pointer"
                  >
                    Sign in with Google
                  </button>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 bg-black hover:bg-black/85 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                {isSubmitting ? (
                  <span>Publishing review…</span>
                ) : (
                  <>
                    <span>Publish Review</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </>
                )}
              </button>

            </form>
          </div>

        </div>

      </div>
    </section>
  );
}
