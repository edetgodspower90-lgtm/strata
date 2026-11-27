'use client';

import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Calendar,
  Check,
  ChevronRight,
  Cpu,
  Dna,
  Info,
  Layers,
  LineChart as LineChartIcon,
  Radio,
  Share2,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useBlip } from '@/context/BlipContext';
import { cn } from '@/lib/utils';

export interface SectorTrendPoint {
  year: string;
  ai: number;
  quantum: number;
  biotech: number;
  fusion: number;
  milestone: string;
}

export const SECTOR_GROWTH_DATA: SectorTrendPoint[] = [
  { year: '2020', ai: 62, quantum: 2.1, biotech: 110, fusion: 1.8, milestone: 'GPT-3 & AlphaFold v1' },
  { year: '2021', ai: 93, quantum: 4.5, biotech: 145, fusion: 4.2, milestone: '20-Tesla HTS Superconductor Tested' },
  { year: '2022', ai: 134, quantum: 8.2, biotech: 185, fusion: 5.9, milestone: 'ChatGPT Launch & NIF Net Energy Gain' },
  { year: '2023', ai: 189, quantum: 14.0, biotech: 235, fusion: 9.1, milestone: 'Casgevy First CRISPR Gene Therapy Approval' },
  { year: '2024', ai: 298, quantum: 24.5, biotech: 310, fusion: 15.5, milestone: 'Google Willow Below-Threshold QEC & Starship Catch' },
  { year: '2025E', ai: 420, quantum: 42.0, biotech: 415, fusion: 28.0, milestone: 'Commercial Humanoid Fleets & TSMC 2nm GAA' },
  { year: '2026E', ai: 590, quantum: 68.0, biotech: 540, fusion: 46.0, milestone: 'SPARC Commercial Pilot First Net Fusion' },
  { year: '2027E', ai: 770, quantum: 102.0, biotech: 670, fusion: 72.0, milestone: 'Universal Fault-Tolerant Quantum Simulation' },
  { year: '2028E', ai: 980, quantum: 145.0, biotech: 820, fusion: 105.0, milestone: 'Anode-Free Solid-State Battery Commercialization' },
  { year: '2029E', ai: 1240, quantum: 205.0, biotech: 1010, fusion: 155.0, milestone: 'Programmable In-Vivo Epigenetic Gene Therapy' },
  { year: '2030E', ai: 1550, quantum: 290.0, biotech: 1250, fusion: 220.0, milestone: 'Multi-Trillion Dollar Autonomous Agent Economy' },
];

export const ANNUAL_INVESTMENT_VELOCITY = [
  { year: '2020', ai: 42, quantum: 1.4, biotech: 68, fusion: 1.2 },
  { year: '2021', ai: 68, quantum: 3.2, biotech: 88, fusion: 2.8 },
  { year: '2022', ai: 82, quantum: 5.1, biotech: 92, fusion: 3.9 },
  { year: '2023', ai: 115, quantum: 8.4, biotech: 104, fusion: 5.4 },
  { year: '2024', ai: 165, quantum: 14.2, biotech: 128, fusion: 8.9 },
  { year: '2025E', ai: 210, quantum: 22.0, biotech: 155, fusion: 14.2 },
  { year: '2026E', ai: 275, quantum: 33.5, biotech: 190, fusion: 21.0 },
];

type ChartViewType = 'area' | 'bar' | 'line';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
    dataKey: string;
  }>;
  label?: string;
}

const CustomChartTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (!active || !payload || !payload.length) return null;

  const currentPoint = SECTOR_GROWTH_DATA.find((d) => d.year === label);

  return (
    <div className="rounded-xl border border-white/15 bg-[#090a14]/95 p-3.5 shadow-2xl backdrop-blur-md text-xs space-y-2 min-w-[210px]">
      <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
        <span className="font-bold text-white font-mono text-sm">{label}</span>
        <span className="text-[10px] text-cyan-400 font-medium">Market Est. ($B)</span>
      </div>

      <div className="space-y-1.5 font-mono">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-slate-300 capitalize text-[11px] font-sans">
                {entry.name === 'ai'
                  ? 'AI & Autonomous'
                  : entry.name === 'quantum'
                    ? 'Quantum Computing'
                    : entry.name === 'biotech'
                      ? 'Biotechnology'
                      : 'Fusion & Clean Energy'}
                :
              </span>
            </div>
            <span className="font-bold text-white text-[11px]">
              ${Number(entry.value).toLocaleString()}B
            </span>
          </div>
        ))}
      </div>

      {currentPoint?.milestone && (
        <div className="border-t border-white/10 pt-2 text-[10px] text-slate-300 font-sans">
          <span className="text-amber-400 font-semibold block">Landmark Catalyst:</span>
          <span>{currentPoint.milestone}</span>
        </div>
      )}
    </div>
  );
};

