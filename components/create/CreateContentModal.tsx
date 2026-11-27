'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Clapperboard,
  Film,
  Globe2,
  Hash,
  Image as ImageIcon,
  Loader2,
  Lock,
  Music2,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import type {
  AudienceSetting,
  CreateModalPreset,
  IrCategory,
  IrRoomType,
} from '@/types/blip';
import { cn } from '@/lib/utils';

const REEL_AUDIO_PRESETS = [
  'Original Audio',
  'Midnight Synthwave — Neon Pulse',
  'Limitless Bass — TOKYO 808',
  'Cyber Drift — Lofi Beats',
  'Stadium Roar — Matchday Anthem',
] as const;

const REEL_THUMBNAIL_PRESETS = [
  { id: 'none', label: 'Video Frame', src: null },
  {
    id: 'cinema',
    label: 'Midnight Neon',
    src: PLATFORM_ASSETS.irMoviesStage.src,
  },
  {
    id: 'arena',
    label: 'Cyber Arena',
    src: PLATFORM_ASSETS.irGamingArena.src,
  },
  {
    id: 'creator',
    label: 'Cosmos Stage',
    src: PLATFORM_ASSETS.worldsCosmosCover.src,
  },
] as const;

const LIVE_CATEGORIES: { id: IrCategory; label: string }[] = [
  { id: 'hangout', label: 'Hangout' },
  { id: 'gaming', label: 'Gaming' },
  { id: 'music', label: 'Music' },
  { id: 'movies', label: 'Cinema' },
  { id: 'discuss', label: 'Discussion' },
  { id: 'learn', label: 'Workshop' },
];

export function CreateContentModal() {
  const { isCreateModalOpen, createPresetWorldId, createPresetMediaType } =
    useBlip();

  return (
    <AnimatePresence>
      {isCreateModalOpen ? (
        <CreateContentDialog
          key={`${createPresetWorldId ?? 'main-feed'}-${createPresetMediaType ?? 'text'}`}
          presetWorldId={createPresetWorldId}
          presetMode={createPresetMediaType}
        />
      ) : null}
    </AnimatePresence>
  );
}

