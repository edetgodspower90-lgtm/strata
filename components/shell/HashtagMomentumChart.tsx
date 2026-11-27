'use client';

import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import type { MomentumDataPoint } from '@/lib/hashtag-analytics-engine';
import { cn } from '@/lib/utils';

interface HashtagMomentumChartProps {
  tag: string;
  data: MomentumDataPoint[];
  peakHourLabel: string;
  reducedMotion?: boolean;
}

const CHART_HEIGHT = 128;
const MARGIN = { top: 10, right: 8, bottom: 20, left: 6 };

export function HashtagMomentumChart({
  tag,
  data,
  peakHourLabel,
  reducedMotion = false,
}: HashtagMomentumChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gradientId = useId().replace(/:/g, '');

  const [containerWidth, setContainerWidth] = useState<number>(272);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateWidth = () => {
      const next = Math.max(200, Math.floor(el.getBoundingClientRect().width));
      setContainerWidth((prev) => (prev === next ? prev : next));
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const innerWidth = Math.max(120, containerWidth - MARGIN.left - MARGIN.right);
  const innerHeight = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;

  const { xScale, yScale, linePath, areaPath, yTicks } = useMemo(() => {
    if (data.length === 0) {
      const emptyX = d3.scaleLinear().domain([0, 23]).range([0, innerWidth]);
      const emptyY = d3.scaleLinear().domain([0, 100]).range([innerHeight, 0]);
      return {
        xScale: emptyX,
        yScale: emptyY,
        linePath: '',
        areaPath: '',
        yTicks: [0, 50, 100],
      };
    }

    const minVol = d3.min(data, (d) => d.volume) ?? 0;
    const maxVol = d3.max(data, (d) => d.volume) ?? 100;
    const padding = Math.max(10, Math.round((maxVol - minVol) * 0.18));

    const x = d3
      .scaleLinear()
      .domain([0, Math.max(1, data.length - 1)])
      .range([0, innerWidth]);

    const y = d3
      .scaleLinear()
      .domain([Math.max(0, minVol - padding), maxVol + padding])
      .nice(3)
      .range([innerHeight, 0]);

    const lineGenerator = d3
      .line<MomentumDataPoint>()
      .x((d) => x(d.hourIndex))
      .y((d) => y(d.volume))
      .curve(d3.curveMonotoneX);

    const areaGenerator = d3
      .area<MomentumDataPoint>()
      .x((d) => x(d.hourIndex))
      .y0(innerHeight)
      .y1((d) => y(d.volume))
      .curve(d3.curveMonotoneX);

    return {
      xScale: x,
      yScale: y,
      linePath: lineGenerator(data) ?? '',
      areaPath: areaGenerator(data) ?? '',
      yTicks: y.ticks(3),
    };
  }, [data, innerWidth, innerHeight]);

  // Animate stroke reveal on tag switch using D3 timer + easing when motion is enabled
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || reducedMotion) return;
    const node = svgEl.querySelector<SVGPathElement>('[data-momentum-line="true"]');
    if (!node || typeof node.getTotalLength !== 'function') return;
    const totalLength = node.getTotalLength();
    if (!totalLength || !Number.isFinite(totalLength)) return;

    const durationMs = 420;
    const interp = d3.interpolateNumber(totalLength, 0);
    node.style.strokeDasharray = `${totalLength} ${totalLength}`;
    node.style.strokeDashoffset = `${totalLength}`;

    const timer = d3.timer((elapsed) => {
      const t = Math.min(1, elapsed / durationMs);
      const eased = d3.easeCubicOut(t);
      node.style.strokeDashoffset = `${interp(eased)}`;
      if (t >= 1) {
        node.style.strokeDasharray = '';
        node.style.strokeDashoffset = '';
        timer.stop();
      }
    });

    return () => {
      timer.stop();
      node.style.strokeDasharray = '';
      node.style.strokeDashoffset = '';
    };
  }, [tag, reducedMotion]);

  const activeIndex = useMemo(() => {
    if (data.length === 0) return -1;
    if (hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < data.length) {
      return hoveredIndex;
    }
    return data.length - 1;
  }, [data.length, hoveredIndex]);

  const activePoint = activeIndex >= 0 ? data[activeIndex] : null;
  const activeX = activePoint ? xScale(activePoint.hourIndex) : 0;
  const activeY = activePoint ? yScale(activePoint.volume) : 0;

  const bisectHour = useMemo(
    () => d3.bisector<MomentumDataPoint, number>((d) => d.hourIndex).center,
    []
  );

  const handlePointerMove = (e: React.PointerEvent<SVGRectElement>) => {
    if (data.length === 0) return;
    const [mx] = d3.pointer(e, e.currentTarget);
    const domainVal = xScale.invert(mx);
    const idx = Math.max(0, Math.min(data.length - 1, bisectHour(data, domainVal)));
    setHoveredIndex(idx);
  };

  const handleKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (data.length === 0) return;
    const current = hoveredIndex ?? data.length - 1;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHoveredIndex(Math.max(0, current - 1));
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHoveredIndex(Math.min(data.length - 1, current + 1));
    } else if (e.key === 'Escape') {
      setHoveredIndex(null);
    }
  };

  const xAxisMarkers = useMemo(() => {
    if (data.length < 2) return [];
    const midIdx = Math.floor((data.length - 1) / 2);
    return [
      { idx: 0, label: '-24h', anchor: 'start' as const },
      { idx: midIdx, label: data[midIdx]?.hourLabel ?? '-12h', anchor: 'middle' as const },
      { idx: data.length - 1, label: 'Now', anchor: 'end' as const },
    ];
  }, [data]);

  return (
    <div ref={containerRef} className="w-full select-none">
      {/* Interactive Readout Row */}
      <div className="flex items-baseline justify-between gap-2 mb-1.5 text-[11px]">
        <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 min-w-0">
          <span className="font-medium text-slate-500 dark:text-slate-400">
            {hoveredIndex !== null ? 'Selected' : '24h Momentum'}
          </span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
            ·
          </span>
          <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
            {activePoint ? activePoint.hourLabel : 'Now'}
          </span>
          <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
            ·
          </span>
          <span className="text-slate-500 dark:text-slate-400 truncate">
            Peak {peakHourLabel}
          </span>
        </div>

        {activePoint ? (
          <div className="flex items-center gap-1.5 shrink-0 font-mono-tabular">
            <span className="font-semibold text-slate-900 dark:text-white">
              {activePoint.volume.toLocaleString()}/hr
            </span>
            <span
              className={cn(
                'font-semibold',
                activePoint.velocityPct >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              )}
            >
              {activePoint.velocityPct >= 0 ? '+' : ''}
              {activePoint.velocityPct}%
            </span>
          </div>
        ) : null}
      </div>

      {/* D3 SVG Canvas */}
      <svg
        ref={svgRef}
        width={containerWidth}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${containerWidth} ${CHART_HEIGHT}`}
        role="img"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onBlur={() => setHoveredIndex(null)}
        aria-label={`24-hour momentum line chart for hashtag #${tag}. Use left and right arrow keys to inspect hourly volumes.`}
        className="block w-full overflow-visible rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400/70"
      >
        <defs>
          <linearGradient id={`stroke-${gradientId}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="55%" stopColor="#c084fc" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id={`area-${gradientId}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.32" />
            <stop offset="70%" stopColor="#6366f1" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
          {/* Horizontal dashed reference gridlines */}
          {yTicks.map((tickVal) => {
            const yPos = yScale(tickVal);
            return (
              <line
                key={tickVal}
                x1={0}
                x2={innerWidth}
                y1={yPos}
                y2={yPos}
                stroke="currentColor"
                strokeDasharray="2 3"
                className="text-slate-200 dark:text-white/[0.08]"
              />
            );
          })}

          {/* Shaded area under curve */}
          {areaPath ? (
            <path d={areaPath} fill={`url(#area-${gradientId})`} />
          ) : null}

          {/* D3 Momentum Line */}
          {linePath ? (
            <path
              data-momentum-line="true"
              d={linePath}
              fill="none"
              stroke={`url(#stroke-${gradientId})`}
              strokeWidth={2.25}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {/* Crosshair & Active Data Point Indicator */}
          {activePoint ? (
            <g className="pointer-events-none">
              <line
                x1={activeX}
                x2={activeX}
                y1={0}
                y2={innerHeight}
                stroke="#a78bfa"
                strokeOpacity={hoveredIndex !== null ? 0.65 : 0.25}
                strokeDasharray="2 2"
              />
              <circle
                cx={activeX}
                cy={activeY}
                r={6}
                fill="#8b5cf6"
                fillOpacity={0.22}
              />
              <circle
                cx={activeX}
                cy={activeY}
                r={3.25}
                fill="#38bdf8"
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            </g>
          ) : null}

          {/* Subtle X-axis Time Labels */}
          {xAxisMarkers.map((m) => (
            <text
              key={m.label}
              x={xScale(m.idx)}
              y={innerHeight + 14}
              textAnchor={m.anchor}
              className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono-tabular"
            >
              {m.label}
            </text>
          ))}

          {/* Interactive D3 Pointer Capture Layer */}
          <rect
            x={0}
            y={0}
            width={innerWidth}
            height={innerHeight}
            fill="transparent"
            className="cursor-crosshair"
            onPointerMove={handlePointerMove}
            onPointerDown={handlePointerMove}
            onPointerLeave={() => setHoveredIndex(null)}
          />
        </g>
      </svg>
    </div>
  );
}
