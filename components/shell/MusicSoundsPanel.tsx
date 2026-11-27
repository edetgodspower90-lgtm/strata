'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Disc3,
  Music,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { cn } from '@/lib/utils';
import type { GenreRankingItem, MusicChartsPayload } from '@/lib/music-charts';

function formatListenersScore(score: number): string {
  if (!score || score <= 0) return '—';
  if (score >= 1_000_000) return `${(score / 1_000_000).toFixed(2)}M`;
  if (score >= 1_000) return `${Math.round(score / 1_000)}k`;
  return String(score);
}

function GenreThumb({ src, alt }: { src: string | null; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-fuchsia-600/25 via-purple-600/25 to-indigo-700/30 border border-fuchsia-500/20 flex items-center justify-center shrink-0 text-fuchsia-400">
        <Music className="h-3.5 w-3.5" aria-hidden="true" />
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
      className="h-8 w-8 rounded-lg object-cover border border-white/10 shrink-0"
    />
  );
}

export function MusicSoundsPanel() {
  const {
    setActiveSection,
    setSelectedWorldId,
    setWorldsCategoryFilter,
    showToast,
  } = useBlip();

  const [rankings, setRankings] = useState<GenreRankingItem[]>([]);
  const [providers, setProviders] = useState<string[]>(['Deezer Charts']);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [playingGenreId, setPlayingGenreId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setPlayingGenreId(null);
  }, []);

  const loadRankings = useCallback(async (forceRefresh = false) => {
    try {
      const res = await fetch(
        `/api/music/charts?genre=all${forceRefresh ? '&refresh=1' : ''}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as MusicChartsPayload & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load music genre rankings.');
      }
      setRankings(Array.isArray(data.genreRankings) ? data.genreRankings : []);
      if (Array.isArray(data.providers) && data.providers.length > 0) {
        setProviders(data.providers);
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load music genre rankings.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadRankings(false);
    }, 0);
    return () => {
      clearTimeout(timer);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, [loadRankings]);

  const handleTogglePreview = (item: GenreRankingItem) => {
    if (!item.topTrackPreviewUrl) return;
    if (playingGenreId === item.id) {
      stopAudio();
      return;
    }
    stopAudio();
    const audio = new Audio(item.topTrackPreviewUrl);
    audio.volume = 0.75;
    audio.onended = () => {
      setPlayingGenreId(null);
      audioRef.current = null;
    };
    audio.onerror = () => {
      setPlayingGenreId(null);
      audioRef.current = null;
    };
    audioRef.current = audio;
    setPlayingGenreId(item.id);
    void audio.play().catch(() => {
      setPlayingGenreId(null);
      audioRef.current = null;
    });
    showToast(`Playing #1 in ${item.name}: ${item.topTrackTitle}`);
  };

  const openMusicWorlds = () => {
    stopAudio();
    setSelectedWorldId(null);
    setWorldsCategoryFilter('Music & Sound');
    setActiveSection('worlds');
  };

  const visibleRankings = expanded ? rankings : rankings.slice(0, 5);

  return (
    <section
      aria-label="Music and Sounds Global Rankings"
      className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] p-4"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 min-w-0">
          <Disc3
            className={cn(
              'h-4 w-4 text-fuchsia-500 shrink-0',
              playingGenreId && 'animate-spin'
            )}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
              Music &amp; Sounds
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Global genre listener rankings
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void loadRankings(true);
          }}
          disabled={loading}
          className="p-1.5 rounded-lg text-slate-400 hover:text-fuchsia-500 hover:bg-fuchsia-500/10 transition-colors disabled:opacity-50 shrink-0"
          aria-label="Refresh music genre rankings"
          title="Refresh rankings"
        >
          <RefreshCw
            className={cn('h-3.5 w-3.5', loading && 'animate-spin')}
            aria-hidden="true"
          />
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadRankings(true);
            }}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : loading && rankings.length === 0 ? (
        <div className="space-y-2">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-11 rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
            />
          ))}
        </div>
      ) : visibleRankings.length > 0 ? (
        <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
          {visibleRankings.map((item) => {
            const isPlaying = playingGenreId === item.id;
            return (
              <div
                key={item.id}
                className={cn(
                  'py-2.5 flex items-center justify-between gap-2.5 transition-colors px-1.5 -mx-1.5 rounded-lg',
                  isPlaying
                    ? 'bg-fuchsia-500/10'
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span
                    className={cn(
                      'font-mono-tabular text-xs font-bold w-5 shrink-0',
                      item.rank <= 3
                        ? 'text-fuchsia-600 dark:text-fuchsia-300'
                        : 'text-slate-400'
                    )}
                  >
                    {String(item.rank).padStart(2, '0')}
                  </span>

                  <GenreThumb src={item.topTrackCover} alt={item.name} />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      <span>{item.topTrackTitle}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono-tabular text-fuchsia-600 dark:text-fuchsia-300">
                        {formatListenersScore(item.chartIndex)}
                      </span>
                    </p>
                  </div>
                </div>

                {item.topTrackPreviewUrl ? (
                  <button
                    type="button"
                    onClick={() => handleTogglePreview(item)}
                    className={cn(
                      'h-7 w-7 rounded-lg flex items-center justify-center shrink-0 transition-colors',
                      isPlaying
                        ? 'bg-fuchsia-600 text-white'
                        : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-fuchsia-500/40 hover:text-fuchsia-500'
                    )}
                    aria-label={
                      isPlaying
                        ? `Pause ${item.name} #1 preview`
                        : `Play ${item.name} #1 preview`
                    }
                    title={`Preview #1 in ${item.name}`}
                  >
                    {isPlaying ? (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : (
        <p className="py-2 text-xs text-slate-500 dark:text-slate-400">
          No genre ranking data available right now.
        </p>
      )}

      <div className="mt-3 pt-2.5 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
        {rankings.length > 5 ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-fuchsia-500 transition-colors"
          >
            {expanded ? 'Show Top 5' : `All ${rankings.length} Genres`}
          </button>
        ) : (
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {providers[0]}
          </span>
        )}

        <button
          type="button"
          onClick={openMusicWorlds}
          className="inline-flex items-center gap-1 text-xs font-semibold text-fuchsia-600 dark:text-fuchsia-300 hover:underline whitespace-nowrap"
        >
          <span>Discover Full Charts</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