function CreateContentDialog({
  presetWorldId,
  presetMode,
}: {
  presetWorldId?: string;
  presetMode?: CreateModalPreset;
}) {
  const {
    closeCreateModal,
    worlds,
    profile,
    createPost,
    createIrRoom,
    setActiveIrRoomId,
    setActiveSection,
    showToast,
  } = useBlip();

  const [mode, setMode] = useState<CreateModalPreset>(presetMode ?? 'text');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [audioTrack, setAudioTrack] = useState<string>(
    `Original Audio — @${profile.username}`
  );
  const [caption, setCaption] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [audience, setAudience] = useState<AudienceSetting>('public');
  const [worldId, setWorldId] = useState<string>(presetWorldId ?? '');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);

  const [liveTitle, setLiveTitle] = useState('');
  const [liveCategory, setLiveCategory] = useState<IrCategory>('hangout');
  const [liveRoomType, setLiveRoomType] = useState<IrRoomType>('public');
  const [liveDescription, setLiveDescription] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [aiBusyAction, setAiBusyAction] = useState<'polish' | 'hashtags' | null>(
    null
  );
  const [failedPreviewSrc, setFailedPreviewSrc] = useState<string | null>(null);
  const [failedVideoPreviewSrc, setFailedVideoPreviewSrc] = useState<
    string | null
  >(null);

  const resetForm = () => {
    setMode('text');
    setMediaUrl(null);
    setThumbnailUrl(null);
    setAudioTrack(`Original Audio — @${profile.username}`);
    setCaption('');
    setTagInput('');
    setHashtags([]);
    setAudience('public');
    setWorldId('');
    setPollOptions(['', '']);
    setLiveTitle('');
    setLiveCategory('hangout');
    setLiveRoomType('public');
    setLiveDescription('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    closeCreateModal();
  };

  const handleModeSwitch = (nextMode: CreateModalPreset) => {
    setMode(nextMode);
    setMediaUrl(null);
    setThumbnailUrl(null);
    setError(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (mode === 'photo' && !file.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP, GIF).');
      return;
    }
    if (
      (mode === 'video' || mode === 'reel') &&
      !file.type.startsWith('video/')
    ) {
      setError('Please select a valid video file (MP4, WebM, MOV).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMediaUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setError('Unable to read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file for your Reel thumbnail.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setThumbnailUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const addHashtag = (raw: string) => {
    const cleaned = raw.replace(/^#/, '').replace(/[^a-zA-Z0-9_-]/g, '').trim();
    if (!cleaned) return;
    if (!hashtags.some((h) => h.toLowerCase() === cleaned.toLowerCase())) {
      setHashtags((prev) => [...prev, cleaned]);
    }
    setTagInput('');
  };

  const handleAiAssist = async (action: 'polish' | 'hashtags') => {
    if (!caption.trim()) {
      setError('Write a caption or idea first to use the AI Assistant.');
      return;
    }
    setError(null);
    setAiBusyAction(action);
    try {
      const targetWorld = worlds.find((w) => w.id === worldId);
      const res = await fetch('/api/gemini/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: caption,
          action,
          worldName: targetWorld?.name,
        }),
      });
      const data = (await res.json()) as {
        polishedText?: string;
        hashtags?: string[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'AI Assistant failed.');
      }
      if (action === 'polish' && data.polishedText) {
        setCaption(data.polishedText);
        showToast('Caption polished with Gemini');
      } else if (action === 'hashtags' && Array.isArray(data.hashtags)) {
        const merged = Array.from(
          new Set([...hashtags, ...data.hashtags].map((t) => t.toLowerCase()))
        );
        setHashtags(merged);
        showToast(`Added ${data.hashtags.length} suggested hashtags`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Gemini.');
    } finally {
      setAiBusyAction(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'live') {
      if (!liveTitle.trim()) {
        setError('Give your live IR room a title before going live.');
        return;
      }
      const room = createIrRoom({
        title: liveTitle.trim(),
        category: liveCategory,
        roomType: liveRoomType,
        description:
          liveDescription.trim() ||
          `Live session hosted by ${profile.displayName}.`,
      });
      setActiveIrRoomId(room.id);
      setActiveSection('ir');
      handleClose();
      return;
    }

    if (mode === 'poll') {
      const validOptions = pollOptions.map((o) => o.trim()).filter(Boolean);
      if (!caption.trim()) {
        setError('Ask a poll question before publishing.');
        return;
      }
      if (validOptions.length < 2) {
        setError('Provide at least two poll options.');
        return;
      }
      const inlineMatches = caption.match(/#([a-zA-Z0-9_-]+)/g) ?? [];
      const inlineTags = inlineMatches.map((m) => m.slice(1));
      const mergedTags = Array.from(
        new Set([...hashtags, ...inlineTags].map((t) => t.toLowerCase()))
      );
      createPost({
        mediaType: 'text',
        mediaUrl: null,
        caption,
        hashtags: mergedTags,
        audience,
        worldId: worldId || undefined,
        pollOptions: validOptions,
      });
      handleClose();
      return;
    }

    if (mode === 'reel') {
      if (!mediaUrl) {
        setError('Upload a vertical or short video to publish a Reel.');
        return;
      }
      const inlineMatches = caption.match(/#([a-zA-Z0-9_-]+)/g) ?? [];
      const inlineTags = inlineMatches.map((m) => m.slice(1));
      const mergedTags = Array.from(
        new Set([...hashtags, ...inlineTags].map((t) => t.toLowerCase()))
      );
      createPost({
        mediaType: 'video',
        mediaUrl,
        thumbnailUrl,
        audioTrack:
          audioTrack === 'Original Audio'
            ? `Original Audio — @${profile.username}`
            : audioTrack,
        isReel: true,
        caption,
        hashtags: mergedTags,
        audience,
        worldId: worldId || undefined,
      });
      handleClose();
      return;
    }

    if (!caption.trim() && !mediaUrl) {
      setError('Add text or attach a photo/video before publishing.');
      return;
    }

    if ((mode === 'photo' || mode === 'video') && !mediaUrl) {
      setError(`Upload a ${mode} or switch to Post.`);
      return;
    }

    const inlineMatches = caption.match(/#([a-zA-Z0-9_-]+)/g) ?? [];
    const inlineTags = inlineMatches.map((m) => m.slice(1));
    const mergedTags = Array.from(
      new Set([...hashtags, ...inlineTags].map((t) => t.toLowerCase()))
    );

    createPost({
      mediaType: mode,
      mediaUrl,
      caption,
      hashtags: mergedTags,
      audience,
      worldId: worldId || undefined,
    });

    handleClose();
  };

  const modeTabs = [
    { id: 'text', label: 'Post', icon: Type },
    { id: 'photo', label: 'Photo', icon: ImageIcon },
    { id: 'video', label: 'Video', icon: Film },
    { id: 'reel', label: 'Reel', icon: Clapperboard },
    { id: 'poll', label: 'Poll', icon: BarChart3 },
    { id: 'live', label: 'Go Live', icon: Radio },
  ] as const;

  const submitLabel =
    mode === 'reel'
      ? 'Publish Reel'
      : mode === 'poll'
        ? 'Publish Poll'
        : mode === 'live'
          ? 'Go Live Now'
          : 'Publish';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onClick={handleClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0e0e16] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Create on BLIP
          </h2>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 max-h-[82vh] overflow-y-auto"
        >
          {/* Unified 6-Option Create Menu */}
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.04]">
            {modeTabs.map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleModeSwitch(tab.id)}
                  className={cn(
                    'flex items-center justify-center gap-1.5 rounded-lg py-2 px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                    active
                      ? tab.id === 'live'
                        ? 'bg-fuchsia-600 text-white shadow-sm'
                        : 'bg-white dark:bg-[#191926] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {mode === 'live' ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="blip-live-title"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Live IR Room Title
                </label>
                <input
                  id="blip-live-title"
                  type="text"
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                  placeholder="Midnight Anime Watch Party, Co-op Arena, Q&A..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="blip-live-category"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="blip-live-category"
                    value={liveCategory}
                    onChange={(e) =>
                      setLiveCategory(e.target.value as IrCategory)
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                  >
                    {LIVE_CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="blip-live-access"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Room Access
                  </label>
                  <select
                    id="blip-live-access"
                    value={liveRoomType}
                    onChange={(e) =>
                      setLiveRoomType(e.target.value as IrRoomType)
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                  >
                    <option value="public">Public Stage</option>
                    <option value="creator">Creator Broadcast</option>
                    <option value="community">Community Lounge</option>
                    <option value="private">Private Invite Only</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="blip-live-desc"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Session Description
                </label>
                <textarea
                  id="blip-live-desc"
                  rows={3}
                  value={liveDescription}
                  onChange={(e) => setLiveDescription(e.target.value)}
                  placeholder="Tell viewers what is happening in this live IR room..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Media Upload Slot (Photo, Video, Reel) */}
              {mode === 'photo' || mode === 'video' || mode === 'reel' ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/[0.02] p-4">
                  {mediaUrl ? (
                    <div className="relative rounded-xl overflow-hidden bg-black flex justify-center">
                      {mode === 'photo' ? (
                        failedPreviewSrc === mediaUrl ? (
                          <div className="flex flex-col items-center justify-center py-10 text-xs text-slate-300">
                            <ImageIcon
                              className="h-5 w-5 mb-1.5 opacity-70"
                              aria-hidden="true"
                            />
                            <span>Image preview unavailable</span>
                          </div>
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={mediaUrl}
                            alt="Post upload preview"
                            referrerPolicy="no-referrer"
                            onError={() => setFailedPreviewSrc(mediaUrl)}
                            className="w-full max-h-64 object-contain mx-auto"
                          />
                        )
                      ) : failedVideoPreviewSrc === mediaUrl ? (
                        <div className="flex flex-col items-center justify-center py-10 text-xs text-slate-300">
                          <span>Video preview unavailable</span>
                        </div>
                      ) : (
                        <video
                          src={mediaUrl}
                          poster={
                            mode === 'reel' ? (thumbnailUrl ?? undefined) : undefined
                          }
                          controls
                          onError={() => setFailedVideoPreviewSrc(mediaUrl)}
                          className={cn(
                            'mx-auto',
                            mode === 'reel'
                              ? 'aspect-[9/16] max-h-72 w-auto object-cover'
                              : 'w-full max-h-64'
                          )}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => setMediaUrl(null)}
                        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-lg bg-black/75 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-black"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center py-6 cursor-pointer text-center">
                      <Upload
                        className="h-6 w-6 text-violet-500 mb-2"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {mode === 'photo'
                          ? 'Upload a photo'
                          : mode === 'reel'
                            ? 'Upload vertical video for your Reel'
                            : 'Upload a video'}
                      </span>
                      <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {mode === 'photo'
                          ? 'PNG, JPG, WebP or GIF'
                          : 'MP4, WebM or MOV (9:16 recommended for Reels)'}
                      </span>
                      <input
                        type="file"
                        accept={mode === 'photo' ? 'image/*' : 'video/*'}
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>
              ) : null}

              {/* Reel-specific Thumbnail & Audio Controls */}
              {mode === 'reel' ? (
                <div className="space-y-3 pt-1">
                  <div>
                    <label
                      htmlFor="blip-reel-audio"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Audio Attribution
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Music2
                          className="h-3.5 w-3.5 text-fuchsia-400 absolute left-3 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <select
                          id="blip-reel-audio"
                          value={
                            REEL_AUDIO_PRESETS.some(
                              (preset) =>
                                preset === audioTrack ||
                                (preset === 'Original Audio' &&
                                  audioTrack.startsWith('Original Audio'))
                            )
                              ? audioTrack.startsWith('Original Audio')
                                ? 'Original Audio'
                                : audioTrack
                              : 'custom'
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === 'Original Audio') {
                              setAudioTrack(
                                `Original Audio — @${profile.username}`
                              );
                            } else if (val === 'custom') {
                              setAudioTrack('');
                            } else {
                              setAudioTrack(val);
                            }
                          }}
                          className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] pl-8 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                        >
                          {REEL_AUDIO_PRESETS.map((track) => (
                            <option key={track} value={track}>
                              {track}
                            </option>
                          ))}
                          <option value="custom">Custom Audio Track...</option>
                        </select>
                      </div>
                      <input
                        type="text"
                        value={audioTrack}
                        onChange={(e) => setAudioTrack(e.target.value)}
                        placeholder="Track title — Artist"
                        aria-label="Custom audio track name"
                        className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Reel Cover Thumbnail
                      </span>
                      <label className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer">
                        Upload custom cover
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleThumbnailUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {REEL_THUMBNAIL_PRESETS.map((preset) => {
                        const selected = thumbnailUrl === preset.src;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setThumbnailUrl(preset.src)}
                            className={cn(
                              'rounded-xl border p-1.5 text-center transition-all overflow-hidden',
                              selected
                                ? 'border-violet-500 bg-violet-500/12 ring-1 ring-violet-500'
                                : 'border-slate-200 dark:border-white/10 hover:border-violet-400/50'
                            )}
                          >
                            {preset.src ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={preset.src}
                                alt={preset.label}
                                referrerPolicy="no-referrer"
                                className="h-10 w-full rounded-lg object-cover mb-1"
                              />
                            ) : (
                              <div className="h-10 w-full rounded-lg bg-slate-200 dark:bg-white/[0.06] flex items-center justify-center mb-1">
                                <Film
                                  className="h-4 w-4 text-slate-500 dark:text-slate-400"
                                  aria-hidden="true"
                                />
                              </div>
                            )}
                            <span className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate">
                              {preset.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Caption / Poll Question + AI Assistant Toolbar */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                  <label
                    htmlFor="blip-post-caption"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    {mode === 'poll' ? 'Poll Question' : 'Caption'}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={aiBusyAction !== null || !caption.trim()}
                      onClick={() => void handleAiAssist('polish')}
                      className="inline-flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 disabled:opacity-45 transition-colors"
                    >
                      {aiBusyAction === 'polish' ? (
                        <Loader2
                          className="h-3 w-3 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Wand2 className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>AI Polish</span>
                    </button>
                    <button
                      type="button"
                      disabled={aiBusyAction !== null || !caption.trim()}
                      onClick={() => void handleAiAssist('hashtags')}
                      className="inline-flex items-center gap-1 rounded-lg border border-fuchsia-500/30 bg-fuchsia-500/10 px-2.5 py-1 text-[11px] font-semibold text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-500/20 disabled:opacity-45 transition-colors"
                    >
                      {aiBusyAction === 'hashtags' ? (
                        <Loader2
                          className="h-3 w-3 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>Suggest #Tags</span>
                    </button>
                  </div>
                </div>
                <textarea
                  id="blip-post-caption"
                  rows={mode === 'poll' ? 2 : 3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={
                    mode === 'poll'
                      ? 'Ask the BLIP community a question...'
                      : mode === 'reel'
                        ? 'Describe your Reel and drop #hashtags...'
                        : 'Share an update, thought, or creative drop...'
                  }
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
                />
              </div>

              {/* Poll Choices Editor */}
              {mode === 'poll' ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Poll Choices (2–4 options)
                    </span>
                    {pollOptions.length < 4 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPollOptions((prev) => [...prev, ''])
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Add Choice</span>
                      </button>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    {pollOptions.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) =>
                            setPollOptions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? e.target.value : item
                              )
                            )
                          }
                          placeholder={`Option ${idx + 1}`}
                          className="flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3.5 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
                        />
                        {pollOptions.length > 2 ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPollOptions((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                            aria-label={`Remove option ${idx + 1}`}
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Hashtags */}
              <div>
                <label
                  htmlFor="blip-post-tags"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Hashtags
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Hash className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="blip-post-tags"
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          addHashtag(tagInput);
                        }
                      }}
                      placeholder="design, cinema, spatial"
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] pl-8 pr-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-violet-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => addHashtag(tagInput)}
                    className="rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] whitespace-nowrap"
                  >
                    Add Tag
                  </button>
                </div>

                {hashtags.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {hashtags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setHashtags((prev) => prev.filter((t) => t !== tag))
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-violet-500/12 px-2.5 py-1 text-xs font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-500/20"
                      >
                        <span>#{tag}</span>
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Audience & World Target */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="blip-post-audience"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Visibility
                  </label>
                  <select
                    id="blip-post-audience"
                    value={audience}
                    onChange={(e) =>
                      setAudience(e.target.value as AudienceSetting)
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                  >
                    <option value="public">Public — Everyone on BLIP</option>
                    <option value="followers">Followers Only</option>
                    <option value="private">Private — Only Me</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="blip-post-world"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Post to a World (Optional)
                  </label>
                  <select
                    id="blip-post-world"
                    value={worldId}
                    onChange={(e) => setWorldId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#13131d] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
                  >
                    <option value="">Main Personal Feed</option>
                    {worlds.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {error ? (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-300">
              {error}
            </p>
          ) : null}

          <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-200 dark:border-white/[0.08]">
            <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {mode === 'live' ? (
                <>
                  <Radio className="h-3.5 w-3.5 text-fuchsia-400" aria-hidden="true" />
                  <span className="capitalize">{liveRoomType} IR Stage</span>
                </>
              ) : (
                <>
                  {audience === 'public' ? (
                    <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : audience === 'followers' ? (
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span className="capitalize">{audience}</span>
                </>
              )}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.06] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-violet-600 px-5 py-2 text-sm font-semibold text-white hover:bg-violet-500 transition-colors whitespace-nowrap"
              >
                {submitLabel}
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
