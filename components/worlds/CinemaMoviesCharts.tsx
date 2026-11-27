'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Clapperboard,
  ExternalLink,
  Film,
  Globe2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { cn } from '@/lib/utils';
import type { CinemaMoviesPayload, RankedMovie } from '@/lib/cinema-movies';
import {
  MovieReviewsModal,
  MovieReviewsSection,
} from './MovieReviewsSection';
import { MovieTrailerModal } from './MovieTrailerModal';
import {
  getMovieRatingStats,
  subscribeToReviewChanges,
} from '@/lib/cinema-reviews';

const FALLBACK_PREVIEW_URL =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

function formatVideoTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function MoviePosterThumb({ src, alt }: { src: string | null; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);

  if (!src || failed) {
    return (
      <div className="aspect-[2/3] w-full rounded-xl bg-gradient-to-br from-amber-600/25 via-rose-600/25 to-purple-900/35 border border-amber-500/20 flex flex-col items-center justify-center text-amber-300 p-2 text-center">
        <Film className="h-6 w-6 mb-1 opacity-70" aria-hidden="true" />
        <span className="text-[10px] font-semibold truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className="aspect-[2/3] w-full rounded-xl object-cover bg-slate-900 border border-white/10 shadow-md group-hover:scale-[1.02] transition-transform duration-300"
    />
  );
}

export function CinemaMoviesCharts({
  compact = false,
  onSelectMovie,
}: {
  compact?: boolean;
  onSelectMovie?: (summary: string) => void;
}) {
  const {
    worlds,
    launchIrMediaRoom,
    createPost,
    showToast,
  } = useBlip();

  const [movies, setMovies] = useState<RankedMovie[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [providers, setProviders] = useState<string[]>(['Apple iTunes Movie Charts']);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedGenre, setSelectedGenre] = useState<string>('All');
  const [search, setSearch] = useState<string>('');

  // Mock Stream Preview Modal State
  const [watchingMovie, setWatchingMovie] = useState<RankedMovie | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [streamQuality, setStreamQuality] = useState<'4K UHD' | '1080p'>('4K UHD');
  const [showWorldPicker, setShowWorldPicker] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Review & Rating Modal State
  const [reviewingMovie, setReviewingMovie] = useState<RankedMovie | null>(null);
  const [, setReviewRevision] = useState<number>(0);

  // Gemini AI Trailer Modal State
  const [trailerMovie, setTrailerMovie] = useState<RankedMovie | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToReviewChanges(() => {
      setReviewRevision((r) => r + 1);
    });
    return () => unsubscribe();
  }, []);

  const loadMovies = useCallback(async (forceRefresh = false) => {
    try {
      const res = await fetch(
        `/api/cinema/movies${forceRefresh ? '?refresh=1' : ''}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as CinemaMoviesPayload & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load movie charts.');
      }
      setMovies(Array.isArray(data.movies) ? data.movies : []);
      setGenres(Array.isArray(data.genres) ? data.genres : []);
      if (Array.isArray(data.providers) && data.providers.length > 0) {
        setProviders(data.providers);
      }
      setFetchedAt(data.fetchedAt || new Date().toISOString());
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load movie charts.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMovies(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMovies]);

  // Handle ESC key to close modal
  useEffect(() => {
    if (!watchingMovie) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setWatchingMovie(null);
        setShowWorldPicker(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [watchingMovie]);

  // Pause video if modal closed
  useEffect(() => {
    if (!watchingMovie && videoRef.current) {
      videoRef.current.pause();
    }
  }, [watchingMovie]);

  const handleOpenWatchModal = (movie: RankedMovie) => {
    setIsPlaying(true);
    setCurrentTime(0);
    setDuration(0);
    setVideoError(false);
    setShowWorldPicker(false);
    setWatchingMovie(movie);
    onSelectMovie?.(
      `Watching preview: ${movie.title} (${movie.releaseDate}) - Directed by ${movie.director}`
    );
  };

  const handleOpenTrailer = (movie: RankedMovie) => {
    setTrailerMovie(movie);
    onSelectMovie?.(
      `Open Trailer: ${movie.title} (${movie.releaseDate}) - searching via Gemini AI`
    );
  };

  const handleCloseWatchModal = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setWatchingMovie(null);
    setShowWorldPicker(false);
  };

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const nextTime = Number(e.target.value);
    video.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleToggleFullscreen = () => {
    const container = playerContainerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleStartWatchParty = (movie: RankedMovie) => {
    handleCloseWatchModal();
    launchIrMediaRoom({
      title: `Watch Party: ${movie.title}`,
      category: 'movies',
      description: `Live screening & commentary for ${movie.title} (${movie.releaseDate}), directed by ${movie.director}.`,
      mediaUrl: movie.previewVideoUrl || FALLBACK_PREVIEW_URL,
      mediaType: 'video',
      stageLabel: `${movie.title} · Preview Stream`,
    });
  };

  const handleSaveToWorld = (
    worldId: string,
    worldName: string,
    movie: RankedMovie
  ) => {
    const genreTag = movie.genre.toLowerCase().replace(/[^a-z0-9]/g, '');
    createPost({
      mediaType: movie.posterUrl ? 'photo' : 'text',
      mediaUrl: movie.posterUrl || null,
      caption: `Watching "${movie.title}" (${movie.releaseDate}) · Directed by ${movie.director} (${movie.genre}) — ${movie.externalUrl}`,
      hashtags: ['cinema', 'movies', genreTag].filter(Boolean),
      audience: 'public',
      worldId,
    });
    setShowWorldPicker(false);
    showToast(`Pinned "${movie.title}" to World "${worldName}"`);
  };

  const filteredMovies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movies.filter((m) => {
      if (selectedGenre !== 'All' && m.genre !== selectedGenre) {
        return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.director.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.genre.toLowerCase().includes(q)
      );
    });
  }, [movies, selectedGenre, search]);

  return (
    <section
      aria-label="Top and Trending Movies Charts"
      className={cn(
        'rounded-2xl border border-amber-500/25 bg-white dark:bg-[#0c0c16] overflow-hidden shadow-lg shadow-amber-950/10',
        compact ? 'p-4' : 'p-5 sm:p-6'
      )}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shrink-0 shadow-md">
            <Film className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              Cinema &amp; Film · Top &amp; Trending Movies
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {providers.join(' / ')}
              <span aria-hidden="true"> · </span>
              <span>{movies.length} top films</span>
              {fetchedAt ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-tabular">
                    Synced{' '}
                    {new Date(fetchedAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:w-56">
            <Search
              className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search movies or directors..."
              aria-label="Filter movies"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141422] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadMovies(true);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-amber-500/40 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 text-amber-500',
                loading && 'animate-spin'
              )}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Genre Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-3.5 border-b border-slate-200/80 dark:border-white/[0.08]">
        {['All', ...genres].map((genre) => (
          <button
            key={genre}
            type="button"
            onClick={() => setSelectedGenre(genre)}
            className={cn(
              'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              selectedGenre === genre
                ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-amber-500/15'
            )}
          >
            {genre}
          </button>
        ))}
      </div>

      {/* Movie Grid / List */}
      <div className="pt-4">
        {error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadMovies(true);
              }}
              className="rounded-lg bg-rose-500/20 px-3 py-1.5 font-semibold hover:bg-rose-500/30 whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        ) : loading && movies.length === 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="aspect-[2/3] rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
              />
            ))}
          </div>
        ) : filteredMovies.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredMovies.map((movie) => {
              const ratingStats = getMovieRatingStats(movie.id);
              return (
                <div
                  key={movie.id}
                  onClick={() => handleOpenWatchModal(movie)}
                  className="group rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#11111f] p-3.5 flex gap-3.5 transition-all hover:border-amber-500/40 hover:shadow-lg cursor-pointer"
                >
                  <div className="w-24 shrink-0 relative">
                    <span className="absolute -top-2 -left-2 z-10 h-7 w-7 rounded-lg bg-gradient-to-br from-amber-500 to-rose-600 text-white font-mono-tabular text-xs font-bold flex items-center justify-center shadow">
                      #{movie.rank}
                    </span>
                    <MoviePosterThumb src={movie.posterUrl} alt={movie.title} />
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 truncate">
                          {movie.genre}
                        </span>
                        <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                          {movie.price}
                        </span>
                      </div>

                      <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                        {movie.title}
                      </h4>

                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {movie.director} · {movie.releaseDate}
                      </p>

                      {/* Star Rating Badge button */}
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReviewingMovie(movie);
                          }}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 dark:bg-amber-400/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 transition-colors"
                          title="View ratings & reviews"
                          aria-label={`Rating: ${ratingStats.average > 0 ? ratingStats.average.toFixed(1) : '5.0'} stars from ${ratingStats.total} reviews`}
                        >
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                          <span className="text-[11px] font-bold font-mono-tabular">
                            {ratingStats.average > 0 ? ratingStats.average.toFixed(1) : '5.0'}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            ({ratingStats.total})
                          </span>
                        </button>
                      </div>

                      <p className="text-[11px] text-slate-600 dark:text-slate-300 line-clamp-3 leading-snug pt-1">
                        {movie.summary}
                      </p>
                    </div>

                    {/* Action buttons: Open Trailer, Watch, Reviews & Details */}
                    <div className="pt-3 flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenTrailer(movie);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap"
                          aria-label={`Open trailer for ${movie.title}`}
                          title="Open official trailer (Gemini Video Search)"
                        >
                          <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Open Trailer</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenWatchModal(movie);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap"
                          aria-label={`Watch ${movie.title} preview stream`}
                          title="Watch movie preview"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                          <span>Watch</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setReviewingMovie(movie);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/5 px-2.5 py-1.5 text-xs font-medium text-amber-600 dark:text-amber-300 hover:bg-amber-500/15 transition-colors whitespace-nowrap"
                          aria-label={`Rate or view reviews for ${movie.title}`}
                          title="Reviews & Ratings"
                        >
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          <span>Reviews</span>
                        </button>
                      </div>

                      <a
                        href={movie.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 px-2 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-amber-500/40 hover:text-amber-500 transition-colors whitespace-nowrap"
                        aria-label={`Open ${movie.title} on Apple TV`}
                        title="Open on Apple TV"
                      >
                        <span>Details</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No movies match &ldquo;{search}&rdquo; in {selectedGenre}.
            </p>
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-xs font-semibold text-amber-500 hover:underline"
              >
                Clear Search Filter
              </button>
            ) : null}
          </div>
        )}
      </div>

      {/* Mock Stream Preview Modal */}
      {watchingMovie ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
          onClick={handleCloseWatchModal}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl border border-amber-500/35 bg-[#0b0c16] text-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[92vh]"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08] bg-[#0e0e1a]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shrink-0">
                  <Film className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold text-amber-400">
                      BLIP CINEMA PREVIEW · #{watchingMovie.rank}
                    </span>
                    <span className="text-[11px] text-slate-400">·</span>
                    <span className="text-[11px] text-slate-400 truncate">
                      {watchingMovie.genre}
                    </span>
                  </div>
                  <h3 className="font-display text-sm font-bold text-white truncate">
                    {watchingMovie.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseWatchModal}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
                aria-label="Close stream preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Video Player Stage */}
            <div
              ref={playerContainerRef}
              className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden group select-none"
            >
              <video
                ref={videoRef}
                src={
                  videoError || !watchingMovie.previewVideoUrl
                    ? FALLBACK_PREVIEW_URL
                    : watchingMovie.previewVideoUrl
                }
                poster={watchingMovie.posterUrl || undefined}
                autoPlay
                playsInline
                muted={isMuted}
                onTimeUpdate={() => {
                  if (videoRef.current) {
                    setCurrentTime(videoRef.current.currentTime);
                  }
                }}
                onLoadedMetadata={() => {
                  if (videoRef.current) {
                    setDuration(videoRef.current.duration);
                    videoRef.current.play().catch(() => {
                      setIsPlaying(false);
                    });
                  }
                }}
                onError={() => {
                  setVideoError(true);
                }}
                onEnded={() => {
                  setIsPlaying(false);
                }}
                onClick={handleTogglePlay}
                className="w-full h-full object-contain cursor-pointer"
              />

              {/* Watermark / Stream Status Overlays */}
              <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-white">
                  <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                  <span>PREVIEW STREAM</span>
                </span>
                <span className="px-2 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono-tabular text-amber-300">
                  {streamQuality}
                </span>
              </div>

              <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-none">
                <span className="px-2 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-medium text-slate-300">
                  DOLBY VISION · ATMOS
                </span>
              </div>

              {/* Center Play Button Overlay when paused */}
              {!isPlaying ? (
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="absolute inset-0 m-auto h-16 w-16 rounded-full bg-gradient-to-r from-amber-500 to-rose-600 text-white flex items-center justify-center shadow-xl hover:scale-105 active:scale-95 transition-transform"
                  aria-label="Play video"
                >
                  <Play className="h-7 w-7 fill-current ml-1" />
                </button>
              ) : null}

              {/* Bottom Player Controls Bar */}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 pt-6 flex flex-col gap-2 opacity-95 group-hover:opacity-100 transition-opacity">
                {/* Scrubber Range */}
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  value={currentTime}
                  onChange={handleSeek}
                  aria-label="Video timeline scrubber"
                  className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-amber-500 focus:outline-none"
                />

                <div className="flex items-center justify-between text-xs text-white">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="p-1 hover:text-amber-400 transition-colors"
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleMute}
                      className="p-1 hover:text-amber-400 transition-colors"
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                    >
                      {isMuted ? (
                        <VolumeX className="h-4 w-4" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>

                    <span className="font-mono-tabular text-[11px] text-slate-300">
                      {formatVideoTime(currentTime)} / {formatVideoTime(duration || 150)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setStreamQuality((prev) =>
                          prev === '4K UHD' ? '1080p' : '4K UHD'
                        )
                      }
                      className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white/10 hover:bg-white/20 transition-colors"
                      title="Switch stream resolution"
                    >
                      {streamQuality}
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleFullscreen}
                      className="p-1 hover:text-amber-400 transition-colors"
                      aria-label="Toggle fullscreen"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-4 w-4" />
                      ) : (
                        <Maximize2 className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer / Details & Action Controls */}
            <div className="p-5 overflow-y-auto space-y-4 bg-[#0d0e1b]">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                    <span className="font-semibold text-amber-400">
                      {watchingMovie.genre}
                    </span>
                    <span>·</span>
                    <span>Directed by {watchingMovie.director}</span>
                    <span>·</span>
                    <span>{watchingMovie.releaseDate}</span>
                    <span>·</span>
                    <span className="font-mono-tabular text-slate-200">
                      {watchingMovie.price}
                    </span>
                  </div>

                  <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                    {watchingMovie.title}
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pt-1">
                    {watchingMovie.summary}
                  </p>
                </div>

                {/* Direct Action Buttons */}
                <div className="flex flex-row sm:flex-col items-stretch gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const m = watchingMovie;
                      handleCloseWatchModal();
                      handleOpenTrailer(m);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all shadow-md"
                  >
                    <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Open Trailer (Gemini)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleStartWatchParty(watchingMovie)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all shadow-md"
                  >
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Watch Party in IR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowWorldPicker((prev) => !prev)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-all"
                  >
                    <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save to World</span>
                  </button>

                  <a
                    href={watchingMovie.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <span>Full on Apple TV</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {/* World Picker drawer if opened */}
              {showWorldPicker ? (
                <div className="p-3 rounded-xl border border-cyan-500/30 bg-cyan-950/20 space-y-2 animate-in fade-in duration-150">
                  <p className="text-xs font-medium text-cyan-300">
                    Select a World to pin &ldquo;{watchingMovie.title}&rdquo;:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                    {worlds.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => handleSaveToWorld(w.id, w.name, watchingMovie)}
                        className="flex items-center justify-between p-2 rounded-lg border border-white/10 bg-black/40 hover:border-cyan-400/50 hover:bg-cyan-500/15 text-left transition-colors text-xs"
                      >
                        <span className="font-medium text-white truncate">{w.name}</span>
                        <span className="text-[11px] text-cyan-400 shrink-0 ml-2">Pin</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Ratings and Reviews Section inside Watch Modal */}
              <div className="pt-4 border-t border-white/[0.08]">
                <div className="mb-3">
                  <h3 className="font-display text-sm font-bold text-white flex items-center gap-2">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span>Audience Ratings &amp; Reviews</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Share your thoughts and read what BLIP viewers are saying about {watchingMovie.title}.
                  </p>
                </div>
                <MovieReviewsSection movie={watchingMovie} compact />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Standalone Movie Reviews & Ratings Modal */}
      {reviewingMovie ? (
        <MovieReviewsModal
          movie={reviewingMovie}
          onClose={() => setReviewingMovie(null)}
        />
      ) : null}

      {/* Gemini AI Movie Trailer Modal */}
      {trailerMovie ? (
        <MovieTrailerModal
          movie={trailerMovie}
          onClose={() => setTrailerMovie(null)}
          onOpenWatchPreview={(m) => handleOpenWatchModal(m)}
          onOpenReviews={(m) => setReviewingMovie(m)}
        />
      ) : null}
    </section>
  );
}
