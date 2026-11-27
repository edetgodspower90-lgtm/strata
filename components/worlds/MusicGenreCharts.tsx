'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Disc3,
  ExternalLink,
  Globe2,
  Heart,
  MessageSquare,
  Music,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { cn } from '@/lib/utils';
import type {
  GenreRankingItem,
  MusicChartsPayload,
  MusicGenreId,
  RankedTrack,
} from '@/lib/music-charts';
import {
  getTrackReaction,
  saveTrackNote,
  subscribeToTrackReactions,
  toggleTrackLike,
} from '@/lib/music-reactions';

const GENRE_TABS: { id: MusicGenreId; label: string }[] = [
  { id: 'all', label: 'All Genres' },
  { id: 'pop', label: 'Pop' },
  { id: 'hiphop', label: 'Hip-Hop & Rap' },
  { id: 'afrobeats', label: 'Afrobeats' },
  { id: 'rnb', label: 'R&B & Soul' },
  { id: 'electronic', label: 'Electronic' },
  { id: 'dance', label: 'Dance' },
  { id: 'rock', label: 'Rock' },
  { id: 'alternative', label: 'Alternative' },
  { id: 'latin', label: 'Latin' },
  { id: 'jazz', label: 'Jazz' },
  { id: 'classical', label: 'Classical' },
];

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '--:--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatChartScore(score: number | null): string {
  if (!score || score <= 0) return '—';
  if (score >= 1_000_000) return `${(score / 1_000_000).toFixed(2)}M`;
  if (score >= 1_000) return `${Math.round(score / 1_000)}k`;
  return String(score);
}

