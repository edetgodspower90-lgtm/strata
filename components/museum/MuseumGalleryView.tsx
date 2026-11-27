'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Frame,
  ImageOff,
  Maximize2,
  Pause,
  Play,
  Presentation,
  RefreshCw,
  Search,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import type {
  MuseumCollectionFilter,
  MuseumPainting,
} from '@/app/api/museum/paintings/route';
import { cn } from '@/lib/utils';

type ValuationSort = 'curated' | 'valuation_desc' | 'valuation_asc';

const COLLECTION_TABS: Array<{
  id: MuseumCollectionFilter;
  label: string;
}> = [
  { id: 'all', label: 'All Works' },
  { id: 'sculptures', label: 'National Sculptures' },
  { id: 'paintings', label: 'Paintings' },
  { id: 'european', label: 'European' },
  { id: 'american', label: 'American' },
  { id: 'modern', label: 'Modern' },
  { id: 'asian', label: 'Asian Art' },
  { id: 'canon', label: 'World Canon' },
];

const MASONRY_SKELETON_ASPECTS = [
  'aspect-[3/4]',
  'aspect-[4/3]',
  'aspect-[4/5]',
  'aspect-[1/1]',
  'aspect-[5/4]',
  'aspect-[2/3]',
];

export function MuseumGalleryView() {
  const { worlds, createPost, showToast } = useBlip();

  const designWorldId = useMemo(
    () => worlds.find((w) => w.category === 'Design & Art')?.id,
    [worlds]
  );

  const [collection, setCollection] = useState<MuseumCollectionFilter>('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [sortBy, setSortBy] = useState<ValuationSort>('curated');

  const [paintings, setPaintings] = useState<MuseumPainting[]>([]);
  const [totalAvailable, setTotalAvailable] = useState<number>(0);
  const [hasMore, setHasMore] = useState(false);
  const [provider, setProvider] = useState(
    'Cleveland Museum of Art Open Access API (CC0)'
  );
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [expandedOriginIds, setExpandedOriginIds] = useState<
    Record<string, boolean>
  >({});
  const [selectedPainting, setSelectedPainting] =
    useState<MuseumPainting | null>(null);
  const [previewedId, setPreviewedId] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);
  const previewSectionRef = useRef<HTMLElement | null>(null);

  const [slideshowOpen, setSlideshowOpen] = useState(false);
  const [slideshowPlaying, setSlideshowPlaying] = useState(true);
  const [slideshowIndex, setSlideshowIndex] = useState(0);



  const fetchPaintings = useCallback(
    async (opts: {
      targetCollection: MuseumCollectionFilter;
      query: string;
      skip: number;
      append: boolean;
      refresh?: boolean;
    }) => {
      if (opts.append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setErrorMsg(null);

      try {
        const params = new URLSearchParams({
          collection: opts.targetCollection,
          limit: '24',
          skip: String(opts.skip),
        });
        if (opts.query.trim()) {
          params.set('q', opts.query.trim());
        }
        if (opts.refresh) {
          params.set('refresh', '1');
        }

        const res = await fetch(`/api/museum/paintings?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error(`Archive request failed (${res.status})`);
        }

        const data = (await res.json()) as {
          paintings?: MuseumPainting[];
          total?: number;
          provider?: string;
          hasMore?: boolean;
        };

        const incoming = Array.isArray(data.paintings) ? data.paintings : [];
        setPaintings((prev) => {
          if (!opts.append) return incoming;
          const seen = new Set(prev.map((item) => item.id));
          return [...prev, ...incoming.filter((item) => !seen.has(item.id))];
        });
        setTotalAvailable(data.total ?? incoming.length);
        setHasMore(Boolean(data.hasMore));
        if (data.provider) {
          setProvider(data.provider);
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Unable to reach museum catalog right now.'
        );
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setActiveQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchPaintings({
        targetCollection: collection,
        query: activeQuery,
        skip: 0,
        append: false,
      });
    }, 0);
    return () => clearTimeout(timer);
  }, [collection, activeQuery, fetchPaintings]);

  useEffect(() => {
    if (!selectedPainting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedPainting(null);
        setZoomed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPainting]);

  const displayedPaintings = useMemo(() => {
    let list = paintings;
    if (searchInput.trim()) {
      const q = searchInput.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.artist.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'curated') return list;
    const copy = [...list];
    copy.sort((a, b) =>
      sortBy === 'valuation_desc'
        ? b.valuationUsd - a.valuationUsd
        : a.valuationUsd - b.valuationUsd
    );
    return copy;
  }, [paintings, searchInput, sortBy]);

  useEffect(() => {
    if (!slideshowOpen || !slideshowPlaying || displayedPaintings.length === 0) return;
    const interval = setInterval(() => {
      setSlideshowIndex((prev) => (prev + 1) % displayedPaintings.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [slideshowOpen, slideshowPlaying, displayedPaintings.length]);

  const previewIndex = useMemo(() => {
    if (displayedPaintings.length === 0) return -1;
    if (!previewedId) return 0;
    const idx = displayedPaintings.findIndex((p) => p.id === previewedId);
    return idx >= 0 ? idx : 0;
  }, [displayedPaintings, previewedId]);

  const previewArtwork =
    previewIndex >= 0 ? displayedPaintings[previewIndex] : null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput('');
    setActiveQuery('');
    setCollection('all');
    setSortBy('curated');
  };

  const handleToggleSave = (painting: MuseumPainting) => {
    const currentlySaved = Boolean(savedIds[painting.id]);
    setSavedIds((prev) => ({ ...prev, [painting.id]: !currentlySaved }));
    showToast(
      currentlySaved
        ? `Removed "${painting.title}" from saved catalog`
        : `Saved "${painting.title}" to your collection`
    );
  };

  const handleShareToFeed = (painting: MuseumPainting) => {
    createPost({
      mediaType: 'photo',
      mediaUrl: painting.imageUrl,
      caption: `${painting.title} — ${painting.artist} (${painting.year}). Held at ${painting.museum}. Estimated valuation: ${painting.estimatedValuation}.`,
      hashtags: ['MuseumGallery', 'FineArt', 'ArtHistory'],
      audience: 'public',
      worldId: designWorldId,
    });
    showToast(`Shared "${painting.title}" to BLIP feed`);
  };

  const openLightbox = (painting: MuseumPainting) => {
    setZoomed(false);
    setSelectedPainting(painting);
  };

  const selectPreviewArtwork = (painting: MuseumPainting, scrollToPreview = false) => {
    setPreviewedId(painting.id);
    if (scrollToPreview && previewSectionRef.current) {
      previewSectionRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Institutional Curatorial Header */}
      <header className="border-b border-stone-200 dark:border-white/[0.09] pb-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium tracking-wider uppercase text-stone-500 dark:text-stone-400">
              <span>Curatorial Archive</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{provider}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-50 text-balance">
              Museum Gallery
            </h1>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
              High-resolution paintings and national museum sculptures including Michelangelo’s David, fetched from open-access museum collections alongside estimated valuations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 text-xs text-stone-600 dark:text-stone-400">
            <span className="font-mono-tabular">
              {displayedPaintings.length} displayed
              {totalAvailable > displayedPaintings.length
                ? ` of ${totalAvailable.toLocaleString()}`
                : ''}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                setSlideshowIndex(0);
                setSlideshowPlaying(true);
                setSlideshowOpen(true);
              }}
              disabled={displayedPaintings.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-600/40 dark:border-amber-400/40 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exhibition Slideshow</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void fetchPaintings({
                  targetCollection: collection,
                  query: activeQuery,
                  skip: 0,
                  append: false,
                  refresh: true,
                })
              }
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-[#12111c] px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-100 hover:border-amber-600/50 dark:hover:border-amber-400/50 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', loading && 'animate-spin')}
                aria-hidden="true"
              />
              <span>Refresh Archive</span>
            </button>
          </div>
        </div>

        {/* Collection Tabs, Search & Sort Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-1">
          <div
            role="tablist"
            aria-label="Museum collections"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {COLLECTION_TABS.map((tab) => {
              const active = collection === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCollection(tab.id)}
                  className={cn(
                    'px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                    active
                      ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
                      : 'bg-stone-100 dark:bg-[#141320] text-stone-600 dark:text-stone-300 hover:bg-stone-200/80 dark:hover:bg-[#1d1b2d]'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <div className="relative flex items-center">
              <Search
                className="h-3.5 w-3.5 text-stone-400 absolute left-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search artist or title in real-time..."
                aria-label="Search museum paintings and sculptures by artist name or artwork title"
                className="w-full sm:w-72 rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-[#12111c] pl-8 pr-8 py-2 text-xs text-stone-900 dark:text-stone-100 placeholder:text-stone-400 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <label className="sr-only" htmlFor="museum-valuation-sort">
              Sort artworks by valuation
            </label>
            <select
              id="museum-valuation-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ValuationSort)}
              className="rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-[#12111c] px-3 py-2 text-xs font-medium text-stone-800 dark:text-stone-100 focus:border-amber-600 dark:focus:border-amber-400 focus:outline-none"
            >
              <option value="curated">Curated Order</option>
              <option value="valuation_desc">Valuation: High to Low</option>
              <option value="valuation_asc">Valuation: Low to High</option>
            </select>
          </div>
        </div>
      </header>

      {/* Error State */}
      {errorMsg && displayedPaintings.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#11101b] px-6 py-12 text-center space-y-3">
          <Frame
            className="h-7 w-7 mx-auto text-stone-400"
            aria-hidden="true"
          />
          <h2 className="font-display text-base font-semibold text-stone-900 dark:text-stone-100">
            Could not load museum paintings
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md mx-auto">
            {errorMsg}
          </p>
          <button
            type="button"
            onClick={() =>
              void fetchPaintings({
                targetCollection: collection,
                query: activeQuery,
                skip: 0,
                append: false,
                refresh: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 px-4 py-2 text-xs font-semibold text-white dark:text-stone-950"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry Fetch</span>
          </button>
        </div>
      ) : null}

      {/* Initial Loading Skeleton Masonry */}
      {loading && displayedPaintings.length === 0 ? (
        <div
          aria-label="Loading museum paintings"
          className="columns-1 sm:columns-2 lg:columns-3 gap-5"
        >
          {MASONRY_SKELETON_ASPECTS.map((aspectClass, idx) => (
            <div
              key={idx}
              className="break-inside-avoid mb-5 rounded-xl border border-stone-200/80 dark:border-white/[0.08] bg-white dark:bg-[#11101b] overflow-hidden"
            >
              <div
                className={cn(
                  'w-full bg-stone-200/70 dark:bg-white/[0.05] animate-pulse',
                  aspectClass
                )}
              />
              <div className="p-4 space-y-2.5">
                <div className="h-4 w-3/4 rounded bg-stone-200/80 dark:bg-white/[0.06] animate-pulse" />
                <div className="h-3 w-1/2 rounded bg-stone-200/70 dark:bg-white/[0.05] animate-pulse" />
                <div className="pt-2 border-t border-stone-200/70 dark:border-white/[0.06] h-3.5 w-2/5 rounded bg-stone-200/80 dark:bg-white/[0.06] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Empty Search State */}
      {!loading && !errorMsg && displayedPaintings.length === 0 ? (
        <div className="rounded-xl border border-stone-200 dark:border-white/10 bg-white dark:bg-[#11101b] px-6 py-14 text-center space-y-3">
          <Frame
            className="h-7 w-7 mx-auto text-stone-400"
            aria-hidden="true"
          />
          <h2 className="font-display text-base font-semibold text-stone-900 dark:text-stone-100">
            No paintings matched that query
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400 max-w-md mx-auto">
            Try searching for a painter such as Monet, Rubens, Copley, or reset to explore the entire open-access archive.
          </p>
          <button
            type="button"
            onClick={handleClearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-white/15 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/[0.06] transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : null}

      {/* Inline Curatorial Preview Section */}
      {previewArtwork ? (
        <section
          ref={previewSectionRef}
          aria-label="Exhibition Preview Section"
          className="rounded-xl border border-stone-200/90 dark:border-white/[0.09] bg-white dark:bg-[#100f19] overflow-hidden"
        >
          <div className="px-4 sm:px-6 py-3 border-b border-stone-200/80 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300">
              <Eye className="h-3.5 w-3.5 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <span className="font-semibold text-stone-900 dark:text-white">
                Exhibition Preview
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-stone-500 dark:text-stone-400">
                {previewIndex + 1} / {displayedPaintings.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={displayedPaintings.length <= 1}
                onClick={() => {
                  const prevIdx =
                    (previewIndex - 1 + displayedPaintings.length) %
                    displayedPaintings.length;
                  setPreviewedId(displayedPaintings[prevIdx].id);
                }}
                aria-label="Previous artwork preview"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={displayedPaintings.length <= 1}
                onClick={() => {
                  const nextIdx = (previewIndex + 1) % displayedPaintings.length;
                  setPreviewedId(displayedPaintings[nextIdx].id);
                }}
                aria-label="Next artwork preview"
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 dark:border-white/10 px-2.5 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-white/[0.06] disabled:opacity-40 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] items-stretch">
            {/* Uncropped Preview Canvas */}
            <div className="relative bg-[#09080f] flex items-center justify-center p-5 sm:p-8 min-h-[300px] sm:min-h-[380px] max-h-[460px]">
              {!failedImages[previewArtwork.imageUrl] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewArtwork.highResUrl || previewArtwork.imageUrl}
                  alt={`${previewArtwork.title} by ${previewArtwork.artist}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setFailedImages((prev) =>
                      prev[previewArtwork.imageUrl]
                        ? prev
                        : { ...prev, [previewArtwork.imageUrl]: true }
                    )
                  }
                  className="max-h-[390px] w-auto h-auto object-contain rounded"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center text-stone-400 p-8">
                  <ImageOff className="h-7 w-7 mb-2" aria-hidden="true" />
                  <p className="text-sm font-medium text-stone-200">
                    {previewArtwork.title}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => openLightbox(previewArtwork)}
                className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-lg bg-black/75 border border-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-black/90 transition-colors"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Inspect Fullscreen</span>
              </button>
            </div>

            {/* Curatorial Preview Details */}
            <div className="p-5 sm:p-6 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-stone-200/80 dark:border-white/[0.08]">
              <div className="space-y-3">
                <p className="text-xs font-medium text-stone-500 dark:text-stone-400">
                  <span className="text-amber-800 dark:text-amber-300 font-semibold">
                    {previewArtwork.artworkType}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tabular">
                    {previewArtwork.accessionNumber}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{previewArtwork.museum}</span>
                </p>

                <h2 className="font-display text-xl sm:text-2xl font-bold text-stone-900 dark:text-stone-50 leading-snug text-balance">
                  {previewArtwork.title}
                </h2>

                <p className="text-sm text-stone-700 dark:text-stone-200">
                  <span>{previewArtwork.artist}</span>
                  <span className="mx-1.5 text-stone-400" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tabular text-stone-500 dark:text-stone-400">
                    {previewArtwork.year}
                  </span>
                </p>

                <dl className="divide-y divide-stone-200/80 dark:divide-white/[0.07] border-y border-stone-200/80 dark:border-white/[0.07] text-xs">
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400 shrink-0">
                      Estimated Valuation
                    </dt>
                    <dd className="text-right font-mono-tabular font-semibold text-amber-800 dark:text-amber-300">
                      {previewArtwork.estimatedValuation}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400 shrink-0">
                      Medium
                    </dt>
                    <dd className="text-right text-stone-800 dark:text-stone-200">
                      {previewArtwork.medium}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-4">
                    <dt className="text-stone-500 dark:text-stone-400 shrink-0">
                      Dimensions
                    </dt>
                    <dd className="text-right text-stone-700 dark:text-stone-300">
                      {previewArtwork.dimensions}
                    </dd>
                  </div>
                </dl>

                <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {previewArtwork.curatorialNote}
                </p>

                {previewArtwork.historyOrBiog ? (
                  <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-3 space-y-1 mt-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                      History &amp; Origin / Biography
                    </p>
                    <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                      {previewArtwork.historyOrBiog}
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="space-y-3">
                {/* Quick Preview Thumbnail Strip */}
                {displayedPaintings.length > 1 ? (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {displayedPaintings.slice(0, 8).map((thumb) => {
                      const active = thumb.id === previewArtwork.id;
                      return (
                        <button
                          key={thumb.id}
                          type="button"
                          onClick={() => setPreviewedId(thumb.id)}
                          aria-label={`Preview ${thumb.title}`}
                          className={cn(
                            'h-11 w-11 rounded-lg overflow-hidden shrink-0 border transition-all',
                            active
                              ? 'border-amber-600 dark:border-amber-300 ring-2 ring-amber-500/30'
                              : 'border-stone-200 dark:border-white/10 opacity-70 hover:opacity-100'
                          )}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumb.imageUrl}
                            alt={thumb.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleSave(previewArtwork)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                      savedIds[previewArtwork.id]
                        ? 'bg-amber-500 text-stone-950'
                        : 'border border-stone-300 dark:border-white/15 text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/[0.06]'
                    )}
                  >
                    <Bookmark
                      className={cn(
                        'h-3.5 w-3.5',
                        savedIds[previewArtwork.id] && 'fill-current'
                      )}
                      aria-hidden="true"
                    />
                    <span>{savedIds[previewArtwork.id] ? 'Saved' : 'Save'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareToFeed(previewArtwork)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 dark:border-white/15 px-3.5 py-2 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:bg-stone-100 dark:hover:bg-white/[0.06] transition-colors"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openLightbox(previewArtwork)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 dark:bg-stone-100 px-3.5 py-2 text-xs font-semibold text-white dark:text-stone-950 hover:opacity-90 transition-opacity ml-auto"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Full Accession</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Clean Masonry-Style Artwork Grid */}
      {displayedPaintings.length > 0 ? (
        <div
          aria-label="Museum artworks masonry gallery"
          className={cn(
            'columns-1 sm:columns-2 lg:columns-3 gap-5 transition-opacity duration-200',
            loading ? 'opacity-60' : 'opacity-100'
          )}
        >
          {displayedPaintings.map((painting) => {
            const isSaved = Boolean(savedIds[painting.id]);
            const isPreviewed = previewArtwork?.id === painting.id;
            const imageFailed = Boolean(failedImages[painting.imageUrl]);

            return (
              <article
                key={painting.id}
                className={cn(
                  'break-inside-avoid mb-5 group rounded-xl border bg-white dark:bg-[#11101b] overflow-hidden transition-colors',
                  isPreviewed
                    ? 'border-amber-600/70 dark:border-amber-400/60'
                    : 'border-stone-200/90 dark:border-white/[0.09] hover:border-stone-400/80 dark:hover:border-amber-400/35'
                )}
              >
                {/* Natural Aspect-Ratio High-Res Canvas Frame */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => selectPreviewArtwork(painting, true)}
                    aria-label={`Preview ${painting.title} by ${painting.artist}`}
                    className="relative block w-full overflow-hidden bg-stone-100 dark:bg-[#09080f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    style={{
                      aspectRatio: `${painting.width} / ${painting.height}`,
                    }}
                  >
                    {!imageFailed ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={painting.imageUrl}
                        alt={`${painting.title} by ${painting.artist}`}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) =>
                            prev[painting.imageUrl]
                              ? prev
                              : { ...prev, [painting.imageUrl]: true }
                          )
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="h-full w-full flex flex-col items-center justify-center px-5 py-8 text-center bg-gradient-to-br from-stone-200 via-stone-100 to-amber-50 dark:from-[#161423] dark:via-[#11101b] dark:to-[#1d1812] text-stone-600 dark:text-stone-300">
                        <ImageOff
                          className="h-6 w-6 mb-2 text-stone-400"
                          aria-hidden="true"
                        />
                        <span className="text-xs font-semibold line-clamp-2">
                          {painting.title}
                        </span>
                        <span className="text-[11px] text-stone-500 dark:text-stone-400 mt-0.5">
                          {painting.artist}
                        </span>
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openLightbox(painting)}
                    aria-label={`Open fullscreen accession view for ${painting.title}`}
                    title="Inspect Fullscreen"
                    className="absolute top-3 right-3 h-8 w-8 rounded-lg bg-black/60 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity hover:bg-black/80"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Archival Caption Plate: Title, Artist, Medium & Estimated Valuation */}
                <div className="p-4 space-y-2.5">
                  <div className="space-y-1">
                    <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400 truncate">
                      <span className="text-amber-800 dark:text-amber-300">
                        {painting.artworkType}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{painting.medium}</span>
                    </p>

                    <h2 className="font-display text-sm sm:text-base font-semibold leading-snug text-stone-900 dark:text-stone-50">
                      <button
                        type="button"
                        onClick={() => selectPreviewArtwork(painting, true)}
                        className="text-left hover:text-amber-800 dark:hover:text-amber-300 transition-colors focus-visible:outline-none focus-visible:underline"
                      >
                        {painting.title}
                      </button>
                    </h2>

                    <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                      <span>{painting.artist}</span>
                      <span className="mx-1.5 text-stone-400" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular text-stone-500 dark:text-stone-400">
                        {painting.year}
                      </span>
                    </p>
                  </div>

                  {painting.historyOrBiog ? (
                    <div className="pt-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedOriginIds((prev) => ({
                            ...prev,
                            [painting.id]: !prev[painting.id],
                          }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline py-0.5"
                      >
                        <span>🏛️ Origin Story &amp; History</span>
                        <span className="text-[10px]">
                          {expandedOriginIds[painting.id] ? '▲' : '▼'}
                        </span>
                      </button>

                      {expandedOriginIds[painting.id] ? (
                        <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-stone-700 dark:text-stone-300 leading-relaxed space-y-1">
                          <p className="font-semibold text-amber-900 dark:text-amber-200">
                            Historical Origin &amp; Biography
                          </p>
                          <p>{painting.historyOrBiog}</p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="pt-2.5 border-t border-stone-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-stone-500 dark:text-stone-400">
                        Estimated Valuation
                      </p>
                      <p className="font-mono-tabular text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300 truncate">
                        {painting.estimatedValuation}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => selectPreviewArtwork(painting, true)}
                        aria-label={`Preview ${painting.title}`}
                        title="Show in Exhibition Preview"
                        className={cn(
                          'h-8 px-2.5 rounded-lg text-[11px] font-medium transition-colors',
                          isPreviewed
                            ? 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-950'
                            : 'text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/[0.06]'
                        )}
                      >
                        Preview
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleSave(painting)}
                        aria-label={
                          isSaved
                            ? `Remove ${painting.title} from saved works`
                            : `Save ${painting.title}`
                        }
                        title={isSaved ? 'Saved' : 'Save artwork'}
                        className={cn(
                          'h-8 w-8 rounded-lg flex items-center justify-center transition-colors',
                          isSaved
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : 'text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-white/[0.06]'
                        )}
                      >
                        <Bookmark
                          className={cn('h-4 w-4', isSaved && 'fill-current')}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      {/* Pagination Load More */}
      {hasMore && !loading ? (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() =>
              void fetchPaintings({
                targetCollection: collection,
                query: activeQuery,
                skip: paintings.length,
                append: true,
              })
            }
            className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-white/15 bg-white dark:bg-[#12111c] px-5 py-2.5 text-xs font-semibold text-stone-800 dark:text-stone-100 hover:border-amber-600/50 dark:hover:border-amber-400/50 transition-colors disabled:opacity-50"
          >
            {loadingMore ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {loadingMore ? 'Loading Works...' : 'Load More Paintings'}
            </span>
          </button>
        </div>
      ) : null}

      {/* High-Resolution Museum Accession Lightbox */}
      {selectedPainting && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Accession record for ${selectedPainting.title}`}
              onClick={() => {
                setSelectedPainting(null);
                setZoomed(false);
              }}
              className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-6"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-6xl max-h-[92vh] rounded-2xl border border-white/15 bg-[#0c0b12] text-stone-100 overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-[1.45fr_1fr]"
              >
                {/* High-Resolution Canvas Viewer */}
                <div className="relative bg-[#07060b] flex items-center justify-center min-h-[300px] lg:min-h-[560px] max-h-[55vh] lg:max-h-[92vh] overflow-auto p-4 sm:p-6">
                  {!failedImages[selectedPainting.highResUrl] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedPainting.highResUrl}
                      alt={`${selectedPainting.title} by ${selectedPainting.artist}`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) =>
                          prev[selectedPainting.highResUrl]
                            ? prev
                            : { ...prev, [selectedPainting.highResUrl]: true }
                        )
                      }
                      className={cn(
                        'rounded transition-transform duration-200',
                        zoomed
                          ? 'max-w-none w-[145%] h-auto cursor-zoom-out'
                          : 'max-h-[48vh] lg:max-h-[82vh] w-auto h-auto object-contain cursor-zoom-in'
                      )}
                      onClick={() => setZoomed((z) => !z)}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-center p-8 text-stone-400">
                      <ImageOff className="h-8 w-8 mb-2" aria-hidden="true" />
                      <p className="text-sm font-medium text-stone-200">
                        {selectedPainting.title}
                      </p>
                      <p className="text-xs mt-1">{selectedPainting.artist}</p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setZoomed((z) => !z)}
                    className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-lg bg-black/70 border border-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-black/90 transition-colors"
                  >
                    {zoomed ? (
                      <>
                        <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Fit Frame</span>
                      </>
                    ) : (
                      <>
                        <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Zoom Detail</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Pattern B: Museum Accession Metadata Grid */}
                <div className="flex flex-col justify-between p-5 sm:p-6 overflow-y-auto max-h-[40vh] lg:max-h-[92vh] border-t lg:border-t-0 lg:border-l border-white/10 space-y-5">
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-[11px] uppercase tracking-widest text-stone-400 font-mono-tabular">
                          {selectedPainting.accessionNumber}
                        </p>
                        <h2 className="font-display text-lg sm:text-2xl font-bold text-white leading-snug text-balance">
                          {selectedPainting.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPainting(null);
                          setZoomed(false);
                        }}
                        aria-label="Close accession view"
                        className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <dl className="divide-y divide-white/10 border-y border-white/10 text-xs">
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-stone-400 shrink-0">Artist</dt>
                        <dd className="text-right text-stone-100 font-medium">
                          {selectedPainting.artist}
                          <span className="block text-[11px] text-stone-400 font-normal">
                            {selectedPainting.artistDetails}
                          </span>
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-stone-400 shrink-0">Date</dt>
                        <dd className="text-right font-mono-tabular text-stone-100">
                          {selectedPainting.year}
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-stone-400 shrink-0">
                          Estimated Valuation
                        </dt>
                        <dd className="text-right font-mono-tabular font-semibold text-amber-300">
                          {selectedPainting.estimatedValuation}
                          <span className="block text-[11px] font-sans font-normal text-stone-400">
                            {selectedPainting.valuationBasis}
                          </span>
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-stone-400 shrink-0">Medium</dt>
                        <dd className="text-right text-stone-200">
                          {selectedPainting.medium}
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-stone-400 shrink-0">Dimensions</dt>
                        <dd className="text-right text-stone-200">
                          {selectedPainting.dimensions}
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-stone-400 shrink-0">Collection</dt>
                        <dd className="text-right text-stone-200">
                          {selectedPainting.museum}
                          <span className="block text-[11px] text-stone-400">
                            {selectedPainting.department}
                          </span>
                        </dd>
                      </div>
                    </dl>

                    <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                      {selectedPainting.curatorialNote}
                    </p>

                    {selectedPainting.historyOrBiog ? (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1 mt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                          History &amp; Origin / Biography
                        </p>
                        <p className="text-xs sm:text-sm text-stone-200 leading-relaxed">
                          {selectedPainting.historyOrBiog}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => handleToggleSave(selectedPainting)}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors',
                        savedIds[selectedPainting.id]
                          ? 'bg-amber-400 text-stone-950'
                          : 'border border-white/15 bg-white/[0.06] text-white hover:bg-white/10'
                      )}
                    >
                      {savedIds[selectedPainting.id] ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Saved</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save Work</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareToFeed(selectedPainting)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share to BLIP</span>
                    </button>

                    <a
                      href={selectedPainting.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-stone-300 hover:text-white hover:border-white/30 transition-colors ml-auto"
                    >
                      <span>Museum Record</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Exhibition Slideshow Mode Modal */}
      {slideshowOpen && displayedPaintings.length > 0 && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Exhibition Slideshow Mode"
              className="fixed inset-0 z-[98] flex flex-col bg-black/95 text-stone-100 p-4 sm:p-8"
            >
              {/* Slideshow Top Control Bar */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-300 border border-amber-500/30">
                    🏛️ Live Exhibition Tour
                  </span>
                  <span className="text-xs font-mono-tabular text-stone-400">
                    Artwork {slideshowIndex + 1} of {displayedPaintings.length}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSlideshowPlaying((p) => !p)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.08] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/15 transition-colors"
                  >
                    {slideshowPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause Tour</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Auto-Play Tour</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSlideshowOpen(false)}
                    aria-label="Exit slideshow"
                    className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Slideshow Content Center */}
              {(() => {
                const cur = displayedPaintings[slideshowIndex] || displayedPaintings[0];
                return (
                  <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] items-center gap-8 py-6 overflow-hidden">
                    {/* Immersive Image Display */}
                    <div className="relative h-full flex items-center justify-center bg-[#06050a] rounded-2xl border border-white/10 p-4 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={cur.highResUrl || cur.imageUrl}
                        alt={`${cur.title} by ${cur.artist}`}
                        referrerPolicy="no-referrer"
                        className="max-h-[62vh] sm:max-h-[70vh] w-auto h-auto object-contain rounded shadow-2xl transition-all duration-500"
                      />
                    </div>

                    {/* Artwork Details & Curator Voice */}
                    <div className="space-y-6 overflow-y-auto max-h-[75vh] p-4">
                      <div className="space-y-2">
                        <p className="text-xs uppercase tracking-widest text-amber-400 font-mono-tabular font-semibold">
                          {cur.museum} · {cur.accessionNumber}
                        </p>
                        <h2 className="font-display text-2xl sm:text-4xl font-bold text-white leading-snug text-balance">
                          {cur.title}
                        </h2>
                        <p className="text-base text-stone-300">
                          <span>{cur.artist}</span>
                          <span className="mx-2 text-stone-500" aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-amber-300 font-medium">{cur.year}</span>
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-3 p-4 rounded-xl border border-white/10 bg-white/[0.04] text-xs">
                        <div>
                          <p className="text-stone-400">Estimated Valuation</p>
                          <p className="font-mono-tabular font-semibold text-amber-300 text-sm mt-0.5">
                            {cur.estimatedValuation}
                          </p>
                        </div>
                        <div>
                          <p className="text-stone-400">Medium &amp; Craft</p>
                          <p className="text-stone-200 font-medium mt-0.5 truncate">
                            {cur.medium}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm text-stone-300 leading-relaxed">
                        {cur.curatorialNote}
                      </p>

                      {cur.historyOrBiog ? (
                        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-1">
                          <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                            Historical Origin &amp; Biography
                          </p>
                          <p className="text-xs text-stone-200 leading-relaxed">
                            {cur.historyOrBiog}
                          </p>
                        </div>
                      ) : null}

                      {/* Controls Footer */}
                      <div className="flex items-center justify-between pt-4 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() =>
                            setSlideshowIndex(
                              (prev) => (prev - 1 + displayedPaintings.length) % displayedPaintings.length
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white hover:bg-white/15 transition-colors"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          <span>Previous Work</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setSlideshowIndex((prev) => (prev + 1) % displayedPaintings.length)
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-5 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300 transition-colors"
                        >
                          <span>Next Work</span>
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