export function TechTrendsDashboard({
  worldId,
}: {
  worldId?: string;
}) {
  const { launchIrMediaRoom, createPost, showToast } = useBlip();

  const [chartType, setChartType] = useState<ChartViewType>('area');
  const [selectedMilestoneYear, setSelectedMilestoneYear] = useState<string>('2024');

  // Sector Visibility Toggles
  const [visibleSectors, setVisibleSectors] = useState({
    ai: true,
    quantum: true,
    biotech: true,
    fusion: true,
  });

  const toggleSector = (sector: keyof typeof visibleSectors) => {
    setVisibleSectors((prev) => ({
      ...prev,
      [sector]: !prev[sector],
    }));
  };

  const activeMilestone = useMemo(
    () => SECTOR_GROWTH_DATA.find((d) => d.year === selectedMilestoneYear) ?? SECTOR_GROWTH_DATA[4],
    [selectedMilestoneYear]
  );

  const handleShareChart = () => {
    createPost({
      mediaType: 'text',
      mediaUrl: null,
      caption: `📊 Deep Tech Sector Growth Trends (2020–2030E)\n\n• Artificial Intelligence: $298B (2024) ➔ $1.55T (2030E) · +39.4% CAGR\n• Quantum Computing: $24.5B (2024) ➔ $290B (2030E) · +48.6% CAGR\n• Biotechnology & Genomics: $310B (2024) ➔ $1.25T (2030E) · +26.8% CAGR\n• Clean Fusion Energy: $15.5B (2024) ➔ $220B (2030E) · +42.1% CAGR\n\nInteractive visualization powered by Recharts on BLIP STRATA.`,
      hashtags: ['TechTrends', 'ArtificialIntelligence', 'QuantumComputing', 'Biotechnology', 'DataViz'],
      audience: 'public',
      worldId,
    });
    showToast('Shared Technology Growth Trends to BLIP feed');
  };

  const handleLaunchTrendsRoom = () => {
    launchIrMediaRoom({
      title: 'Global Tech Sector Growth & Capex Analysis',
      category: 'discuss',
      description:
        'Analyzing exponential market expansion across AI, Quantum Computing, Biotechnology, and Clean Fusion. Live charting session in IR Tech.',
      stageLabel: 'Tech Growth Trends & Market Dynamics',
    });
    showToast('Launching IR Room: Tech Growth Trends');
  };

  return (
    <div className="space-y-6">
      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* AI Card */}
        <div
          onClick={() => toggleSector('ai')}
          className={cn(
            'rounded-2xl border p-4 transition-all cursor-pointer space-y-2',
            visibleSectors.ai
              ? 'border-cyan-500/40 bg-gradient-to-br from-cyan-950/30 to-[#0e1224] shadow-md shadow-cyan-950/20'
              : 'border-slate-200/60 dark:border-white/[0.06] bg-slate-100/50 dark:bg-white/[0.02] opacity-50'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-600 dark:text-cyan-400">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Artificial Intelligence</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-cyan-500 bg-cyan-500/15 rounded-md px-1.5 py-0.5">
              +39.4% CAGR
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">2030E Projected Market</span>
            <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              $1.55 Trillion
            </p>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            Trillion-parameter agents, multimodal foundation models &amp; sovereign compute infrastructure.
          </p>
        </div>

        {/* Quantum Computing Card */}
        <div
          onClick={() => toggleSector('quantum')}
          className={cn(
            'rounded-2xl border p-4 transition-all cursor-pointer space-y-2',
            visibleSectors.quantum
              ? 'border-purple-500/40 bg-gradient-to-br from-purple-950/30 to-[#120e24] shadow-md shadow-purple-950/20'
              : 'border-slate-200/60 dark:border-white/[0.06] bg-slate-100/50 dark:bg-white/[0.02] opacity-50'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-purple-600 dark:text-purple-400">
              <Cpu className="h-3.5 w-3.5" />
              <span>Quantum Computing</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-purple-400 bg-purple-500/15 rounded-md px-1.5 py-0.5">
              +48.6% CAGR
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">2030E Projected Market</span>
            <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              $290 Billion
            </p>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            Fastest accelerating sector; below-threshold QEC (Willow) enabling molecular simulation.
          </p>
        </div>

        {/* Biotechnology Card */}
        <div
          onClick={() => toggleSector('biotech')}
          className={cn(
            'rounded-2xl border p-4 transition-all cursor-pointer space-y-2',
            visibleSectors.biotech
              ? 'border-emerald-500/40 bg-gradient-to-br from-emerald-950/30 to-[#0e1f18] shadow-md shadow-emerald-950/20'
              : 'border-slate-200/60 dark:border-white/[0.06] bg-slate-100/50 dark:bg-white/[0.02] opacity-50'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <Dna className="h-3.5 w-3.5" />
              <span>Biotech &amp; Genomics</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-emerald-400 bg-emerald-500/15 rounded-md px-1.5 py-0.5">
              +26.8% CAGR
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">2030E Projected Market</span>
            <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              $1.25 Trillion
            </p>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            Approved CRISPR-Cas9 curative medicines (Casgevy), synthetic biology &amp; AI-driven drug synthesis.
          </p>
        </div>

        {/* Clean Fusion & Energy Card */}
        <div
          onClick={() => toggleSector('fusion')}
          className={cn(
            'rounded-2xl border p-4 transition-all cursor-pointer space-y-2',
            visibleSectors.fusion
              ? 'border-amber-500/40 bg-gradient-to-br from-amber-950/30 to-[#1e170e] shadow-md shadow-amber-950/20'
              : 'border-slate-200/60 dark:border-white/[0.06] bg-slate-100/50 dark:bg-white/[0.02] opacity-50'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <Zap className="h-3.5 w-3.5" />
              <span>Fusion &amp; Clean Energy</span>
            </span>
            <span className="font-mono text-[10px] font-bold text-amber-400 bg-amber-500/15 rounded-md px-1.5 py-0.5">
              +42.1% CAGR
            </span>
          </div>
          <div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">2030E Projected Market</span>
            <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              $220 Billion
            </p>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
            20-Tesla HTS magnets (SPARC), ceramic solid-state lithium batteries &amp; commercial baseload clean power.
          </p>
        </div>
      </div>

      {/* Main Interactive Recharts Canvas Section */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.09] bg-white dark:bg-[#0c0d18] p-5 sm:p-6 space-y-5">
        {/* Chart Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-white/[0.07] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan-500 animate-pulse" />
              <h3 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                Technological Market Trajectory &amp; Capex Acceleration
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visualizing the transition from early laboratory breakthroughs to multi-hundred-billion dollar global industries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Chart Type Selector */}
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] p-1 text-xs">
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors',
                  chartType === 'area'
                    ? 'bg-cyan-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <Activity className="h-3.5 w-3.5" />
                <span>Market Size</span>
              </button>

              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors',
                  chartType === 'bar'
                    ? 'bg-cyan-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Venture Velocity</span>
              </button>

              <button
                type="button"
                onClick={() => setChartType('line')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors',
                  chartType === 'line'
                    ? 'bg-cyan-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                )}
              >
                <LineChartIcon className="h-3.5 w-3.5" />
                <span>Growth Slopes</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleLaunchTrendsRoom}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors"
            >
              <Radio className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Debate Data in IR</span>
            </button>

            <button
              type="button"
              onClick={handleShareChart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>
          </div>
        </div>

        {/* Recharts Canvas */}
        <div className="w-full h-80 sm:h-96 min-h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart
                data={SECTOR_GROWTH_DATA}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="aiGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="biotechGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="quantumGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="fusionGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis
                  dataKey="year"
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  dy={6}
                />
                <YAxis
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  tickFormatter={(val) => `$${val}B`}
                />
                <Tooltip content={<CustomChartTooltip />} />

                {visibleSectors.ai && (
                  <Area
                    type="monotone"
                    dataKey="ai"
                    name="ai"
                    stroke="#06b6d4"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#aiGradient)"
                  />
                )}
                {visibleSectors.biotech && (
                  <Area
                    type="monotone"
                    dataKey="biotech"
                    name="biotech"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#biotechGradient)"
                  />
                )}
                {visibleSectors.quantum && (
                  <Area
                    type="monotone"
                    dataKey="quantum"
                    name="quantum"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#quantumGradient)"
                  />
                )}
                {visibleSectors.fusion && (
                  <Area
                    type="monotone"
                    dataKey="fusion"
                    name="fusion"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#fusionGradient)"
                  />
                )}
              </AreaChart>
            ) : chartType === 'bar' ? (
              <BarChart
                data={ANNUAL_INVESTMENT_VELOCITY}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={11} tickLine={false} dy={6} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(val) => `$${val}B`} />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  wrapperStyle={{ paddingTop: '10px', fontSize: '11px' }}
                  formatter={(val) => (
                    <span className="text-slate-300 font-sans capitalize">
                      {val === 'ai' ? 'AI Capex' : val === 'quantum' ? 'Quantum VC' : val === 'biotech' ? 'Bio Inflow' : 'Fusion Funding'}
                    </span>
                  )}
                />
                {visibleSectors.ai && <Bar dataKey="ai" fill="#06b6d4" radius={[4, 4, 0, 0]} />}
                {visibleSectors.biotech && <Bar dataKey="biotech" fill="#10b981" radius={[4, 4, 0, 0]} />}
                {visibleSectors.quantum && <Bar dataKey="quantum" fill="#8b5cf6" radius={[4, 4, 0, 0]} />}
                {visibleSectors.fusion && <Bar dataKey="fusion" fill="#f59e0b" radius={[4, 4, 0, 0]} />}
              </BarChart>
            ) : (
              <LineChart
                data={SECTOR_GROWTH_DATA}
                margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={11} tickLine={false} dy={6} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(val) => `$${val}B`} />
                <Tooltip content={<CustomChartTooltip />} />
                {visibleSectors.ai && (
                  <Line
                    type="monotone"
                    dataKey="ai"
                    stroke="#06b6d4"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#06b6d4' }}
                    activeDot={{ r: 7 }}
                  />
                )}
                {visibleSectors.biotech && (
                  <Line
                    type="monotone"
                    dataKey="biotech"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#10b981' }}
                    activeDot={{ r: 7 }}
                  />
                )}
                {visibleSectors.quantum && (
                  <Line
                    type="monotone"
                    dataKey="quantum"
                    stroke="#8b5cf6"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#8b5cf6' }}
                    activeDot={{ r: 7 }}
                  />
                )}
                {visibleSectors.fusion && (
                  <Line
                    type="monotone"
                    dataKey="fusion"
                    stroke="#f59e0b"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#f59e0b' }}
                    activeDot={{ r: 7 }}
                  />
                )}
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>

        {/* Timeline Milestones Explorer */}
        <div className="pt-2 border-t border-slate-200/80 dark:border-white/[0.07] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-cyan-500" />
              <span>Timeline Catalyst Explorer (Click any year to inspect milestone):</span>
            </span>
            <span className="font-mono text-xs text-cyan-500 font-semibold">
              Selected: {selectedMilestoneYear}
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {SECTOR_GROWTH_DATA.map((d) => (
              <button
                key={d.year}
                type="button"
                onClick={() => setSelectedMilestoneYear(d.year)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0',
                  selectedMilestoneYear === d.year
                    ? 'bg-cyan-500 text-white font-bold shadow-sm'
                    : 'bg-slate-100 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/[0.08]'
                )}
              >
                {d.year}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-cyan-500/25 bg-cyan-950/20 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <span className="text-[10px] uppercase font-bold tracking-wider text-cyan-400">
                {activeMilestone.year} Technological Inflection Point
              </span>
              <p className="font-semibold text-slate-900 dark:text-white text-sm">
                {activeMilestone.milestone}
              </p>
            </div>
            <div className="flex items-center gap-3 font-mono text-[11px] shrink-0 text-slate-300">
              <span>AI: <strong className="text-cyan-400">${activeMilestone.ai}B</strong></span>
              <span>·</span>
              <span>Quantum: <strong className="text-purple-400">${activeMilestone.quantum}B</strong></span>
              <span>·</span>
              <span>Biotech: <strong className="text-emerald-400">${activeMilestone.biotech}B</strong></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