function ArtworkThumb({
  src,
  alt,
  sizeClass = 'h-11 w-11',
}: {
  src: string | null;
  alt: string;
  sizeClass?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = Boolean(src && failedSrc === src);

  if (!src || failed) {
    return (
      <div
        className={cn(
          sizeClass,
          'rounded-lg bg-gradient-to-br from-fuchsia-600/25 via-purple-600/25 to-indigo-700/30 border border-fuchsia-500/20 flex items-center justify-center shrink-0 text-fuchsia-400'
        )}
      >
        <Music className="h-4 w-4" aria-hidden="true" />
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
      className={cn(
        sizeClass,
        'rounded-lg object-cover bg-slate-900/60 border border-white/10 shrink-0'
      )}
    />
  );
}

export function MusicGenreCharts({
  compact = false,
  onSelectTrack,
}: {
  compact?: boolean;
  onSelectTrack?: (summary: string) => void;
}) {
  const {
    worlds,
    activeTrack,
    isTrackPlaying,
    playTrack,
    launchIrMediaRoom,
    createPost,
    showToast,
  } = useBlip();

  const [genre, setGenre] = useState<MusicGenreId>('all');
  const [search, setSearch] = useState('');
  const [tracks, setTracks] = useState<RankedTrack[]>([]);
  const [genreRankings, setGenreRankings] = useState<GenreRankingItem[]>([]);
  const [providers, setProviders] = useState<string[]>(['Deezer Charts']);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [, setReactionRevision] = useState(0);
  const [noteTrack, setNoteTrack] = useState<RankedTrack | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [saveTrackTarget, setSaveTrackTarget] = useState<RankedTrack | null>(
    null
  );

  useEffect(() => {
    const unsub = subscribeToTrackReactions(() => {
      setReactionRevision((r) => r + 1);
    });
    return () => unsub();
  }, []);

  const loadCharts = useCallback(
    async (selectedGenre: MusicGenreId, forceRefresh = false) => {
      try {
        const res = await fetch(
          `/api/music/charts?genre=${encodeURIComponent(selectedGenre)}${
            forceRefresh ? '&refresh=1' : ''
          }`,
          { cache: 'no-store' }
        );
        const data = (await res.json()) as MusicChartsPayload & {
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || 'Unable to load music charts.');
        }
        setTracks(Array.isArray(data.tracks) ? data.tracks : []);
        if (Array.isArray(data.genreRankings) && data.genreRankings.length > 0) {
          setGenreRankings(data.genreRankings);
        }
        if (Array.isArray(data.providers) && data.providers.length > 0) {
          setProviders(data.providers);
        }
        setFetchedAt(data.fetchedAt || new Date().toISOString());
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load music charts.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadCharts(genre, false);
    }, 0);
    return () => clearTimeout(timer);
  }, [genre, loadCharts]);

  const handleSelectGenre = (nextGenre: MusicGenreId) => {
    if (nextGenre === genre) return;
    setLoading(true);
    setError(null);
    setGenre(nextGenre);
  };

  const handleTogglePreview = (track: RankedTrack) => {
    if (!track.previewUrl) return;
    playTrack({
      id: track.id,
      title: track.title,
      artist: track.artist,
      album: track.album,
      genreName: track.genreName,
      coverUrl: track.coverUrl,
      previewUrl: track.previewUrl,
      externalUrl: track.externalUrl,
      durationSeconds: track.durationSeconds,
    });
    onSelectTrack?.(`Playing preview: ${track.title} by ${track.artist}`);
  };

  const handleListenInIr = (track: RankedTrack) => {
    launchIrMediaRoom({
      title: `Listening Room: ${track.title}`,
      category: 'music',
      description: `Live listening session for "${track.title}" by ${track.artist} (${track.genreName}).`,
      mediaUrl: track.previewUrl || '',
      mediaType: 'audio',
      stageLabel: `${track.title} — ${track.artist}`,
    });
  };

  const handleSaveNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTrack) return;
    saveTrackNote(noteTrack.id, noteInput);
    showToast(`Saved sound note on "${noteTrack.title}"`);
    setNoteTrack(null);
    setNoteInput('');
  };

  const handleShareTrackToWorld = (worldId: string, worldName: string) => {
    if (!saveTrackTarget) return;
    createPost({
      mediaType: saveTrackTarget.coverUrl ? 'photo' : 'text',
      mediaUrl: saveTrackTarget.coverUrl,
      caption: `Spinning "${saveTrackTarget.title}" by ${saveTrackTarget.artist} (${saveTrackTarget.genreName}) — ${saveTrackTarget.externalUrl}`,
      hashtags: [
        'music',
        saveTrackTarget.genreName.toLowerCase().replace(/[^a-z0-9]/g, ''),
      ].filter(Boolean),
      audience: 'public',
      worldId,
    });
    showToast(`Shared "${saveTrackTarget.title}" to "${worldName}"`);
    setSaveTrackTarget(null);
  };

  const filteredTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [tracks, search]);

  const activeGenreLabel =
    GENRE_TABS.find((t) => t.id === genre)?.label ?? 'All Genres';

  return (
    <section
      aria-label="Music Genres and Live Rankings"
      className={cn(
        'rounded-2xl border border-fuchsia-500/25 bg-white dark:bg-[#0c0c16] overflow-hidden shadow-lg shadow-fuchsia-950/10',
        compact ? 'p-4' : 'p-5 sm:p-6'
      )}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-fuchsia-500 to-purple-600 text-white flex items-center justify-center shrink-0">
            <Disc3
              className={cn(
                'h-4 w-4',
                activeTrack && isTrackPlaying && 'animate-spin'
              )}
              aria-hidden="true"
            />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              Music Genres &amp; Live Chart Rankings
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {providers.join(' / ')}
              <span aria-hidden="true"> · </span>
              <span>{genreRankings.length || 11} ranked genres</span>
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
          <div className="relative flex-1 sm:w-52">
            <Search
              className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tracks or artists..."
              aria-label="Filter ranked tracks"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141422] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-fuchsia-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadCharts(genre, true);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-fuchsia-500/40 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 text-fuchsia-500',
                loading && 'animate-spin'
              )}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Live Genre Power Rankings Leaderboard */}
      {genreRankings.length > 0 ? (
        <div className="py-4 border-b border-slate-200/80 dark:border-white/[0.08]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp
                className="h-4 w-4 text-fuchsia-500"
                aria-hidden="true"
              />
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Genre Standings by Live Chart Momentum
              </h4>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Click any genre to inspect its Top 15
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {genreRankings.map((item) => {
              const isSelected = genre === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectGenre(item.id)}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors min-w-0',
                    isSelected
                      ? 'border-fuchsia-500/60 bg-fuchsia-500/12'
                      : 'border-slate-200/80 dark:border-white/[0.07] bg-slate-50/70 dark:bg-white/[0.02] hover:border-fuchsia-500/35'
                  )}
                >
                  <span
                    className={cn(
                      'font-mono-tabular text-sm font-bold w-6 shrink-0',
                      item.rank <= 3
                        ? 'text-fuchsia-600 dark:text-fuchsia-300'
                        : 'text-slate-400 dark:text-slate-500'
                    )}
                  >
                    {String(item.rank).padStart(2, '0')}
                  </span>

                  <ArtworkThumb
                    src={item.topTrackCover}
                    alt={`${item.name} #1`}
                    sizeClass="h-9 w-9"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {item.name}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-fuchsia-600 dark:text-fuchsia-300 shrink-0">
                        {formatChartScore(item.chartIndex)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      #1 {item.topTrackTitle} · {item.topTrackArtist}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* Genre Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-3.5 border-b border-slate-200/80 dark:border-white/[0.08]">
        {GENRE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleSelectGenre(tab.id)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              genre === tab.id
                ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white'
                : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-fuchsia-500/15'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Selected Genre Track Chart Table / List */}
      <div className="pt-3.5">
        <div className="flex items-center justify-between gap-2 mb-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {activeGenreLabel} · Top Ranked Tracks
          </span>
          <span className="font-mono-tabular">
            {filteredTracks.length} {filteredTracks.length === 1 ? 'track' : 'tracks'}
          </span>
        </div>

        {error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-300">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadCharts(genre, true);
              }}
              className="rounded-lg bg-rose-500/20 px-3 py-1.5 font-semibold hover:bg-rose-500/30 whitespace-nowrap"
            >
              Retry
            </button>
          </div>
        ) : loading && tracks.length === 0 ? (
          <div className="space-y-2 py-1">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-14 rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
              />
            ))}
          </div>
        ) : filteredTracks.length > 0 ? (
          <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
            {filteredTracks.map((track) => {
              const isCurrentTrack = activeTrack?.id === track.id;
              const isPlaying = isCurrentTrack && isTrackPlaying;
              const reaction = getTrackReaction(track.id);

              return (
                <div
                  key={track.id}
                  className={cn(
                    'flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2.5 px-2 rounded-lg transition-colors',
                    isCurrentTrack
                      ? 'bg-fuchsia-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      className={cn(
                        'font-mono-tabular text-sm font-bold w-7 text-right shrink-0',
                        track.rank <= 3
                          ? 'text-fuchsia-600 dark:text-fuchsia-300'
                          : 'text-slate-400 dark:text-slate-500'
                      )}
                    >
                      {String(track.rank).padStart(2, '0')}
                    </span>

                    <ArtworkThumb
                      src={track.coverUrl}
                      alt={`${track.title} cover`}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {track.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        <span>{track.artist}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{track.album}</span>
                        {track.durationSeconds > 0 ? (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono-tabular">
                              {formatDuration(track.durationSeconds)}
                            </span>
                          </>
                        ) : null}
                      </p>
                      {reaction.note ? (
                        <p className="mt-0.5 text-[11px] text-fuchsia-600 dark:text-fuchsia-300 truncate">
                          Note: &ldquo;{reaction.note}&rdquo;
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap pl-10 sm:pl-0">
                    {/* Track Like reaction */}
                    <button
                      type="button"
                      onClick={() => toggleTrackLike(track.id)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors',
                        reaction.liked
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'text-slate-500 dark:text-slate-400 hover:bg-rose-500/10 hover:text-rose-500'
                      )}
                      aria-label={`React to ${track.title}`}
                      title="Like track"
                    >
                      <Heart
                        className={cn('h-3.5 w-3.5', reaction.liked && 'fill-current')}
                        aria-hidden="true"
                      />
                      {reaction.likesCount > 0 ? (
                        <span className="font-mono-tabular text-[11px]">
                          {reaction.likesCount}
                        </span>
                      ) : null}
                    </button>

                    {/* Sound Note */}
                    <button
                      type="button"
                      onClick={() => {
                        setNoteTrack(track);
                        setNoteInput(reaction.note || '');
                      }}
                      className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-violet-500 hover:bg-violet-500/10 transition-colors"
                      aria-label={`Add sound note for ${track.title}`}
                      title="Add sound note"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {/* Save Track to World */}
                    <button
                      type="button"
                      onClick={() => setSaveTrackTarget(track)}
                      className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-cyan-500 hover:bg-cyan-500/10 transition-colors"
                      aria-label={`Share ${track.title} to a World`}
                      title="Share to World"
                    >
                      <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    {/* Listen in IR Room */}
                    <button
                      type="button"
                      onClick={() => handleListenInIr(track)}
                      className="inline-flex items-center gap-1 rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/10 px-2.5 py-1.5 text-xs font-semibold text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-500/20 transition-colors whitespace-nowrap"
                      title="Launch live IR Listening Room with this track"
                    >
                      <Radio className="h-3 w-3" aria-hidden="true" />
                      <span className="hidden md:inline">IR Room</span>
                    </button>

                    {track.previewUrl ? (
                      <button
                        type="button"
                        onClick={() => handleTogglePreview(track)}
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap',
                          isPlaying
                            ? 'bg-fuchsia-600 text-white'
                            : 'border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-fuchsia-500/40'
                        )}
                        aria-label={
                          isPlaying
                            ? `Pause ${track.title} preview`
                            : `Play ${track.title} preview`
                        }
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Play</span>
                          </>
                        )}
                      </button>
                    ) : null}

                    <a
                      href={track.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-fuchsia-500 hover:bg-fuchsia-500/10 transition-colors"
                      aria-label={`Open ${track.title} in external player`}
                      title="Open track"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No ranked tracks match &ldquo;{search}&rdquo; in {activeGenreLabel}.
            </p>
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-xs font-semibold text-fuchsia-500 hover:underline"
              >
                Clear Filter
              </button>
            ) : null}
          </div>
        )}
      </div>

      {/* Sound Note Modal */}
      {noteTrack ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setNoteTrack(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-fuchsia-500/30 bg-white dark:bg-[#0e0e18] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                Sound Note · {noteTrack.title}
              </h4>
              <button
                type="button"
                onClick={() => setNoteTrack(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveNoteSubmit} className="space-y-3">
              <input
                type="text"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Share a lyric line, mood, or mix note..."
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-fuchsia-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNoteTrack(null)}
                  className="rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-4 py-1.5 text-xs font-semibold text-white hover:brightness-110"
                >
                  Save Note
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Share Track to World Modal */}
      {saveTrackTarget ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setSaveTrackTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-cyan-500/30 bg-white dark:bg-[#0e0e18] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-white/[0.08]">
              <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                Share &ldquo;{saveTrackTarget.title}&rdquo; to World
              </h4>
              <button
                type="button"
                onClick={() => setSaveTrackTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {worlds.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleShareTrackToWorld(w.id, w.name)}
                  className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] p-3 text-left hover:border-cyan-500/40 hover:bg-cyan-500/10 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {w.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {w.category}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 shrink-0">
                    Post
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
