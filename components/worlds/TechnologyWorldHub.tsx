'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Code2,
  Compass,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  Flame,
  GitFork,
  Lightbulb,
  MessageSquare,
  Radio,
  RefreshCw,
  Rocket,
  Search,
  Share2,
  Sparkles,
  Star,
  Terminal,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import type {
  DevSnippetItem,
  HardwareBenchmarkItem,
  InventionField,
  TechCategoryTag,
  TechDispatchItem,
  TrendingRepoItem,
  WorldInventionItem,
} from '@/app/api/worlds/technology/route';
import { TechTrendsDashboard } from './TechTrendsDashboard';
import { cn } from '@/lib/utils';

type TechHubTab = 'inventions' | 'trends' | 'dispatches' | 'repos' | 'hardware' | 'sandbox';

const INVENTION_FIELDS: Array<'All' | InventionField> = [
  'All',
  'Neurotechnology',
  'Robotics & Embodied AI',
  'Clean Fusion Energy',
  'Quantum Computing',
  'CRISPR & Synthetic Bio',
  'Aerospace & Mega-Rockets',
  'Spatial Computing & AR',
  'Solid-State Energy',
  'Semiconductors & Photonics',
];

const CATEGORY_TAGS: Array<'all' | TechCategoryTag> = [
  'all',
  'AI & ML',
  'Systems & Rust',
  'Spatial & Hardware',
  'Cloud & DevTools',
  'Open Source',
];

const REPO_LANGUAGES = ['All', 'TypeScript', 'Rust', 'Python', 'Zig', 'JavaScript'] as const;

const HARDWARE_VENDORS = ['All', 'NVIDIA', 'Google', 'Apple', 'Qualcomm', 'Open / RISC-V'] as const;

