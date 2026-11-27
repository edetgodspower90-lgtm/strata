'use client';

import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  CornerDownRight,
  ExternalLink,
  Flag,
  Globe2,
  Heart,
  ImageOff,
  Link2,
  MessageCircle,
  Play,
  Radio,
  Repeat2,
  Send,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  VideoOff,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { extractYouTubeId } from '@/lib/cinema-trailers';
import type { BlipPost, FeedStyle } from '@/types/blip';
import { cn } from '@/lib/utils';

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(
    1,
    Math.floor((Date.now() - new Date(iso).getTime()) / 1000)
  );
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function PostCard({
  post,
  onHashtagClick,
  variant = 'pulse',
}: {
  post: BlipPost;
  onHashtagClick?: (tag: string) => void;
  variant?: FeedStyle;
}) {
  const {
    profile,
    creators,
    worlds,
    toggleLikePost,
    toggleRepostPost,
    toggleBookmarkPost,
    toggleFollowCreator,
    savePostToWorld,
    sharePost,
    votePollOption,
    reportPost,
    undoReportPost,
    addComment,
    deletePost,
    setActiveSection,
    setSelectedWorldId,
    setActiveIrRoomId,
    launchIrMediaRoom,
  } = useBlip();

  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    username: string;
  } | null>(null);
  const [showSaveToWorldModal, setShowSaveToWorldModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Spam or misleading');
  const [reportDetails, setReportDetails] = useState('');
  const [embedVideoOpen, setEmbedVideoOpen] = useState(false);
  const [failedYtId, setFailedYtId] = useState<string | null>(null);
  const [failedPhotoSrc, setFailedPhotoSrc] = useState<string | null>(null);
  const [failedVideoSrc, setFailedVideoSrc] = useState<string | null>(null);
  const photoFailed = Boolean(post.mediaUrl && failedPhotoSrc === post.mediaUrl);
  const videoFailed = Boolean(post.mediaUrl && failedVideoSrc === post.mediaUrl);

  const isOwnPost = post.authorId === profile.id;
  const matchedCreator = creators.find((c) => c.id === post.authorId);
  const isFollowingAuthor = Boolean(matchedCreator?.isFollowing);
  const isVerified = Boolean(
    post.authorVerified ||
      matchedCreator?.isVerified ||
      ['ATOMIC', 'Jayden Sports', 'Anime Universe', 'STRATA Tech'].includes(
        post.authorName
      )
  );
  const hasMedia =
    Boolean(post.mediaUrl) &&
    (post.mediaType === 'photo' || post.mediaType === 'video');

  const detectedUrlMatch = post.caption.match(/https?:\/\/[^\s)]+/i);
  const detectedUrl = detectedUrlMatch ? detectedUrlMatch[0] : null;
  const detectedYouTubeId = detectedUrl ? extractYouTubeId(detectedUrl) : null;

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText, replyingTo?.id);
    setCommentText('');
    setReplyingTo(null);
  };

  const handleSaveToWorld = (worldId: string) => {
    setShowSaveToWorldModal(false);
    savePostToWorld(post.id, worldId);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    reportPost(post.id, reportReason, reportDetails);
    setShowReportModal(false);
    setReportDetails('');
  };

  const renderSaveToWorldButton = () => (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      onClick={() => setShowSaveToWorldModal(true)}
      className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity duration-200 inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/12 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 shadow-sm"
      title="Save this post to a BLIP World"
    >
      <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Save to World</span>
    </motion.button>
  );

  const renderSaveModal = () =>
    showSaveToWorldModal ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        onClick={() => setShowSaveToWorldModal(false)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl border border-violet-500/30 bg-white dark:bg-[#0d0b1a] p-5 shadow-2xl space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Globe2 className="h-4 w-4 text-cyan-500" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Save to BLIP World
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowSaveToWorldModal(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">
            Select a community World to pin or save this post into:
          </p>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {worlds.map((world) => (
              <button
                key={world.id}
                type="button"
                onClick={() => handleSaveToWorld(world.id)}
                className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] p-3 text-left hover:border-cyan-500/50 hover:bg-cyan-500/10 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {world.name}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {world.category} · {world.memberCount} members
                  </p>
                </div>
                <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 shrink-0">
                  Save
                </span>
              </button>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setShowSaveToWorldModal(false)}
              className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    ) : null;

  const renderReportModal = () =>
    showReportModal ? (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        onClick={() => setShowReportModal(false)}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-2xl border border-rose-500/30 bg-white dark:bg-[#0d0b1a] p-5 shadow-2xl space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/[0.08]">
            <div className="flex items-center gap-2">
              <Flag className="h-4 w-4 text-rose-500" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Report Content
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowReportModal(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white"
              aria-label="Close report dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleReportSubmit} className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Help keep BLIP safe. Select why you are reporting @{post.authorUsername}&apos;s post:
            </p>
            <div className="space-y-1.5">
              {[
                'Spam or misleading',
                'Harassment or hate speech',
                'Inappropriate or sensitive media',
                'Misinformation',
                'Copyright or impersonation',
              ].map((reason) => (
                <label
                  key={reason}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer transition-colors',
                    reportReason === reason
                      ? 'border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-200'
                      : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                  )}
                >
                  <input
                    type="radio"
                    name={`report-reason-${post.id}`}
                    checked={reportReason === reason}
                    onChange={() => setReportReason(reason)}
                    className="accent-rose-500"
                  />
                  <span>{reason}</span>
                </label>
              ))}
            </div>

            <textarea
              rows={2}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Optional context for moderators..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
            />

            <div className="pt-1 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 transition-colors"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      </div>
    ) : null;

  const renderHeaderControls = () => (
    <div className="flex items-center gap-1.5 shrink-0">
      {!isOwnPost && matchedCreator ? (
        <button
          type="button"
          onClick={() => toggleFollowCreator(matchedCreator.id)}
          className={cn(
            'inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap',
            isFollowingAuthor
              ? 'border border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              : 'bg-violet-600/15 text-violet-700 dark:text-violet-300 hover:bg-violet-600/25'
          )}
        >
          {isFollowingAuthor ? (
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
      ) : null}
      {isOwnPost ? (
        <button
          type="button"
          onClick={() => deletePost(post.id)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
          aria-label="Delete post"
          title="Delete post"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowReportModal(true)}
          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors shrink-0"
          aria-label="Report post"
          title="Report post"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const renderPoll = () => {
    if (!post.poll) return null;
    const { options, totalVotes, votedOptionId } = post.poll;
    return (
      <div className="mt-3 space-y-2 rounded-xl border border-slate-200/80 dark:border-violet-500/20 bg-slate-50/70 dark:bg-[#131124] p-3">
        <div className="space-y-1.5">
          {options.map((opt) => {
            const pct =
              totalVotes > 0 ? Math.round((opt.votesCount / totalVotes) * 100) : 0;
            const isSelected = votedOptionId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => votePollOption(post.id, opt.id)}
                className={cn(
                  'relative w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-xs transition-colors',
                  isSelected
                    ? 'border-violet-500 bg-violet-500/10 text-slate-900 dark:text-white font-semibold'
                    : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-violet-400/50'
                )}
              >
                {votedOptionId ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-y-0 left-0 transition-all duration-300',
                      isSelected
                        ? 'bg-violet-500/25'
                        : 'bg-slate-200/60 dark:bg-white/[0.06]'
                    )}
                    style={{ width: `${pct}%` }}
                  />
                ) : null}
                <span className="relative z-10 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate">
                    {isSelected ? (
                      <Check
                        className="h-3.5 w-3.5 text-violet-500 shrink-0"
                        aria-hidden="true"
                      />
                    ) : null}
                    <span className="truncate">{opt.text}</span>
                  </span>
                  {votedOptionId ? (
                    <span className="font-mono-tabular text-[11px] shrink-0">
                      {pct}%
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
          {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
          {votedOptionId ? ' · Tap another choice to switch' : ' · Select an option'}
        </p>
      </div>
    );
  };

  const renderMetadata = () => (
    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
      <span suppressHydrationWarning>{formatRelativeTime(post.createdAt)}</span>
      <span aria-hidden="true">·</span>
      <span className="capitalize">{post.audience}</span>
      {post.worldName && post.worldId ? (
        <>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              setSelectedWorldId(post.worldId ?? null);
              setActiveSection('worlds');
            }}
            className="font-medium text-sky-600 dark:text-sky-400 hover:underline truncate max-w-[160px]"
          >
            {post.worldName}
          </button>
        </>
      ) : null}
    </div>
  );

  const renderHashtags = () =>
    post.hashtags.length > 0 ? (
      <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1">
        {post.hashtags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onHashtagClick?.(tag)}
            className="text-xs font-semibold text-fuchsia-600 dark:text-fuchsia-400 hover:text-violet-600 dark:hover:text-sky-300 transition-colors"
          >
            #{tag}
          </button>
        ))}
      </div>
    ) : null;

  const renderIrRoomInvite = () =>
    post.irRoomId && post.irRoomTitle ? (
      <div className="mt-3 rounded-xl border border-fuchsia-500/30 bg-gradient-to-r from-fuchsia-600/15 via-violet-600/12 to-sky-500/10 p-3.5 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-fuchsia-600 to-violet-600 text-white flex items-center justify-center shrink-0">
            <Radio className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-fuchsia-600 dark:text-fuchsia-300">
              Internet Reality{post.irRoomCategory ? ` · ${post.irRoomCategory}` : ''}
            </p>
            <p className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
              {post.irRoomTitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveIrRoomId(post.irRoomId ?? null);
            setActiveSection('ir');
          }}
          className="rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all whitespace-nowrap"
        >
          Join IR Stage
        </button>
      </div>
    ) : null;

  const renderLinkPreview = () => {
    if (!detectedUrl) return null;

    if (detectedYouTubeId) {
      return (
        <div className="mt-3 rounded-xl border border-slate-200/80 dark:border-white/[0.09] bg-slate-950 overflow-hidden">
          {embedVideoOpen ? (
            <div className="aspect-video w-full">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${detectedYouTubeId}?autoplay=1&rel=0`}
                title="Shared YouTube video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          ) : (
            <div className="relative aspect-video w-full group/yt overflow-hidden bg-gradient-to-br from-slate-900 via-violet-950/60 to-black">
              {failedYtId !== detectedYouTubeId ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`https://i.ytimg.com/vi/${detectedYouTubeId}/hqdefault.jpg`}
                  alt="YouTube video preview"
                  referrerPolicy="no-referrer"
                  onError={() => setFailedYtId(detectedYouTubeId)}
                  className="h-full w-full object-cover opacity-85 group-hover/yt:scale-[1.02] transition-transform duration-300"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <button
                type="button"
                onClick={() => setEmbedVideoOpen(true)}
                className="absolute inset-0 m-auto h-12 w-12 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
                aria-label="Play embedded YouTube clip"
              >
                <Play className="h-5 w-5 fill-current ml-0.5" />
              </button>
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-white truncate">
                  YouTube Clip Preview
                </span>
                <button
                  type="button"
                  onClick={() =>
                    launchIrMediaRoom({
                      title: `${post.authorName}'s Watch Party`,
                      category: 'movies',
                      description: post.caption.slice(0, 140),
                      mediaUrl: detectedUrl,
                      mediaType: 'youtube',
                      stageLabel: `${post.authorName}'s Shared Video`,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-600/90 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-fuchsia-500 transition-colors"
                >
                  <Radio className="h-3 w-3" aria-hidden="true" />
                  <span>Watch in IR</span>
                </button>
              </div>
            </div>
          )}
        </div>
      );
    }

    let hostname = detectedUrl;
    try {
      hostname = new URL(detectedUrl).hostname.replace(/^www\./, '');
    } catch {
      // keep raw
    }

    return (
      <a
        href={detectedUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-white/[0.09] bg-slate-50/80 dark:bg-[#131322] px-3.5 py-2.5 hover:border-violet-500/45 transition-colors group/link"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 w-8 rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
            <Link2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
              {hostname}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {detectedUrl}
            </p>
          </div>
        </div>
        <ExternalLink
          className="h-3.5 w-3.5 text-slate-400 group-hover/link:text-violet-500 shrink-0"
          aria-hidden="true"
        />
      </a>
    );
  };

  const renderActions = (compact = false) => (
    <div
      className={cn(
        'flex items-center justify-between gap-2 flex-wrap',
        compact
          ? 'mt-3 pt-2.5 border-t border-slate-200/60 dark:border-white/[0.06]'
          : 'mt-4 pt-3.5 border-t border-slate-200/70 dark:border-white/[0.07]'
      )}
    >
      <div className="flex items-center gap-1">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => toggleLikePost(post.id)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors',
            post.likedByMe
              ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-rose-500/10 hover:text-rose-500'
          )}
          aria-label="Like post"
        >
          <Heart
            className={cn('h-4 w-4', post.likedByMe && 'fill-current')}
            aria-hidden="true"
          />
          <span className="tabular-nums">{post.likesCount}</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => setShowComments((prev) => !prev)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors',
            showComments
              ? 'bg-violet-500/15 text-violet-600 dark:text-violet-300'
              : 'text-slate-600 dark:text-slate-400 hover:bg-violet-500/10 hover:text-violet-500'
          )}
          aria-label="Comments"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span className="tabular-nums">{post.comments.length}</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => toggleRepostPost(post.id)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors',
            post.repostedByMe
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-500/10 hover:text-emerald-500'
          )}
          aria-label="Repost"
        >
          <Repeat2 className="h-4 w-4" aria-hidden="true" />
          <span className="tabular-nums">{post.repostsCount ?? 0}</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => sharePost(post.id)}
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-sky-500/10 hover:text-sky-500 transition-colors"
          aria-label="Share post"
        >
          <Share2 className="h-4 w-4" aria-hidden="true" />
          <span className="tabular-nums">{post.sharesCount}</span>
        </motion.button>
      </div>

      <div className="flex items-center gap-2">
        {renderSaveToWorldButton()}

        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => toggleBookmarkPost(post.id)}
          className={cn(
            'p-2 rounded-xl transition-colors',
            post.bookmarkedByMe
              ? 'text-sky-500 bg-sky-500/15'
              : 'text-slate-500 dark:text-slate-400 hover:bg-sky-500/10 hover:text-sky-500'
          )}
          aria-label={post.bookmarkedByMe ? 'Remove bookmark' : 'Save post'}
        >
          <Bookmark
            className={cn('h-4 w-4', post.bookmarkedByMe && 'fill-current')}
            aria-hidden="true"
          />
        </motion.button>
      </div>
    </div>
  );

  const rootComments = post.comments.filter((c) => !c.parentId);

  const renderCommentsDrawer = () =>
    showComments ? (
      <div className="mt-4 pt-4 border-t border-slate-200/70 dark:border-white/[0.06] space-y-3">
        {rootComments.length > 0 ? (
          <div className="space-y-3">
            {rootComments.map((comment) => {
              const replies = post.comments.filter(
                (r) => r.parentId === comment.id
              );
              return (
                <div key={comment.id} className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <UserAvatar
                      src={comment.authorAvatarUrl}
                      name={comment.authorName}
                      size="xs"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs flex-wrap">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {comment.authorName}
                        </span>
                        <span
                          suppressHydrationWarning
                          className="text-slate-500 dark:text-slate-400"
                        >
                          @{comment.authorUsername} ·{' '}
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-300">
                        {comment.content}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setReplyingTo({
                            id: comment.id,
                            username: comment.authorUsername,
                          })
                        }
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                      >
                        <CornerDownRight className="h-3 w-3" aria-hidden="true" />
                        <span>Reply</span>
                      </button>
                    </div>
                  </div>

                  {replies.length > 0 ? (
                    <div className="ml-8 space-y-2 border-l border-slate-200/80 dark:border-white/10 pl-3">
                      {replies.map((reply) => (
                        <div key={reply.id} className="flex items-start gap-2">
                          <UserAvatar
                            src={reply.authorAvatarUrl}
                            name={reply.authorName}
                            size="xs"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 text-xs flex-wrap">
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {reply.authorName}
                              </span>
                              <span
                                suppressHydrationWarning
                                className="text-slate-500 dark:text-slate-400"
                              >
                                @{reply.authorUsername} ·{' '}
                                {formatRelativeTime(reply.createdAt)}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                              {reply.content}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No replies yet. Start the conversation below.
          </p>
        )}

        <form onSubmit={handleCommentSubmit} className="space-y-2 pt-1">
          {replyingTo ? (
            <div className="flex items-center justify-between text-[11px] text-violet-600 dark:text-violet-300 px-1">
              <span>Replying to @{replyingTo.username}</span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="font-semibold hover:underline"
              >
                Cancel
              </button>
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={
                replyingTo
                  ? `Reply to @${replyingTo.username}...`
                  : 'Write a comment...'
              }
              className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#151524] px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 p-2.5 text-white hover:brightness-110 disabled:opacity-40 transition-all"
              aria-label="Send comment"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    ) : null;

  if (post.reportedByMe) {
    return (
      <article className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-[#0d0b1a]/70 px-4 py-3 flex items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
        <span>Post reported and hidden from your feed.</span>
        <button
          type="button"
          onClick={() => undoReportPost(post.id)}
          className="font-semibold text-violet-600 dark:text-violet-400 hover:underline shrink-0"
        >
          Undo
        </button>
      </article>
    );
  }

  /* ------------------------------------------------------------------ */
  /* THREAD STYLE: Continuous hairline-divided chronological stream     */
  /* ------------------------------------------------------------------ */
  if (variant === 'thread') {
    return (
      <article className="group py-5 first:pt-4 last:pb-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-950/10 rounded-2xl px-2">
        {renderSaveModal()}
        {renderReportModal()}
        <div className="flex items-start gap-3.5">
          <div className="flex flex-col items-center shrink-0 self-stretch">
            <UserAvatar
              src={post.authorAvatarUrl}
              name={post.authorName}
              size="md"
              className="ring-2 ring-violet-500/25"
            />
            {showComments ? (
              <div className="mt-2 w-[2px] flex-1 rounded-full bg-gradient-to-b from-violet-500/45 via-fuchsia-500/25 to-transparent" />
            ) : null}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {post.authorName}
                  </span>
                  {isVerified ? (
                    <span className="inline-flex items-center text-sky-400 shrink-0" title="Verified Creator">
                      <CheckCircle2 className="h-3.5 w-3.5 fill-sky-400 text-white dark:text-[#0d0b1a]" aria-label="Verified" />
                    </span>
                  ) : null}
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    @{post.authorUsername}
                  </span>
                </div>
                {renderMetadata()}
              </div>

              {renderHeaderControls()}
            </div>

            {post.caption ? (
              <p className="mt-2.5 text-[15px] leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap">
                {post.caption}
              </p>
            ) : null}

            {renderPoll()}
            {renderHashtags()}
            {renderLinkPreview()}
            {renderIrRoomInvite()}

            {post.mediaUrl && post.mediaType === 'photo' ? (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-100 dark:bg-black/40">
                {photoFailed ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500 dark:text-slate-400">
                    <ImageOff className="h-4 w-4" aria-hidden="true" />
                    <span>Photo preview unavailable</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.mediaUrl}
                    alt={post.caption || 'Shared photo on BLIP'}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedPhotoSrc(post.mediaUrl ?? null)}
                    className="w-full max-h-[420px] object-cover"
                  />
                )}
              </div>
            ) : null}

            {post.mediaUrl && post.mediaType === 'video' ? (
              <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/70 dark:border-white/[0.08] bg-black">
                {videoFailed ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-400">
                    <VideoOff className="h-4 w-4" aria-hidden="true" />
                    <span>Video playback unavailable</span>
                  </div>
                ) : (
                  <video
                    src={post.mediaUrl}
                    poster={post.thumbnailUrl ?? undefined}
                    controls
                    onError={() => setFailedVideoSrc(post.mediaUrl ?? null)}
                    className="w-full max-h-[420px]"
                  />
                )}
              </div>
            ) : null}

            {renderActions(true)}
            {renderCommentsDrawer()}
          </div>
        </div>
      </article>
    );
  }

  /* ------------------------------------------------------------------ */
  /* MOSAIC STYLE: Visual-first bento/gallery tile                      */
  /* ------------------------------------------------------------------ */
  if (variant === 'mosaic') {
    return (
      <article className="group relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-violet-500/20 bg-white dark:bg-[#0d0b1a]/95 transition-all duration-200 hover:-translate-y-1 hover:border-violet-500/35 hover:shadow-xl hover:shadow-violet-950/25 flex flex-col">
        {renderSaveModal()}
        {renderReportModal()}
        {hasMedia ? (
          <div className="relative overflow-hidden bg-slate-950">
            {post.mediaType === 'photo' && post.mediaUrl ? (
              photoFailed ? (
                <div className="w-full aspect-[4/3] bg-gradient-to-br from-violet-900/40 via-slate-900 to-black flex flex-col items-center justify-center gap-1.5 text-xs text-slate-400">
                  <ImageOff className="h-5 w-5" aria-hidden="true" />
                  <span>Photo unavailable</span>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={post.mediaUrl}
                  alt={post.caption || 'Shared photo on BLIP'}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedPhotoSrc(post.mediaUrl ?? null)}
                  className="w-full aspect-[4/3] object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
              )
            ) : null}
            {post.mediaType === 'video' && post.mediaUrl ? (
              videoFailed ? (
                <div className="w-full aspect-[4/3] bg-gradient-to-br from-violet-900/40 via-slate-900 to-black flex flex-col items-center justify-center gap-1.5 text-xs text-slate-400">
                  <VideoOff className="h-5 w-5" aria-hidden="true" />
                  <span>Video unavailable</span>
                </div>
              ) : (
                <video
                  src={post.mediaUrl}
                  poster={post.thumbnailUrl ?? undefined}
                  controls
                  onError={() => setFailedVideoSrc(post.mediaUrl ?? null)}
                  className="w-full aspect-[4/3] object-cover bg-black"
                />
              )
            ) : null}
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="h-1.5 w-full bg-gradient-to-r from-fuchsia-500 via-violet-500 to-sky-400"
          />
        )}

        <div className="p-4 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar
                  src={post.authorAvatarUrl}
                  name={post.authorName}
                  size="sm"
                  className="ring-2 ring-violet-500/25"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {post.authorName}
                    </p>
                    {isVerified ? (
                      <span className="inline-flex items-center text-sky-400 shrink-0" title="Verified Creator">
                        <CheckCircle2 className="h-3 w-3 fill-sky-400 text-white dark:text-[#0d0b1a]" aria-label="Verified" />
                      </span>
                    ) : null}
                  </div>
                  {renderMetadata()}
                </div>
              </div>
              {renderHeaderControls()}
            </div>

            {post.caption ? (
              <p
                className={cn(
                  'mt-3 whitespace-pre-wrap text-slate-800 dark:text-slate-100',
                  !hasMedia
                    ? 'font-display text-base leading-relaxed font-medium'
                    : 'text-sm leading-relaxed line-clamp-4'
                )}
              >
                {post.caption}
              </p>
            ) : null}

            {renderPoll()}
            {renderHashtags()}
            {renderLinkPreview()}
            {renderIrRoomInvite()}
          </div>

          <div>
            {renderActions(true)}
            {renderCommentsDrawer()}
          </div>
        </div>
      </article>
    );
  }

  /* ------------------------------------------------------------------ */
  /* PULSE STYLE (Default): Editorial spine + chromatic ambient media   */
  /* ------------------------------------------------------------------ */
  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="group relative overflow-hidden rounded-2xl border border-slate-200/85 dark:border-violet-500/20 bg-white/95 dark:bg-[#0d0b1a]/95 transition-all duration-200 hover:-translate-y-1 hover:border-violet-500/35 hover:shadow-xl hover:shadow-violet-950/25"
    >
      {renderSaveModal()}
      {renderReportModal()}
      {/* Top hairline chromatic beam */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-violet-600/70 via-fuchsia-500/70 to-sky-400/70 opacity-60 group-hover:opacity-100 transition-opacity"
      />

      <div className="p-5 sm:p-6">
        <div className="flex gap-3.5 sm:gap-4">
          {/* Left Avatar + Chromatic Editorial Spine */}
          <div className="flex flex-col items-center shrink-0">
            <UserAvatar
              src={post.authorAvatarUrl}
              name={post.authorName}
              size="md"
              className="ring-2 ring-violet-500/35"
            />
            <div
              aria-hidden="true"
              className="mt-3 w-[2px] flex-1 min-h-[24px] rounded-full bg-gradient-to-b from-violet-500/40 via-sky-400/20 to-transparent"
            />
          </div>

          {/* Right Content Column */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-display text-[15px] font-semibold text-slate-900 dark:text-white truncate">
                    {post.authorName}
                  </span>
                  {isVerified ? (
                    <span className="inline-flex items-center text-sky-400 shrink-0" title="Verified Creator">
                      <CheckCircle2 className="h-3.5 w-3.5 fill-sky-400 text-white dark:text-[#0d0b1a]" aria-label="Verified" />
                    </span>
                  ) : null}
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    @{post.authorUsername}
                  </span>
                </div>
                {renderMetadata()}
              </div>

              {renderHeaderControls()}
            </div>

            {/* Expressive Editorial Text */}
            {post.caption ? (
              <div
                className={cn(
                  'mt-3.5',
                  !hasMedia &&
                    'rounded-xl bg-gradient-to-br from-violet-500/[0.06] via-fuchsia-500/[0.03] to-sky-500/[0.06] px-4 py-3.5'
                )}
              >
                <p
                  className={cn(
                    'whitespace-pre-wrap text-slate-800 dark:text-slate-100',
                    !hasMedia
                      ? 'font-display text-base sm:text-[17px] leading-relaxed font-medium'
                      : 'text-[15px] leading-relaxed'
                  )}
                >
                  {post.caption}
                </p>
              </div>
            ) : null}

            {renderPoll()}
            {renderHashtags()}
            {renderLinkPreview()}
            {renderIrRoomInvite()}

            {/* Atmospheric Media Stage */}
            {post.mediaUrl && post.mediaType === 'photo' ? (
              <div className="relative mt-4 overflow-hidden rounded-xl border border-slate-200/70 dark:border-white/[0.1] bg-slate-100 dark:bg-black/50 shadow-lg shadow-violet-950/15">
                {photoFailed ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-500 dark:text-slate-400">
                    <ImageOff className="h-4 w-4" aria-hidden="true" />
                    <span>Photo preview unavailable</span>
                  </div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={post.mediaUrl}
                    alt={post.caption || 'Shared photo on BLIP'}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedPhotoSrc(post.mediaUrl ?? null)}
                    className="w-full max-h-[540px] object-cover"
                  />
                )}
              </div>
            ) : null}

            {post.mediaUrl && post.mediaType === 'video' ? (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/70 dark:border-white/[0.1] bg-black shadow-lg shadow-violet-950/15">
                {videoFailed ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-xs text-slate-400">
                    <VideoOff className="h-4 w-4" aria-hidden="true" />
                    <span>Video playback unavailable</span>
                  </div>
                ) : (
                  <video
                    src={post.mediaUrl}
                    poster={post.thumbnailUrl ?? undefined}
                    controls
                    onError={() => setFailedVideoSrc(post.mediaUrl ?? null)}
                    className="w-full max-h-[540px]"
                  />
                )}
              </div>
            ) : null}

            {renderActions(false)}
            {renderCommentsDrawer()}
          </div>
        </div>
      </div>
    </motion.article>
  );
}
