export type MusicGenreId =
  | 'all'
  | 'pop'
  | 'hiphop'
  | 'afrobeats'
  | 'rnb'
  | 'electronic'
  | 'dance'
  | 'rock'
  | 'alternative'
  | 'latin'
  | 'jazz'
  | 'classical';

export interface MusicGenreConfig {
  id: MusicGenreId;
  name: string;
  deezerId: number;
  itunesGenreId?: number;
}

export const MUSIC_GENRES: MusicGenreConfig[] = [
  { id: 'all', name: 'All Genres', deezerId: 0 },
  { id: 'pop', name: 'Pop', deezerId: 132, itunesGenreId: 14 },
  { id: 'hiphop', name: 'Hip-Hop & Rap', deezerId: 116, itunesGenreId: 18 },
  { id: 'afrobeats', name: 'Afrobeats & African', deezerId: 2, itunesGenreId: 19 },
  { id: 'rnb', name: 'R&B & Soul', deezerId: 165, itunesGenreId: 15 },
  { id: 'electronic', name: 'Electronic', deezerId: 106, itunesGenreId: 7 },
  { id: 'dance', name: 'Dance', deezerId: 113, itunesGenreId: 17 },
  { id: 'rock', name: 'Rock', deezerId: 152, itunesGenreId: 21 },
  { id: 'alternative', name: 'Alternative', deezerId: 85, itunesGenreId: 20 },
  { id: 'latin', name: 'Latin', deezerId: 197, itunesGenreId: 12 },
  { id: 'jazz', name: 'Jazz', deezerId: 129, itunesGenreId: 11 },
  { id: 'classical', name: 'Classical', deezerId: 98, itunesGenreId: 5 },
];

export interface RankedTrack {
  id: string;
  rank: number;
  title: string;
  artist: string;
  album: string;
  coverUrl: string | null;
  previewUrl: string | null;
  externalUrl: string;
  durationSeconds: number;
  chartScore: number | null;
  explicit: boolean;
  genreId: MusicGenreId;
  genreName: string;
  provider: 'Deezer Charts' | 'Apple iTunes RSS';
}

export interface GenreRankingItem {
  rank: number;
  id: Exclude<MusicGenreId, 'all'>;
  name: string;
  chartIndex: number;
  topTrackTitle: string;
  topTrackArtist: string;
  topTrackCover: string | null;
  topTrackPreviewUrl: string | null;
  topTrackExternalUrl: string | null;
  trackCount: number;
}

export interface MusicChartsPayload {
  activeGenre: MusicGenreId;
  activeGenreName: string;
  tracks: RankedTrack[];
  genreRankings: GenreRankingItem[];
  providers: string[];
  fetchedAt: string;
}

interface DeezerTrackRaw {
  id?: number;
  title?: string;
  link?: string;
  duration?: number;
  rank?: number;
  explicit_lyrics?: boolean;
  preview?: string;
  position?: number;
  artist?: {
    name?: string;
  };
  album?: {
    title?: string;
    cover_medium?: string;
    cover_big?: string;
  };
}

interface ItunesLinkRaw {
  attributes?: { href?: string; rel?: string };
}

interface ItunesEntryRaw {
  id?: { attributes?: { 'im:id'?: string } };
  'im:name'?: { label?: string };
  'im:artist'?: { label?: string };
  'im:collection'?: { 'im:name'?: { label?: string } };
  'im:image'?: Array<{ label?: string }>;
  link?: ItunesLinkRaw[] | ItunesLinkRaw;
}

const RANKED_GENRE_LIST = MUSIC_GENRES.filter(
  (g): g is MusicGenreConfig & { id: Exclude<MusicGenreId, 'all'> } =>
    g.id !== 'all'
);

let cachedRankings: { data: GenreRankingItem[]; expiresAt: number } | null = null;
const cachedCharts = new Map<
  MusicGenreId,
  { tracks: RankedTrack[]; providers: string[]; expiresAt: number }
>();

