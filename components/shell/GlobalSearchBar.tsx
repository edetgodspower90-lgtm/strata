'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Globe2,
  Hash,
  MessageSquare,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { cn } from '@/lib/utils';

export type GlobalExploreTab =
  | 'all'
  | 'videos'
  | 'posts'
  | 'creators'
  | 'topics'
  | 'hashtags';

interface SearchResultsContentProps {
  query: string;
  onClose: () => void;
  onNavigateSearch: (query: string, tab?: GlobalExploreTab) => void;
}

function SearchResultsContent({
  query,
  onClose,
  onNavigateSearch,
}: SearchResultsContentProps) {
  const {
    creators,
    profile,
    worlds,
    posts,
    toggleFollowCreator,
    startConversation,
    setSelectedWorldId,
    setActiveSection,
    supabaseUserId,
  } = useBlip();

  const raw = query.trim();
  const isHashPrefix = raw.startsWith('#');
  const isAtPrefix = raw.startsWith('@');
  const normalized = raw.toLowerCase().replace(/^[#@]+/, '');

  const allHashtags = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of posts) {
      if (post.reportedByMe) continue;
      for (const tag of post.hashtags) {
        const key = tag.toLowerCase();
        map.set(key, (map.get(key) ?? 0) + 1);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [posts]);

  const matchedUsers = useMemo(() => {
    if (isHashPrefix) return [];
    const selfEntry =
      supabaseUserId || profile.username !== 'member'
        ? [
            {
              id: profile.id,
              displayName: profile.displayName,
              username: profile.username,
              bio: profile.bio,
              avatarUrl: profile.avatarUrl,
              followersCount: profile.followersCount,
              postsCount: posts.filter((p) => p.authorId === profile.id).length,
              isFollowing: false,
              isSelf: true,
            },
          ]
        : [];

    const combined = [
      ...selfEntry,
      ...creators.map((c) => ({ ...c, isSelf: false })),
    ];

    if (!normalized) return combined.slice(0, 3);
    return combined
      .filter(
        (u) =>
          u.displayName.toLowerCase().includes(normalized) ||
          u.username.toLowerCase().includes(normalized) ||
          u.bio.toLowerCase().includes(normalized)
      )
      .slice(0, 5);
  }, [
    isHashPrefix,
    supabaseUserId,
    profile,
    posts,
    creators,
    normalized,
  ]);

  const matchedWorlds = useMemo(() => {
    if (isHashPrefix || isAtPrefix) return [];
    if (!normalized) return worlds.slice(0, 3);
    return worlds
      .filter(
        (w) =>
          w.name.toLowerCase().includes(normalized) ||
          w.category.toLowerCase().includes(normalized) ||
          w.description.toLowerCase().includes(normalized) ||
          w.slug.toLowerCase().includes(normalized)
      )
      .slice(0, 5);
  }, [isHashPrefix, isAtPrefix, worlds, normalized]);

  const matchedHashtags = useMemo(() => {
    if (isAtPrefix) return [];
    if (!normalized) return allHashtags.slice(0, 5);
    return allHashtags
      .filter(([tag]) => tag.includes(normalized))
      .slice(0, 6);
  }, [isAtPrefix, allHashtags, normalized]);

  const totalMatches =
    matchedUsers.length + matchedWorlds.length + matchedHashtags.length;

  return (
    <div className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
      {!normalized ? (
        <div className="px-4 py-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Quick discovery across BLIP · Type to filter users, Worlds, or #hashtags
        </div>
      ) : null}

      {totalMatches === 0 ? (
        <div className="px-4 py-6 text-center space-y-2.5">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No matching users, Worlds, or hashtags found for &ldquo;{raw}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateSearch(
                raw,
                isHashPrefix ? 'hashtags' : isAtPrefix ? 'creators' : 'all'
              );
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-sky-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110"
          >
            <span>Search posts in Explore</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          {/* Users */}
          {matchedUsers.length > 0 ? (
            <div className="p-2">
              <div className="flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                  <span>Users</span>
                </span>
                <span className="font-mono-tabular">{matchedUsers.length}</span>
              </div>

              <div className="space-y-0.5">
                {matchedUsers.map((user) => (
                  <div
                    key={user.id}
                    onClick={() => {
                      onClose();
                      if (user.isSelf) {
                        setActiveSection('profile');
                      } else {
                        onNavigateSearch(user.username, 'creators');
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onClose();
                        if (user.isSelf) {
                          setActiveSection('profile');
                        } else {
                          onNavigateSearch(user.username, 'creators');
                        }
                      }
                    }}
                    className="flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 cursor-pointer hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <UserAvatar
                        src={user.avatarUrl}
                        name={user.displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {user.displayName}
                          {user.isSelf ? (
                            <span className="ml-1.5 font-normal text-violet-500">
                              You
                            </span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          @{user.username}
                          <span aria-hidden="true"> · </span>
                          <span className="font-mono-tabular">
                            {user.followersCount}
                          </span>{' '}
                          {user.followersCount === 1 ? 'follower' : 'followers'}
                        </p>
                      </div>
                    </div>

                    {!user.isSelf ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFollowCreator(user.id);
                          }}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors',
                            user.isFollowing
                              ? 'border border-violet-500/35 bg-violet-500/10 text-violet-600 dark:text-violet-300'
                              : 'bg-violet-600 text-white hover:bg-violet-500'
                          )}
                        >
                          {user.isFollowing ? (
                            <>
                              <UserCheck className="h-3 w-3" aria-hidden="true" />
                              <span>Following</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3 w-3" aria-hidden="true" />
                              <span>Follow</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                            startConversation(
                              user.displayName,
                              user.username,
                              user.id
                            );
                            setActiveSection('messages');
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-300 hover:border-sky-500/40 hover:text-sky-500 transition-colors"
                          aria-label={`Message ${user.displayName}`}
                          title="Send direct message"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Worlds */}
          {matchedWorlds.length > 0 ? (
            <div className="p-2">
              <div className="flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Globe2 className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
                  <span>Worlds</span>
                </span>
                <span className="font-mono-tabular">{matchedWorlds.length}</span>
              </div>

              <div className="space-y-0.5">
                {matchedWorlds.map((world) => (
                  <button
                    key={world.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      setSelectedWorldId(world.id);
                      setActiveSection('worlds');
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {world.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        <span>{world.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono-tabular">
                          {world.memberCount}
                        </span>{' '}
                        {world.memberCount === 1 ? 'member' : 'members'}
                      </p>
                    </div>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-cyan-500 shrink-0"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Hashtags */}
          {matchedHashtags.length > 0 ? (
            <div className="p-2">
              <div className="flex items-center justify-between px-2 py-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-fuchsia-500" aria-hidden="true" />
                  <span>Hashtags</span>
                </span>
                <span className="font-mono-tabular">{matchedHashtags.length}</span>
              </div>

              <div className="space-y-0.5">
                {matchedHashtags.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateSearch(`#${tag}`, 'hashtags');
                    }}
                    className="w-full flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left hover:bg-slate-100/80 dark:hover:bg-white/[0.05] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white truncate">
                      <Hash
                        className="h-3.5 w-3.5 text-fuchsia-500 shrink-0"
                        aria-hidden="true"
                      />
                      <span className="truncate">{tag}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                      {count} {count === 1 ? 'post' : 'posts'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {raw ? (
            <div className="p-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateSearch(
                    raw,
                    isHashPrefix ? 'hashtags' : isAtPrefix ? 'creators' : 'all'
                  );
                }}
                className="w-full flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-violet-600 dark:text-sky-300 hover:bg-violet-500/10 transition-colors"
              >
                <span>View all results for &ldquo;{raw}&rdquo; in Explore</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export function GlobalSearchBar({
  variant,
  onNavigateSearch,
}: {
  variant: 'desktop' | 'mobile';
  onNavigateSearch: (query: string, tab?: GlobalExploreTab) => void;
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const mobileInputRef = useRef<HTMLInputElement | null>(null);

  // Close desktop dropdown on outside click
  useEffect(() => {
    if (variant !== 'desktop' || !open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [variant, open]);

  // Global keyboard shortcut (Cmd/Ctrl + K or '/' on desktop)
  useEffect(() => {
    if (variant !== 'desktop') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [variant, open]);

  // Focus mobile input when overlay opens
  useEffect(() => {
    if (variant !== 'mobile' || !open) return;
    const timer = setTimeout(() => {
      mobileInputRef.current?.focus();
    }, 30);
    return () => clearTimeout(timer);
  }, [variant, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = query.trim();
    if (!raw) {
      setOpen(true);
      return;
    }
    const tab: GlobalExploreTab = raw.startsWith('#')
      ? 'hashtags'
      : raw.startsWith('@')
        ? 'creators'
        : 'all';
    setOpen(false);
    inputRef.current?.blur();
    onNavigateSearch(raw, tab);
  };

  if (variant === 'mobile') {
    return (
      <>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
          aria-label="Global search"
        >
          <Search className="h-5 w-5" aria-hidden="true" />
        </button>

        {open ? (
          <div
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex flex-col p-3 sm:p-5"
            onClick={() => setOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg mx-auto rounded-2xl border border-violet-500/30 bg-white dark:bg-[#0d0d17] shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            >
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 px-3.5 py-3 border-b border-slate-200 dark:border-white/[0.08]"
              >
                <Search
                  className="h-4 w-4 text-violet-500 shrink-0"
                  aria-hidden="true"
                />
                <input
                  ref={mobileInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search users, Worlds, or #hashtags..."
                  aria-label="Global search input"
                  className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
                >
                  Close
                </button>
              </form>

              <div className="overflow-y-auto">
                <SearchResultsContent
                  query={query}
                  onClose={() => setOpen(false)}
                  onNavigateSearch={onNavigateSearch}
                />
              </div>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <div ref={containerRef} className="relative flex-1 max-w-xl">
      <form onSubmit={handleSubmit} role="search" aria-label="Global Search">
        <Search
          className="h-4 w-4 text-slate-400 dark:text-violet-300/70 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          placeholder="Search BLIP... (Ctrl + K)"
          aria-label="Search BLIP users, Worlds, and hashtags"
          className="w-full rounded-full border border-slate-200 dark:border-violet-500/25 bg-white/90 dark:bg-[#110e22]/90 pl-11 pr-10 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400/80 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 focus:outline-none transition-all shadow-inner"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : null}
      </form>

      {open ? (
        <div className="absolute left-0 right-0 top-full mt-2 z-40 rounded-2xl border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#0d0b1a] shadow-2xl shadow-violet-950/50 max-h-[70vh] overflow-y-auto">
          <SearchResultsContent
            query={query}
            onClose={() => setOpen(false)}
            onNavigateSearch={onNavigateSearch}
          />
        </div>
      ) : null}
    </div>
  );
}
