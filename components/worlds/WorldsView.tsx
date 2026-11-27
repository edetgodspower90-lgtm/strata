'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Globe2,
  Plus,
  Search,
  Trophy,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { ResilientImage } from '@/components/ui/ResilientImage';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { PostCard } from '@/components/feed/PostCard';
import { LiveScoresTicker } from './LiveScoresTicker';
import { MusicGenreCharts } from './MusicGenreCharts';
import { CinemaMoviesCharts } from './CinemaMoviesCharts';
import { GamingWorldHub } from './GamingWorldHub';
import { ScienceSpaceHub } from './ScienceSpaceHub';
import { DesignArtHub } from './DesignArtHub';
import { TechnologyWorldHub } from './TechnologyWorldHub';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import type { WorldCategory } from '@/types/blip';
import { cn } from '@/lib/utils';

const WORLD_CATEGORIES: WorldCategory[] = [
  'Design & Art',
  'Technology',
  'Cinema & Film',
  'Music & Sound',
  'Gaming',
  'Sports',
  'Science & Space',
  'Culture',
];

const CATEGORY_GRADIENTS: Record<WorldCategory, string> = {
  'Design & Art': 'from-rose-600/80 via-fuchsia-700/70 to-violet-900/85',
  Technology: 'from-cyan-600/80 via-blue-700/70 to-indigo-950/85',
  'Cinema & Film': 'from-amber-600/80 via-rose-700/70 to-purple-950/85',
  'Music & Sound': 'from-fuchsia-600/80 via-purple-700/70 to-indigo-950/85',
  Gaming: 'from-emerald-600/80 via-teal-700/70 to-cyan-950/85',
  Sports: 'from-lime-500/80 via-emerald-600/70 to-teal-950/85',
  'Science & Space': 'from-blue-600/80 via-indigo-700/70 to-violet-950/85',
  Culture: 'from-orange-600/80 via-pink-700/70 to-violet-950/85',
};

const CATEGORY_DESCRIPTIONS: Record<WorldCategory, string> = {
  'Design & Art':
    'Visual craft, spatial interfaces, typography, and digital galleries.',
  Technology:
    'AI systems, developer tools, software engineering, and next-gen hardware.',
  'Cinema & Film':
    'Trending movies, official trailers, audience reviews, and watch parties.',
  'Music & Sound':
    'Global genre charts, audio discovery, production breakdowns, and soundscapes.',
  Gaming: 'Competitive play, indie showcases, speedruns, and interactive worlds.',
  Sports: 'Live scoreboards, match reactions, highlights, and global tournaments.',
  'Science & Space':
    'Astrophysics, discoveries, orbital missions, and frontier research.',
  Culture:
    'Global conversations, creative movements, and shared internet culture.',
};

