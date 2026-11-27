import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface ScienceDispatchItem {
  id: string;
  title: string;
  summary: string;
  newsSite: string;
  url: string;
  imageUrl: string | null;
  publishedAt: string;
}

export interface UpcomingLaunchItem {
  id: string;
  name: string;
  provider: string;
  net: string;
  padLocation: string;
  status: string;
}

const FALLBACK_ARTICLES: ScienceDispatchItem[] = [
  {
    id: 'sf-1',
    title: 'Deep-Space Optical Relay Achieves Record Multi-Gigabit Downlink',
    summary:
      'Laser communications arrays positioned beyond lunar orbit demonstrate ultra-low-latency telemetry relay for upcoming robotic missions.',
    newsSite: 'BLIP Orbital Dispatch',
    url: 'https://science.nasa.gov/',
    imageUrl: null,
    publishedAt: new Date().toISOString(),
  },
  {
    id: 'sf-2',
    title: 'Webb Telescope Resolves Atmospheric Signatures Across Distant Exoplanets',
    summary:
      'Infrared spectroscopy reveals water vapor, methane bands, and dynamic thermal gradients on temperate sub-Neptune worlds.',
    newsSite: 'Astrophysics Frontier',
    url: 'https://webbtelescope.org/',
    imageUrl: null,
    publishedAt: new Date().toISOString(),
  },
  {
    id: 'sf-3',
    title: 'Next-Generation Reusable Heavy Lift Vehicle Completes Static Fire Campaign',
    summary:
      'Full-duration methalox engine test clears final orbital readiness milestone ahead of commercial payload deployment.',
    newsSite: 'Orbital Watch',
    url: 'https://www.nasa.gov/missions/',
    imageUrl: null,
    publishedAt: new Date().toISOString(),
  },
];

const FALLBACK_LAUNCHES: UpcomingLaunchItem[] = [
  {
    id: 'launch-1',
    name: 'Falcon 9 Block 5 · Starlink Group Mission',
    provider: 'SpaceX',
    net: new Date(Date.now() + 36 * 3600 * 1000).toISOString(),
    padLocation: 'Kennedy Space Center, FL',
    status: 'Go for Launch',
  },
  {
    id: 'launch-2',
    name: 'Electron · Orbital Telemetry Pathfinder',
    provider: 'Rocket Lab',
    net: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
    padLocation: 'Mahia Peninsula, NZ',
    status: 'Scheduled',
  },
];

let cache: {
  articles: ScienceDispatchItem[];
  launches: UpcomingLaunchItem[];
  fetchedAt: string;
  expiresAt: number;
} | null = null;

export async function GET(req: NextRequest) {
  const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';
  const now = Date.now();

  if (!forceRefresh && cache && cache.expiresAt > now) {
    return NextResponse.json({
      articles: cache.articles,
      launches: cache.launches,
      fetchedAt: cache.fetchedAt,
    });
  }

  let articles: ScienceDispatchItem[] = FALLBACK_ARTICLES;
  let launches: UpcomingLaunchItem[] = FALLBACK_LAUNCHES;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const [articlesRes, launchesRes] = await Promise.allSettled([
      fetch('https://api.spaceflightnewsapi.net/v4/articles/?limit=9', {
        signal: controller.signal,
        cache: 'no-store',
      }),
      fetch('https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=4', {
        signal: controller.signal,
        cache: 'no-store',
      }),
    ]);
    clearTimeout(timer);

    if (articlesRes.status === 'fulfilled' && articlesRes.value.ok) {
      const json = (await articlesRes.value.json()) as {
        results?: Array<{
          id: number;
          title: string;
          summary: string;
          news_site: string;
          url: string;
          image_url?: string | null;
          published_at: string;
        }>;
      };
      if (Array.isArray(json.results) && json.results.length > 0) {
        articles = json.results.map((a) => ({
          id: `snapi-${a.id}`,
          title: a.title,
          summary: a.summary,
          newsSite: a.news_site,
          url: a.url,
          imageUrl: a.image_url || null,
          publishedAt: a.published_at,
        }));
      }
    }

    if (launchesRes.status === 'fulfilled' && launchesRes.value.ok) {
      const json = (await launchesRes.value.json()) as {
        results?: Array<{
          id: string;
          name: string;
          net: string;
          launch_service_provider?: { name?: string };
          pad?: { location?: { name?: string } };
          status?: { abbrev?: string; name?: string };
        }>;
      };
      if (Array.isArray(json.results) && json.results.length > 0) {
        launches = json.results.map((l) => ({
          id: l.id,
          name: l.name,
          provider: l.launch_service_provider?.name || 'Orbital Provider',
          net: l.net,
          padLocation: l.pad?.location?.name || 'Launch Complex',
          status: l.status?.abbrev || l.status?.name || 'Scheduled',
        }));
      }
    }
  } catch {
    // fallback preserved
  }

  const fetchedAt = new Date().toISOString();
  cache = {
    articles,
    launches,
    fetchedAt,
    expiresAt: now + 10 * 60 * 1000,
  };

  return NextResponse.json({
    articles,
    launches,
    fetchedAt,
  });
}
