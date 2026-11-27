'use client';

import React, { useState } from 'react';
import { Globe2, Headphones, Radio, Sparkles, Users } from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { TrendingTopicsWidget } from '@/components/shell/TrendingTopicsWidget';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import { cn } from '@/lib/utils';

export function RightSidebar({
  onSelectHashtag,
}: {
  onSelectHashtag?: (tag: string) => void;
}) {
  const {
    worlds,
    irRooms,
    setActiveSection,
    setActiveIrRoomId,
    setSelectedWorldId,
    toggleJoinWorld,
  } = useBlip();

  const featuredRoom = irRooms.find((r) => r.isLive) ?? irRooms[0] ?? null;
  const suggestedWorlds = worlds.slice(0, 3);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const markFailed = (src: string) => {
    setFailedImages((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  };

  const featuredCover =
    featuredRoom?.coverUrl && !failedImages[featuredRoom.coverUrl]
      ? featuredRoom.coverUrl
      : PLATFORM_ASSETS.irGamingArena.src;

  return (
    <div className="space-y-4">
      {/* Trending Now Card */}
      <TrendingTopicsWidget onSelectHashtag={onSelectHashtag} />

      {/* Active IR Rooms Card */}
      <section
        aria-label="Active IR Rooms"
        className="rounded-2xl border border-slate-200/80 dark:border-violet-500/25 bg-white dark:bg-[#0d0b1a]/95 p-4 space-y-3 shadow-lg shadow-violet-950/20"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Active IR Rooms
          </h2>
          <button
            type="button"
            onClick={() => setActiveSection('ir')}
            className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:text-violet-300 transition-colors whitespace-nowrap"
          >
            See all →
          </button>
        </div>

        {featuredRoom ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="relative h-14 w-20 rounded-xl overflow-hidden border border-violet-500/30 bg-[#15112b] shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featuredCover}
                  alt={featuredRoom.title}
                  referrerPolicy="no-referrer"
                  onError={() => markFailed(featuredCover)}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-violet-950/60 via-transparent to-transparent" />
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-mono-tabular">
                    {featuredRoom.participantCount} online
                  </span>
                </div>
                <p className="font-display text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {featuredRoom.title}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate capitalize">
                  {featuredRoom.category} · {featuredRoom.roomType}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveIrRoomId(featuredRoom.id);
                setActiveSection('ir');
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(124,58,237,0.4)] hover:brightness-110 transition-all"
            >
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Join Room</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-fuchsia-600/25 to-violet-600/30 border border-violet-500/30 flex items-center justify-center text-violet-300 shrink-0">
                <Radio className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-xs font-semibold text-slate-900 dark:text-white">
                  Internet Reality Stage
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Host live watch parties, gaming arenas, or audio hangouts.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('ir')}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(124,58,237,0.4)] hover:brightness-110 transition-all"
            >
              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open IR Rooms</span>
            </button>
          </div>
        )}
      </section>

      {/* Suggested Communities Card */}
      <section
        aria-label="Suggested Communities"
        className="rounded-2xl border border-slate-200/80 dark:border-violet-500/25 bg-white dark:bg-[#0d0b1a]/95 p-4 space-y-3 shadow-lg shadow-violet-950/20"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Suggested Communities
          </h2>
          <button
            type="button"
            onClick={() => setActiveSection('worlds')}
            className="text-xs font-medium text-violet-600 dark:text-violet-400 hover:text-violet-300 transition-colors whitespace-nowrap"
          >
            See all →
          </button>
        </div>

        {suggestedWorlds.length > 0 ? (
          <div className="space-y-2.5">
            {suggestedWorlds.map((world) => (
              <div
                key={world.id}
                className="flex items-center justify-between gap-2.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWorldId(world.id);
                    setActiveSection('worlds');
                  }}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left group"
                >
                  <div className="h-9 w-9 rounded-full overflow-hidden border border-violet-500/30 bg-gradient-to-br from-violet-600/30 to-indigo-600/30 flex items-center justify-center shrink-0">
                    {world.coverUrl && !failedImages[world.coverUrl] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={world.coverUrl}
                        alt={world.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          world.coverUrl && markFailed(world.coverUrl)
                        }
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Globe2
                        className="h-4 w-4 text-violet-300"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-violet-300 transition-colors truncate">
                      {world.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                      {world.memberCount}{' '}
                      {world.memberCount === 1 ? 'member' : 'members'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleJoinWorld(world.id)}
                  className={cn(
                    'rounded-xl px-3 py-1.5 text-xs font-semibold transition-all shrink-0',
                    world.joined
                      ? 'border border-violet-500/35 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25'
                      : 'bg-gradient-to-r from-[#7c3aed] to-[#6366f1] text-white shadow-sm shadow-violet-700/40 hover:brightness-110'
                  )}
                >
                  {world.joined ? 'Joined' : 'Join'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <div className="h-9 w-9 rounded-full bg-violet-500/15 border border-violet-500/25 flex items-center justify-center text-violet-400 shrink-0">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="leading-snug">
                Discover or create interest Worlds tailored to anime, gaming, music, and cinema.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('worlds')}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/12 px-3 py-2 text-xs font-semibold text-violet-700 dark:text-violet-200 hover:bg-violet-500/20 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Explore Communities</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
