'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlignJustify,
  BarChart3,
  Bookmark,
  Clapperboard,
  Compass,
  Globe2,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  PlayCircle,
  Plus,
  Radio,
  Send,
  Sparkles,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { PostCard } from './PostCard';
import type { BlipStory, FeedStyle } from '@/types/blip';
import { cn } from '@/lib/utils';

type FeedFilter =
  | 'all'
  | 'following'
  | 'explore'
  | 'my_worlds'
  | 'media'
  | 'saved';

const FEED_STYLE_OPTIONS: {
  id: FeedStyle;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'pulse', label: 'Pulse', icon: Layers },
  { id: 'mosaic', label: 'Mosaic', icon: LayoutGrid },
  { id: 'thread', label: 'Thread', icon: AlignJustify },
];

export function HomeFeed({
  onNavigateHashtag,
}: {
  onNavigateHashtag: (tag: string) => void;
}) {
  const {
    profile,
    posts,
    stories,
    worlds,
    creators,
    createPost,
    createStory,
    markStoryViewed,
    openCreateModal,
    isLoadingFeed,
    feedError,
    clearFeedError,
    refreshSection,
    setActiveSection,
    setSelectedWorldId,
    settings,
    updateSettings,
  } = useBlip();

  const [filter, setFilter] = useState<FeedFilter>('all');
  const [myWorldChipId, setMyWorldChipId] = useState<string>('all');
  const [quickText, setQuickText] = useState('');
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyText, setStoryText] = useState('');
  const [storyMediaUrl, setStoryMediaUrl] = useState<string | null>(null);
  const [storyAccent, setStoryAccent] = useState<'violet' | 'blue' | 'indigo'>(
    'violet'
  );
  const [viewingStory, setViewingStory] = useState<BlipStory | null>(null);
  const [failedStoryMediaUrls, setFailedStoryMediaUrls] = useState<
    Record<string, boolean>
  >({});

  const markStoryMediaFailed = (url: string) => {
    setFailedStoryMediaUrls((prev) =>
      prev[url] ? prev : { ...prev, [url]: true }
    );
  };

  const feedStyle: FeedStyle = settings.feedStyle ?? 'pulse';

  const joinedWorlds = useMemo(() => worlds.filter((w) => w.joined), [worlds]);
  const joinedWorldIds = useMemo(
    () => new Set(joinedWorlds.map((w) => w.id)),
    [joinedWorlds]
  );
  const followingIds = useMemo(
    () => new Set(creators.filter((c) => c.isFollowing).map((c) => c.id)),
    [creators]
  );

  // Post Feed excludes dedicated Reels so Post Feed and Reels Feed stay separate
  const filteredPosts = useMemo(() => {
    const postItems = posts.filter((p) => !p.isReel);
    switch (filter) {
      case 'my_worlds':
        return postItems.filter((p) => {
          if (!p.worldId || !joinedWorldIds.has(p.worldId)) return false;
          if (myWorldChipId !== 'all' && p.worldId !== myWorldChipId) {
            return false;
          }
          return true;
        });
      case 'following':
        return postItems.filter(
          (p) => p.authorId === profile.id || followingIds.has(p.authorId)
        );
      case 'explore':
        return [...postItems].sort((a, b) => {
          const scoreA =
            a.likesCount +
            a.comments.length * 4 +
            a.sharesCount * 2 +
            (a.repostsCount ?? 0) * 3;
          const scoreB =
            b.likesCount +
            b.comments.length * 4 +
            b.sharesCount * 2 +
            (b.repostsCount ?? 0) * 3;
          return scoreB - scoreA;
        });
      case 'media':
        return postItems.filter(
          (p) => p.mediaType === 'photo' || p.mediaType === 'video'
        );
      case 'saved':
        return postItems.filter((p) => p.bookmarkedByMe);
      default:
        return postItems;
    }
  }, [posts, filter, joinedWorldIds, myWorldChipId, followingIds, profile.id]);

  const handleQuickPublish = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickText.trim();
    if (!cleaned) return;
    const extractedTags = Array.from(
      new Set(
        (cleaned.match(/#([a-zA-Z0-9_]+)/g) ?? []).map((t) =>
          t.slice(1).toLowerCase()
        )
      )
    );
    createPost({
      mediaType: 'text',
      mediaUrl: null,
      caption: cleaned,
      hashtags: extractedTags,
      audience: 'public',
    });
    setQuickText('');
  };

  const handleStoryFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setStoryMediaUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handlePublishStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyText.trim() && !storyMediaUrl) return;
    createStory({
      mediaUrl: storyMediaUrl,
      textOverlay: storyText,
      accentTone: storyAccent,
    });
    setStoryText('');
    setStoryMediaUrl(null);
    setStoryComposerOpen(false);
  };

  return (
    <div
      className={cn(
        'mx-auto space-y-5 transition-all',
        feedStyle === 'mosaic' ? 'max-w-4xl' : 'max-w-2xl'
      )}
    >
      {/* Error State Banner */}
      {feedError ? (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/12 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{feedError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              clearFeedError();
              refreshSection();
            }}
            className="text-xs font-semibold underline shrink-0"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Inline Signal Composer Card (matching reference screenshot) */}
      <section
        aria-label="Quick Composer"
        className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-violet-500/25 bg-white/95 dark:bg-[#0d0b1a]/95 p-4 shadow-lg shadow-violet-950/20"
      >
        <form onSubmit={handleQuickPublish} className="space-y-3.5">
          <div className="flex items-center gap-3">
            <UserAvatar
              src={profile.avatarUrl}
              name={profile.displayName}
              size="md"
              className="ring-2 ring-violet-500/45 shrink-0"
            />
            <input
              type="text"
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder="What's happening in your world?"
              className="flex-1 rounded-full border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/80 dark:bg-[#15122b] px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400/80 focus:border-violet-500 focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-200/70 dark:border-white/[0.06]">
            <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => openCreateModal(undefined, 'photo')}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-emerald-500/12 hover:text-emerald-400 transition-colors whitespace-nowrap"
              >
                <ImageIcon
                  className="h-4 w-4 text-emerald-400"
                  aria-hidden="true"
                />
                <span>Photo</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal(undefined, 'video')}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-violet-500/12 hover:text-violet-300 transition-colors whitespace-nowrap"
              >
                <PlayCircle
                  className="h-4 w-4 text-violet-400"
                  aria-hidden="true"
                />
                <span>Video</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal(undefined, 'reel')}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-fuchsia-500/12 hover:text-fuchsia-300 transition-colors whitespace-nowrap"
              >
                <Clapperboard
                  className="h-4 w-4 text-fuchsia-400"
                  aria-hidden="true"
                />
                <span>Reel</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal(undefined, 'poll')}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-sky-500/12 hover:text-sky-300 transition-colors whitespace-nowrap"
              >
                <BarChart3
                  className="h-4 w-4 text-sky-400"
                  aria-hidden="true"
                />
                <span>Poll</span>
              </button>
              <button
                type="button"
                onClick={() => openCreateModal(undefined, 'live')}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-rose-500/12 hover:text-rose-300 transition-colors whitespace-nowrap"
              >
                <Radio
                  className="h-4 w-4 text-rose-400"
                  aria-hidden="true"
                />
                <span>Go Live</span>
              </button>
              <button
                type="button"
                onClick={() => setStoryComposerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-amber-500/12 hover:text-amber-300 transition-colors whitespace-nowrap"
              >
                <Sparkles
                  className="h-4 w-4 text-amber-400"
                  aria-hidden="true"
                />
                <span>Moment</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={!quickText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_18px_rgba(124,58,237,0.4)] hover:brightness-110 disabled:opacity-45 transition-all whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Post</span>
            </button>
          </div>
        </form>
      </section>

      {/* Ephemeral Moments Strip (shown cleanly when stories exist) */}
      {stories.length > 0 ? (
        <section aria-label="Moments" className="flex items-center gap-3 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setStoryComposerOpen(true)}
            className="h-14 w-14 shrink-0 rounded-2xl border border-dashed border-violet-500/40 bg-violet-500/10 flex flex-col items-center justify-center gap-0.5 text-violet-400 hover:bg-violet-500/20 transition-colors"
            title="Add Moment"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="text-[9px] font-semibold">Moment</span>
          </button>

          {stories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => {
                markStoryViewed(story.id);
                setViewingStory(story);
              }}
              className={cn(
                'relative h-14 px-3 rounded-2xl border flex items-center gap-2.5 shrink-0 transition-transform hover:-translate-y-0.5',
                story.viewed
                  ? 'border-slate-300 dark:border-white/10 bg-white/70 dark:bg-[#0d0b1a]'
                  : 'border-violet-500/50 bg-gradient-to-r from-violet-600/20 to-fuchsia-600/15'
              )}
            >
              <UserAvatar
                src={story.authorAvatarUrl}
                name={story.authorName}
                size="xs"
              />
              <div className="text-left max-w-[110px]">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {story.authorName}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-300 truncate">
                  {story.textOverlay || '24h Moment'}
                </p>
              </div>
            </button>
          ))}
        </section>
      ) : null}

      {/* Post Feed Tab Bar (matching reference screenshot pill tabs) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[260px] flex items-center gap-1 p-1.5 rounded-2xl border border-slate-200/80 dark:border-violet-500/20 bg-white/90 dark:bg-[#0d0b1a]/95 overflow-x-auto shadow-md shadow-violet-950/15">
            {(
              [
                { id: 'all', label: 'For You', icon: LayoutGrid },
                { id: 'following', label: 'Following', icon: Users },
                { id: 'explore', label: 'Explore', icon: Compass },
                { id: 'my_worlds', label: 'My Worlds', icon: Globe2 },
                { id: 'media', label: 'Media', icon: ImageIcon },
                { id: 'saved', label: 'Saved', icon: Bookmark },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    'flex-1 min-w-fit inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap',
                    active
                      ? 'bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] text-white shadow-[0_0_20px_rgba(124,58,237,0.45)]'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label="Feed layout style"
            className="inline-flex items-center gap-1 p-1 rounded-xl border border-slate-200/80 dark:border-violet-500/20 bg-white/85 dark:bg-[#0d0b1a]"
          >
            {FEED_STYLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = feedStyle === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => updateSettings({ feedStyle: option.id })}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap',
                    active
                      ? 'bg-violet-600/20 text-violet-700 dark:bg-violet-500/30 dark:text-white'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                  title={`${option.label} feed layout`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Joined Worlds Quick-Filter Strip inside My Worlds Feed */}
        {filter === 'my_worlds' ? (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setMyWorldChipId('all')}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                myWorldChipId === 'all'
                  ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40'
                  : 'border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-cyan-500/35'
              )}
            >
              All Joined ({joinedWorlds.length})
            </button>
            {joinedWorlds.map((w) => (
              <div key={w.id} className="inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setMyWorldChipId(w.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-l-lg text-xs font-medium transition-colors whitespace-nowrap',
                    myWorldChipId === w.id
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'border border-slate-200 dark:border-white/10 bg-white dark:bg-[#100d20] text-slate-700 dark:text-slate-200 hover:border-cyan-500/40'
                  )}
                >
                  {w.name}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWorldId(w.id);
                    setActiveSection('worlds');
                  }}
                  title={`Open ${w.name}`}
                  aria-label={`Open ${w.name}`}
                  className="px-2 py-1.5 rounded-r-lg border border-l-0 border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-500 dark:text-slate-400 hover:text-cyan-500 text-xs"
                >
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setActiveSection('worlds')}
              className="px-3 py-1.5 rounded-lg border border-dashed border-cyan-500/40 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 whitespace-nowrap shrink-0"
            >
              + Explore Communities
            </button>
          </div>
        ) : null}
      </div>

      {/* Loading Skeleton State */}
      {isLoadingFeed ? (
        <div
          className={cn(
            feedStyle === 'mosaic'
              ? 'grid grid-cols-1 md:grid-cols-2 gap-4'
              : 'space-y-4'
          )}
          aria-busy="true"
          aria-label="Loading feed"
        >
          {[1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200/80 dark:border-violet-500/20 bg-white dark:bg-[#0d0b1a] p-5 space-y-4 animate-pulse"
            >
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-full bg-violet-500/20" />
                <div className="space-y-2 flex-1">
                  <div className="h-3.5 w-32 rounded bg-slate-200 dark:bg-white/10" />
                  <div className="h-3 w-20 rounded bg-slate-200 dark:bg-white/10" />
                </div>
              </div>
              <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-white/10" />
              <div className="h-44 w-full rounded-xl bg-gradient-to-r from-violet-500/10 to-indigo-500/10" />
            </div>
          ))}
        </div>
      ) : filteredPosts.length > 0 ? (
        <motion.div
          key={feedStyle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18 }}
          className={cn(
            feedStyle === 'mosaic' &&
              'grid grid-cols-1 md:grid-cols-2 gap-4 items-start',
            feedStyle === 'pulse' && 'space-y-4',
            feedStyle === 'thread' &&
              'divide-y divide-slate-200/80 dark:divide-white/[0.08] rounded-2xl border border-slate-200/80 dark:border-violet-500/20 bg-white/95 dark:bg-[#0d0b1a]/95 px-5'
          )}
        >
          {filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              variant={feedStyle}
              onHashtagClick={onNavigateHashtag}
            />
          ))}
        </motion.div>
      ) : (
        /* Clean Launchpad when Post Feed is empty */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 relative overflow-hidden rounded-2xl border border-violet-500/30 bg-gradient-to-br from-[#231247] via-[#13112d] to-[#0b1936] p-6 sm:p-7 text-white shadow-xl shadow-violet-950/30 flex flex-col justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl"
            />
            <div className="relative z-10 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/30 px-3 py-1 text-xs font-semibold text-violet-200">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                BLIP Post Feed
              </span>
              <h3 className="text-xl font-display font-bold">
                {filter === 'all'
                  ? 'Start the conversation on BLIP'
                  : `No posts in ${filter.replace('_', ' ')} yet`}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Drop a thought above or open the creator studio to share photos, #hashtags, and community updates.
              </p>
            </div>
            <div className="relative z-10 mt-6 flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_20px_rgba(124,58,237,0.45)] hover:brightness-110 transition-all"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Post</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('reels')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/[0.12] transition-all"
              >
                <Clapperboard className="h-4 w-4 text-fuchsia-300" aria-hidden="true" />
                <span>Open Reels Feed</span>
              </button>
            </div>
          </div>

          <div className="md:col-span-5 flex flex-col gap-4">
            <button
              type="button"
              onClick={() => setActiveSection('worlds')}
              className="flex-1 rounded-2xl border border-violet-500/25 bg-white dark:bg-[#0d0b1a]/95 p-5 text-left hover:border-violet-400/50 transition-all"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Globe2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Communities &amp; Worlds
                </h4>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Join vibrant anime, gaming, music, and cinema communities.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('ir')}
              className="flex-1 rounded-2xl border border-violet-500/25 bg-white dark:bg-[#0d0b1a]/95 p-5 text-left hover:border-fuchsia-400/50 transition-all"
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-fuchsia-600 to-violet-600 text-white flex items-center justify-center shrink-0">
                  <Radio className="h-4 w-4" aria-hidden="true" />
                </div>
                <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  Live IR Rooms
                </h4>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Jump into live virtual hangout stages, watch parties, and audio lounges.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Story Composer Modal */}
      {storyComposerOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          onClick={() => setStoryComposerOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-violet-500/30 bg-white dark:bg-[#0d0b1a] p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Add a Moment
              </h3>
              <button
                type="button"
                onClick={() => setStoryComposerOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublishStory} className="space-y-4">
              <label className="flex flex-col items-center justify-center rounded-xl border border-dashed border-violet-500/35 bg-violet-500/[0.04] py-5 cursor-pointer hover:border-violet-400">
                {storyMediaUrl && !failedStoryMediaUrls[storyMediaUrl] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={storyMediaUrl}
                    alt="Story preview"
                    referrerPolicy="no-referrer"
                    onError={() => markStoryMediaFailed(storyMediaUrl)}
                    className="max-h-48 rounded-lg object-contain"
                  />
                ) : (
                  <>
                    <Upload className="h-5 w-5 text-violet-500 mb-1.5" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Upload Moment Image (Optional)
                    </span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleStoryFile}
                  className="sr-only"
                />
              </label>

              <input
                type="text"
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder="Write a short moment..."
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#15122b] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
              />

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {(['violet', 'blue', 'indigo'] as const).map((tone) => (
                    <button
                      key={tone}
                      type="button"
                      onClick={() => setStoryAccent(tone)}
                      className={cn(
                        'h-6 w-6 rounded-full border-2',
                        tone === 'violet' &&
                          'bg-gradient-to-tr from-fuchsia-500 to-violet-600',
                        tone === 'blue' &&
                          'bg-gradient-to-tr from-cyan-400 to-blue-600',
                        tone === 'indigo' &&
                          'bg-gradient-to-tr from-indigo-500 to-purple-600',
                        storyAccent === tone
                          ? 'border-white ring-2 ring-violet-400'
                          : 'border-transparent'
                      )}
                      aria-label={`Select ${tone} tone`}
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={!storyText.trim() && !storyMediaUrl}
                  className="rounded-xl bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] px-4 py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-40"
                >
                  Share Moment
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Story Viewer Modal */}
      {viewingStory ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
          onClick={() => setViewingStory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'relative w-full max-w-sm aspect-[9/16] rounded-3xl overflow-hidden border border-white/20 flex flex-col justify-between p-5 text-white',
              viewingStory.accentTone === 'violet' &&
                'bg-gradient-to-b from-fuchsia-800 via-violet-950 to-black',
              viewingStory.accentTone === 'blue' &&
                'bg-gradient-to-b from-cyan-700 via-indigo-950 to-black',
              viewingStory.accentTone === 'indigo' &&
                'bg-gradient-to-b from-indigo-700 via-purple-950 to-black'
            )}
          >
            {viewingStory.mediaUrl &&
            !failedStoryMediaUrls[viewingStory.mediaUrl] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={viewingStory.mediaUrl}
                alt={viewingStory.textOverlay || 'Moment'}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (viewingStory.mediaUrl) {
                    markStoryMediaFailed(viewingStory.mediaUrl);
                  }
                }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/55" />

            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <UserAvatar
                  src={viewingStory.authorAvatarUrl}
                  name={viewingStory.authorName}
                  size="sm"
                />
                <div>
                  <p className="text-sm font-semibold">
                    {viewingStory.authorName}
                  </p>
                  <p className="text-xs text-slate-300">
                    @{viewingStory.authorUsername}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingStory(null)}
                className="p-2 rounded-full bg-black/40 hover:bg-black/60"
                aria-label="Close moment"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {viewingStory.textOverlay ? (
              <p className="relative z-10 text-lg font-display font-medium leading-snug text-center px-3 pb-6">
                {viewingStory.textOverlay}
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