export function TechnologyWorldHub({
  compact = false,
  worldId,
}: {
  compact?: boolean;
  worldId?: string;
}) {
  const { launchIrMediaRoom, createPost, showToast } = useBlip();

  const [activeTab, setActiveTab] = useState<TechHubTab>('inventions');
  const [selectedInventionField, setSelectedInventionField] = useState<'All' | InventionField>('All');
  const [selectedTag, setSelectedTag] = useState<'all' | TechCategoryTag>('all');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('All');
  const [selectedVendor, setSelectedVendor] = useState<string>('All');

  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const [inventions, setInventions] = useState<WorldInventionItem[]>([]);
  const [dispatches, setDispatches] = useState<TechDispatchItem[]>([]);
  const [repos, setRepos] = useState<TrendingRepoItem[]>([]);
  const [benchmarks, setBenchmarks] = useState<HardwareBenchmarkItem[]>([]);
  const [snippets, setSnippets] = useState<DevSnippetItem[]>([]);
  const [provider, setProvider] = useState('STRATA Tech Intelligence Archive');

  // Interactive user state
  const [upvotedIds, setUpvotedIds] = useState<Record<string, boolean>>({});
  const [localPoints, setLocalPoints] = useState<Record<string, number>>({});
  const [starredRepoIds, setStarredRepoIds] = useState<Record<string, boolean>>({});
  const [savedInventionIds, setSavedInventionIds] = useState<Record<string, boolean>>({});
  const [expandedOriginIds, setExpandedOriginIds] = useState<Record<string, boolean>>({});
  const [spotlightInventionId, setSpotlightInventionId] = useState<string | null>(null);

  const [copiedSnippetId, setCopiedSnippetId] = useState<string | null>(null);
  const [copiedInstallId, setCopiedInstallId] = useState<string | null>(null);
  const [activeSnippetIndex, setActiveSnippetIndex] = useState(0);

  const spotlightRef = useRef<HTMLDivElement | null>(null);

  // Interactive Token Estimator Sandbox State
  const [sandboxPrompt, setSandboxPrompt] = useState(
    `You are an autonomous AI engineering agent. Analyze the provided Next.js 15 streaming architecture and identify optimizations for React Server Components, WebGPU client-side shader rendering, and real-time WebRTC audio spatialization. Generate typed structured recommendations.`
  );

  const loadTechData = useCallback(async (refresh = false) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/worlds/technology${refresh ? '?refresh=1' : ''}`, {
        cache: 'no-store',
      });
      const data = (await res.json()) as {
        inventions?: WorldInventionItem[];
        dispatches?: TechDispatchItem[];
        repos?: TrendingRepoItem[];
        benchmarks?: HardwareBenchmarkItem[];
        snippets?: DevSnippetItem[];
        provider?: string;
      };

      if (Array.isArray(data.inventions)) setInventions(data.inventions);
      if (Array.isArray(data.dispatches)) setDispatches(data.dispatches);
      if (Array.isArray(data.repos)) setRepos(data.repos);
      if (Array.isArray(data.benchmarks)) setBenchmarks(data.benchmarks);
      if (Array.isArray(data.snippets)) setSnippets(data.snippets);
      if (data.provider) setProvider(data.provider);
    } catch {
      // Fallbacks preserved
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTechData(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTechData]);

  // Filtered Inventions
  const filteredInventions = useMemo(() => {
    let list = inventions;
    if (selectedInventionField !== 'All') {
      list = list.filter((item) => item.field === selectedInventionField);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.inventorOrOrg.toLowerCase().includes(q) ||
          item.field.toLowerCase().includes(q) ||
          item.originAndHistory.toLowerCase().includes(q)
      );
    }
    return list;
  }, [inventions, selectedInventionField, searchQuery]);

  const spotlightInvention = useMemo(() => {
    if (filteredInventions.length === 0) return null;
    if (!spotlightInventionId) return filteredInventions[0];
    return filteredInventions.find((item) => item.id === spotlightInventionId) ?? filteredInventions[0];
  }, [filteredInventions, spotlightInventionId]);

  // Dispatches filtering
  const filteredDispatches = useMemo(() => {
    let list = dispatches;
    if (selectedTag !== 'all') {
      list = list.filter((item) => item.tag === selectedTag);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.domain.toLowerCase().includes(q) ||
          item.tag.toLowerCase().includes(q)
      );
    }
    return list;
  }, [dispatches, selectedTag, searchQuery]);

  // Repositories filtering
  const filteredRepos = useMemo(() => {
    let list = repos;
    if (selectedLanguage !== 'All') {
      list = list.filter((r) => r.language === selectedLanguage);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.repo.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q)
      );
    }
    return list;
  }, [repos, selectedLanguage, searchQuery]);

  // Hardware benchmarks filtering
  const filteredBenchmarks = useMemo(() => {
    if (selectedVendor === 'All') return benchmarks;
    return benchmarks.filter((b) => b.vendor === selectedVendor);
  }, [benchmarks, selectedVendor]);

  // Toggle Upvote dispatch
  const handleToggleUpvote = (item: TechDispatchItem) => {
    const isUpvoted = Boolean(upvotedIds[item.id]);
    setUpvotedIds((prev) => ({ ...prev, [item.id]: !isUpvoted }));
    setLocalPoints((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] ?? item.points) + (isUpvoted ? -1 : 1),
    }));
    showToast(isUpvoted ? `Removed vote from "${item.title}"` : `Upvoted "${item.title}" (+1)`);
  };

  // Toggle Save Invention
  const handleToggleSaveInvention = (inv: WorldInventionItem) => {
    const isSaved = Boolean(savedInventionIds[inv.id]);
    setSavedInventionIds((prev) => ({ ...prev, [inv.id]: !isSaved }));
    showToast(isSaved ? `Removed "${inv.title}" from saved` : `Saved "${inv.title}" to collection`);
  };

  // Select and scroll to spotlight
  const selectSpotlight = (inv: WorldInventionItem) => {
    setSpotlightInventionId(inv.id);
    if (spotlightRef.current) {
      spotlightRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  // Launch IR Voice/Media Room for Tech Debate
  const handleLaunchInventionRoom = (inv: WorldInventionItem) => {
    launchIrMediaRoom({
      title: `Invention Roundtable: ${inv.title.slice(0, 45)}`,
      category: 'discuss',
      description: `${inv.summary} Organization: ${inv.inventorOrOrg}. Live frontier tech roundtable.`,
      stageLabel: `${inv.field} · World Breakthrough Stage`,
    });
    showToast(`Launching IR Room for "${inv.title.slice(0, 30)}..."`);
  };

  // Launch IR Voice/Media Room for Tech Debate
  const handleLaunchTechRoom = (item: TechDispatchItem) => {
    launchIrMediaRoom({
      title: `Tech Debate: ${item.title.slice(0, 48)}...`,
      category: 'discuss',
      description: `${item.summary} Source: ${item.domain}. Live developer discussion stage.`,
      stageLabel: `${item.tag} · Live Engineering Roundtable`,
    });
    showToast(`Launching IR Tech Room: "${item.title.slice(0, 32)}..."`);
  };

  // Share invention to feed
  const handleShareInvention = (inv: WorldInventionItem) => {
    createPost({
      mediaType: 'text',
      mediaUrl: null,
      caption: `🔬 World Breakthrough: ${inv.title}\n\nBy ${inv.inventorOrOrg} (${inv.yearIntroduced})\n\n${inv.summary}\n\nTechnical Breakthrough: ${inv.technicalBreakthrough}`,
      hashtags: ['Technology', 'Invention', inv.field.replace(/[^a-zA-Z0-9]/g, ''), 'Innovation', 'BLIP'],
      audience: 'public',
      worldId,
    });
    showToast(`Shared "${inv.title.slice(0, 30)}..." to BLIP feed`);
  };

  // Share dispatch to feed
  const handleShareDispatch = (item: TechDispatchItem) => {
    createPost({
      mediaType: 'text',
      mediaUrl: null,
      caption: `💡 ${item.title}\n\n${item.summary}\n\nRead on ${item.domain}: ${item.url}`,
      hashtags: ['Tech', item.tag.replace(/[^a-zA-Z0-9]/g, ''), 'SoftwareEngineering', 'BLIP'],
      audience: 'public',
      worldId,
    });
    showToast(`Shared "${item.title.slice(0, 30)}..." to BLIP feed`);
  };

  // Copy install command
  const handleCopyInstall = (repo: TrendingRepoItem) => {
    void navigator.clipboard.writeText(repo.installCommand);
    setCopiedInstallId(repo.id);
    showToast(`Copied install command: ${repo.installCommand}`);
    setTimeout(() => {
      setCopiedInstallId(null);
    }, 2000);
  };

  // Copy code snippet
  const handleCopySnippet = (snippet: DevSnippetItem) => {
    void navigator.clipboard.writeText(snippet.code);
    setCopiedSnippetId(snippet.id);
    showToast(`Copied snippet: "${snippet.title}"`);
    setTimeout(() => {
      setCopiedSnippetId(null);
    }, 2000);
  };

  // Star repo toggle
  const handleToggleStarRepo = (repo: TrendingRepoItem) => {
    const isStarred = Boolean(starredRepoIds[repo.id]);
    setStarredRepoIds((prev) => ({ ...prev, [repo.id]: !isStarred }));
    showToast(
      isStarred ? `Removed ${repo.repo} from starred repos` : `Starred ${repo.repo} on BLIP!`
    );
  };

  // Token calculations
  const tokenCount = useMemo(() => {
    const trimmed = sandboxPrompt.trim();
    if (!trimmed) return 0;
    return Math.ceil(trimmed.length / 3.8);
  }, [sandboxPrompt]);

  const charCount = sandboxPrompt.length;
  const wordCount = sandboxPrompt.trim() ? sandboxPrompt.trim().split(/\s+/).length : 0;
  const estimatedCost = ((tokenCount / 1_000_000) * 0.075).toFixed(6);

  return (
    <section
      aria-label="STRATA Technology & AI Frontier Hub"
      className={cn(
        'rounded-2xl border border-cyan-500/30 bg-white dark:bg-[#0c0d18] overflow-hidden shadow-xl shadow-cyan-950/15 space-y-6',
        compact ? 'p-4' : 'p-5 sm:p-7'
      )}
    >
      {/* Institutional Technology Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/25">
            <Rocket className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 dark:bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 animate-pulse" />
                World Frontiers &amp; Inventions
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500 hidden sm:inline">·</span>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 hidden sm:inline">
                {provider}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white truncate tracking-tight">
              Technology &amp; World Inventions Hub
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-1">
              Humanity’s most revolutionary latest technological breakthroughs, neural interfaces, clean fusion, humanoid robotics, and quantum processors.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              launchIrMediaRoom({
                title: 'Global Tech Inventions & Frontier Roundtable',
                category: 'discuss',
                description:
                  'Live community voice room exploring the latest global technological breakthroughs in BCI, robotics, quantum, fusion, and mega-rocketry.',
                stageLabel: 'Frontier Inventions Roundtable',
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 px-4 py-2.5 text-xs font-semibold text-white shadow-md hover:brightness-110 transition-all whitespace-nowrap"
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Host Frontier Tech Room</span>
          </button>

          <button
            type="button"
            onClick={() => void loadTechData(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500/40 transition-colors disabled:opacity-50 whitespace-nowrap"
            title="Refresh latest data"
          >
            <RefreshCw
              className={cn('h-3.5 w-3.5 text-cyan-500', loading && 'animate-spin')}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Main Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Technology Hub Navigation"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'inventions'}
            onClick={() => setActiveTab('inventions')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              activeTab === 'inventions'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20'
                : 'bg-slate-100 dark:bg-[#151627] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1f2038]'
            )}
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Latest World Inventions</span>
            <span className="font-mono-tabular text-[10px] bg-black/20 rounded-full px-1.5 py-0.2">
              {inventions.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'trends'}
            onClick={() => setActiveTab('trends')}
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              activeTab === 'trends'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20'
                : 'bg-slate-100 dark:bg-[#151627] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1f2038]'
            )}
          >
            <Activity className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span>Sector Growth Trends</span>
            <span className="font-mono-tabular text-[10px] bg-cyan-400/20 text-cyan-300 dark:text-cyan-200 rounded px-1.5 py-0.5">
              Recharts
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dispatches'}
            onClick={() => setActiveTab('dispatches')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              activeTab === 'dispatches'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-[#151627] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1f2038]'
            )}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI &amp; Tech Dispatches</span>
            <span className="font-mono-tabular text-[10px] opacity-80">({dispatches.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hardware'}
            onClick={() => setActiveTab('hardware')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              activeTab === 'hardware'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-[#151627] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1f2038]'
            )}
          >
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>AI Chip Benchmarks</span>
            <span className="font-mono-tabular text-[10px] opacity-80">({benchmarks.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'repos'}
            onClick={() => setActiveTab('repos')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              activeTab === 'repos'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-[#151627] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1f2038]'
            )}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Open Source Toolchains</span>
            <span className="font-mono-tabular text-[10px] opacity-80">({repos.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sandbox'}
            onClick={() => setActiveTab('sandbox')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0',
              activeTab === 'sandbox'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-[#151627] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#1f2038]'
            )}
          >
            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Token Estimator &amp; Sandbox</span>
          </button>
        </div>

        {/* Global Filter Search Input */}
        <div className="relative w-full sm:w-72">
          <Search
            className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'inventions'
                ? 'Search inventions, science, or org...'
                : activeTab === 'dispatches'
                  ? 'Search headlines & topics...'
                  : 'Filter engineering tools...'
            }
            className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#141527] pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </div>

      {/* TAB 1: WORLD'S LATEST INVENTIONS & BREAKTHROUGHS */}
      {activeTab === 'inventions' && (
        <div className="space-y-6">
          {/* Discipline/Field Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {INVENTION_FIELDS.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedInventionField(f)}
                className={cn(
                  'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  selectedInventionField === f
                    ? 'bg-cyan-500/20 text-cyan-800 dark:text-cyan-300 border border-cyan-500/40 font-semibold'
                    : 'bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.08]'
                )}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Interactive Spotlight Invention Showcase */}
          {spotlightInvention && (
            <div
              ref={spotlightRef}
              className="rounded-2xl border border-cyan-500/35 bg-gradient-to-br from-cyan-950/20 via-[#0e1022] to-[#14162e] p-5 sm:p-7 space-y-5 text-slate-100 shadow-xl"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-cyan-500/25 px-2.5 py-0.5 text-[11px] font-bold text-cyan-300 border border-cyan-400/30">
                      {spotlightInvention.badge}
                    </span>
                    <span className="text-xs text-stone-400">·</span>
                    <span className="text-xs font-semibold text-slate-300">{spotlightInvention.field}</span>
                    <span className="text-xs text-stone-400">·</span>
                    <span className="font-mono text-xs text-cyan-400 font-semibold">{spotlightInvention.yearIntroduced}</span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                    {spotlightInvention.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-cyan-200/90 font-medium">
                    Led by: <span className="text-white font-semibold">{spotlightInvention.inventorOrOrg}</span> · {spotlightInvention.status}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleSaveInvention(spotlightInvention)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors',
                      savedInventionIds[spotlightInvention.id]
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'border border-white/15 bg-white/[0.06] text-white hover:bg-white/10'
                    )}
                  >
                    <Bookmark className={cn('h-3.5 w-3.5', savedInventionIds[spotlightInvention.id] && 'fill-current')} />
                    <span>{savedInventionIds[spotlightInvention.id] ? 'Saved' : 'Save'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleLaunchInventionRoom(spotlightInvention)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110 transition-all"
                  >
                    <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Debate in IR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareInvention(spotlightInvention)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Share</span>
                  </button>
                </div>
              </div>

              {/* Core Summary & Technical Breakthrough Box */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.3fr_1fr] gap-6 items-start">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs uppercase tracking-wider font-semibold text-cyan-400 mb-1">
                      Invention Overview
                    </h4>
                    <p className="text-sm text-slate-200 leading-relaxed">
                      {spotlightInvention.summary}
                    </p>
                  </div>

                  <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/30 p-4 space-y-1.5">
                    <h5 className="text-xs font-bold text-cyan-300 uppercase tracking-wide flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                      <span>The Technical Core Breakthrough</span>
                    </h5>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {spotlightInvention.technicalBreakthrough}
                    </p>
                  </div>

                  {/* Detailed Origin Story & History Accordion */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Compass className="h-3.5 w-3.5 text-amber-400" />
                        <span>Origin Story &amp; Scientific History</span>
                      </h5>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pt-1">
                      {spotlightInvention.originAndHistory}
                    </p>
                  </div>
                </div>

                {/* Technical Specs & Global Impact Matrix */}
                <div className="space-y-4">
                  <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4 space-y-3">
                    <h5 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                      Verified Technical Specifications
                    </h5>
                    <dl className="divide-y divide-white/10 text-xs">
                      {spotlightInvention.specs.map((s, i) => (
                        <div key={i} className="py-2.5 flex justify-between gap-3">
                          <dt className="text-slate-400 shrink-0">{s.label}</dt>
                          <dd className="text-right font-mono font-medium text-cyan-300">
                            {s.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-1.5">
                    <h5 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                      Planetary &amp; Societal Impact
                    </h5>
                    <p className="text-xs text-slate-200 leading-relaxed">
                      {spotlightInvention.globalImpact}
                    </p>
                  </div>

                  <a
                    href={spotlightInvention.officialPaperOrSite}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors pt-1"
                  >
                    <span>Read Whitepaper / Primary Research</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Grid of All Latest Inventions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Lightbulb className="h-4 w-4 text-cyan-500" />
                <span>All Featured Inventions &amp; Technological Milestones</span>
              </h3>
              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                {filteredInventions.length} indexed
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredInventions.map((inv) => {
                const isSelected = spotlightInvention?.id === inv.id;
                const isExpanded = Boolean(expandedOriginIds[inv.id]);
                const isSaved = Boolean(savedInventionIds[inv.id]);

                return (
                  <article
                    key={inv.id}
                    className={cn(
                      'rounded-2xl border bg-white dark:bg-[#111222] p-5 flex flex-col justify-between transition-all group',
                      isSelected
                        ? 'border-cyan-500/80 ring-2 ring-cyan-500/20 shadow-lg'
                        : 'border-slate-200/90 dark:border-white/[0.08] hover:border-cyan-500/40'
                    )}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-cyan-500/10 dark:bg-cyan-400/10 px-2.5 py-0.5 text-[10px] font-bold text-cyan-700 dark:text-cyan-300 border border-cyan-500/20">
                          {inv.badge}
                        </span>
                        <span className="text-[11px] font-mono-tabular font-semibold text-slate-500 dark:text-slate-400">
                          {inv.yearIntroduced}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h4 className="font-display text-base font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors leading-snug">
                          {inv.title}
                        </h4>
                        <p className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                          {inv.inventorOrOrg}
                        </p>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                        {inv.summary}
                      </p>

                      {/* Technical Specs Summary */}
                      <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] p-3 text-xs space-y-1.5 border border-slate-200/70 dark:border-white/[0.05]">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Breakthrough Specs
                        </p>
                        {inv.specs.slice(0, 2).map((s, idx) => (
                          <div key={idx} className="flex justify-between items-center text-[11px]">
                            <span className="text-slate-500 dark:text-slate-400">{s.label}:</span>
                            <span className="font-mono font-medium text-slate-800 dark:text-slate-200 text-right truncate max-w-[150px]">
                              {s.value}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Interactive Origin Story Toggle on Card */}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOriginIds((prev) => ({
                              ...prev,
                              [inv.id]: !prev[inv.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:underline py-0.5"
                        >
                          <Compass className="h-3.5 w-3.5" />
                          <span>Origin Story &amp; History</span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>

                        {isExpanded ? (
                          <div className="mt-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-slate-700 dark:text-slate-200 leading-relaxed space-y-1">
                            <p className="font-bold text-amber-800 dark:text-amber-300">
                              Historical Genesis:
                            </p>
                            <p>{inv.originAndHistory}</p>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="pt-3.5 mt-4 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => selectSpotlight(inv)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                          isSelected
                            ? 'bg-cyan-500 text-white'
                            : 'bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-cyan-500/10 hover:text-cyan-600'
                        )}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{isSelected ? 'Viewing' : 'Inspect'}</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleSaveInvention(inv)}
                          className={cn(
                            'p-1.5 rounded-lg border transition-colors',
                            isSaved
                              ? 'bg-amber-400 text-slate-950 border-amber-400'
                              : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                          )}
                          title={isSaved ? 'Saved' : 'Save'}
                        >
                          <Bookmark className={cn('h-3.5 w-3.5', isSaved && 'fill-current')} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLaunchInventionRoom(inv)}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                          title="Debate in IR"
                        >
                          <Radio className="h-3.5 w-3.5" />
                          <span>Debate</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareInvention(inv)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
                          title="Share to feed"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SECTOR GROWTH TRENDS DASHBOARD (RECHARTS) */}
      {activeTab === 'trends' && (
        <TechTrendsDashboard worldId={worldId} />
      )}

      {/* TAB 3: AI & TECH DISPATCHES */}
      {activeTab === 'dispatches' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORY_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  selectedTag === tag
                    ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40 font-semibold'
                    : 'bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.08]'
                )}
              >
                {tag === 'all' ? 'All Tags' : tag}
              </button>
            ))}
          </div>

          {filteredDispatches.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredDispatches.map((item) => {
                const isUpvoted = Boolean(upvotedIds[item.id]);
                const points = localPoints[item.id] ?? item.points;

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#121323] p-4 hover:border-cyan-500/40 transition-colors group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-semibold text-cyan-600 dark:text-cyan-400">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          <span>{item.tag}</span>
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                          <span>{item.readTime}</span>
                          <span>·</span>
                          <span className="truncate max-w-[130px]">{item.domain}</span>
                        </div>
                      </div>

                      <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-300 transition-colors leading-snug">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline flex items-start justify-between gap-2"
                        >
                          <span>{item.title}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-slate-400 group-hover:text-cyan-400 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        </a>
                      </h4>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>

                    <div className="pt-3 mt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <button
                          type="button"
                          onClick={() => handleToggleUpvote(item)}
                          className={cn(
                            'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors',
                            isUpvoted
                              ? 'bg-cyan-500 text-white'
                              : 'bg-white dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 hover:bg-cyan-500/10 hover:text-cyan-600'
                          )}
                          title="Upvote dispatch"
                        >
                          <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                          <span className="font-mono-tabular">{points}</span>
                        </button>

                        <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular">
                          <MessageSquare className="h-3 w-3" aria-hidden="true" />
                          <span>{item.commentsCount}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLaunchTechRoom(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                          title="Host debate in IR"
                        >
                          <Radio className="h-3 w-3" aria-hidden="true" />
                          <span className="hidden sm:inline">Debate</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShareDispatch(item)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.08] transition-colors"
                          title="Share to BLIP feed"
                        >
                          <Share2 className="h-3 w-3" aria-hidden="true" />
                          <span className="hidden sm:inline">Share</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/10 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No tech dispatches found matching &quot;{searchQuery}&quot;. Try broadening your filter.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AI HARDWARE & ACCELERATOR BENCHMARKS */}
      {activeTab === 'hardware' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {HARDWARE_VENDORS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setSelectedVendor(v)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  selectedVendor === v
                    ? 'bg-cyan-600 text-white font-semibold'
                    : 'bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.08]'
                )}
              >
                {v}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredBenchmarks.map((bench) => (
              <article
                key={bench.id}
                className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#121323] p-4 space-y-3.5 hover:border-cyan-500/40 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="inline-block text-[11px] font-semibold text-cyan-600 dark:text-cyan-400">
                      {bench.vendor} · {bench.architecture}
                    </span>
                    <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {bench.name}
                    </h4>
                  </div>
                  <span className="rounded-md bg-slate-200 dark:bg-white/10 px-2.5 py-1 text-[11px] font-mono-tabular font-medium text-slate-800 dark:text-slate-200 shrink-0">
                    {bench.powerTdp}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <div className="flex justify-between items-center text-[11px] mb-1">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Tensor Compute</span>
                      <span className="font-mono-tabular font-bold text-cyan-600 dark:text-cyan-300">
                        {bench.computePflopsOrTflops}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-blue-600"
                        style={{ width: `${bench.computeScore}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center text-[11px] mb-1">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Memory Bandwidth</span>
                      <span className="font-mono-tabular font-bold text-indigo-600 dark:text-indigo-300">
                        {bench.memoryBandwidth} ({bench.memoryCapacity})
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-600"
                        style={{ width: `${bench.bandwidthScore}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg bg-white dark:bg-[#16172a] p-3 text-xs space-y-1.5 border border-slate-200/60 dark:border-white/[0.06]">
                  <p className="text-slate-700 dark:text-slate-200 font-medium">
                    <span className="text-slate-400 font-normal">Primary Target: </span>
                    {bench.primaryUse}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 text-[11px] leading-relaxed">
                    {bench.highlights}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Node: {bench.processNode}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      launchIrMediaRoom({
                        title: `Hardware Deep-Dive: ${bench.name}`,
                        category: 'discuss',
                        description: `Architecture breakdown: ${bench.architecture}. Memory: ${bench.memoryBandwidth}. ${bench.highlights}`,
                        stageLabel: `${bench.name} · Silicon Architecture`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline"
                  >
                    <span>Discuss in IR Room</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: OPEN SOURCE & DEV TOOLS */}
      {activeTab === 'repos' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {REPO_LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSelectedLanguage(lang)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0',
                  selectedLanguage === lang
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.08]'
                )}
              >
                {lang}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRepos.map((repo) => {
              const isStarred = Boolean(starredRepoIds[repo.id]);
              const isCopied = copiedInstallId === repo.id;

              return (
                <article
                  key={repo.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-[#121323] p-4 hover:border-blue-500/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: repo.languageColor }}
                          aria-hidden="true"
                        />
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                          {repo.owner} /
                        </span>
                        <a
                          href={repo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-display text-sm font-bold text-slate-900 dark:text-white hover:text-blue-500 transition-colors truncate"
                        >
                          {repo.name}
                        </a>
                      </div>

                      <span className="font-mono text-[11px] rounded bg-slate-200/80 dark:bg-white/[0.08] px-2 py-0.5 text-slate-700 dark:text-slate-300 shrink-0">
                        {repo.latestTag}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {repo.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {repo.highlights.map((h, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-cyan-500/10 dark:bg-cyan-400/10 border border-cyan-500/20 px-2 py-0.5 text-[10px] font-medium text-cyan-700 dark:text-cyan-300"
                        >
                          {h}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 text-slate-200 px-3 py-2 font-mono text-[11px]">
                      <span className="truncate">{repo.installCommand}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyInstall(repo)}
                        className="text-slate-400 hover:text-white shrink-0 transition-colors"
                        title="Copy command"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 mt-3 border-t border-slate-200/70 dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                      <span className="flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                        <span>{repo.stars.toLocaleString()}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <GitFork className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        <span>{repo.forks.toLocaleString()}</span>
                      </span>
                      <span className="hidden sm:inline font-sans text-[11px] text-slate-400">
                        {repo.language}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleStarRepo(repo)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors',
                          isStarred
                            ? 'bg-amber-500 text-slate-950'
                            : 'border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.08]'
                        )}
                      >
                        <Star className={cn('h-3 w-3', isStarred && 'fill-current')} aria-hidden="true" />
                        <span>{isStarred ? 'Starred' : 'Star'}</span>
                      </button>

                      <a
                        href={repo.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 px-2.5 py-1 text-xs font-semibold hover:opacity-90 transition-opacity"
                      >
                        <span>GitHub</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: TOKEN ESTIMATOR & DEV SANDBOX */}
      {activeTab === 'sandbox' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-cyan-500/25 bg-slate-50/70 dark:bg-[#121323] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Zap className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  <span>Real-Time Context Window &amp; Token Estimator</span>
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Calculates token density, cost projections, and context limits against Gemini Flash 1M/2M models.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSandboxPrompt(
                      `You are a senior full-stack AI engineer. Inspect the following WebGPU shader pipeline and propose memory coalescing improvements for mobile neural accelerators:\n\n@compute @workgroup_size(64)\nfn main(@builtin(global_invocation_id) id: vec3<u32>) {\n  // tensor multiply kernel\n}`
                    )
                  }
                  className="rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.08]"
                >
                  Load Sample Code
                </button>
                <button
                  type="button"
                  onClick={() => setSandboxPrompt('')}
                  className="rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-500 hover:text-rose-500"
                >
                  Clear
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={sandboxPrompt}
              onChange={(e) => setSandboxPrompt(e.target.value)}
              placeholder="Paste code snippet, system prompt, or JSON payload here to estimate token volume..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0c0d18] p-3 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#16172a] p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Estimated Tokens</span>
                <p className="font-mono-tabular text-lg font-bold text-cyan-600 dark:text-cyan-300">
                  {tokenCount.toLocaleString()}
                </p>
                <span className="text-[10px] text-slate-400">~3.8 chars/token</span>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#16172a] p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Characters &amp; Words</span>
                <p className="font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                  {charCount.toLocaleString()} <span className="text-xs font-normal text-slate-400">chars</span>
                </p>
                <span className="text-[10px] text-slate-400">{wordCount.toLocaleString()} words</span>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#16172a] p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Est. API Cost (Flash)</span>
                <p className="font-mono-tabular text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  ${estimatedCost}
                </p>
                <span className="text-[10px] text-slate-400">@ $0.075 / 1M tokens</span>
              </div>

              <div className="rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-white dark:bg-[#16172a] p-3">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">1M Context Utilization</span>
                <p className="font-mono-tabular text-lg font-bold text-indigo-600 dark:text-indigo-300">
                  {((tokenCount / 1_000_000) * 100).toFixed(4)}%
                </p>
                <span className="text-[10px] text-slate-400">1,000,000 token limit</span>
              </div>
            </div>
          </div>

          {snippets.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h4 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  <span>Production Code Templates &amp; Recipes</span>
                </h4>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Copy drop-in engineering patterns
                </span>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {snippets.map((snip, index) => (
                  <button
                    key={snip.id}
                    type="button"
                    onClick={() => setActiveSnippetIndex(index)}
                    className={cn(
                      'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0',
                      activeSnippetIndex === index
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950 shadow-sm'
                        : 'bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.08]'
                    )}
                  >
                    {snip.title}
                  </button>
                ))}
              </div>

              {snippets[activeSnippetIndex] && (
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-[#0c0d18] overflow-hidden text-slate-200">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-white/[0.02]">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                        {snippets[activeSnippetIndex].category}
                      </span>
                      <span className="text-stone-400">·</span>
                      <span className="text-slate-300 font-medium">
                        {snippets[activeSnippetIndex].description}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopySnippet(snippets[activeSnippetIndex])}
                      className="inline-flex items-center gap-1.5 rounded-md bg-white/10 hover:bg-white/20 px-2.5 py-1 text-xs font-medium text-white transition-colors"
                    >
                      {copiedSnippetId === snippets[activeSnippetIndex].id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="p-4 text-xs font-mono overflow-x-auto leading-relaxed text-cyan-100/90 max-h-96">
                    <code>{snippets[activeSnippetIndex].code}</code>
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
