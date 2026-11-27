'use client';

import React, { useEffect, useState } from 'react';
import {
  Heart,
  MessageSquare,
  Sparkles,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn } from '@/lib/utils';
import {
  VERDICT_TAGS,
  deleteMovieReview,
  getMovieRatingStats,
  getMovieReviews,
  saveMovieReview,
  subscribeToReviewChanges,
  toggleLikeMovieReview,
  type MovieRatingStats,
  type MovieReview,
} from '@/lib/cinema-reviews';
import type { RankedMovie } from '@/lib/cinema-movies';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function InteractiveStarRating({
  rating,
  onRatingChange,
  size = 'md',
  readonly = false,
}: {
  rating: number;
  onRatingChange?: (rating: number) => void;
  size?: 'sm' | 'md' | 'lg';
  readonly?: boolean;
}) {
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const starSizeClass =
    size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';

  const activeRating = hoverRating !== null ? hoverRating : rating;

  return (
    <div
      className="inline-flex items-center gap-1"
      onMouseLeave={() => !readonly && setHoverRating(null)}
      role={readonly ? 'img' : 'radiogroup'}
      aria-label={`Rating: ${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((starValue) => {
        const isFilled = activeRating >= starValue;
        return (
          <button
            key={starValue}
            type="button"
            disabled={readonly}
            onClick={() => onRatingChange?.(starValue)}
            onMouseEnter={() => !readonly && setHoverRating(starValue)}
            className={cn(
              'transition-transform',
              readonly
                ? 'cursor-default'
                : 'cursor-pointer hover:scale-110 active:scale-95 focus:outline-none'
            )}
            title={readonly ? `${rating} stars` : `Rate ${starValue} star${starValue > 1 ? 's' : ''}`}
            aria-label={`Rate ${starValue} star${starValue > 1 ? 's' : ''}`}
          >
            <Star
              className={cn(
                starSizeClass,
                isFilled
                  ? 'fill-amber-400 text-amber-400 drop-shadow-sm'
                  : 'text-slate-300 dark:text-slate-600'
              )}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}

export function MovieReviewsSection({
  movie,
  compact = false,
}: {
  movie: RankedMovie;
  compact?: boolean;
}) {
  const { profile, showToast } = useBlip();

  const [reviews, setReviews] = useState<MovieReview[]>(() => getMovieReviews(movie.id));
  const [stats, setStats] = useState<MovieRatingStats>(() => getMovieRatingStats(movie.id));
  const [prevMovieId, setPrevMovieId] = useState<string>(movie.id);
  const [formRating, setFormRating] = useState<number>(5);
  const [selectedTag, setSelectedTag] = useState<string>(VERDICT_TAGS[0]);
  const [reviewContent, setReviewContent] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [showForm, setShowForm] = useState<boolean>(false);

  if (prevMovieId !== movie.id) {
    setPrevMovieId(movie.id);
    setReviews(getMovieReviews(movie.id));
    setStats(getMovieRatingStats(movie.id));
    setShowForm(false);
  }

  useEffect(() => {
    const handleUpdate = () => {
      setReviews(getMovieReviews(movie.id));
      setStats(getMovieRatingStats(movie.id));
    };
    const unsubscribe = subscribeToReviewChanges(handleUpdate);
    return () => unsubscribe();
  }, [movie.id]);

  // Check if current user has already reviewed
  const myExistingReview = reviews.find((r) => r.userId === profile.id);

  const handleToggleForm = () => {
    if (!showForm) {
      if (myExistingReview) {
        setFormRating(myExistingReview.rating);
        setSelectedTag(myExistingReview.verdictTag || VERDICT_TAGS[0]);
        setReviewContent(myExistingReview.content);
      } else {
        setFormRating(5);
        setSelectedTag(VERDICT_TAGS[0]);
        setReviewContent('');
      }
    }
    setShowForm((prev) => !prev);
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewContent.trim()) {
      showToast('Please add some thoughts to your review.');
      return;
    }

    setIsSubmitting(true);
    try {
      saveMovieReview({
        movieId: movie.id,
        movieTitle: movie.title,
        userId: profile.id,
        userName: profile.displayName,
        userUsername: profile.username,
        userAvatarUrl: profile.avatarUrl,
        rating: formRating,
        verdictTag: selectedTag || undefined,
        content: reviewContent.trim(),
      });

      showToast(
        myExistingReview
          ? `Updated your review for "${movie.title}"!`
          : `Review for "${movie.title}" published!`
      );
      setShowForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = (reviewId: string) => {
    deleteMovieReview(reviewId);
    showToast('Your review was removed.');
    setReviewContent('');
    setFormRating(5);
  };

  return (
    <div className={cn('space-y-5', compact ? 'text-xs' : 'text-sm')}>
      {/* Rating Stats Summary */}
      <div className="rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-rose-500/5 to-purple-900/15 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="text-center sm:text-left">
              <div className="flex items-baseline gap-1.5 justify-center sm:justify-start">
                <span className="font-display text-3xl sm:text-4xl font-extrabold text-amber-400">
                  {stats.average > 0 ? stats.average.toFixed(1) : '5.0'}
                </span>
                <span className="text-xs text-slate-400">/ 5.0</span>
              </div>
              <div className="mt-1 flex items-center justify-center sm:justify-start">
                <InteractiveStarRating
                  rating={stats.average > 0 ? Math.round(stats.average) : 5}
                  size="sm"
                  readonly
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                {stats.total}{' '}
                {stats.total === 1 ? 'audience review' : 'audience reviews'}
              </p>
            </div>

            {/* Distribution bars */}
            <div className="hidden md:flex flex-col gap-1 w-44 pl-3 border-l border-white/10 text-[11px] text-slate-400">
              {([5, 4, 3, 2, 1] as const).map((star) => {
                const count = stats.distribution[star] || 0;
                const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                return (
                  <div key={star} className="flex items-center gap-1.5">
                    <span className="w-2.5 text-right font-mono-tabular">{star}</span>
                    <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                    <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono-tabular text-[10px] text-slate-500">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {myExistingReview
                ? showForm
                  ? 'Close Review Editor'
                  : 'Edit Your Review'
                : showForm
                  ? 'Cancel'
                  : 'Rate & Review'}
            </span>
          </button>
        </div>
      </div>

      {/* Review Form Drawer */}
      {showForm ? (
        <form
          onSubmit={handleSubmitReview}
          className="rounded-2xl border border-amber-500/30 bg-[#121324] p-4 sm:p-5 space-y-4 animate-in fade-in duration-200"
        >
          <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
            <h4 className="font-display text-sm font-bold text-white flex items-center gap-2">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              <span>
                {myExistingReview ? 'Edit Your Movie Review' : `Rate & Review "${movie.title}"`}
              </span>
            </h4>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Your score:</span>
              <InteractiveStarRating
                rating={formRating}
                onRatingChange={(r) => setFormRating(r)}
                size="md"
              />
            </div>
          </div>

          {/* Quick Verdict Tags */}
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
              Highlight tag (optional):
            </label>
            <div className="flex flex-wrap gap-1.5">
              {VERDICT_TAGS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag === selectedTag ? '' : tag)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
                    selectedTag === tag
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  )}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Review text area */}
          <div>
            <label
              htmlFor={`review-text-${movie.id}`}
              className="block text-[11px] font-medium text-slate-400 mb-1"
            >
              Your thoughts and critical review:
            </label>
            <textarea
              id={`review-text-${movie.id}`}
              rows={3}
              value={reviewContent}
              onChange={(e) => setReviewContent(e.target.value)}
              placeholder="What stood out? Praise the cinematography, direction, sound design, acting performances..."
              className="w-full rounded-xl border border-white/10 bg-[#0a0a14] p-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            {myExistingReview ? (
              <button
                type="button"
                onClick={() => handleDeleteReview(myExistingReview.id)}
                className="inline-flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-300 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Review</span>
              </button>
            ) : <span />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-3.5 py-2 rounded-xl border border-white/10 text-xs font-medium text-slate-300 hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !reviewContent.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-40 transition-all shadow-md"
              >
                <span>{myExistingReview ? 'Update Review' : 'Publish Review'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : null}

      {/* Reviews List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-1">
          <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
            <MessageSquare className="h-4 w-4 text-amber-500" />
            <span>Community Reviews</span>
          </h4>
          <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
            {reviews.length} {reviews.length === 1 ? 'post' : 'posts'}
          </span>
        </div>

        {reviews.length > 0 ? (
          <div className="space-y-2.5">
            {reviews.map((rev) => {
              const isMine = rev.userId === profile.id;
              return (
                <div
                  key={rev.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#121324] p-3.5 sm:p-4 transition-colors space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        src={rev.userAvatarUrl}
                        name={rev.userName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                            {rev.userName}
                          </p>
                          {isMine ? (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400">
                              You
                            </span>
                          ) : null}
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            @{rev.userUsername}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <InteractiveStarRating
                            rating={rev.rating}
                            size="sm"
                            readonly
                          />
                          <span
                            suppressHydrationWarning
                            className="text-[11px] text-slate-400"
                          >
                            · {formatRelativeTime(rev.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {rev.verdictTag ? (
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/15 text-amber-500 dark:text-amber-300 border border-amber-500/20">
                          {rev.verdictTag}
                        </span>
                      ) : null}

                      {isMine ? (
                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-400 transition-colors"
                          title="Delete your review"
                          aria-label="Delete your review"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap pl-1">
                    {rev.content}
                  </p>

                  <div className="pt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <button
                      type="button"
                      onClick={() => toggleLikeMovieReview(rev.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 hover:text-rose-500 transition-colors',
                        rev.likedByMe && 'text-rose-500 font-semibold'
                      )}
                    >
                      <Heart
                        className={cn('h-3.5 w-3.5', rev.likedByMe && 'fill-current')}
                      />
                      <span>Helpful ({rev.likesCount})</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-slate-400 space-y-2">
            <p>No community reviews yet for this movie.</p>
            <button
              type="button"
              onClick={handleToggleForm}
              className="text-amber-400 hover:underline font-semibold"
            >
              Be the first to share your rating and review!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function MovieReviewsModal({
  movie,
  onClose,
}: {
  movie: RankedMovie;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-amber-500/35 bg-[#0b0c16] text-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08] bg-[#0e0e1a]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shrink-0">
              <Star className="h-4 w-4 fill-current" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm font-bold text-white truncate">
                Audience Reviews · {movie.title}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Directed by {movie.director} · {movie.genre}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
            aria-label="Close reviews modal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          <MovieReviewsSection movie={movie} />
        </div>
      </div>
    </div>
  );
}