async function fetchDeezerGenreTracks(
  genre: MusicGenreConfig,
  limit = 15
): Promise<RankedTrack[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(
      `https://api.deezer.com/chart/${genre.deezerId}/tracks?limit=${limit}`,
      {
        cache: 'no-store',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      }
    );
    if (!res.ok) {
      throw new Error(`Deezer returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      data?: DeezerTrackRaw[];
      error?: { message?: string };
    };
    if (json.error) {
      throw new Error(json.error.message || 'Deezer API error');
    }
    const items = Array.isArray(json.data) ? json.data : [];
    return items.map((t, idx) => ({
      id: `dz-${genre.id}-${t.id ?? idx}`,
      rank: typeof t.position === 'number' && t.position > 0 ? t.position : idx + 1,
      title: t.title?.trim() || 'Untitled Track',
      artist: t.artist?.name?.trim() || 'Unknown Artist',
      album: t.album?.title?.trim() || genre.name,
      coverUrl: t.album?.cover_medium || t.album?.cover_big || null,
      previewUrl: t.preview || null,
      externalUrl: t.link || `https://www.deezer.com/track/${t.id ?? ''}`,
      durationSeconds: typeof t.duration === 'number' ? t.duration : 0,
      chartScore: typeof t.rank === 'number' ? t.rank : null,
      explicit: Boolean(t.explicit_lyrics),
      genreId: genre.id,
      genreName: genre.name,
      provider: 'Deezer Charts',
    }));
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchItunesFallbackTracks(
  genre: MusicGenreConfig,
  limit = 15
): Promise<RankedTrack[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const genreSegment = genre.itunesGenreId
      ? `/genre=${genre.itunesGenreId}`
      : '';
    const res = await fetch(
      `https://itunes.apple.com/us/rss/topsongs/limit=${limit}${genreSegment}/json`,
      {
        cache: 'no-store',
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    if (!res.ok) {
      throw new Error(`iTunes RSS returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      feed?: { entry?: ItunesEntryRaw[] };
    };
    const entries = Array.isArray(json.feed?.entry) ? json.feed.entry : [];
    return entries.map((entry, idx) => {
      const images = Array.isArray(entry['im:image']) ? entry['im:image'] : [];
      const largestImage = images[images.length - 1]?.label || null;
      const links = Array.isArray(entry.link)
        ? entry.link
        : entry.link
          ? [entry.link]
          : [];
      const altLink =
        links.find((l) => l.attributes?.rel === 'alternate')?.attributes?.href ||
        links[0]?.attributes?.href ||
        'https://music.apple.com';

      return {
        id: `it-${genre.id}-${entry.id?.attributes?.['im:id'] ?? idx}`,
        rank: idx + 1,
        title: entry['im:name']?.label?.trim() || 'Untitled Track',
        artist: entry['im:artist']?.label?.trim() || 'Unknown Artist',
        album: entry['im:collection']?.['im:name']?.label?.trim() || genre.name,
        coverUrl: largestImage,
        previewUrl: null,
        externalUrl: altLink,
        durationSeconds: 0,
        chartScore: null,
        explicit: false,
        genreId: genre.id,
        genreName: genre.name,
        provider: 'Apple iTunes RSS',
      };
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchGenreTracksWithFallback(
  genre: MusicGenreConfig,
  limit = 15
): Promise<RankedTrack[]> {
  try {
    const deezerTracks = await fetchDeezerGenreTracks(genre, limit);
    if (deezerTracks.length > 0) return deezerTracks;
  } catch {
    // Fall back to Apple iTunes RSS below
  }
  return fetchItunesFallbackTracks(genre, limit);
}

async function computeGenreRankings(forceRefresh: boolean): Promise<GenreRankingItem[]> {
  const now = Date.now();
  if (!forceRefresh && cachedRankings && cachedRankings.expiresAt > now) {
    return cachedRankings.data;
  }

  const results = await Promise.allSettled(
    RANKED_GENRE_LIST.map(async (genre) => {
      const tracks = await fetchDeezerGenreTracks(genre, 5);
      const validScores = tracks
        .map((t) => t.chartScore)
        .filter((s): s is number => typeof s === 'number' && s > 0);
      const avgScore =
        validScores.length > 0
          ? Math.round(
              validScores.reduce((acc, s) => acc + s, 0) / validScores.length
            )
          : 0;
      const top = tracks[0];
      return {
        id: genre.id,
        name: genre.name,
        chartIndex: avgScore,
        topTrackTitle: top?.title || 'Unavailable',
        topTrackArtist: top?.artist || '—',
        topTrackCover: top?.coverUrl || null,
        topTrackPreviewUrl: top?.previewUrl || null,
        topTrackExternalUrl: top?.externalUrl || null,
        trackCount: tracks.length,
      };
    })
  );

  const items: Omit<GenreRankingItem, 'rank'>[] = [];
  for (const res of results) {
    if (res.status === 'fulfilled' && res.value.trackCount > 0) {
      items.push(res.value);
    }
  }

  items.sort((a, b) => b.chartIndex - a.chartIndex);

  const ranked: GenreRankingItem[] = items.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  if (ranked.length > 0) {
    cachedRankings = { data: ranked, expiresAt: now + 120_000 };
  }

  return ranked;
}

export async function fetchMusicCharts(
  genreParam = 'all',
  forceRefresh = false
): Promise<MusicChartsPayload> {
  const normalized = genreParam.toLowerCase() as MusicGenreId;
  const genreConfig =
    MUSIC_GENRES.find((g) => g.id === normalized) ?? MUSIC_GENRES[0];

  const now = Date.now();
  const cachedChart = cachedCharts.get(genreConfig.id);

  const [tracksResult, genreRankings] = await Promise.all([
    !forceRefresh && cachedChart && cachedChart.expiresAt > now
      ? Promise.resolve(cachedChart.tracks)
      : fetchGenreTracksWithFallback(genreConfig, 15),
    computeGenreRankings(forceRefresh),
  ]);

  if (tracksResult.length === 0 && genreRankings.length === 0) {
    throw new Error('Live music chart feeds are temporarily unreachable.');
  }

  const providers = Array.from(
    new Set(
      tracksResult.length > 0
        ? tracksResult.map((t) => t.provider)
        : ['Deezer Charts']
    )
  );

  if (tracksResult.length > 0) {
    cachedCharts.set(genreConfig.id, {
      tracks: tracksResult,
      providers,
      expiresAt: now + 45_000,
    });
  }

  return {
    activeGenre: genreConfig.id,
    activeGenreName: genreConfig.name,
    tracks: tracksResult,
    genreRankings,
    providers,
    fetchedAt: new Date().toISOString(),
  };
}