export function WorldsView({
  onSelectHashtag,
}: {
  onSelectHashtag: (tag: string) => void;
}) {
  const {
    worlds,
    posts,
    selectedWorldId,
    setSelectedWorldId,
    worldsCategoryFilter: categoryFilter,
    setWorldsCategoryFilter: setCategoryFilter,
    createWorld,
    toggleJoinWorld,
    openCreateModal,
    showToast,
  } = useBlip();

  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const [worldName, setWorldName] = useState('');
  const [worldCategory, setWorldCategory] = useState<WorldCategory>('Technology');
  const [worldDescription, setWorldDescription] = useState('');
  const [worldCoverUrl, setWorldCoverUrl] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const selectedWorld = useMemo(
    () => worlds.find((w) => w.id === selectedWorldId) ?? null,
    [worlds, selectedWorldId]
  );

  const myWorlds = useMemo(
    () => worlds.filter((w) => w.joined),
    [worlds]
  );

  const worldPosts = useMemo(
    () =>
      selectedWorld
        ? posts.filter((p) => p.worldId === selectedWorld.id)
        : [],
    [posts, selectedWorld]
  );

  const worldLeaderboard = useMemo(() => {
    const map = new Map<
      string,
      {
        authorId: string;
        name: string;
        username: string;
        avatarUrl: string | null;
        postsCount: number;
        likesReceived: number;
        score: number;
      }
    >();
    for (const p of worldPosts) {
      const existing = map.get(p.authorId) ?? {
        authorId: p.authorId,
        name: p.authorName,
        username: p.authorUsername,
        avatarUrl: p.authorAvatarUrl,
        postsCount: 0,
        likesReceived: 0,
        score: 0,
      };
      existing.postsCount += 1;
      existing.likesReceived += p.likesCount;
      existing.score = existing.postsCount * 10 + existing.likesReceived * 3;
      map.set(p.authorId, existing);
    }
    return Array.from(map.values())
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
  }, [worldPosts]);

  const filteredWorlds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return worlds.filter((w) => {
      if (categoryFilter !== 'All' && w.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        w.name.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.category.toLowerCase().includes(q)
      );
    });
  }, [worlds, categoryFilter, search]);

  const activeHeaderWorld = useMemo(() => {
    if (categoryFilter !== 'All') {
      return worlds.find((w) => w.category === categoryFilter) ?? null;
    }
    return filteredWorlds.find((w) => !w.joined) ?? filteredWorlds[0] ?? null;
  }, [categoryFilter, worlds, filteredWorlds]);

  const handleHeaderJoinWorld = () => {
    if (activeHeaderWorld) {
      toggleJoinWorld(activeHeaderWorld.id);
      return;
    }
    const targetCategory: WorldCategory =
      categoryFilter !== 'All' ? categoryFilter : 'Culture';
    const worldTitle =
      categoryFilter !== 'All' ? `${categoryFilter} World` : 'BLIP Commons';
    const created = createWorld({
      name: worldTitle,
      category: targetCategory,
      description: CATEGORY_DESCRIPTIONS[targetCategory],
      coverUrl: null,
    });
    showToast(`Joined "${created.name}" · Added to My Worlds`);
  };

  const handleCoverPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setWorldCoverUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateWorld = (e: React.FormEvent) => {
    e.preventDefault();
    if (!worldName.trim()) {
      setFormError('Give your World a name.');
      return;
    }
    if (!worldDescription.trim()) {
      setFormError('Add a concise description for members.');
      return;
    }
    const created = createWorld({
      name: worldName,
      category: worldCategory,
      description: worldDescription,
      coverUrl: worldCoverUrl,
    });
    setWorldName('');
    setWorldDescription('');
    setWorldCoverUrl(null);
    setFormError(null);
    setCreateOpen(false);
    setSelectedWorldId(created.id);
  };

  if (selectedWorld) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        {/* WorldsView Detail Header with Join World button */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedWorldId(null)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-cyan-500/40 transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BLIP Worlds</span>
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-cyan-600 dark:text-cyan-400 truncate">
                {selectedWorld.category}
              </p>
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {selectedWorld.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => toggleJoinWorld(selectedWorld.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-all whitespace-nowrap',
                selectedWorld.joined
                  ? 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-rose-500/15 hover:text-rose-500 hover:border-rose-500/35'
                  : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-md hover:brightness-110'
              )}
              title={
                selectedWorld.joined
                  ? 'Subscribed in My Worlds (click to leave)'
                  : 'Subscribe to this World in My Worlds'
              }
            >
              {selectedWorld.joined ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Joined</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Join World</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => openCreateModal(selectedWorld.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.06] text-slate-900 dark:text-white px-3.5 py-2 text-xs font-semibold hover:border-cyan-500/40 transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Post in World</span>
            </button>
          </div>
        </header>

        {/* Community Profile Banner Card */}
        <section className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] overflow-hidden">
          <div className="relative h-44 sm:h-52 w-full bg-[#0d0d16]">
            <ResilientImage
              src={selectedWorld.coverUrl ?? PLATFORM_ASSETS.worldsCosmosCover}
              alt={`${selectedWorld.name} cover`}
              fill
              className="h-full w-full object-cover"
            />
            <div
              className={cn(
                'absolute inset-0 bg-gradient-to-tr opacity-80',
                CATEGORY_GRADIENTS[selectedWorld.category]
              )}
            />
            <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-cyan-200">
                  {selectedWorld.category} · /{selectedWorld.slug}
                </p>
                <h2 className="font-display text-2xl font-bold text-white mt-0.5">
                  {selectedWorld.name}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleJoinWorld(selectedWorld.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap',
                    selectedWorld.joined
                      ? 'bg-white/20 text-white border border-white/30 hover:bg-white/30'
                      : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white'
                  )}
                >
                  {selectedWorld.joined ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Joined</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Join World</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openCreateModal(selectedWorld.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white text-slate-950 px-4 py-2 text-xs font-semibold hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Post in World</span>
                </button>
              </div>
            </div>
          </div>

          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-slate-700 dark:text-slate-200 max-w-2xl">
              {selectedWorld.description}
            </p>
            <div className="flex items-center gap-5 shrink-0 text-xs text-slate-500 dark:text-slate-400">
              <span>
                <strong className="font-mono-tabular text-sm text-cyan-600 dark:text-cyan-300">
                  {selectedWorld.memberCount}
                </strong>{' '}
                {selectedWorld.memberCount === 1 ? 'member' : 'members'}
              </span>
              <span>
                <strong className="font-mono-tabular text-sm text-violet-600 dark:text-violet-300">
                  {worldPosts.length}
                </strong>{' '}
                {worldPosts.length === 1 ? 'post' : 'posts'}
              </span>
            </div>
          </div>
        </section>

        {/* Personal My Worlds Quick Switcher */}
        {myWorlds.length > 0 ? (
          <section
            aria-label="My Worlds"
            className="rounded-2xl border border-cyan-500/20 bg-white dark:bg-[#0e0e18] p-4 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400 flex items-center gap-1.5">
                <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>My Worlds</span>
              </h3>
              <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {myWorlds.length} subscribed
              </span>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {myWorlds.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorldId(w.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap shrink-0',
                    w.id === selectedWorld.id
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-sm'
                      : 'border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:border-cyan-500/40'
                  )}
                >
                  <span className="truncate max-w-[160px]">{w.name}</span>
                  <span
                    className={cn(
                      'text-[10px]',
                      w.id === selectedWorld.id
                        ? 'text-cyan-100'
                        : 'text-slate-400'
                    )}
                  >
                    {w.category}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* World Leaderboard & Top Contributors */}
        {worldLeaderboard.length > 0 ? (
          <section
            aria-label="World Leaderboard"
            className="rounded-2xl border border-amber-500/25 bg-white dark:bg-[#0e0e18] p-4 sm:p-5 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                  Top Contributors · {selectedWorld.name}
                </h3>
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Ranked by posts &amp; likes
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {worldLeaderboard.map((entry, idx) => (
                <div
                  key={entry.authorId}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#141423] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        'font-mono-tabular text-xs font-bold w-5 shrink-0',
                        idx === 0
                          ? 'text-amber-500'
                          : idx === 1
                            ? 'text-slate-400'
                            : 'text-cyan-500'
                      )}
                    >
                      #{idx + 1}
                    </span>
                    <UserAvatar
                      src={entry.avatarUrl}
                      name={entry.name}
                      size="xs"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {entry.name}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {entry.postsCount}{' '}
                        {entry.postsCount === 1 ? 'post' : 'posts'} ·{' '}
                        {entry.likesReceived} likes
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] font-bold text-amber-600 dark:text-amber-300 shrink-0">
                    {entry.score} pts
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {selectedWorld.category === 'Sports' ? (
          <LiveScoresTicker
            compact
            onSelectMatchup={(summary) => showToast(summary)}
          />
        ) : null}

        {selectedWorld.category === 'Music & Sound' ? (
          <MusicGenreCharts
            compact
            onSelectTrack={(summary) => showToast(summary)}
          />
        ) : null}

        {selectedWorld.category === 'Cinema & Film' ? (
          <CinemaMoviesCharts
            compact
            onSelectMovie={(summary) => showToast(summary)}
          />
        ) : null}

        {selectedWorld.category === 'Gaming' ? (
          <GamingWorldHub compact />
        ) : null}

        {selectedWorld.category === 'Science & Space' ? (
          <ScienceSpaceHub compact />
        ) : null}

        {selectedWorld.category === 'Technology' ? (
          <TechnologyWorldHub compact worldId={selectedWorld.id} />
        ) : null}

        {selectedWorld.category === 'Design & Art' ? (
          <DesignArtHub compact worldId={selectedWorld.id} />
        ) : null}

        {worldPosts.length > 0 ? (
          <div className="space-y-4">
            {worldPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onHashtagClick={onSelectHashtag}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/10 via-indigo-500/10 to-violet-500/10 px-6 py-12 text-center">
            <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
              No posts in {selectedWorld.name} yet
            </p>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Start the community conversation by sharing the first update here.
            </p>
            <button
              type="button"
              onClick={() => openCreateModal(selectedWorld.id)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create First Community Post</span>
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Colorful Worlds Hero Banner Header */}
      <section className="relative rounded-2xl overflow-hidden border border-cyan-400/25 bg-[#0b1024] p-6 sm:p-8 text-white shadow-xl shadow-indigo-950/25">
        <ResilientImage
          src={PLATFORM_ASSETS.worldsCosmosCover}
          alt="BLIP Worlds topography"
          fill
          className="h-full w-full object-cover opacity-45"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(120deg, rgba(14, 116, 144, 0.72) 0%, rgba(79, 70, 229, 0.65) 52%, rgba(124, 58, 237, 0.78) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-200 mb-2">
              <Globe2 className="h-4 w-4" aria-hidden="true" />
              <span>
                {categoryFilter === 'All'
                  ? 'Interactive Interest Communities'
                  : `Viewing ${categoryFilter} World`}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              {categoryFilter === 'All'
                ? 'BLIP Worlds'
                : `${categoryFilter} World`}
            </h2>
            <p className="mt-2 text-sm text-slate-100/90 leading-relaxed">
              {categoryFilter === 'All'
                ? 'Vibrant community spaces built around shared disciplines, creative movements, and focused feeds.'
                : CATEGORY_DESCRIPTIONS[categoryFilter]}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleHeaderJoinWorld}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all whitespace-nowrap shadow-lg',
                activeHeaderWorld?.joined
                  ? 'bg-emerald-500/25 border border-emerald-300/40 text-white hover:bg-rose-500/30 hover:border-rose-300/40'
                  : 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 hover:brightness-110'
              )}
              title={
                activeHeaderWorld
                  ? activeHeaderWorld.joined
                    ? `Subscribed to ${activeHeaderWorld.name} (click to leave)`
                    : `Subscribe to ${activeHeaderWorld.name}`
                  : `Subscribe to ${categoryFilter === 'All' ? 'BLIP Commons' : categoryFilter} in My Worlds`
              }
            >
              {activeHeaderWorld?.joined ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Joined</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>Join World</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-slate-950 px-5 py-2.5 text-sm font-semibold hover:bg-cyan-50 transition-colors whitespace-nowrap shadow-lg"
            >
              <Plus className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>Create World</span>
            </button>
          </div>
        </div>
      </section>

      {/* Personal My Worlds Section */}
      <section
        aria-label="My Worlds"
        className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              My Worlds
            </h3>
          </div>
          <span className="font-mono-tabular text-xs font-medium text-cyan-600 dark:text-cyan-400">
            {myWorlds.length} {myWorlds.length === 1 ? 'world' : 'worlds'}
          </span>
        </div>

        {myWorlds.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {myWorlds.map((world) => (
              <div
                key={world.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/80 dark:bg-[#141423] p-3 hover:border-cyan-500/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setSelectedWorldId(world.id)}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                >
                  <div
                    className={cn(
                      'h-9 w-9 rounded-lg bg-gradient-to-br shrink-0 flex items-center justify-center text-white text-xs font-bold',
                      CATEGORY_GRADIENTS[world.category]
                    )}
                  >
                    {world.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {world.name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {world.category} · {world.memberCount}{' '}
                      {world.memberCount === 1 ? 'member' : 'members'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => toggleJoinWorld(world.id)}
                  className="rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-rose-500/15 hover:text-rose-500 hover:border-rose-500/30 transition-colors shrink-0"
                  title={`Unsubscribe from ${world.name}`}
                >
                  Leave
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your personal My Worlds list is empty. Click{' '}
            <strong className="text-cyan-600 dark:text-cyan-400">
              Join World
            </strong>{' '}
            in the header above or join any community below to subscribe.
          </p>
        )}
      </section>

      {/* Search & Category Filter */}
      <div className="relative">
        <Search
          className="h-4 w-4 text-cyan-500 absolute left-3.5 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search Worlds by name or interest..."
          className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e0e18] pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', ...WORLD_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              categoryFilter === cat
                ? cat === 'Sports'
                  ? 'bg-gradient-to-r from-lime-500 to-emerald-600 text-slate-950'
                  : cat === 'Music & Sound'
                    ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white'
                    : cat === 'Cinema & Film'
                      ? 'bg-gradient-to-r from-amber-500 to-rose-600 text-white'
                      : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white'
                : 'bg-white dark:bg-[#0e0e18] border border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:border-cyan-500/40'
            )}
          >
            {cat === 'Sports' ? (
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  categoryFilter === 'Sports'
                    ? 'bg-slate-950 animate-pulse'
                    : 'bg-emerald-500'
                )}
              />
            ) : null}
            <span>{cat}</span>
          </button>
        ))}
      </div>

      {categoryFilter === 'Sports' ? (
        <LiveScoresTicker onSelectMatchup={(summary) => showToast(summary)} />
      ) : null}

      {categoryFilter === 'Music & Sound' ? (
        <MusicGenreCharts onSelectTrack={(summary) => showToast(summary)} />
      ) : null}

      {categoryFilter === 'Cinema & Film' ? (
        <CinemaMoviesCharts onSelectMovie={(summary) => showToast(summary)} />
      ) : null}

      {categoryFilter === 'Gaming' ? <GamingWorldHub /> : null}

      {categoryFilter === 'Science & Space' ? <ScienceSpaceHub /> : null}

      {categoryFilter === 'Technology' ? <TechnologyWorldHub /> : null}

      {categoryFilter === 'Design & Art' ? <DesignArtHub /> : null}

      {filteredWorlds.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredWorlds.map((world) => (
            <article
              key={world.id}
              className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => setSelectedWorldId(world.id)}
                className="relative h-36 w-full bg-[#0d0d16] text-left group overflow-hidden"
              >
                <ResilientImage
                  src={world.coverUrl ?? PLATFORM_ASSETS.worldsCosmosCover}
                  alt={world.name}
                  fill
                  className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                <div
                  className={cn(
                    'absolute inset-0 bg-gradient-to-tr opacity-80',
                    CATEGORY_GRADIENTS[world.category]
                  )}
                />
                <div className="absolute bottom-3 left-4 right-4">
                  <p className="text-[11px] font-semibold text-cyan-200">
                    {world.category}
                  </p>
                  <h3 className="font-display text-lg font-semibold text-white truncate">
                    {world.name}
                  </h3>
                </div>
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                  {world.description}
                </p>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-200/70 dark:border-white/[0.06]">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Users className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
                    <span className="font-mono-tabular font-medium text-slate-900 dark:text-white">
                      {world.memberCount}
                    </span>
                    <span>
                      {world.memberCount === 1 ? 'member' : 'members'}
                    </span>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedWorldId(world.id)}
                      className="rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.05]"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleJoinWorld(world.id)}
                      className={cn(
                        'rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors',
                        world.joined
                          ? 'bg-slate-100 dark:bg-white/[0.08] text-slate-800 dark:text-slate-200 hover:bg-rose-500/15 hover:text-rose-500'
                          : 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white'
                      )}
                    >
                      {world.joined ? 'Leave' : 'Join'}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-cyan-500/10 via-indigo-500/10 to-violet-500/10 px-6 py-12 text-center">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white flex items-center justify-center mb-4">
            <Globe2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            {search || categoryFilter !== 'All'
              ? 'No Worlds match this filter'
              : 'No Worlds created yet'}
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
            Launch the first interest-based community World on BLIP for members to gather, share posts, and collaborate.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create First World</span>
          </button>
        </div>
      )}

      {/* Create World Modal */}
      {createOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-cyan-500/25 bg-white dark:bg-[#0e0e18] overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Create a BLIP World
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWorld} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="world-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  World Name
                </label>
                <input
                  id="world-name"
                  type="text"
                  value={worldName}
                  onChange={(e) => setWorldName(e.target.value)}
                  placeholder="e.g. Spatial Cinematography"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151524] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="world-category"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Category
                </label>
                <select
                  id="world-category"
                  value={worldCategory}
                  onChange={(e) =>
                    setWorldCategory(e.target.value as WorldCategory)
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151524] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                >
                  {WORLD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="world-description"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Description
                </label>
                <textarea
                  id="world-description"
                  rows={3}
                  value={worldDescription}
                  onChange={(e) => setWorldDescription(e.target.value)}
                  placeholder="What is this community built around?"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#151524] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-cyan-500/35 py-3 cursor-pointer hover:border-cyan-400 text-xs font-medium text-slate-600 dark:text-slate-300">
                <Upload className="h-4 w-4 text-cyan-500" />
                <span>
                  {worldCoverUrl
                    ? 'Cover image attached (click to replace)'
                    : 'Upload World Cover (Optional)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleCoverPick}
                  className="sr-only"
                />
              </label>

              {formError ? (
                <p className="text-xs font-medium text-rose-500">{formError}</p>
              ) : null}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:brightness-110"
                >
                  Create World
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
