import type { BlipPost } from '@/types/blip';

export interface MomentumDataPoint {
  hourIndex: number; // 0 (24h ago) .. 23 (now)
  hourLabel: string; // e.g., "00:00", "Now"
  volume: number; // Mentions in that hour
  velocityPct: number; // Hour-over-hour % change
}

export interface HashtagPerformanceMetric {
  tag: string;
  category: string;
  mentions24h: number;
  postsPerMinute: number;
  velocityPct: number;
  peakHourLabel: string;
  hourlyMomentum: MomentumDataPoint[];
  lastUpdated: string;
}

export interface HashtagAnalyticsSnapshot {
  topics: HashtagPerformanceMetric[];
  topTag: HashtagPerformanceMetric | null;
  totalAnalyzedEvents: number;
  generatedAt: string;
}

interface BaselineTagSeed {
  tag: string;
  category: string;
  base24h: number;
  baseRatePerMin: number;
  baseVelocity: number;
  curveShape: 'surge' | 'wave' | 'steady' | 'late-spike' | 'climb';
}

const BASELINE_TAG_SEEDS: BaselineTagSeed[] = [
  {
    tag: 'BLIPLaunch',
    category: 'Platform',
    base24h: 15240,
    baseRatePerMin: 18.4,
    baseVelocity: 42.8,
    curveShape: 'surge',
  },
  {
    tag: 'AnimeForever',
    category: 'Anime',
    base24h: 11830,
    baseRatePerMin: 13.7,
    baseVelocity: 31.4,
    curveShape: 'wave',
  },
  {
    tag: 'ATOMIC',
    category: 'Creators',
    base24h: 8420,
    baseRatePerMin: 9.6,
    baseVelocity: 24.9,
    curveShape: 'late-spike',
  },
  {
    tag: 'IRRooms',
    category: 'Virtual Spaces',
    base24h: 5190,
    baseRatePerMin: 6.2,
    baseVelocity: 17.3,
    curveShape: 'climb',
  },
  {
    tag: 'STRATATech',
    category: 'Technology',
    base24h: 4740,
    baseRatePerMin: 5.1,
    baseVelocity: 11.6,
    curveShape: 'steady',
  },
  {
    tag: 'Football',
    category: 'Sports',
    base24h: 3890,
    baseRatePerMin: 4.3,
    baseVelocity: -3.2,
    curveShape: 'wave',
  },
];

function deterministicHash(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function build24HourMomentumCurve(
  seedKey: string,
  total24h: number,
  curveShape: BaselineTagSeed['curveShape'],
  tickPhase: number
): { points: MomentumDataPoint[]; peakHourLabel: string } {
  const hash = deterministicHash(seedKey);
  const now = new Date();
  const avgHourly = Math.max(24, total24h / 24);
  const rawWeights: number[] = [];

  for (let i = 0; i < 24; i += 1) {
    const progress = i / 23;
    const seedWave = Math.sin((i + (hash % 7)) * 0.65) * 0.14;
    const microJitter =
      Math.cos((i * 1.7 + tickPhase * 0.9 + (hash % 13)) * 1.3) * 0.06;

    let shapeMultiplier = 1;
    switch (curveShape) {
      case 'surge':
        shapeMultiplier = 0.42 + Math.pow(progress, 1.85) * 1.45;
        break;
      case 'late-spike':
        shapeMultiplier =
          0.62 +
          (i >= 18 ? Math.pow((i - 17) / 6, 1.5) * 1.35 : progress * 0.3);
        break;
      case 'wave':
        shapeMultiplier =
          0.78 + Math.sin(progress * Math.PI * 1.65) * 0.52 + progress * 0.35;
        break;
      case 'climb':
        shapeMultiplier = 0.55 + progress * 0.95;
        break;
      case 'steady':
      default:
        shapeMultiplier = 0.85 + progress * 0.3;
        break;
    }

    rawWeights.push(Math.max(0.18, shapeMultiplier + seedWave + microJitter));
  }

  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0) || 1;
  let peakVolume = -1;
  let peakHourLabel = 'Now';

  const points: MomentumDataPoint[] = rawWeights.map((weight, idx) => {
    const hoursAgo = 23 - idx;
    const slotTime = new Date(now.getTime() - hoursAgo * 3_600_000);
    const hourStr = String(slotTime.getHours()).padStart(2, '0');
    const hourLabel = hoursAgo === 0 ? 'Now' : `${hourStr}:00`;
    const volume = Math.max(
      12,
      Math.round((weight / weightSum) * avgHourly * 24)
    );

    if (volume > peakVolume) {
      peakVolume = volume;
      peakHourLabel = hourLabel;
    }

    return {
      hourIndex: idx,
      hourLabel,
      volume,
      velocityPct: 0,
    };
  });

  for (let i = 0; i < points.length; i += 1) {
    if (i === 0) {
      points[i].velocityPct = Number(
        ((points[i].volume / avgHourly - 1) * 18).toFixed(1)
      );
    } else {
      const prev = points[i - 1].volume || 1;
      points[i].velocityPct = Number(
        (((points[i].volume - prev) / prev) * 100).toFixed(1)
      );
    }
  }

  return { points, peakHourLabel };
}

