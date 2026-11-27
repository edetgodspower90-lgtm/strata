'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Trophy,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type LeagueFilter = 'all' | 'nba' | 'nfl' | 'epl' | 'nhl' | 'ucl' | 'mlb';

interface LiveScoreCompetitor {
  abbr: string;
  name: string;
  score: string;
  logo: string | null;
  winner: boolean;
}

interface LiveScoreGame {
  id: string;
  league: string;
  leagueId: Exclude<LeagueFilter, 'all'> | 'soccer';
  provider?: string;
  shortName: string;
  state: 'in' | 'pre' | 'post';
  statusDetail: string;
  startTime: string;
  away: LiveScoreCompetitor;
  home: LiveScoreCompetitor;
}

const LEAGUE_TABS: { id: LeagueFilter; label: string }[] = [
  { id: 'all', label: 'All Leagues' },
  { id: 'nba', label: 'NBA' },
  { id: 'nfl', label: 'NFL' },
  { id: 'epl', label: 'EPL' },
  { id: 'nhl', label: 'NHL' },
  { id: 'ucl', label: 'UCL' },
  { id: 'mlb', label: 'MLB' },
];

export function LiveScoresTicker({
  compact = false,
  onSelectMatchup,
}: {
  compact?: boolean;
  onSelectMatchup?: (summary: string) => void;
}) {
  const [league, setLeague] = useState<LeagueFilter>('all');
  const [games, setGames] = useState<LiveScoreGame[]>([]);
  const [providers, setProviders] = useState<string[]>(['ESPN Live']);
  const [streamStatus, setStreamStatus] = useState<
    'connecting' | 'live' | 'fallback'
  >('connecting');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [changedIds, setChangedIds] = useState<string[]>([]);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  const railRef = useRef<HTMLDivElement | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerScoreFlash = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    setChangedIds(ids);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => {
      setChangedIds([]);
    }, 6000);
  }, []);

  const fetchScoresOnce = useCallback(
    async (selectedLeague: LeagueFilter, showSpinner = false) => {
      if (showSpinner) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetch(
          `/api/sports/scores?league=${encodeURIComponent(selectedLeague)}`,
          { cache: 'no-store' }
        );
        const data = (await res.json()) as {
          games?: LiveScoreGame[];
          providers?: string[];
          fetchedAt?: string;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error || 'Unable to load live sports scores.');
        }
        setGames(Array.isArray(data.games) ? data.games : []);
        if (Array.isArray(data.providers) && data.providers.length > 0) {
          setProviders(data.providers);
        }
        setFetchedAt(data.fetchedAt || new Date().toISOString());
        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load live scores.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Connect to Real-Time Server-Sent Events (/api/sports/stream)
  useEffect(() => {
    let active = true;
    let fallbackInterval: ReturnType<typeof setInterval> | null = null;

    const es = new EventSource(
      `/api/sports/stream?league=${encodeURIComponent(league)}`
    );

    es.addEventListener('scores', (event) => {
      if (!active) return;
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          games?: LiveScoreGame[];
          providers?: string[];
          fetchedAt?: string;
          changedGameIds?: string[];
        };
        setGames(Array.isArray(data.games) ? data.games : []);
        if (Array.isArray(data.providers) && data.providers.length > 0) {
          setProviders(data.providers);
        }
        setFetchedAt(data.fetchedAt || new Date().toISOString());
        setStreamStatus('live');
        setError(null);
        setLoading(false);
        if (Array.isArray(data.changedGameIds) && data.changedGameIds.length > 0) {
          triggerScoreFlash(data.changedGameIds);
        }
      } catch {
        // Ignore malformed event chunk
      }
    });

    es.addEventListener('stream_error', (event) => {
      if (!active) return;
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          error?: string;
        };
        if (data.error) setError(data.error);
      } catch {
        // Ignore
      }
      setLoading(false);
    });

    es.onerror = () => {
      if (!active) return;
      setStreamStatus('fallback');
      if (!fallbackInterval) {
        fetchScoresOnce(league, false);
        fallbackInterval = setInterval(() => {
          fetchScoresOnce(league, false);
        }, 20000);
      }
    };

    return () => {
      active = false;
      es.close();
      if (fallbackInterval) clearInterval(fallbackInterval);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    };
  }, [league, fetchScoresOnce, triggerScoreFlash]);

  useEffect(() => {
    if (!autoScroll || isHovered || games.length < 3) return;
    const el = railRef.current;
    if (!el) return;

    const timer = setInterval(() => {
      if (!railRef.current) return;
      const node = railRef.current;
      const maxScroll = node.scrollWidth - node.clientWidth;
      if (maxScroll <= 0) return;
      if (node.scrollLeft >= maxScroll - 2) {
        node.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        node.scrollBy({ left: 1.2 });
      }
    }, 28);

    return () => clearInterval(timer);
  }, [autoScroll, isHovered, games.length]);

  const liveCount = useMemo(
    () => games.filter((g) => g.state === 'in').length,
    [games]
  );

  return (
    <section
      aria-label="Real-time Live Scores Ticker"
      className={cn(
        'rounded-2xl border border-emerald-500/25 bg-white dark:bg-[#0a1017] overflow-hidden shadow-lg shadow-emerald-950/10',
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      )}
    >
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-lime-500 to-emerald-600 text-white flex items-center justify-center shrink-0">
            <Trophy className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Live Scores Ticker
              </h3>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <Radio
                  className={cn(
                    'h-3 w-3',
                    streamStatus === 'live' || liveCount > 0
                      ? 'animate-pulse text-rose-500'
                      : ''
                  )}
                  aria-hidden="true"
                />
                <span>
                  {liveCount > 0
                    ? `${liveCount} Live Now`
                    : streamStatus === 'live'
                      ? 'Real-Time Stream'
                      : streamStatus === 'connecting'
                        ? 'Connecting Stream...'
                        : 'Live Polling'}
                </span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {providers.join(' + ')}
              {fetchedAt
                ? ` · Synced ${new Date(fetchedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setAutoScroll((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500/40 transition-colors"
            title={autoScroll ? 'Pause ticker scroll' : 'Resume ticker scroll'}
          >
            {autoScroll ? (
              <>
                <Pause className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                <span>Auto-Scroll</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => fetchScoresOnce(league, true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500/40 transition-colors disabled:opacity-50"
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

      {/* League Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-3">
        {LEAGUE_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.id !== league) {
                setLoading(true);
                setStreamStatus('connecting');
                setLeague(tab.id);
              }
            }}
            className={cn(
              'px-3 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              league === tab.id
                ? 'bg-gradient-to-r from-lime-500 to-emerald-600 text-slate-950'
                : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-emerald-500/15'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Ticker Rail */}
      {error ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-center justify-between gap-3 text-xs text-rose-600 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchScoresOnce(league, true)}
            className="rounded-lg bg-rose-500/20 px-2.5 py-1 font-semibold hover:bg-rose-500/30"
          >
            Retry
          </button>
        </div>
      ) : loading && games.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="h-20 rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
            />
          ))}
        </div>
      ) : games.length > 0 ? (
        <div
          ref={railRef}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className="flex items-stretch gap-3 overflow-x-auto pb-1 scroll-smooth"
        >
          {games.map((game) => {
            const isLive = game.state === 'in';
            const justScored = changedIds.includes(game.id);
            return (
              <div
                key={game.id}
                onClick={() =>
                  onSelectMatchup?.(
                    `${game.league}: ${game.away.abbr} ${game.away.score} - ${game.home.abbr} ${game.home.score} (${game.statusDetail})`
                  )
                }
                className={cn(
                  'min-w-[224px] shrink-0 rounded-xl border p-3 transition-all space-y-2',
                  onSelectMatchup && 'cursor-pointer',
                  justScored
                    ? 'border-lime-400 ring-2 ring-lime-400/50 bg-lime-500/15'
                    : isLive
                      ? 'border-emerald-500/45 bg-gradient-to-br from-emerald-500/12 via-lime-500/5 to-transparent'
                      : 'border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#111923] hover:border-emerald-500/35'
                )}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono-tabular font-bold tracking-wider text-emerald-600 dark:text-lime-300">
                    {game.league}
                  </span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 font-medium truncate',
                      isLive
                        ? 'text-rose-500 dark:text-rose-400 font-semibold'
                        : 'text-slate-500 dark:text-slate-400'
                    )}
                  >
                    {isLive ? (
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                    ) : null}
                    <span>{justScored ? 'SCORE UPDATE' : game.statusDetail}</span>
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {game.away.logo && !failedLogos[game.away.logo] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={game.away.logo}
                          alt={game.away.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedLogos((prev) =>
                              game.away.logo && !prev[game.away.logo]
                                ? { ...prev, [game.away.logo]: true }
                                : prev
                            )
                          }
                          className="h-4 w-4 object-contain shrink-0"
                        />
                      ) : null}
                      <span
                        className={cn(
                          'text-xs font-semibold truncate',
                          game.away.winner
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        )}
                      >
                        {game.away.abbr} · {game.away.name}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-mono-tabular text-sm font-bold shrink-0',
                        game.away.winner || isLive
                          ? 'text-slate-950 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      )}
                    >
                      {game.away.score}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {game.home.logo && !failedLogos[game.home.logo] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={game.home.logo}
                          alt={game.home.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedLogos((prev) =>
                              game.home.logo && !prev[game.home.logo]
                                ? { ...prev, [game.home.logo]: true }
                                : prev
                            )
                          }
                          className="h-4 w-4 object-contain shrink-0"
                        />
                      ) : null}
                      <span
                        className={cn(
                          'text-xs font-semibold truncate',
                          game.home.winner
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        )}
                      >
                        {game.home.abbr} · {game.home.name}
                      </span>
                    </div>
                    <span
                      className={cn(
                        'font-mono-tabular text-sm font-bold shrink-0',
                        game.home.winner || isLive
                          ? 'text-slate-950 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      )}
                    >
                      {game.home.score}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          No games scheduled right now for this league filter.
        </p>
      )}
    </section>
  );
}
