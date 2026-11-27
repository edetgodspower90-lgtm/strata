'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Gamepad2,
  Radio,
  RefreshCw,
  Search,
  Share2,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import type { GamingTitleItem } from '@/app/api/worlds/gaming/route';
import { cn } from '@/lib/utils';

const GAMING_GENRES = [
  { id: 'all', label: 'All Trending' },
  { id: 'shooter', label: 'Shooters' },
  { id: 'mmorpg', label: 'MMORPG' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'moba', label: 'MOBA' },
  { id: 'racing', label: 'Racing' },
];

export function GamingWorldHub({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { launchIrMediaRoom, createPost, showToast } = useBlip();

  const [genre, setGenre] = useState('all');
  const [search, setSearch] = useState('');
  const [games, setGames] = useState<GamingTitleItem[]>([]);
  const [provider, setProvider] = useState('FreeToGame Live Catalog');
  const [loading, setLoading] = useState(true);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  const loadGames = useCallback(async (selectedGenre: string, refresh = false) => {
    try {
      const res = await fetch(
        `/api/worlds/gaming?genre=${encodeURIComponent(selectedGenre)}${
          refresh ? '&refresh=1' : ''
        }`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as {
        games?: GamingTitleItem[];
        provider?: string;
      };
      if (Array.isArray(data.games)) setGames(data.games);
      if (data.provider) setProvider(data.provider);
    } catch {
      // handled gracefully by API fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadGames(genre, false);
    }, 0);
    return () => clearTimeout(t);
  }, [genre, loadGames]);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q) ||
        g.publisher.toLowerCase().includes(q)
    );
  }, [games, search]);

  return (
    <section
      aria-label="Gaming World Live Hub"
      className={cn(
        'rounded-2xl border border-emerald-500/25 bg-white dark:bg-[#0c0c16] overflow-hidden shadow-lg shadow-emerald-950/10',
        compact ? 'p-4' : 'p-5 sm:p-6'
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0">
            <Gamepad2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              Gaming Arena · Trending Titles &amp; Squads
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {provider} · Launch live voice &amp; co-play rooms in IR Gaming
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
              placeholder="Filter games..."
              aria-label="Filter trending games"
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141422] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void loadGames(genre, true);
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500/40 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 text-emerald-500',
                loading && 'animate-spin'
              )}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Genre Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-3.5 border-b border-slate-200/80 dark:border-white/[0.08]">
        {GAMING_GENRES.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.id === genre) return;
              setLoading(true);
              setGenre(tab.id);
            }}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
              genre === tab.id
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white'
                : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-emerald-500/15'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Games Grid */}
      <div className="pt-4">
        {loading && games.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-56 rounded-2xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGames.map((game) => (
              <article
                key={game.id}
                className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#11111f] overflow-hidden flex flex-col justify-between hover:border-emerald-500/40 transition-colors"
              >
                <div>
                  <div className="relative h-36 w-full bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 overflow-hidden">
                    {game.thumbnail && !failedThumbs[game.thumbnail] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={game.thumbnail}
                        alt={game.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedThumbs((prev) =>
                            prev[game.thumbnail]
                              ? prev
                              : { ...prev, [game.thumbnail]: true }
                          )
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-emerald-400/70">
                        <Gamepad2 className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-2.5 left-3 rounded-lg bg-emerald-500/90 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                      {game.genre}
                    </span>
                    <span className="absolute bottom-2.5 right-3 text-[10px] font-medium text-slate-200">
                      {game.platform}
                    </span>
                  </div>

                  <div className="p-3.5 space-y-1.5">
                    <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
                      {game.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {game.publisher} · {game.releaseDate}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {game.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="px-3.5 pb-3.5 pt-1 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      launchIrMediaRoom({
                        title: `Squad Up: ${game.title}`,
                        category: 'gaming',
                        description: `${game.genre} squad & strategy lobby for ${game.title} (${game.publisher}).`,
                        stageLabel: `${game.title} · Live Squad Lobby`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap"
                  >
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Squad in IR</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        createPost({
                          mediaType: 'text',
                          mediaUrl: null,
                          caption: `Looking for a squad in ${game.title} (${game.genre}) — ${game.gameUrl}`,
                          hashtags: ['gaming', game.genre.toLowerCase().replace(/[^a-z0-9]/g, '')].filter(Boolean),
                          audience: 'public',
                        });
                        showToast(`Shared ${game.title} LFG post to Home Feed`);
                      }}
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors"
                      aria-label={`Share ${game.title} to Feed`}
                      title="Share LFG to Feed"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <a
                      href={game.gameUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-500 hover:bg-emerald-500/10 transition-colors"
                      aria-label={`Open ${game.title} details`}
                      title="Game Details"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
