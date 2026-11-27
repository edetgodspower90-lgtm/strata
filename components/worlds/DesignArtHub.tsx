'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Frame,
  ImageOff,
  Layers,
  Lock,
  Maximize2,
  Palette,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  ThumbsUp,
  Trophy,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { ResilientImage } from '@/components/ui/ResilientImage';
import { PLATFORM_ASSETS } from '@/lib/platform-assets';
import type {
  DesignArtworkItem,
  DesignChallengeBrief,
  DesignDiscipline,
} from '@/app/api/worlds/design/route';
import { cn } from '@/lib/utils';

type HubMode = 'gallery' | 'palette' | 'challenge';

const DISCIPLINE_TABS: Array<'All' | DesignDiscipline> = [
  'All',
  'Museum Art',
  'Spatial & UI',
  'Illustration',
  'Typography',
  'Sculpture & 3D',
];

interface PalettePreset {
  name: string;
  colors: string[];
}

const PALETTE_PRESETS: PalettePreset[] = [
  {
    name: 'Obsidian Studio',
    colors: ['#0E1117', '#1E293B', '#E59D5C', '#4F7CAC', '#F1F5F9'],
  },
  {
    name: 'Swiss Archival',
    colors: ['#1D1E1C', '#6E6960', '#B83324', '#D8CFC0', '#F4EFE6'],
  },
  {
    name: 'Botanical Dusk',
    colors: ['#182126', '#46545C', '#9E7963', '#D9A78B', '#F4EFE6'],
  },
  {
    name: 'Bauhaus Primary',
    colors: ['#18181B', '#2D5A88', '#D97706', '#B93829', '#FAF8F5'],
  },
  {
    name: 'Travertine Gallery',
    colors: ['#2B2D30', '#6C737A', '#99B2B7', '#C9C4BA', '#F7F5F0'],
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [15, 23, 42];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function computeContrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

function generateHarmoniousPalette(
  current: string[],
  locked: boolean[]
): string[] {
  const baseHue = Math.floor(Math.random() * 360);
  const accentHue = (baseHue + 32 + Math.floor(Math.random() * 140)) % 360;
  const generated = [
    hslToHex(baseHue, 18, 9),
    hslToHex(baseHue, 16, 22),
    hslToHex(accentHue, 68, 54),
    hslToHex((accentHue + 28) % 360, 42, 66),
    hslToHex(baseHue, 14, 95),
  ];
  return generated.map((hex, idx) => (locked[idx] ? current[idx] : hex));
}

export function DesignArtHub({
  compact = false,
  worldId,
}: {
  compact?: boolean;
  worldId?: string;
}) {
  const {
    worlds,
    profile,
    launchIrMediaRoom,
    createPost,
    setActiveSection,
    showToast,
  } = useBlip();

  const resolvedWorldId = useMemo(() => {
    if (worldId) return worldId;
    return worlds.find((w) => w.category === 'Design & Art')?.id;
  }, [worldId, worlds]);

  const [mode, setMode] = useState<HubMode>('gallery');
  const [discipline, setDiscipline] = useState<'All' | DesignDiscipline>('All');
  const [search, setSearch] = useState('');

  const [artworks, setArtworks] = useState<DesignArtworkItem[]>([]);
  const [challenge, setChallenge] = useState<DesignChallengeBrief | null>(null);
  const [deadlineLabel, setDeadlineLabel] = useState('5 days left');
  const [provider, setProvider] = useState(
    'BLIP Studio & Museum Open Collection'
  );
  const [loading, setLoading] = useState(true);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [savedArtworkIds, setSavedArtworkIds] = useState<
    Record<string, boolean>
  >({});
  const [inspectedArtwork, setInspectedArtwork] =
    useState<DesignArtworkItem | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  // Color & Contrast Studio state
  const [swatches, setSwatches] = useState<string[]>(
    PALETTE_PRESETS[0].colors
  );
  const [lockedSwatches, setLockedSwatches] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);

  // Weekly Challenge state
  const [entries, setEntries] = useState<
    DesignChallengeBrief['initialEntries']
  >([]);
  const [votedEntries, setVotedEntries] = useState<Record<string, boolean>>({});
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryDiscipline, setEntryDiscipline] = useState('Spatial & UI');
  const [entryNotes, setEntryNotes] = useState('');
  const [entryImageDataUrl, setEntryImageDataUrl] = useState<string | null>(
    null
  );

  const loadDesignHub = useCallback(async (refresh = false) => {
    try {
      const res = await fetch(
        `/api/worlds/design${refresh ? '?refresh=1' : ''}`,
        { cache: 'no-store' }
      );
      const data = (await res.json()) as {
        artworks?: DesignArtworkItem[];
        challenge?: DesignChallengeBrief;
        provider?: string;
      };
      if (Array.isArray(data.artworks)) {
        setArtworks(data.artworks);
      }
      if (data.challenge) {
        setChallenge(data.challenge);
        const diffHours = Math.max(
          1,
          Math.round(
            (new Date(data.challenge.deadlineIso).getTime() - Date.now()) /
              (1000 * 3600)
          )
        );
        const days = Math.floor(diffHours / 24);
        const hours = diffHours % 24;
        setDeadlineLabel(days > 0 ? `${days}d ${hours}h left` : `${hours}h left`);
        setEntries((prev) =>
          prev.length > 0 ? prev : data.challenge!.initialEntries
        );
      }
      if (data.provider) {
        setProvider(data.provider);
      }
    } catch {
      // fallback handled by API
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadDesignHub(false);
    }, 0);
    return () => clearTimeout(t);
  }, [loadDesignHub]);

  useEffect(() => {
    if (!inspectedArtwork) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectedArtwork(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedArtwork]);

  const filteredArtworks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return artworks.filter((item) => {
      if (discipline !== 'All' && item.discipline !== discipline) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.artist.toLowerCase().includes(q) ||
        item.discipline.toLowerCase().includes(q) ||
        item.medium.toLowerCase().includes(q) ||
        Boolean(item.valuation?.toLowerCase().includes(q)) ||
        Boolean(item.museum?.toLowerCase().includes(q))
      );
    });
  }, [artworks, discipline, search]);

  const previewIndex = useMemo(() => {
    if (filteredArtworks.length === 0) return -1;
    if (!previewId) return 0;
    const idx = filteredArtworks.findIndex((item) => item.id === previewId);
    return idx >= 0 ? idx : 0;
  }, [filteredArtworks, previewId]);

  const previewArtwork =
    previewIndex >= 0 ? filteredArtworks[previewIndex] : null;

  const contrastRatio = useMemo(
    () => computeContrastRatio(swatches[0], swatches[4]),
    [swatches]
  );

  const contrastGrade = useMemo(() => {
    if (contrastRatio >= 7) return 'AAA · High Contrast';
    if (contrastRatio >= 4.5) return 'AA · Readable';
    if (contrastRatio >= 3) return 'AA Large Only';
    return 'Low Contrast · Adjust';
  }, [contrastRatio]);

  const getArtworkMediaSrc = (item: DesignArtworkItem): string | null => {
    if (item.assetKey) {
      return PLATFORM_ASSETS[item.assetKey].src;
    }
    return item.imageUrl ?? null;
  };

  const handleShareArtwork = (item: DesignArtworkItem) => {
    const mediaSrc = getArtworkMediaSrc(item);
    createPost({
      mediaType: mediaSrc ? 'photo' : 'text',
      mediaUrl: mediaSrc,
      caption: `${item.title} — ${item.artist} (${item.medium})${
        item.valuation ? ` · Worth: ${item.valuation}` : ''
      }${item.museum ? ` · ${item.museum}` : ''}. Exploring ${item.discipline} inside BLIP Worlds.`,
      hashtags: [
        'DesignAndArt',
        item.discipline.replace(/[^a-zA-Z0-9]/g, ''),
        'VisualCraft',
      ],
      audience: 'public',
      worldId: resolvedWorldId,
    });
    showToast(`Shared "${item.title}" to feed`);
  };

  const handleToggleBookmark = (item: DesignArtworkItem) => {
    setSavedArtworkIds((prev) => {
      const next = !prev[item.id];
      showToast(
        next
          ? `Saved "${item.title}" to studio moodboard`
          : `Removed "${item.title}" from moodboard`
      );
      return { ...prev, [item.id]: next };
    });
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      // clipboard blocked fallback
    }
    setCopiedHex(hex);
    showToast(`Copied ${hex}`);
    setTimeout(() => {
      setCopiedHex((prev) => (prev === hex ? null : prev));
    }, 1400);
  };

  const handleCopyCssTokens = async () => {
    const css = `:root {\n  --surface-canvas: ${swatches[0]};\n  --surface-elevated: ${swatches[1]};\n  --accent-primary: ${swatches[2]};\n  --accent-secondary: ${swatches[3]};\n  --ink-primary: ${swatches[4]};\n}`;
    try {
      await navigator.clipboard.writeText(css);
    } catch {
      // ignore if clipboard unavailable
    }
    showToast('Copied CSS palette tokens');
  };

  const handlePublishPalette = () => {
    createPost({
      mediaType: 'text',
      mediaUrl: null,
      caption: `Studio Palette Study · Contrast ${contrastRatio.toFixed(1)}:1 (${contrastGrade})\n${swatches.join('  ·  ')}\nBuilt in Design & Art Color Studio.`,
      hashtags: ['DesignAndArt', 'ColorPalette', 'VisualSystems'],
      audience: 'public',
      worldId: resolvedWorldId,
    });
    showToast('Published palette study to Design & Art feed');
  };

  const handleEntryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEntryImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmitChallengeEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryTitle.trim()) {
      showToast('Add a title for your challenge entry');
      return;
    }
    const newEntry = {
      id: `entry-${Date.now()}`,
      title: entryTitle.trim(),
      authorName: profile.displayName,
      authorUsername: profile.username,
      discipline: entryDiscipline,
      notes:
        entryNotes.trim() ||
        'Submitted to the Weekly 3-Hue Spatial Brief inside Design & Art.',
      votes: 1,
      palette: swatches.slice(0, 3),
      imageUrl: entryImageDataUrl,
    };
    setEntries((prev) => [newEntry, ...prev]);
    setVotedEntries((prev) => ({ ...prev, [newEntry.id]: true }));
    createPost({
      mediaType: entryImageDataUrl ? 'photo' : 'text',
      mediaUrl: entryImageDataUrl,
      caption: `Weekly Brief Entry: "${newEntry.title}" (${newEntry.discipline}) — ${newEntry.notes}`,
      hashtags: ['DesignAndArt', 'WeeklyBrief', 'CreativeChallenge'],
      audience: 'public',
      worldId: resolvedWorldId,
    });
    setEntryTitle('');
    setEntryNotes('');
    setEntryImageDataUrl(null);
    setShowSubmitForm(false);
    showToast('Submitted entry to Weekly Brief & Design feed');
  };

  const handleToggleEntryVote = (entryId: string) => {
    const alreadyVoted = Boolean(votedEntries[entryId]);
    setVotedEntries((prev) => ({ ...prev, [entryId]: !alreadyVoted }));
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? { ...item, votes: Math.max(0, item.votes + (alreadyVoted ? -1 : 1)) }
          : item
      )
    );
  };

  const renderArtworkVisual = (
    item: DesignArtworkItem,
    heightClass = 'h-48',
    fit: 'cover' | 'contain' = 'cover'
  ) => {
    const isContain = fit === 'contain';
    if (item.assetKey) {
      return (
        <div
          className={cn(
            'relative w-full overflow-hidden',
            isContain ? 'bg-slate-950' : 'bg-slate-900',
            heightClass
          )}
        >
          <ResilientImage
            src={PLATFORM_ASSETS[item.assetKey]}
            alt={item.title}
            fill
            className={cn(
              'h-full w-full transition-transform duration-300',
              isContain ? 'object-contain' : 'object-cover group-hover:scale-[1.03]'
            )}
          />
          {!isContain ? (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
          ) : null}
        </div>
      );
    }

    if (item.imageUrl && !failedUrls[item.imageUrl]) {
      return (
        <div
          className={cn(
            'relative w-full overflow-hidden',
            isContain ? 'bg-slate-950' : 'bg-slate-900',
            heightClass
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.imageUrl}
            alt={item.title}
            referrerPolicy="no-referrer"
            onError={() =>
              setFailedUrls((prev) =>
                prev[item.imageUrl!] ? prev : { ...prev, [item.imageUrl!]: true }
              )
            }
            className={cn(
              'h-full w-full transition-transform duration-300',
              isContain ? 'object-contain' : 'object-cover group-hover:scale-[1.03]'
            )}
          />
          {!isContain ? (
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
          ) : null}
        </div>
      );
    }

    return (
      <div
        className={cn(
          'relative w-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-rose-950/70 text-slate-300 px-4 text-center',
          heightClass
        )}
      >
        <ImageOff className="h-6 w-6 text-rose-300/80 mb-2" aria-hidden="true" />
        <span className="text-xs font-medium line-clamp-1">{item.title}</span>
      </div>
    );
  };

  return (
    <section
      aria-label="Design and Art Studio Hub"
      className={cn(
        'rounded-2xl border border-slate-200/90 dark:border-white/[0.09] bg-white dark:bg-[#0c0c16] overflow-hidden shadow-lg shadow-slate-950/5 dark:shadow-black/30',
        compact ? 'p-4' : 'p-5 sm:p-6'
      )}
    >
      {/* Top Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-10 w-10 rounded-xl bg-gradient-to-br from-rose-600 via-fuchsia-600 to-violet-700 text-white flex items-center justify-center shrink-0">
            <Palette className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
              Design &amp; Art · Visual Craft Studio
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {provider}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Sub-mode Segmented Switch */}
          <div
            role="tablist"
            aria-label="Design studio tools"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#141422] p-1 border border-slate-200/70 dark:border-white/[0.07]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'gallery'}
              onClick={() => setMode('gallery')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                mode === 'gallery'
                  ? 'bg-white dark:bg-[#1f1f32] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gallery</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'palette'}
              onClick={() => setMode('palette')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                mode === 'palette'
                  ? 'bg-white dark:bg-[#1f1f32] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Color Studio</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mode === 'challenge'}
              onClick={() => setMode('challenge')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                mode === 'challenge'
                  ? 'bg-white dark:bg-[#1f1f32] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              )}
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Weekly Brief</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              launchIrMediaRoom({
                title: 'Design & Art Critique Stage',
                category: 'discuss',
                description:
                  'Live portfolio reviews, spatial UI teardowns, and collaborative visual critique session.',
                stageLabel: 'Design & Art · Live Critique Room',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Critique in IR</span>
          </button>
        </div>
      </div>

      {/* MODE 1: GALLERY SHOWCASE */}
      {mode === 'gallery' ? (
        <div className="pt-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Discipline Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {DISCIPLINE_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDiscipline(tab)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                    discipline === tab
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-300'
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="relative flex-1 sm:w-52">
                <Search
                  className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter works or artists..."
                  aria-label="Filter design artworks"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141422] pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setActiveSection('museum')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 transition-colors whitespace-nowrap shrink-0"
              >
                <Frame className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Museum Gallery</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  void loadDesignHub(true);
                }}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-rose-500/40 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={cn(
                    'h-3.5 w-3.5 text-rose-500',
                    loading && 'animate-spin'
                  )}
                  aria-hidden="true"
                />
                <span>Refresh</span>
              </button>
            </div>
          </div>

          {loading && artworks.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-72 rounded-2xl bg-slate-100 dark:bg-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : filteredArtworks.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#11111f] px-6 py-10 text-center space-y-2">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                No artworks match that filter
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try switching back to All disciplines or clearing your search query.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Inline Studio & Museum Artwork Preview Section */}
              {previewArtwork ? (
                <div
                  aria-label="Artwork preview stage"
                  className="rounded-2xl border border-slate-200/90 dark:border-white/[0.09] bg-slate-50/80 dark:bg-[#10101c] overflow-hidden"
                >
                  <div className="px-4 py-2.5 border-b border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <Eye className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Live Preview
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                        {previewIndex + 1} / {filteredArtworks.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={filteredArtworks.length <= 1}
                        onClick={() => {
                          const prevIdx =
                            (previewIndex - 1 + filteredArtworks.length) %
                            filteredArtworks.length;
                          setPreviewId(filteredArtworks[prevIdx].id);
                        }}
                        aria-label="Previous preview item"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Prev</span>
                      </button>
                      <button
                        type="button"
                        disabled={filteredArtworks.length <= 1}
                        onClick={() => {
                          const nextIdx =
                            (previewIndex + 1) % filteredArtworks.length;
                          setPreviewId(filteredArtworks[nextIdx].id);
                        }}
                        aria-label="Next preview item"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] items-stretch">
                    <div className="relative bg-slate-950">
                      {renderArtworkVisual(previewArtwork, 'h-64 sm:h-72', 'contain')}
                    </div>

                    <div className="p-4 sm:p-5 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <span className="text-rose-600 dark:text-rose-400">
                            {previewArtwork.discipline}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-mono-tabular">
                            {previewArtwork.year}
                          </span>
                          {previewArtwork.museum ? (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span>{previewArtwork.museum}</span>
                            </>
                          ) : null}
                        </p>
                        <h4 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                          {previewArtwork.title}
                        </h4>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                          {previewArtwork.artist} · {previewArtwork.medium}
                        </p>
                        {previewArtwork.valuation ? (
                          <p className="font-mono-tabular text-xs font-semibold text-amber-700 dark:text-amber-300">
                            Estimated Worth: {previewArtwork.valuation}
                          </p>
                        ) : null}
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                          {previewArtwork.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-white/[0.07]">
                        <button
                          type="button"
                          onClick={() => setInspectedArtwork(previewArtwork)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-3.5 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity"
                        >
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Full Inspection</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareArtwork(previewArtwork)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-rose-500/40 transition-colors"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredArtworks.map((item) => {
                const isSaved = Boolean(savedArtworkIds[item.id]);
                const isPreviewActive = previewArtwork?.id === item.id;
                return (
                  <article
                    key={item.id}
                    className="group rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#11111f] overflow-hidden flex flex-col justify-between hover:border-rose-500/40 transition-colors"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setInspectedArtwork(item)}
                        className="relative block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                        aria-label={`Inspect ${item.title}`}
                      >
                        {renderArtworkVisual(item, 'h-48')}
                        <span className="absolute top-3 right-3 h-8 w-8 rounded-lg bg-black/55 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>

                      <div className="p-4 space-y-2">
                        {/* Zero-pill clean typographic metadata */}
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                          <span className="text-rose-600 dark:text-rose-400">
                            {item.discipline}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{item.year}</span>
                        </div>

                        <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                          <button
                            type="button"
                            onClick={() => setInspectedArtwork(item)}
                            className="text-left hover:text-rose-600 dark:hover:text-rose-400 transition-colors focus-visible:outline-none focus-visible:underline"
                          >
                            {item.title}
                          </button>
                        </h4>

                        <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                          {item.artist}
                          {item.museum ? ` · ${item.museum}` : ''}
                        </p>

                        {item.valuation ? (
                          <p className="font-mono-tabular text-xs font-semibold text-amber-700 dark:text-amber-300 truncate">
                            Worth: {item.valuation}
                          </p>
                        ) : null}

                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-slate-200/60 dark:border-white/[0.06]">
                      {/* Mini Palette Swatches */}
                      <button
                        type="button"
                        onClick={() => {
                          setSwatches(
                            item.palette.length >= 5
                              ? item.palette.slice(0, 5)
                              : [...item.palette, '#0E1117', '#F1F5F9'].slice(0, 5)
                          );
                          setMode('palette');
                          showToast(`Loaded "${item.title}" palette in Color Studio`);
                        }}
                        className="inline-flex items-center gap-1 py-1 px-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-white/[0.06] transition-colors"
                        title="Open palette in Color Studio"
                        aria-label={`Open palette from ${item.title} in Color Studio`}
                      >
                        {item.palette.slice(0, 4).map((hex) => (
                          <span
                            key={hex}
                            className="h-3.5 w-3.5 rounded-sm border border-black/15 dark:border-white/20"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewId(item.id)}
                          className={cn(
                            'px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors',
                            isPreviewActive
                              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/[0.06]'
                          )}
                          title="Show in live preview above"
                        >
                          Preview
                        </button>

                        <button
                          type="button"
                          onClick={() => setInspectedArtwork(item)}
                          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          aria-label={`Open ${item.title} preview`}
                          title="Inspect Artwork"
                        >
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleBookmark(item)}
                          className={cn(
                            'p-2 rounded-lg transition-colors',
                            isSaved
                              ? 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
                              : 'text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-rose-500/10'
                          )}
                          aria-label={`Save ${item.title} to moodboard`}
                          title="Save to Moodboard"
                        >
                          <Bookmark
                            className="h-3.5 w-3.5"
                            fill={isSaved ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareArtwork(item)}
                          className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          aria-label={`Share ${item.title} to feed`}
                          title="Share to Feed"
                        >
                          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>

                        {item.sourceUrl ? (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                            aria-label={`View ${item.title} archive record`}
                            title="View Archive Record"
                          >
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </article>
                );
              })}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* MODE 2: INTERACTIVE COLOR & CONTRAST STUDIO */}
      {mode === 'palette' ? (
        <div className="pt-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                Palette &amp; Contrast Studio
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Lock anchor hues, generate harmonies, verify WCAG contrast, and publish palettes straight to the feed.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setSwatches((prev) =>
                    generateHarmoniousPalette(prev, lockedSwatches)
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-3.5 py-2 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generate Harmony</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyCssTokens()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500/40 transition-colors whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy CSS</span>
              </button>

              <button
                type="button"
                onClick={handlePublishPalette}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Post Palette</span>
              </button>
            </div>
          </div>

          {/* Preset Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {PALETTE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setSwatches(preset.colors);
                  setLockedSwatches([false, false, false, false, false]);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 dark:border-white/[0.08] bg-slate-50 dark:bg-[#141422] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-rose-500/40 transition-colors whitespace-nowrap shrink-0"
              >
                <span className="flex items-center gap-0.5">
                  {preset.colors.slice(0, 3).map((c) => (
                    <span
                      key={c}
                      className="h-2.5 w-2.5 rounded-xs"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </span>
                <span>{preset.name}</span>
              </button>
            ))}
          </div>

          {/* 5 Interactive Swatch Columns */}
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {swatches.map((hex, idx) => {
              const roles = ['Canvas', 'Surface', 'Accent', 'Muted', 'Ink'];
              const isLight = relativeLuminance(hex) > 0.45;
              const isLocked = lockedSwatches[idx];
              return (
                <div
                  key={`${roles[idx]}-${idx}`}
                  className="rounded-xl border border-slate-200/80 dark:border-white/10 overflow-hidden bg-slate-50 dark:bg-[#11111f]"
                >
                  <div
                    className="h-28 p-3 flex flex-col justify-between transition-colors"
                    style={{ backgroundColor: hex }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          'text-[11px] font-semibold',
                          isLight ? 'text-slate-900' : 'text-white'
                        )}
                      >
                        {roles[idx]}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setLockedSwatches((prev) =>
                            prev.map((v, i) => (i === idx ? !v : v))
                          )
                        }
                        className={cn(
                          'p-1.5 rounded-lg transition-colors',
                          isLight
                            ? 'bg-black/10 text-slate-900 hover:bg-black/20'
                            : 'bg-white/15 text-white hover:bg-white/25'
                        )}
                        aria-label={isLocked ? `Unlock ${roles[idx]}` : `Lock ${roles[idx]}`}
                        title={isLocked ? 'Unlock swatch' : 'Lock swatch'}
                      >
                        {isLocked ? (
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyHex(hex)}
                      className={cn(
                        'inline-flex items-center gap-1 self-start rounded-md px-2 py-1 font-mono-tabular text-xs font-bold transition-colors',
                        isLight
                          ? 'bg-black/10 text-slate-900 hover:bg-black/20'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      )}
                    >
                      {copiedHex === hex ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{hex}</span>
                    </button>
                  </div>

                  <div className="p-2.5 flex items-center justify-between gap-2">
                    <label className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Adjust
                    </label>
                    <input
                      type="color"
                      value={hex}
                      aria-label={`Pick color for ${roles[idx]}`}
                      onChange={(e) => {
                        const nextHex = e.target.value.toUpperCase();
                        setSwatches((prev) =>
                          prev.map((c, i) => (i === idx ? nextHex : c))
                        );
                      }}
                      className="h-7 w-12 cursor-pointer rounded border border-slate-200 dark:border-white/15 bg-transparent"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Contrast Preview Card */}
          <div
            className="rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            style={{ backgroundColor: swatches[0], color: swatches[4] }}
          >
            <div className="space-y-1 max-w-xl">
              <p className="text-xs font-medium opacity-75">
                Live Typographic Contrast Specimen · Canvas to Ink
              </p>
              <h5 className="font-display text-lg font-bold">
                Form follows clarity when surface luminance and ink stay balanced.
              </h5>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div
                className="rounded-xl px-4 py-2.5 text-right"
                style={{ backgroundColor: swatches[1], color: swatches[4] }}
              >
                <p className="font-mono-tabular text-base font-bold">
                  {contrastRatio.toFixed(2)}:1
                </p>
                <p className="text-[11px] opacity-85">{contrastGrade}</p>
              </div>
              <button
                type="button"
                onClick={handlePublishPalette}
                className="rounded-xl px-4 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                style={{ backgroundColor: swatches[2], color: swatches[4] }}
              >
                Sample CTA
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* MODE 3: WEEKLY CREATIVE BRIEF & CHALLENGE */}
      {mode === 'challenge' ? (
        <div className="pt-5 space-y-5">
          {challenge ? (
            <div className="rounded-2xl border border-rose-500/25 bg-slate-50/80 dark:bg-[#131322] p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                    <span>Weekly Creative Brief</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{deadlineLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                  <h4 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {challenge.title}
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {challenge.prompt}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowSubmitForm((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{showSubmitForm ? 'Close Form' : 'Submit Entry'}</span>
                </button>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/70 dark:border-white/[0.08]">
                {challenge.constraints.map((rule, idx) => (
                  <li
                    key={rule}
                    className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed"
                  >
                    <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white mr-1.5">
                      0{idx + 1}.
                    </span>
                    {rule}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Inline Submission Form */}
          {showSubmitForm ? (
            <form
              onSubmit={handleSubmitChallengeEntry}
              className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#11111f] p-4 sm:p-5 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Work Title
                  </label>
                  <input
                    type="text"
                    value={entryTitle}
                    onChange={(e) => setEntryTitle(e.target.value)}
                    placeholder="e.g. Translucent Viewport Card"
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0c16] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                    Discipline
                  </label>
                  <select
                    value={entryDiscipline}
                    onChange={(e) => setEntryDiscipline(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0c16] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
                  >
                    <option value="Spatial & UI">Spatial &amp; UI</option>
                    <option value="Illustration">Illustration</option>
                    <option value="Typography">Typography</option>
                    <option value="Sculpture & 3D">Sculpture &amp; 3D</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">
                  Grid / Hue Rationale
                </label>
                <textarea
                  rows={2}
                  value={entryNotes}
                  onChange={(e) => setEntryNotes(e.target.value)}
                  placeholder="Briefly describe your color restraint and layout structure..."
                  className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0c16] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-rose-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0c16] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:border-rose-500/40">
                  <Upload className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                  <span>
                    {entryImageDataUrl ? 'Artwork Attached' : 'Attach Concept Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEntryUpload}
                    className="hidden"
                  />
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSubmitForm(false)}
                    className="rounded-xl border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 text-xs font-semibold"
                  >
                    Publish Entry
                  </button>
                </div>
              </div>
            </form>
          ) : null}

          {/* Challenge Entries Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {entries.map((entry) => {
              const voted = Boolean(votedEntries[entry.id]);
              return (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#11111f] overflow-hidden flex flex-col justify-between"
                >
                  {entry.assetKey || entry.imageUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        setInspectedArtwork({
                          id: entry.id,
                          title: entry.title,
                          artist: `${entry.authorName} (@${entry.authorUsername})`,
                          discipline: 'Spatial & UI',
                          year: 'Weekly Brief',
                          medium: entry.discipline,
                          description: entry.notes,
                          palette:
                            entry.palette.length >= 5
                              ? entry.palette
                              : [...entry.palette, '#1E293B', '#F8FAFC'].slice(0, 5),
                          assetKey: entry.assetKey,
                          imageUrl: entry.imageUrl,
                        })
                      }
                      className="group relative block h-44 w-full bg-slate-900 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                      aria-label={`Inspect ${entry.title}`}
                    >
                      {entry.assetKey ? (
                        <ResilientImage
                          src={PLATFORM_ASSETS[entry.assetKey]}
                          alt={entry.title}
                          fill
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <ResilientImage
                          src={entry.imageUrl}
                          alt={entry.title}
                          fill
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                      <span className="absolute top-3 right-3 h-8 w-8 rounded-lg bg-black/55 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  ) : null}

                  <div className="p-4 space-y-2 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <span className="text-rose-600 dark:text-rose-400">
                        {entry.discipline}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.authorName}</span>
                      <span aria-hidden="true">·</span>
                      <span>@{entry.authorUsername}</span>
                    </div>

                    <h5 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {entry.title}
                    </h5>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {entry.notes}
                    </p>
                  </div>

                  <div className="px-4 py-3 border-t border-slate-200/60 dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {entry.palette.map((c) => (
                        <span
                          key={c}
                          className="h-4 w-4 rounded-sm border border-black/15 dark:border-white/20"
                          style={{ backgroundColor: c }}
                          title={c}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleEntryVote(entry.id)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors font-mono-tabular',
                        voted
                          ? 'bg-rose-600 text-white'
                          : 'border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-rose-500/40'
                      )}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{entry.votes}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* LIGHTBOX INSPECTION MODAL */}
      {inspectedArtwork && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={inspectedArtwork.title}
              className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 overflow-y-auto"
              onClick={() => setInspectedArtwork(null)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 bg-white dark:bg-[#0d0d18] shadow-2xl"
              >
                <div className="relative bg-slate-950">
                  {renderArtworkVisual(
                    inspectedArtwork,
                    'h-64 sm:h-96',
                    'contain'
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectedArtwork(null)}
                    aria-label="Close artwork preview"
                    className="absolute top-3 right-3 h-9 w-9 rounded-xl bg-black/70 text-white hover:bg-black/90 flex items-center justify-center transition-colors"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-rose-600 dark:text-rose-400">
                          {inspectedArtwork.discipline}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{inspectedArtwork.artist}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {inspectedArtwork.year}
                        </span>
                      </div>
                      <h4 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                        {inspectedArtwork.title}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Medium: {inspectedArtwork.medium}
                        {inspectedArtwork.museum
                          ? ` · ${inspectedArtwork.museum}`
                          : ''}
                      </p>
                      {inspectedArtwork.valuation ? (
                        <p className="font-mono-tabular text-xs font-semibold text-amber-700 dark:text-amber-300">
                          Estimated Worth / Sale Record: {inspectedArtwork.valuation}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {inspectedArtwork.palette.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => void handleCopyHex(hex)}
                          title={`Copy ${hex}`}
                          className="h-7 w-7 rounded-lg border border-black/15 dark:border-white/20 transition-transform hover:scale-105"
                          style={{ backgroundColor: hex }}
                          aria-label={`Copy swatch ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {inspectedArtwork.description}
                  </p>

                  <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleShareArtwork(inspectedArtwork)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 text-xs font-semibold transition-colors"
                      >
                        <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Share to Feed</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          launchIrMediaRoom({
                            title: `Critique: ${inspectedArtwork.title}`,
                            category: 'discuss',
                            description: `Visual study & critique of "${inspectedArtwork.title}" by ${inspectedArtwork.artist}.`,
                            stageLabel: inspectedArtwork.title,
                          });
                          setInspectedArtwork(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/15 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-rose-500/40 transition-colors"
                      >
                        <Radio
                          className="h-3.5 w-3.5 text-rose-500"
                          aria-hidden="true"
                        />
                        <span>Discuss in IR</span>
                      </button>
                    </div>

                    {inspectedArtwork.sourceUrl ? (
                      <a
                        href={inspectedArtwork.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
                      >
                        <span>Museum Record</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
