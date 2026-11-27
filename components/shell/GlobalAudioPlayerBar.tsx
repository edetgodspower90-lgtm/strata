'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  ExternalLink,
  Pause,
  Play,
  Radio,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useBlip } from '@/context/BlipContext';
import { cn } from '@/lib/utils';

function formatTime(sec: number): string {
  if (!sec || isNaN(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function GlobalAudioPlayerBar() {
  const {
    activeSection,
    activeTrack,
    isTrackPlaying,
    toggleTrackPlayPause,
    stopTrack,
    launchIrMediaRoom,
    showToast,
  } = useBlip();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);

  // Sync HTMLAudioElement src and play/pause state without calling setState synchronously
  useEffect(() => {
    const el = audioRef.current;
    if (!el || !activeTrack?.previewUrl) return;

    if (el.src !== activeTrack.previewUrl) {
      el.src = activeTrack.previewUrl;
      el.load();
    }

    if (isTrackPlaying) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [activeTrack?.id, activeTrack?.previewUrl, isTrackPlaying]);

  const handleOpenInIr = () => {
    if (!activeTrack) return;
    const track = activeTrack;
    stopTrack();
    launchIrMediaRoom({
      title: `Listening Room: ${track.title}`,
      category: 'music',
      description: `Live listening session for "${track.title}" by ${track.artist} (${track.genreName}).`,
      mediaUrl: track.previewUrl,
      mediaType: 'audio',
      stageLabel: `${track.title} — ${track.artist}`,
    });
  };

  return (
    <>
      {/* Hidden backing audio element */}
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          const el = audioRef.current;
          if (el) setProgress(el.currentTime);
        }}
        onLoadedMetadata={() => {
          const el = audioRef.current;
          if (el) {
            setProgress(0);
            setDuration(el.duration || 30);
          }
        }}
        onEnded={() => {
          setProgress(0);
          if (isTrackPlaying) toggleTrackPlayPause();
        }}
        onError={() => {
          setProgress(0);
          if (isTrackPlaying) toggleTrackPlayPause();
          showToast('Audio preview could not be loaded.');
        }}
        className="hidden"
      />

      <AnimatePresence>
        {activeTrack ? (
          <motion.aside
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Global music player"
            className={cn(
              'fixed bottom-[88px] left-3 right-3 lg:left-[274px] z-40 rounded-2xl border border-fuchsia-500/35 bg-white/95 dark:bg-[#100e1e]/95 backdrop-blur-xl shadow-2xl shadow-fuchsia-950/25 overflow-hidden',
              activeSection === 'ir' ? 'lg:right-5' : 'lg:right-[346px]'
            )}
          >
            {/* Top Progress Hairline */}
            <div className="h-[2px] w-full bg-slate-200 dark:bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-fuchsia-500 via-violet-500 to-cyan-400 transition-all duration-150"
                style={{
                  width: `${
                    duration > 0
                      ? Math.min(100, Math.round((progress / duration) * 100))
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              {/* Artwork & Track Info */}
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {activeTrack.coverUrl && failedCoverUrl !== activeTrack.coverUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeTrack.coverUrl}
                    alt={activeTrack.title}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedCoverUrl(activeTrack.coverUrl)}
                    className="h-10 w-10 rounded-lg object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-fuchsia-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
                    <Disc3
                      className={cn('h-5 w-5', isTrackPlaying && 'animate-spin')}
                      aria-hidden="true"
                    />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <Volume2
                      className="h-3 w-3 text-fuchsia-500 shrink-0"
                      aria-hidden="true"
                    />
                    <p className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {activeTrack.title}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {activeTrack.artist} · {activeTrack.genreName} ·{' '}
                    <span className="font-mono-tabular">
                      {formatTime(progress)} / {formatTime(duration || 30)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Playback & IR Controls */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleTrackPlayPause}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-xl bg-gradient-to-r from-fuchsia-600 to-violet-600 text-white hover:brightness-110 transition-all shadow-md"
                  aria-label={isTrackPlaying ? 'Pause track' : 'Play track'}
                >
                  {isTrackPlaying ? (
                    <Pause className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleOpenInIr}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-fuchsia-500/35 bg-fuchsia-500/10 px-3 py-2 text-xs font-semibold text-fuchsia-700 dark:text-fuchsia-300 hover:bg-fuchsia-500/20 transition-colors whitespace-nowrap"
                  title="Move this track into a live IR Listening Room"
                >
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Listen in IR</span>
                </button>

                {activeTrack.externalUrl ? (
                  <a
                    href={activeTrack.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-fuchsia-500 hover:bg-fuchsia-500/10 transition-colors"
                    aria-label="Open full track"
                    title="Open full track"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : null}

                <button
                  type="button"
                  onClick={stopTrack}
                  className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                  aria-label="Stop and close audio player"
                  title="Stop & close"
                >
                  <Square className="h-3.5 w-3.5 sm:hidden" aria-hidden="true" />
                  <X className="h-4 w-4 hidden sm:block" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