/**
 * Simulated analytical engine computing real-time hashtag performance metrics
 * and 24-hour momentum curves by fusing live user posts with platform stream telemetry.
 */
export async function fetchSimulatedHashtagAnalytics(
  posts: BlipPost[],
  tickStep = 0
): Promise<HashtagAnalyticsSnapshot> {
  await new Promise((resolve) => setTimeout(resolve, tickStep === 0 ? 180 : 50));

  const postTagStats = new Map<
    string,
    { canonical: string; count: number; engagement: number }
  >();

  for (const post of posts) {
    if (post.reportedByMe) continue;
    const engagementWeight =
      1 +
      Math.round(
        post.likesCount * 0.02 +
          post.comments.length * 3 +
          post.sharesCount * 0.08
      );
    for (const rawTag of post.hashtags) {
      const clean = rawTag.replace(/^#+/, '').trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      const prev = postTagStats.get(key);
      if (prev) {
        prev.count += 1;
        prev.engagement += engagementWeight;
      } else {
        postTagStats.set(key, {
          canonical: clean,
          count: 1,
          engagement: engagementWeight,
        });
      }
    }
  }

  const topics: HashtagPerformanceMetric[] = [];
  const usedKeys = new Set<string>();
  const nowIso = new Date().toISOString();

  for (const seed of BASELINE_TAG_SEEDS) {
    const key = seed.tag.toLowerCase();
    usedKeys.add(key);
    const localStats = postTagStats.get(key);
    const liveDelta =
      Math.round(Math.sin(tickStep * 0.8 + (deterministicHash(key) % 10)) * 35) +
      tickStep * 4;
    const mentions24h = Math.max(
      100,
      seed.base24h + (localStats ? localStats.engagement : 0) + liveDelta
    );
    const rateJitter = Number(
      (Math.cos(tickStep * 0.7 + (deterministicHash(key) % 5)) * 0.6).toFixed(
        1
      )
    );
    const postsPerMinute = Math.max(
      0.4,
      Number(
        (
          seed.baseRatePerMin +
          (localStats?.count ?? 0) * 0.3 +
          rateJitter
        ).toFixed(1)
      )
    );
    const velocityPct = Number(
      (
        seed.baseVelocity +
        (localStats ? Math.min(12, localStats.count * 2.1) : 0) +
        Math.sin(tickStep * 0.55 + key.length) * 1.4
      ).toFixed(1)
    );

    const { points, peakHourLabel } = build24HourMomentumCurve(
      seed.tag,
      mentions24h,
      seed.curveShape,
      tickStep
    );

    topics.push({
      tag: seed.tag,
      category: seed.category,
      mentions24h,
      postsPerMinute,
      velocityPct,
      peakHourLabel,
      hourlyMomentum: points,
      lastUpdated: nowIso,
    });
  }

  for (const [key, stat] of postTagStats.entries()) {
    if (usedKeys.has(key)) continue;
    usedKeys.add(key);
    const mentions24h = 1200 + stat.engagement * 12 + tickStep * 3;
    const { points, peakHourLabel } = build24HourMomentumCurve(
      stat.canonical,
      mentions24h,
      'late-spike',
      tickStep
    );
    topics.push({
      tag: stat.canonical,
      category: 'Community',
      mentions24h,
      postsPerMinute: Number((1.8 + stat.count * 0.9).toFixed(1)),
      velocityPct: Number((18.5 + stat.count * 4.2).toFixed(1)),
      peakHourLabel,
      hourlyMomentum: points,
      lastUpdated: nowIso,
    });
  }

  topics.sort((a, b) => b.mentions24h - a.mentions24h);
  const topSix = topics.slice(0, 6);
  const totalAnalyzedEvents = topSix.reduce(
    (sum, item) => sum + item.mentions24h,
    0
  );

  return {
    topics: topSix,
    topTag: topSix[0] ?? null,
    totalAnalyzedEvents,
    generatedAt: nowIso,
  };
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return value.toLocaleString();
}
