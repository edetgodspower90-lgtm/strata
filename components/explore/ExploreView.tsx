'use client';

import React, { useMemo, useState } from 'react';
import {
  Compass,
  Film,
  Flame,
  Gamepad2,
  Globe2,
  Hash,
  MessageSquare,
  Music,
  Palette,
  Rocket,
  Search,
  Sparkles,
  Terminal,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { PostCard } from '@/components/feed/PostCard';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { MusicGenreCharts } from '@/components/worlds/MusicGenreCharts';
import { CinemaMoviesCharts } from '@/components/worlds/CinemaMoviesCharts';
import { DesignArtHub } from '@/components/worlds/DesignArtHub';
import { TechnologyWorldHub } from '@/components/worlds/TechnologyWorldHub';
import { cn } from '@/lib/utils';

type ExploreTab = 'all' | 'videos' | 'posts' | 'creators' | 'topics' | 'hashtags';

const CATEGORY_TILES = [
  {
    name: 'All Categories',
    gradient: 'from-violet-600/25 via-indigo-600/20 to-sky-500/20',
    border: 'border-violet-500/35',
    iconBg: 'from-violet-600 to-sky-500',
    icon: Compass,
  },
  {
    name: 'Design & Art',
    gradient: 'from-rose-500/25 via-fuchsia-600/20 to-violet-600/15',
    border: 'border-rose-500/35',
    iconBg: 'from-rose-500 to-fuchsia-600',
    icon: Palette,
  },
  {
    name: 'Technology',
    gradient: 'from-cyan-500/25 via-blue-600/20 to-indigo-600/15',
    border: 'border-cyan-500/35',
    iconBg: 'from-cyan-500 to-indigo-600',
    icon: Terminal,
  },
  {
    name: 'Cinema & Film',
    gradient: 'from-amber-500/25 via-rose-500/20 to-purple-600/15',
    border: 'border-amber-500/35',
    iconBg: 'from-amber-500 to-rose-600',
    icon: Film,
  },
  {
    name: 'Music & Sound',
    gradient: 'from-fuchsia-500/25 via-purple-600/20 to-pink-500/15',
    border: 'border-fuchsia-500/35',
    iconBg: 'from-fuchsia-500 to-purple-600',
    icon: Music,
  },
  {
    name: 'Gaming',
    gradient: 'from-emerald-500/25 via-teal-500/20 to-cyan-500/15',
    border: 'border-emerald-500/35',
    iconBg: 'from-emerald-500 to-cyan-500',
    icon: Gamepad2,
  },
  {
    name: 'Sports',
    gradient: 'from-lime-500/25 via-emerald-500/20 to-teal-500/15',
    border: 'border-lime-500/35',
    iconBg: 'from-lime-500 to-emerald-600',
    icon: Trophy,
  },
  {
    name: 'Science & Space',
    gradient: 'from-blue-500/25 via-indigo-600/20 to-violet-600/15',
    border: 'border-blue-500/35',
    iconBg: 'from-blue-500 to-violet-600',
    icon: Rocket,
  },
  {
    name: 'Culture',
    gradient: 'from-orange-500/25 via-pink-500/20 to-violet-600/15',
    border: 'border-orange-500/35',
    iconBg: 'from-orange-500 to-pink-600',
    icon: Sparkles,
  },
] as const;

export function ExploreView({
  initialHashtag,
  initialQuery,
  initialTab,
  onClearInitialHashtag,
}: {
  initialHashtag?: string | null;
  initialQuery?: string | null;
  initialTab?: ExploreTab;
  onClearInitialHashtag?: () => void;
}) {
  const {
    creators,
    posts,
    worlds,
    irRooms,
    setActiveSection,
    setSelectedWorldId,
    openCreateModal,
    toggleFollowCreator,
    startConversation,
    supabaseUserId,
    openAuthModal,
  } = useBlip();

  const [query, setQuery] = useState(
    initialQuery ?? (initialHashtag ? `#${initialHashtag}` : '')
  );
  const [activeTab, setActiveTab] = useState<ExploreTab>(
    initialTab ?? (initialHashtag ? 'hashtags' : 'all')
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');

  const normalizedQuery = query.trim().toLowerCase().replace(/^[#@]+/, '');

  const allHashtags = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of posts) {
      if (post.reportedByMe) continue;
      for (const tag of post.hashtags) {
        const key = tag.toLowerCase();
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .filter(([tag]) => !normalizedQuery || tag.includes(normalizedQuery))
      .sort((a, b) => b[1] - a[1]);
  }, [posts, normalizedQuery]);

  const matchingPosts = useMemo(() => {
    return posts.filter((post) => {
      if (post.reportedByMe) return false;
      if (activeTab === 'videos' && post.mediaType !== 'video') return false;
      if (!normalizedQuery) return true;
      return (
        post.caption.toLowerCase().includes(normalizedQuery) ||
        post.authorName.toLowerCase().includes(normalizedQuery) ||
        post.authorUsername.toLowerCase().includes(normalizedQuery) ||
        post.hashtags.some((t) => t.toLowerCase().includes(normalizedQuery))
      );
    });
  }, [posts, activeTab, normalizedQuery]);

  const matchingWorlds = useMemo(() => {
    return worlds.filter((w) => {
      if (
        selectedCategory !== 'All Categories' &&
        w.category !== selectedCategory
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        w.name.toLowerCase().includes(normalizedQuery) ||
        w.description.toLowerCase().includes(normalizedQuery) ||
        w.category.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [worlds, selectedCategory, normalizedQuery]);

  const matchingCreators = useMemo(() => {
    return creators.filter((c) => {
      if (!normalizedQuery) return true;
      return (
        c.displayName.toLowerCase().includes(normalizedQuery) ||
        c.username.toLowerCase().includes(normalizedQuery) ||
        c.bio.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [creators, normalizedQuery]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Search Bar */}
      <div className="relative">
        <Search
          className="h-4 w-4 text-violet-500 absolute left-4 top-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!e.target.value && onClearInitialHashtag) {
              onClearInitialHashtag();
            }
          }}
          placeholder="Search posts, #hashtags, Worlds, or topics..."
          aria-label="Search Explore"
          className="w-full rounded-2xl border border-violet-500/25 bg-white dark:bg-[#0e0e18] pl-11 pr-10 py-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onClearInitialHashtag?.();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* Discovery Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All Discovery' },
            { id: 'videos', label: 'Trending Videos' },
            { id: 'posts', label: 'Popular Posts' },
            { id: 'creators', label: 'Creators' },
            { id: 'topics', label: 'Topics' },
            { id: 'hashtags', label: 'Hashtags' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              activeTab === tab.id
                ? 'bg-gradient-to-r from-violet-600 via-purple-600 to-sky-500 text-white shadow-sm'
                : 'bg-white dark:bg-[#0e0e18] border border-slate-200/80 dark:border-white/[0.08] text-slate-600 dark:text-slate-300 hover:border-violet-500/40'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Colorful Category Discovery Tiles */}
      <section aria-label="Categories">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {CATEGORY_TILES.map((cat) => {
            const Icon = cat.icon;
            const active = selectedCategory === cat.name;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => setSelectedCategory(cat.name)}
                className={cn(
                  'rounded-2xl border bg-gradient-to-br p-3.5 text-left transition-all flex items-center gap-3',
                  cat.gradient,
                  active
                    ? `${cat.border} ring-2 ring-violet-500/40`
                    : 'border-slate-200/80 dark:border-white/[0.08] hover:border-white/25'
                )}
              >
                <div
                  className={cn(
                    'h-9 w-9 rounded-xl bg-gradient-to-br text-white flex items-center justify-center shrink-0',
                    cat.iconBg
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {selectedCategory === 'Music & Sound' ? (
        <MusicGenreCharts compact />
      ) : null}

      {selectedCategory === 'Cinema & Film' ? (
        <CinemaMoviesCharts compact />
      ) : null}

      {selectedCategory === 'Design & Art' ? <DesignArtHub compact /> : null}

      {selectedCategory === 'Technology' ? <TechnologyWorldHub compact /> : null}

      {/* Hashtags Section */}
      {(activeTab === 'all' || activeTab === 'hashtags' || activeTab === 'topics') && (
        <section className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-fuchsia-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Trending Topics & Hashtags
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-sky-600 dark:text-sky-300">
              {allHashtags.length} active
            </span>
          </div>

          {allHashtags.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {allHashtags.map(([tag, count]) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setQuery(`#${tag}`)}
                  className="flex items-center justify-between rounded-xl border border-fuchsia-500/20 bg-gradient-to-r from-fuchsia-500/10 to-violet-500/5 px-4 py-3 text-left hover:border-fuchsia-400/50 transition-colors"
                >
                  <span className="flex items-center gap-2 font-medium text-sm text-slate-900 dark:text-white truncate">
                    <Hash className="h-3.5 w-3.5 text-fuchsia-500 shrink-0" />
                    <span className="truncate">{tag}</span>
                  </span>
                  <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-300">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No hashtags indexed yet. Add #tags to your posts to surface colorful topics here.
            </p>
          )}
        </section>
      )}

      {/* Recommended Creators Section */}
      {(activeTab === 'all' || activeTab === 'creators') && (
        <section className="rounded-2xl border border-sky-500/20 bg-gradient-to-r from-sky-500/8 via-indigo-500/6 to-violet-500/8 p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-sky-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Creators Directory
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-sky-600 dark:text-sky-300">
              {matchingCreators.length} {matchingCreators.length === 1 ? 'creator' : 'creators'}
            </span>
          </div>

          {matchingCreators.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {matchingCreators.map((creator) => (
                <div
                  key={creator.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white/85 dark:bg-[#0e0e18]/90 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <UserAvatar
                      src={creator.avatarUrl}
                      name={creator.displayName}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {creator.displayName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        @{creator.username} · {creator.followersCount}{' '}
                        {creator.followersCount === 1 ? 'follower' : 'followers'} ·{' '}
                        {creator.postsCount}{' '}
                        {creator.postsCount === 1 ? 'post' : 'posts'}
                      </p>
                      {creator.bio ? (
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                          {creator.bio}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleFollowCreator(creator.id)}
                      className={cn(
                        'flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-all',
                        creator.isFollowing
                          ? 'border border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-200'
                          : 'bg-gradient-to-r from-violet-600 to-sky-500 text-white hover:brightness-110'
                      )}
                    >
                      {creator.isFollowing ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        startConversation(
                          creator.displayName,
                          creator.username,
                          creator.id
                        );
                        setActiveSection('messages');
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-medium text-sky-700 dark:text-sky-200 hover:bg-sky-500/20 transition-colors"
                    >
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Message</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {normalizedQuery
                  ? `No creators match "${query}".`
                  : supabaseUserId
                    ? 'No other creator accounts have signed up yet. As new members join Supabase, they will appear here.'
                    : 'Sign in with Supabase to browse real creator profiles and follow other accounts.'}
              </p>
              {!supabaseUserId ? (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="shrink-0 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
                >
                  Sign In
                </button>
              ) : null}
            </div>
          )}
        </section>
      )}

      {/* Matching Worlds */}
      {(activeTab === 'all' || activeTab === 'topics') && matchingWorlds.length > 0 && (
        <section className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0e0e18] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Matching Worlds
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('worlds')}
              className="text-xs font-medium text-sky-500 hover:underline"
            >
              View All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {matchingWorlds.map((world) => (
              <button
                key={world.id}
                type="button"
                onClick={() => {
                  setSelectedWorldId(world.id);
                  setActiveSection('worlds');
                }}
                className="rounded-xl border border-cyan-500/25 bg-gradient-to-r from-cyan-500/10 to-indigo-500/10 p-4 text-left hover:border-cyan-400/50 transition-colors"
              >
                <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {world.name}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {world.category} · {world.memberCount}{' '}
                  {world.memberCount === 1 ? 'member' : 'members'}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Trending Videos / Popular Posts */}
      {(activeTab === 'all' || activeTab === 'videos' || activeTab === 'posts' || activeTab === 'hashtags') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {activeTab === 'videos' ? (
                <Film className="h-4 w-4 text-amber-500" aria-hidden="true" />
              ) : (
                <Compass className="h-4 w-4 text-violet-500" aria-hidden="true" />
              )}
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {activeTab === 'videos' ? 'Trending Videos' : 'Posts in Discovery'}
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              {matchingPosts.length} results · {irRooms.length} IR rooms
            </span>
          </div>

          {matchingPosts.length > 0 ? (
            <div className="space-y-4">
              {matchingPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onHashtagClick={(tag) => setQuery(`#${tag}`)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-600/10 via-indigo-600/8 to-sky-500/10 px-6 py-10 text-center">
              <p className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {normalizedQuery
                  ? `No results for "${query}"`
                  : activeTab === 'videos'
                    ? 'No videos published yet'
                    : 'No discovery posts yet'}
              </p>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                {normalizedQuery
                  ? 'Try another keyword or clear your search filter.'
                  : 'Create a post or upload a video to see it indexed in BLIP Explore.'}
              </p>
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="mt-5 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
              >
                Create Content
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
