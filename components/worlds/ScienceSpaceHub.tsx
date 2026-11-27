'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Radio,
  RefreshCw,
  Rocket,
  Share2,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import type {
  ScienceDispatchItem,
  UpcomingLaunchItem,
} from '@/app/api/worlds/science/route';
import { cn } from '@/lib/utils';

export function ScienceSpaceHub({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { launchIrMediaRoom, createPost, showToast } = useBlip();

  const [articles, setArticles] = useState<ScienceDispatchItem[]>([]);
  const [launches, setLaunches] = useState<UpcomingLaunchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const loadScience = useCallback(async (refresh = false) => {
    try {
      const res = await fetch(
        `/api/worlds/science${refresh ? '?refresh=1' : ''}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as {
        articles?: ScienceDispatchItem[];
        launches?: UpcomingLaunchItem[];
      };
      if (Array.isArray(data.articles)) setArticles(data.articles);
      if (Array.isArray(data.launches)) setLaunches(data.launches);
    } catch {
      // fallback preserved
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadScience(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadScience]);

  return (
    <section
      aria-label="Science and Space Live Hub"
      className={cn(
        'rounded-2xl border border-indigo-500/25 bg-white dark:bg-[#0c0c16] overflow-hidden shadow-lg shadow-indigo-950/10 space-y-5',
        compact ? 'p-4' : 'p-5 sm:p-6'
      )}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <Rocket className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
              Science &amp; Space · Orbital Manifest &amp; Research
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Spaceflight News API &amp; Launch Library · Host live briefings in IR Learn
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setLoading(true);
            void loadScience(true);
          }}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-indigo-500/40 transition-colors disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw
            className={cn(
              'h-3.5 w-3.5 text-indigo-500',
              loading && 'animate-spin'
            )}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {/* Upcoming Rocket Launches Strip */}
      {launches.length > 0 ? (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Upcoming Orbital Launches</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {launches.map((launch) => (
              <div
                key={launch.id}
                className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.05] p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {launch.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {launch.provider} · {launch.padLocation}
                  </p>
                  <p className="text-[11px] font-mono-tabular text-indigo-600 dark:text-indigo-300 mt-1">
                    NET {new Date(launch.net).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-1 text-[10px] font-semibold text-indigo-700 dark:text-indigo-200 shrink-0">
                  {launch.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Live Space & Research Dispatches */}
      {loading && articles.length === 0 ? (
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
          {articles.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#11111f] overflow-hidden flex flex-col justify-between hover:border-indigo-500/40 transition-colors"
            >
              <div>
                {article.imageUrl ? (
                  <div className="relative h-36 w-full bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 overflow-hidden">
                    {!failedImages[article.imageUrl] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={article.imageUrl}
                        alt={article.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) =>
                            article.imageUrl && !prev[article.imageUrl]
                              ? { ...prev, [article.imageUrl]: true }
                              : prev
                          )
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-indigo-400/70">
                        <Rocket className="h-8 w-8" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                ) : null}

                <div className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-indigo-600 dark:text-indigo-300 font-semibold">
                    <span className="truncate">{article.newsSite}</span>
                    <span className="font-mono-tabular text-slate-400 shrink-0">
                      {new Date(article.publishedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                    {article.title}
                  </h4>

                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {article.summary}
                  </p>
                </div>
              </div>

              <div className="px-3.5 pb-3.5 pt-1 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    launchIrMediaRoom({
                      title: `Briefing: ${article.title.slice(0, 48)}`,
                      category: 'learn',
                      description: article.summary,
                      stageLabel: `${article.newsSite} · Live Research Briefing`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap"
                >
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Discuss in IR</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      createPost({
                        mediaType: 'text',
                        mediaUrl: null,
                        caption: `${article.title} (${article.newsSite}) — ${article.url}`,
                        hashtags: ['science', 'space'],
                        audience: 'public',
                      });
                      showToast('Shared research dispatch to Home Feed');
                    }}
                    className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 transition-colors"
                    aria-label={`Share ${article.title} to Feed`}
                    title="Share to Feed"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 transition-colors"
                    aria-label={`Read ${article.title}`}
                    title="Read full report"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
