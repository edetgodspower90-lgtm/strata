'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Clapperboard,
  ExternalLink,
  Film,
  Globe2,
  MessageSquare,
  Play,
  Radio,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { cn } from '@/lib/utils';
import type { RankedMovie } from '@/lib/cinema-movies';
import type { MovieTrailerData } from '@/lib/cinema-trailers';

export function MovieTrailerModal({
  movie,
  onClose,
  onOpenWatchPreview,
  onOpenReviews,
}: {
  movie: RankedMovie;
  onClose: () => void;
  onOpenWatchPreview?: (movie: RankedMovie) => void;
  onOpenReviews?: (movie: RankedMovie) => void;
}) {
  const { worlds, launchIrMediaRoom, createPost, showToast } = useBlip();

  const [trailerData, setTrailerData] = useState<MovieTrailerData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showWorldPicker, setShowWorldPicker] = useState<boolean>(false);
  const [failedEmbedUrl, setFailedEmbedUrl] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const res = await fetch('/api/cinema/trailer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            movieId: movie.id,
            title: movie.title,
            director: movie.director,
            releaseDate: movie.releaseDate,
            genre: movie.genre,
            previewVideoUrl: movie.previewVideoUrl,
            externalUrl: movie.externalUrl,
            forceRefresh: false,
          }),
        });

        const data = (await res.json()) as MovieTrailerData & { error?: string };

        if (!ignore) {
          if (!res.ok) {
            throw new Error(data.error || 'Failed to fetch movie trailer.');
          }
          setTrailerData(data);
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : 'Unable to search for trailer.'
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      ignore = true;
    };
  }, [movie]);

  const handleRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/cinema/trailer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          movieId: movie.id,
          title: movie.title,
          director: movie.director,
          releaseDate: movie.releaseDate,
          genre: movie.genre,
          previewVideoUrl: movie.previewVideoUrl,
          externalUrl: movie.externalUrl,
          forceRefresh: true,
        }),
      });

      const data = (await res.json()) as MovieTrailerData & { error?: string };

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch movie trailer.');
      }

      setTrailerData(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to search for trailer.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleStartWatchParty = () => {
    const mediaUrl = trailerData?.youtubeId
      ? `https://www.youtube.com/watch?v=${trailerData.youtubeId}`
      : trailerData?.embedUrl || movie.previewVideoUrl || '';
    onClose();
    launchIrMediaRoom({
      title: `Watch Party: ${movie.title}`,
      category: 'movies',
      description:
        trailerData?.highlightSummary ||
        `Live trailer watch party & discussion for ${movie.title}.`,
      mediaUrl,
      mediaType: trailerData?.youtubeId ? 'youtube' : 'video',
      stageLabel: trailerData?.trailerTitle || `${movie.title} · Official Trailer`,
    });
  };

  const handleSaveToWorld = (worldId: string, worldName: string) => {
    const genreTag = movie.genre.toLowerCase().replace(/[^a-z0-9]/g, '');
    const trailerLink = trailerData?.videoUrl || movie.externalUrl;
    createPost({
      mediaType: movie.posterUrl ? 'photo' : 'text',
      mediaUrl: movie.posterUrl || null,
      caption: `${trailerData?.trailerTitle || `${movie.title} Official Trailer`} (${movie.releaseDate}) · Directed by ${movie.director} — ${trailerLink}`,
      hashtags: ['cinema', 'trailer', genreTag].filter(Boolean),
      audience: 'public',
      worldId,
    });
    setShowWorldPicker(false);
    showToast(`Pinned trailer for "${movie.title}" to World "${worldName}"`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-2xl border border-violet-500/35 bg-[#0b0c16] text-white shadow-2xl overflow-hidden flex flex-col my-auto max-h-[94vh]"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/[0.08] bg-[#0e0e1a]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-amber-500 text-white flex items-center justify-center shrink-0 shadow-md">
              <Clapperboard className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-violet-400">
                  BLIP CINEMA · TRAILER
                </span>
                <span className="text-[11px] text-slate-500">·</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-[10px] font-semibold text-violet-300">
                  <Sparkles className="h-2.5 w-2.5" />
                  <span>Gemini Video Search</span>
                </span>
              </div>
              <h3 className="font-display text-sm font-bold text-white truncate">
                {movie.title}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleRefresh()}
              disabled={loading}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors disabled:opacity-40"
              title="Search again with Gemini"
              aria-label="Search again with Gemini"
            >
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin text-violet-400')} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
              aria-label="Close trailer modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Video Player Stage */}
        <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="relative h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20 animate-pulse">
                <Clapperboard className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-1 max-w-sm">
                <p className="font-display text-sm font-semibold text-white">
                  Searching for Official Trailer...
                </p>
                <p className="text-xs text-slate-400">
                  Gemini is querying Google Search for verified YouTube studio trailers and official video clips for &ldquo;{movie.title}&rdquo;.
                </p>
              </div>
            </div>
          ) : error && !trailerData ? (
            <div className="flex flex-col items-center justify-center p-6 text-center space-y-3">
              <AlertCircle className="h-8 w-8 text-rose-500" />
              <p className="text-sm font-semibold text-white">Trailer Search Error</p>
              <p className="text-xs text-slate-400 max-w-sm">{error}</p>
              <button
                type="button"
                onClick={() => void handleRefresh()}
                className="px-4 py-1.5 rounded-xl bg-violet-600 text-xs font-semibold text-white hover:bg-violet-500 transition-colors"
              >
                Retry Search
              </button>
            </div>
          ) : trailerData?.youtubeId ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${trailerData.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
              title={trailerData.trailerTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : trailerData?.embedUrl && failedEmbedUrl !== trailerData.embedUrl ? (
            <video
              src={trailerData.embedUrl}
              poster={movie.posterUrl || undefined}
              controls
              autoPlay
              playsInline
              onError={() =>
                setFailedEmbedUrl(trailerData.embedUrl ?? null)
              }
              className="w-full h-full object-contain"
            />
          ) : trailerData?.embedUrl ? (
            <div className="flex flex-col items-center justify-center p-6 text-center space-y-2 text-xs text-slate-400">
              <Film className="h-7 w-7 text-violet-400 opacity-80" aria-hidden="true" />
              <p className="font-semibold text-white">Preview clip unavailable</p>
              <p>Use the external link below to view the official trailer page.</p>
            </div>
          ) : (
            <div className="text-center p-6 text-xs text-slate-400">
              No embeddable clip found for this movie.
            </div>
          )}

          {/* Watermark badge on top */}
          {trailerData ? (
            <div className="absolute top-3 left-3 pointer-events-none flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-white">
                <span className="h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                <span>
                  {trailerData.youtubeId ? 'YOUTUBE TRAILER' : 'CLIP PREVIEW'}
                </span>
              </span>
              {trailerData.duration ? (
                <span className="px-2 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[10px] font-mono-tabular text-amber-300">
                  {trailerData.duration}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Trailer Details & Action Controls */}
        {trailerData ? (
          <div className="p-5 overflow-y-auto space-y-4 bg-[#0d0e1b]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap text-xs text-slate-400">
                  <span className="font-semibold text-violet-400">
                    {trailerData.channelOrDistributor}
                  </span>
                  <span>·</span>
                  <span>Directed by {movie.director}</span>
                  <span>·</span>
                  <span>{movie.releaseDate}</span>
                  <span>·</span>
                  <span className="text-slate-300">{movie.genre}</span>
                </div>

                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  {trailerData.trailerTitle}
                </h2>

                {/* Gemini AI Highlight Card */}
                <div className="rounded-xl border border-violet-500/25 bg-gradient-to-r from-violet-500/10 via-indigo-500/5 to-transparent p-3 flex items-start gap-2.5">
                  <Sparkles className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-200 leading-relaxed">
                    <span className="font-semibold text-violet-300">
                      Gemini Highlights:{' '}
                    </span>
                    {trailerData.highlightSummary}
                  </div>
                </div>

                {/* Verified Grounding Sources */}
                {trailerData.sources.length > 0 ? (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-medium text-slate-400">
                      Verified search sources:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {trailerData.sources.map((src, idx) => (
                        <a
                          key={idx}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-white/10 bg-white/5 text-[11px] text-slate-300 hover:text-violet-300 hover:border-violet-500/40 hover:bg-violet-500/10 transition-colors"
                        >
                          <span className="truncate max-w-[200px]">{src.title}</span>
                          <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-row sm:flex-col items-stretch gap-2 shrink-0">
                {onOpenWatchPreview ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenWatchPreview(movie);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all shadow-md"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    <span>Watch Stream</span>
                  </button>
                ) : null}

                {onOpenReviews ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenReviews(movie);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-all"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reviews &amp; Rating</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={handleStartWatchParty}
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

                {trailerData.videoUrl ? (
                  <a
                    href={trailerData.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <span>
                      {trailerData.youtubeId ? 'Open on YouTube' : 'Official Page'}
                    </span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </div>

            {/* World Picker drawer if opened */}
            {showWorldPicker ? (
              <div className="p-3 rounded-xl border border-cyan-500/30 bg-cyan-950/20 space-y-2 animate-in fade-in duration-150">
                <p className="text-xs font-medium text-cyan-300">
                  Select a World to pin trailer for &ldquo;{movie.title}&rdquo;:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {worlds.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => handleSaveToWorld(w.id, w.name)}
                      className="flex items-center justify-between p-2 rounded-lg border border-white/10 bg-black/40 hover:border-cyan-400/50 hover:bg-cyan-500/15 text-left transition-colors text-xs"
                    >
                      <span className="font-medium text-white truncate">{w.name}</span>
                      <span className="text-[11px] text-cyan-400 shrink-0 ml-2">Pin</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
