'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import {
  fetchSimulatedHashtagAnalytics,
  formatCompactNumber,
  type HashtagAnalyticsSnapshot,
  type HashtagPerformanceMetric,
} from '@/lib/hashtag-analytics-engine';
import { HashtagMomentumChart } from '@/components/shell/HashtagMomentumChart';
import { cn } from '@/lib/utils';

export function TrendingTopicsWidget({
  onSelectHashtag,
}: {
  onSelectHashtag?: (tag: string) => void;
}) {
  const { posts, settings, setActiveSection } = useBlip();

  const [snapshot, setSnapshot] = useState<HashtagAnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [liveStreaming, setLiveStreaming] = useState<boolean>(true);
  const [inspectedTag, setInspectedTag] = useState<string | null>(null);

  const tickRef = useRef<number>(0);
  const postsRef = useRef(posts);

  useEffect(() => {
    postsRef.current = posts;
  }, [posts]);

  const runAnalysis = useCallback(async (isInitial = false) => {
    if (isInitial) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }

    try {
      const nextStep = tickRef.current;
      tickRef.current += 1;
      const result = await fetchSimulatedHashtagAnalytics(
        postsRef.current,
        nextStep
      );
      setSnapshot(result);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to process hashtag performance data.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial fetch & re-compute whenever user posts change
  useEffect(() => {
    const timer = setTimeout(() => {
      void runAnalysis(snapshot === null);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [posts.length, runAnalysis]);

  // Real-time simulated analytical stream ticks
  useEffect(() => {
    if (!liveStreaming) return;
    const interval = setInterval(() => {
      void runAnalysis(false);
    }, 5000);
    return () => clearInterval(interval);
  }, [liveStreaming, runAnalysis]);

  const topics = useMemo(() => snapshot?.topics ?? [], [snapshot]);

  const activeChartTopic: HashtagPerformanceMetric | null = useMemo(() => {
    if (topics.length === 0) return null;
    if (inspectedTag) {
      const match = topics.find(
        (t) => t.tag.toLowerCase() === inspectedTag.toLowerCase()
      );
      if (match) return match;
    }
    return snapshot?.topTag ?? topics[0];
  }, [topics, inspectedTag, snapshot]);

  const isTopTagChart =
    Boolean(activeChartTopic && snapshot?.topTag) &&
    activeChartTopic?.tag === snapshot?.topTag?.tag;

  const handleTagClick = (tag: string) => {
    if (onSelectHashtag) {
      onSelectHashtag(tag);
    } else {
      setActiveSection('explore');
    }
  };

  return (
    <section
      aria-label="Trending Topics"
      className="rounded-2xl border border-slate-200/80 dark:border-violet-500/25 bg-white dark:bg-[#0d0b1a]/95 p-4 shadow-lg shadow-violet-950/20"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
            Trending Topics
          </h2>
          {snapshot ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular truncate">
              {formatCompactNumber(snapshot.totalAnalyzedEvents)} events · 24h window
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setLiveStreaming((prev) => !prev)}
            className={cn(
              'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap',
              liveStreaming
                ? 'text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
            )}
            aria-label={
              liveStreaming
                ? 'Pause live analytics stream'
                : 'Resume live analytics stream'
            }
            title={
              liveStreaming
                ? 'Pause live analytics stream'
                : 'Resume live analytics stream'
            }
          >
            {liveStreaming ? (
              <Pause className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{liveStreaming ? 'Live' : 'Paused'}</span>
          </button>

          <button
            type="button"
            onClick={() => void runAnalysis(false)}
            disabled={loading || refreshing}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-violet-500 dark:hover:text-violet-300 hover:bg-violet-500/10 transition-colors disabled:opacity-50"
            aria-label="Refresh hashtag analytics"
            title="Refresh hashtag analytics"
          >
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5',
                (loading || refreshing) && 'animate-spin'
              )}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('explore')}
            className="pl-1 text-xs font-medium text-violet-600 dark:text-violet-400 hover:text-violet-500 dark:hover:text-violet-300 transition-colors whitespace-nowrap"
          >
            See all →
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && topics.length === 0 ? (
        <div
          className="space-y-3 py-1"
          aria-busy="true"
          aria-label="Loading trending topics"
        >
          <div className="h-36 rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse" />
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-10 rounded-xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
            />
          ))}
        </div>
      ) : error && topics.length === 0 ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void runAnalysis(true)}
            className="text-[11px] font-semibold underline hover:no-underline"
          >
            Retry analysis
          </button>
        </div>
      ) : topics.length > 0 ? (
        <div className="space-y-4">
          {/* Interactive D3 24-Hour Momentum Chart for Top Hashtag */}
          {activeChartTopic ? (
            <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleTagClick(activeChartTopic.tag)}
                      className="font-display text-sm font-bold text-slate-900 dark:text-white hover:text-violet-500 dark:hover:text-violet-300 transition-colors truncate"
                    >
                      #{activeChartTopic.tag}
                    </button>
                    {!isTopTagChart ? (
                      <button
                        type="button"
                        onClick={() => setInspectedTag(null)}
                        className="text-[11px] font-medium text-violet-600 dark:text-violet-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        Reset to #1
                      </button>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {isTopTagChart ? 'Top Hashtag' : 'Selected'} ·{' '}
                    {activeChartTopic.category} ·{' '}
                    <span className="font-mono-tabular">
                      {formatCompactNumber(activeChartTopic.mentions24h)} mentions
                    </span>
                  </p>
                </div>

                <div
                  className={cn(
                    'inline-flex items-center gap-0.5 font-mono-tabular text-xs font-semibold shrink-0',
                    activeChartTopic.velocityPct >= 0
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  {activeChartTopic.velocityPct >= 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {activeChartTopic.velocityPct >= 0 ? '+' : ''}
                    {activeChartTopic.velocityPct}%
                  </span>
                </div>
              </div>

              <HashtagMomentumChart
                tag={activeChartTopic.tag}
                data={activeChartTopic.hourlyMomentum}
                peakHourLabel={activeChartTopic.peakHourLabel}
                reducedMotion={settings.reducedMotion}
              />
            </div>
          ) : null}

          {/* Ranked Hashtag Performance List */}
          <div className="pt-2 border-t border-slate-200/70 dark:border-white/[0.06] space-y-1">
            {topics.slice(0, 5).map((item, idx) => {
              const isInspected = activeChartTopic?.tag === item.tag;
              const isPositive = item.velocityPct >= 0;

              return (
                <div
                  key={item.tag}
                  className={cn(
                    'flex items-center gap-2 rounded-xl px-2 py-1.5 -mx-1 transition-colors',
                    isInspected
                      ? 'bg-violet-500/10 dark:bg-violet-500/12'
                      : 'hover:bg-slate-100/80 dark:hover:bg-white/[0.04]'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleTagClick(item.tag)}
                    className="flex-1 min-w-0 flex items-center gap-2.5 text-left group"
                  >
                    <span className="font-mono-tabular text-xs font-semibold text-slate-400 dark:text-slate-500 w-4 shrink-0 text-center">
                      {idx + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-300 transition-colors truncate">
                        #{item.tag}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.category} ·{' '}
                        <span className="font-mono-tabular">
                          {item.postsPerMinute}/min
                        </span>
                      </p>
                    </div>

                    <div className="text-right shrink-0 font-mono-tabular">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {formatCompactNumber(item.mentions24h)}
                      </p>
                      <p
                        className={cn(
                          'inline-flex items-center justify-end gap-0.5 text-[10px] font-semibold',
                          isPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        )}
                      >
                        {isPositive ? (
                          <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                        ) : (
                          <ArrowDownRight className="h-2.5 w-2.5" aria-hidden="true" />
                        )}
                        <span>
                          {isPositive ? '+' : ''}
                          {item.velocityPct}%
                        </span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInspectedTag(item.tag)}
                    aria-label={`View 24-hour momentum chart for #${item.tag}`}
                    title={`Inspect #${item.tag} 24h curve`}
                    className={cn(
                      'p-1.5 rounded-lg transition-colors shrink-0',
                      isInspected
                        ? 'text-violet-600 dark:text-violet-300 bg-violet-500/15'
                        : 'text-slate-400 hover:text-violet-500 dark:hover:text-violet-300 hover:bg-violet-500/10'
                    )}
                  >
                    <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <p className="py-2 text-xs text-slate-500 dark:text-slate-400">
          No hashtag activity recorded yet.
        </p>
      )}
    </section>
  );
}
