'use client';

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  CornerDownRight,
  Disc3,
  Film,
  Flag,
  Flame,
  Heart,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Plus,
  Repeat2,
  Send,
  Share2,
  Sparkles,
  UserCheck,
  UserPlus,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { UserAvatar } from '@/components/ui/UserAvatar';
import type { BlipPost } from '@/types/blip';
import { cn } from '@/lib/utils';

type ReelsFilter = 'all' | 'following' | 'saved';

interface ReelCardProps {
  post: BlipPost;
  isActive: boolean;
  isMuted: boolean;
  onToggleMute: () => void;
  onHashtagClick?: (tag: string) => void;
}

function ReelCard({
  post,
  isActive,
  isMuted,
  onToggleMute,
  onHashtagClick,
}: ReelCardProps) {
  const {
    profile,
    creators,
    toggleLikePost,
    toggleRepostPost,
    toggleBookmarkPost,
    sharePost,
    reportPost,
    addComment,
    toggleFollowCreator,
  } = useBlip();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<{
    id: string;
    username: string;
  } | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Spam or misleading');
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [showPlayPauseBadge, setShowPlayPauseBadge] = useState<
    'play' | 'pause' | null
  >(null);
  const [failedVideoSrc, setFailedVideoSrc] = useState<string | null>(null);
  const videoFailed = Boolean(post.mediaUrl && failedVideoSrc === post.mediaUrl);
  const lastTapRef = useRef<number>(0);
  const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
    };
  }, []);

  const creator = creators.find((c) => c.id === post.authorId);
  const isSelf = post.authorId === profile.id;
  const isFollowing = Boolean(creator?.isFollowing);

  // Auto-play when active in viewport, auto-pause when inactive
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isActive) {
      video.muted = isMuted;
      video
        .play()
        .catch(() => {
          // Autoplay fallback: if unmuted autoplay is blocked by browser, mute and play
          video.muted = true;
          video.play().catch(() => {});
        });
    } else {
      video.pause();
    }
  }, [isActive, isMuted]);

  // Keep mute status updated in real-time
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video
        .play()
        .then(() => {
          setShowPlayPauseBadge('play');
          setTimeout(() => setShowPlayPauseBadge(null), 650);
        })
        .catch(() => {});
    } else {
      video.pause();
      setShowPlayPauseBadge('pause');
      setTimeout(() => setShowPlayPauseBadge(null), 650);
    }
  };

  const handleDoubleTap = (e: React.MouseEvent) => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 240;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      e.stopPropagation();
      if (tapTimerRef.current) {
        clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      if (!post.likedByMe) {
        toggleLikePost(post.id);
      }
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 800);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
      tapTimerRef.current = setTimeout(() => {
        tapTimerRef.current = null;
        togglePlay();
      }, DOUBLE_TAP_DELAY);
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    setCurrentTime(video.currentTime);
    setDuration(video.duration);
    setProgress((video.currentTime / video.duration) * 100);
  };

  const handleProgressBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const bar = progressBarRef.current;
    const video = videoRef.current;
    if (!bar || !video || !video.duration) return;

    const rect = bar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const newPercent = Math.max(0, Math.min(1, clickX / rect.width));
    video.currentTime = newPercent * video.duration;
    setProgress(newPercent * 100);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText, replyingTo?.id);
    setCommentText('');
    setReplyingTo(null);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    reportPost(post.id, reportReason);
    setReportOpen(false);
  };

  const formatSeconds = (sec: number) => {
    if (!sec || isNaN(sec)) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const rootComments = post.comments.filter((c) => !c.parentId);

  return (
    <article
      onClick={handleDoubleTap}
      className="group relative aspect-[9/16] h-full max-h-[760px] w-auto max-w-[430px] rounded-3xl overflow-hidden border border-violet-500/35 bg-[#0b0817] shadow-[0_12px_45px_rgba(0,0,0,0.7),0_0_24px_rgba(124,58,237,0.25)] flex flex-col justify-between select-none cursor-pointer"
    >
      {/* 9:16 Video Player Surface */}
      {post.mediaUrl ? (
        videoFailed ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1d1138] via-[#120b24] to-[#080611] px-6 text-center text-slate-300">
            <VideoOff className="h-8 w-8 text-violet-400" aria-hidden="true" />
            <p className="font-display text-sm font-semibold text-white">
              Reel video unavailable
            </p>
            <p className="text-xs text-slate-400">
              The media stream could not be loaded in this environment.
            </p>
          </div>
        ) : (
          <video
            ref={videoRef}
            src={post.mediaUrl}
            poster={post.thumbnailUrl ?? undefined}
            loop
            playsInline
            muted={isMuted}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleTimeUpdate}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onError={() => setFailedVideoSrc(post.mediaUrl ?? null)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )
      ) : null}

      {/* Atmospheric Neon Gradient Scrims for readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-black/60"
      />

      {/* Top Overlay: Play Status Pill & Sound Mute/Unmute */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 p-4 flex items-center justify-between"
      >
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex items-center gap-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-3 py-1 text-xs font-semibold text-white hover:bg-black/80 transition-colors"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span>Playing</span>
            </>
          ) : (
            <>
              <Play
                className="h-3.5 w-3.5 text-violet-300 fill-current ml-0.5"
                aria-hidden="true"
              />
              <span>Paused</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          {duration > 0 ? (
            <span className="font-mono-tabular text-[11px] text-white/80 bg-black/50 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-full">
              {formatSeconds(currentTime)} / {formatSeconds(duration)}
            </span>
          ) : null}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            className="h-8 w-8 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-slate-300" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-violet-300" aria-hidden="true" />
            )}
          </button>

          {!isSelf ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setReportOpen(true);
              }}
              className="h-8 w-8 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white/80 flex items-center justify-center hover:bg-black/80 hover:text-rose-400 transition-colors"
              aria-label="Report reel"
              title="Report reel"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Center Temporary Play/Pause Action Splash */}
      <AnimatePresence>
        {showPlayPauseBadge ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-none absolute inset-0 m-auto h-16 w-16 rounded-full bg-black/70 backdrop-blur-md border border-violet-400/40 text-white flex items-center justify-center z-20 shadow-2xl shadow-violet-950/60"
          >
            {showPlayPauseBadge === 'play' ? (
              <Play className="h-8 w-8 text-violet-300 fill-current ml-1" />
            ) : (
              <Pause className="h-8 w-8 text-violet-300" />
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Double Tap Heart Burst Animation */}
      <AnimatePresence>
        {showHeartBurst ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1.3 }}
            exit={{ opacity: 0, scale: 1.6 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0 m-auto h-24 w-24 text-rose-500 flex items-center justify-center z-20 drop-shadow-[0_0_24px_rgba(244,63,94,0.85)]"
          >
            <Heart className="h-20 w-20 fill-current" />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Bottom Area: Creator Details & Right Floating Action Rail */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 p-4 pb-3 flex items-end justify-between gap-3"
      >
        {/* Left Column: Creator Bio, Caption, Hashtags, Music Attribution */}
        <div className="min-w-0 flex-1 space-y-2">
          {/* Creator Lockup + Follow CTA */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <UserAvatar
              src={post.authorAvatarUrl}
              name={post.authorName}
              size="sm"
              className="ring-2 ring-violet-500/70 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate drop-shadow-sm">
                {post.authorName}
              </p>
              <p className="text-[11px] text-slate-300 truncate">
                @{post.authorUsername}
              </p>
            </div>

            {!isSelf && creator ? (
              <button
                type="button"
                onClick={() => toggleFollowCreator(creator.id)}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-all whitespace-nowrap shadow-sm',
                  isFollowing
                    ? 'bg-white/20 text-white border border-white/30 backdrop-blur-md'
                    : 'bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] text-white shadow-md shadow-violet-700/50 hover:brightness-110'
                )}
              >
                {isFollowing ? (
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
          </div>

          {/* Reel Caption */}
          {post.caption ? (
            <p className="text-xs sm:text-sm text-white/95 leading-snug line-clamp-2 drop-shadow-sm">
              {post.caption}
            </p>
          ) : null}

          {/* Hashtags Strip */}
          {post.hashtags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {post.hashtags.slice(0, 4).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onHashtagClick?.(tag)}
                  className="text-[11px] font-semibold text-violet-300 hover:text-sky-300 transition-colors drop-shadow-sm"
                >
                  #{tag}
                </button>
              ))}
            </div>
          ) : null}

          {/* Audio Track Attribution with Spinning Disc Indicator */}
          <div className="flex items-center gap-2 pt-1 text-[11px] text-white/85">
            <Music2 className="h-3.5 w-3.5 text-fuchsia-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1 overflow-hidden">
              <p className="truncate font-medium">
                {post.audioTrack || `Original Audio — @${post.authorUsername}`}
              </p>
            </div>
            <Disc3
              className={cn(
                'h-4 w-4 text-violet-300 shrink-0 transition-transform duration-1000',
                isPlaying && 'animate-spin'
              )}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Right Floating Engagement Rail */}
        <div className="flex flex-col items-center gap-3 shrink-0 pb-1">
          {/* Like Button */}
          <button
            type="button"
            onClick={() => toggleLikePost(post.id)}
            className="flex flex-col items-center gap-1 text-white group/btn"
            aria-label="Like reel"
          >
            <div
              className={cn(
                'h-11 w-11 rounded-full backdrop-blur-md border flex items-center justify-center transition-all',
                post.likedByMe
                  ? 'bg-fuchsia-600/90 border-fuchsia-400 text-white shadow-[0_0_20px_rgba(217,70,239,0.7)]'
                  : 'bg-black/55 border-white/20 hover:bg-black/75 hover:scale-105'
              )}
            >
              <Heart
                className={cn('h-5 w-5', post.likedByMe && 'fill-current')}
                aria-hidden="true"
              />
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold">
              {post.likesCount > 999
                ? `${(post.likesCount / 1000).toFixed(1)}K`
                : post.likesCount}
            </span>
          </button>

          {/* Comments Button */}
          <button
            type="button"
            onClick={() => setCommentsOpen((o) => !o)}
            className="flex flex-col items-center gap-1 text-white group/btn"
            aria-label="Comments"
          >
            <div className="h-11 w-11 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/75 hover:scale-105 transition-all">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold">
              {post.comments.length}
            </span>
          </button>

          {/* Repost Button */}
          <button
            type="button"
            onClick={() => toggleRepostPost(post.id)}
            className="flex flex-col items-center gap-1 text-white group/btn"
            aria-label="Repost reel"
          >
            <div
              className={cn(
                'h-11 w-11 rounded-full backdrop-blur-md border flex items-center justify-center transition-all',
                post.repostedByMe
                  ? 'bg-emerald-600/90 border-emerald-400 text-white shadow-[0_0_16px_rgba(16,185,129,0.6)]'
                  : 'bg-black/55 border-white/20 hover:bg-black/75 hover:scale-105'
              )}
            >
              <Repeat2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold">
              {post.repostsCount ?? 0}
            </span>
          </button>

          {/* Share Button */}
          <button
            type="button"
            onClick={() => sharePost(post.id)}
            className="flex flex-col items-center gap-1 text-white group/btn"
            aria-label="Share reel"
          >
            <div className="h-11 w-11 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-black/75 hover:scale-105 transition-all">
              <Share2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-mono-tabular text-[11px] font-semibold">
              {post.sharesCount > 999
                ? `${(post.sharesCount / 1000).toFixed(1)}K`
                : post.sharesCount}
            </span>
          </button>

          {/* Bookmark / Save Button */}
          <button
            type="button"
            onClick={() => toggleBookmarkPost(post.id)}
            className="flex flex-col items-center gap-1 text-white group/btn"
            aria-label="Bookmark reel"
          >
            <div
              className={cn(
                'h-11 w-11 rounded-full backdrop-blur-md border flex items-center justify-center transition-all',
                post.bookmarkedByMe
                  ? 'bg-violet-600/90 border-violet-300 text-white shadow-[0_0_16px_rgba(124,58,237,0.6)]'
                  : 'bg-black/55 border-white/20 hover:bg-black/75 hover:scale-105'
              )}
            >
              <Bookmark
                className={cn('h-5 w-5', post.bookmarkedByMe && 'fill-current')}
                aria-hidden="true"
              />
            </div>
          </button>
        </div>
      </div>

      {/* Video Progress Scrubber Bar */}
      <div
        ref={progressBarRef}
        onClick={handleProgressBarClick}
        className="relative z-10 w-full h-1.5 bg-white/20 hover:h-2.5 transition-all cursor-pointer overflow-hidden"
        title="Seek video progress"
      >
        <div
          className="h-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-sky-400 transition-all duration-100 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Comments Drawer Overlay */}
      <AnimatePresence>
        {commentsOpen ? (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 z-30 max-h-[70%] rounded-t-3xl border-t border-violet-500/35 bg-[#0d0b1a]/95 backdrop-blur-xl p-4 flex flex-col gap-3 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h4 className="font-display text-xs font-semibold text-white">
                Comments ({post.comments.length})
              </h4>
              <button
                type="button"
                onClick={() => setCommentsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                aria-label="Close comments"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {rootComments.length > 0 ? (
                rootComments.map((c) => {
                  const replies = post.comments.filter(
                    (r) => r.parentId === c.id
                  );
                  return (
                    <div key={c.id} className="space-y-2">
                      <div className="flex items-start gap-2.5">
                        <UserAvatar
                          src={c.authorAvatarUrl}
                          name={c.authorName}
                          size="xs"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold text-white">
                            {c.authorName}{' '}
                            <span className="font-normal text-slate-400">
                              @{c.authorUsername}
                            </span>
                          </p>
                          <p className="text-xs text-slate-200 mt-0.5">
                            {c.content}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyingTo({
                                id: c.id,
                                username: c.authorUsername,
                              })
                            }
                            className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-violet-300 hover:underline"
                          >
                            <CornerDownRight
                              className="h-2.5 w-2.5"
                              aria-hidden="true"
                            />
                            <span>Reply</span>
                          </button>
                        </div>
                      </div>

                      {replies.length > 0 ? (
                        <div className="ml-7 space-y-1.5 border-l border-white/15 pl-2.5">
                          {replies.map((reply) => (
                            <div
                              key={reply.id}
                              className="flex items-start gap-2"
                            >
                              <UserAvatar
                                src={reply.authorAvatarUrl}
                                name={reply.authorName}
                                size="xs"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] font-semibold text-white">
                                  {reply.authorName}{' '}
                                  <span className="font-normal text-slate-400">
                                    @{reply.authorUsername}
                                  </span>
                                </p>
                                <p className="text-xs text-slate-200 mt-0.5">
                                  {reply.content}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-slate-400 py-4 text-center">
                  No comments yet. Be the first to drop a thought!
                </p>
              )}
            </div>

            <form
              onSubmit={handleCommentSubmit}
              className="space-y-1.5 pt-1 border-t border-white/10"
            >
              {replyingTo ? (
                <div className="flex items-center justify-between text-[11px] text-violet-300 px-1">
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
                      : 'Add a comment...'
                  }
                  className="flex-1 rounded-full border border-white/15 bg-[#15122b] px-3.5 py-2 text-xs text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="p-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white disabled:opacity-40 hover:brightness-110 transition-all"
                  aria-label="Send comment"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Report Reel Drawer Overlay */}
      <AnimatePresence>
        {reportOpen ? (
          <motion.div
            initial={{ opacity: 0, y: '100%' }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="absolute inset-x-0 bottom-0 z-30 rounded-t-3xl border-t border-rose-500/35 bg-[#0d0b1a]/95 backdrop-blur-xl p-4 space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Flag className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                <h4 className="font-display text-xs font-semibold text-white">
                  Report Reel
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
                aria-label="Close report panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleReportSubmit} className="space-y-2">
              {[
                'Spam or misleading',
                'Harassment or hate speech',
                'Inappropriate or sensitive media',
                'Copyright or impersonation',
              ].map((reason) => (
                <label
                  key={reason}
                  className={cn(
                    'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs cursor-pointer transition-colors',
                    reportReason === reason
                      ? 'border-rose-500/50 bg-rose-500/15 text-white'
                      : 'border-white/10 text-slate-300 hover:bg-white/[0.05]'
                  )}
                >
                  <input
                    type="radio"
                    name={`reel-report-${post.id}`}
                    checked={reportReason === reason}
                    onChange={() => setReportReason(reason)}
                    className="accent-rose-500"
                  />
                  <span>{reason}</span>
                </label>
              ))}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-xl border border-white/15 px-3 py-1.5 text-xs text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Submit Report
                </button>
              </div>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </article>
  );
}

export function ReelsFeedView({
  onNavigateHashtag,
}: {
  onNavigateHashtag: (tag: string) => void;
}) {
  const {
    posts,
    creators,
    profile,
    openCreateModal,
    setActiveSection,
  } = useBlip();

  const [filter, setFilter] = useState<ReelsFilter>('all');
  const [selectedReelId, setSelectedReelId] = useState<string | null>(null);
  const [globalMuted, setGlobalMuted] = useState(true);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const reelItemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const followingIds = useMemo(
    () => new Set(creators.filter((c) => c.isFollowing).map((c) => c.id)),
    [creators]
  );

  // All video posts and dedicated reels managed in BlipContext
  const reelPosts = useMemo(() => {
    const allVideos = posts.filter(
      (p) => p.mediaType === 'video' && Boolean(p.mediaUrl) && !p.reportedByMe
    );

    if (filter === 'following') {
      return allVideos.filter(
        (p) => p.authorId === profile.id || followingIds.has(p.authorId)
      );
    }
    if (filter === 'saved') {
      return allVideos.filter((p) => p.bookmarkedByMe);
    }
    return allVideos;
  }, [posts, filter, profile.id, followingIds]);

  // Derived active reel ID (avoids cascading setState in effects)
  const activeReelId = useMemo(() => {
    if (selectedReelId && reelPosts.some((p) => p.id === selectedReelId)) {
      return selectedReelId;
    }
    return reelPosts[0]?.id ?? '';
  }, [selectedReelId, reelPosts]);

  // Set up IntersectionObserver to automatically detect snapped video in viewport
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const reelId = entry.target.getAttribute('data-reel-id');
            if (reelId) {
              setSelectedReelId(reelId);
            }
          }
        }
      },
      {
        root: container,
        threshold: [0.55],
      }
    );

    const currentRefs = reelItemRefs.current;
    Object.values(currentRefs).forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, [reelPosts]);

  const activeIndex = useMemo(() => {
    const idx = reelPosts.findIndex((p) => p.id === activeReelId);
    return idx >= 0 ? idx : 0;
  }, [reelPosts, activeReelId]);

  // Smooth scroll to a specific reel by index
  const scrollToReelIndex = useCallback(
    (index: number) => {
      if (index < 0 || index >= reelPosts.length) return;
      const targetId = reelPosts[index]?.id;
      if (!targetId) return;

      const targetEl = reelItemRefs.current[targetId];
      if (targetEl) {
        targetEl.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
        setSelectedReelId(targetId);
      }
    },
    [reelPosts]
  );

  // Keyboard navigation support for ArrowUp / ArrowDown / Spacebar / 'M'
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    const isTyping =
      target?.tagName === 'INPUT' ||
      target?.tagName === 'TEXTAREA' ||
      target?.tagName === 'SELECT' ||
      target?.isContentEditable;
    if (isTyping) return;

    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      scrollToReelIndex(activeIndex + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      scrollToReelIndex(activeIndex - 1);
    } else if (e.key === ' ' && target?.tagName !== 'BUTTON') {
      e.preventDefault();
      const activeEl = reelItemRefs.current[activeReelId];
      const video = activeEl?.querySelector('video');
      if (video) {
        if (video.paused) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    } else if (e.key === 'm' || e.key === 'M') {
      e.preventDefault();
      setGlobalMuted((m) => !m);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top Filter and Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-violet-500/25 bg-white/95 dark:bg-[#0d0b1a]/95 p-3.5 shadow-lg shadow-violet-950/20">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-[#7c3aed] via-fuchsia-600 to-indigo-600 text-white flex items-center justify-center shadow-[0_0_20px_rgba(124,58,237,0.45)] shrink-0">
            <Clapperboard className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Reels Feed
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Full-screen vertical videos with auto-snap scrolling
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Segmented Filter Control */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/80 dark:bg-[#141129]">
            {(
              [
                { id: 'all', label: 'For You', icon: Flame },
                { id: 'following', label: 'Following', icon: Sparkles },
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
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap',
                    active
                      ? 'bg-gradient-to-r from-[#7c3aed] to-[#4f46e5] text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openCreateModal(undefined, 'reel')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] px-4 py-2 text-xs font-semibold text-white shadow-[0_0_18px_rgba(124,58,237,0.45)] hover:brightness-110 transition-all whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Reel</span>
          </button>
        </div>
      </div>

      {/* Main Snap-Scroll Container */}
      {reelPosts.length > 0 ? (
        <div className="relative flex items-center justify-center">
          {/* 
            Container implementing CSS 'scroll-snap-type: y mandatory;' 
            Ensures seamless vertical snapping as the user scrolls.
          */}
          <div
            ref={containerRef}
            onKeyDown={handleKeyDown}
            tabIndex={0}
            role="region"
            aria-label="Vertical Reels Snap Feed"
            style={{ scrollSnapType: 'y mandatory' }}
            className="reels-snap-container relative w-full h-[calc(100vh-140px)] sm:h-[calc(100vh-150px)] max-h-[820px] overflow-y-scroll overflow-x-hidden scroll-smooth flex flex-col items-center focus:outline-none focus-visible:ring-1 focus-visible:ring-violet-500/30 rounded-3xl"
          >
            {reelPosts.map((post) => {
              const isItemActive = post.id === activeReelId;
              return (
                /* 
                  Individual video item implementing CSS 'scroll-snap-align: start;'
                  Ensures full-screen vertical snapping to top on scroll.
                */
                <div
                  key={post.id}
                  data-reel-id={post.id}
                  ref={(el) => {
                    reelItemRefs.current[post.id] = el;
                  }}
                  style={{ scrollSnapAlign: 'start' }}
                  className="reels-snap-item snap-start shrink-0 w-full h-full min-h-[calc(100vh-140px)] sm:min-h-[calc(100vh-150px)] max-h-[820px] flex items-center justify-center py-2"
                >
                  <ReelCard
                    post={post}
                    isActive={isItemActive}
                    isMuted={globalMuted}
                    onToggleMute={() => setGlobalMuted((m) => !m)}
                    onHashtagClick={onNavigateHashtag}
                  />
                </div>
              );
            })}
          </div>

          {/* Desktop Snap Controls Side Rail (Next / Previous Reel navigation) */}
          <div className="hidden lg:flex flex-col items-center gap-3 absolute right-4 xl:-right-14 top-1/2 -translate-y-1/2 z-20">
            <button
              type="button"
              disabled={activeIndex <= 0}
              onClick={() => scrollToReelIndex(activeIndex - 1)}
              className="h-10 w-10 rounded-full bg-white/90 dark:bg-[#141129]/90 border border-slate-200 dark:border-violet-500/30 text-slate-700 dark:text-white flex items-center justify-center shadow-lg hover:border-violet-400 disabled:opacity-30 disabled:pointer-events-none transition-all"
              aria-label="Previous reel"
              title="Previous reel (Up Arrow)"
            >
              <ChevronUp className="h-5 w-5" />
            </button>

            <span className="font-mono-tabular text-xs font-semibold text-slate-500 dark:text-violet-300/80 bg-white/80 dark:bg-[#0d0b1a]/80 px-2 py-1 rounded-md border border-slate-200/60 dark:border-white/10">
              {activeIndex + 1} / {reelPosts.length}
            </span>

            <button
              type="button"
              disabled={activeIndex >= reelPosts.length - 1}
              onClick={() => scrollToReelIndex(activeIndex + 1)}
              className="h-10 w-10 rounded-full bg-white/90 dark:bg-[#141129]/90 border border-slate-200 dark:border-violet-500/30 text-slate-700 dark:text-white flex items-center justify-center shadow-lg hover:border-violet-400 disabled:opacity-30 disabled:pointer-events-none transition-all"
              aria-label="Next reel"
              title="Next reel (Down Arrow)"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>
        </div>
      ) : (
        /* Empty Launchpad */
        <div className="relative overflow-hidden rounded-3xl border border-violet-500/35 bg-gradient-to-br from-[#211044] via-[#120e28] to-[#0a0818] p-8 sm:p-10 text-white shadow-2xl shadow-violet-950/40">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-fuchsia-600/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-violet-600/25 blur-3xl"
          />

          <div className="relative z-10 max-w-lg space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-400/35 bg-violet-500/20 px-3.5 py-1 text-xs font-semibold text-violet-200">
              <Film className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reels Studio</span>
            </div>

            <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {filter === 'all'
                ? 'Create Your First Reel'
                : `No Reels in ${filter} yet`}
            </h3>

            <p className="text-sm leading-relaxed text-slate-300">
              Show your creativity to the world! Upload vertical clips, anime edits, gaming highlights, or music drops directly into BLIP&apos;s Reels Feed.
            </p>

            <div className="pt-2 flex items-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={() => openCreateModal(undefined, 'reel')}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7c3aed] via-[#6d28d9] to-[#4f46e5] px-5 py-3 text-xs font-semibold text-white shadow-[0_0_24px_rgba(124,58,237,0.5)] hover:brightness-110 transition-all"
              >
                <Clapperboard className="h-4 w-4" aria-hidden="true" />
                <span>Create Reel Now</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveSection('home')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-3 text-xs font-semibold text-white hover:bg-white/[0.12] transition-all"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Post Feed</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
