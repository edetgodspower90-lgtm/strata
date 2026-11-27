export type MovieGenreFilter =
  | 'all'
  | 'action'
  | 'scifi'
  | 'drama'
  | 'comedy'
  | 'animation';

export interface RankedMovie {
  id: string;
  rank: number;
  title: string;
  genre: string;
  price: string;
  releaseDate: string;
  summary: string;
  posterUrl: string | null;
  previewVideoUrl: string | null;
  externalUrl: string;
  director: string;
  provider: 'Apple iTunes Movie Charts';
}

export interface CinemaMoviesPayload {
  movies: RankedMovie[];
  genres: string[];
  providers: string[];
  fetchedAt: string;
}

interface ItunesMovieLinkRaw {
  attributes?: {
    href?: string;
    rel?: string;
    title?: string;
    type?: string;
    'im:assetType'?: string;
  };
}

interface ItunesMovieEntryRaw {
  id?: { attributes?: { 'im:id'?: string } };
  'im:name'?: { label?: string };
  'im:image'?: Array<{ label?: string }>;
  'im:price'?: { label?: string };
  'im:contentType'?: { attributes?: { label?: string } };
  category?: { attributes?: { label?: string; term?: string } };
  'im:releaseDate'?: { label?: string; attributes?: { label?: string } };
  summary?: { label?: string };
  'im:artist'?: { label?: string };
  link?: ItunesMovieLinkRaw[] | ItunesMovieLinkRaw;
}

let cachedMovies: { data: RankedMovie[]; genres: string[]; expiresAt: number } | null = null;

export async function fetchTopMovies(forceRefresh = false): Promise<CinemaMoviesPayload> {
  const now = Date.now();
  if (!forceRefresh && cachedMovies && cachedMovies.expiresAt > now) {
    return {
      movies: cachedMovies.data,
      genres: cachedMovies.genres,
      providers: ['Apple iTunes Movie Charts'],
      fetchedAt: new Date().toISOString(),
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch('https://itunes.apple.com/us/rss/topmovies/limit=25/json', {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`iTunes Movies RSS returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as {
      feed?: { entry?: ItunesMovieEntryRaw[] };
    };
    const entries = Array.isArray(json.feed?.entry) ? json.feed.entry : [];

    const movies: RankedMovie[] = entries.map((entry, idx) => {
      const images = Array.isArray(entry['im:image']) ? entry['im:image'] : [];
      const posterUrl = images[images.length - 1]?.label || images[0]?.label || null;
      const title = entry['im:name']?.label?.trim() || 'Untitled Movie';
      const genre = entry.category?.attributes?.label?.trim() || 'Cinema';
      const price = entry['im:price']?.label?.trim() || '$14.99';
      const releaseLabel =
        entry['im:releaseDate']?.attributes?.label ||
        entry['im:releaseDate']?.label?.slice(0, 10) ||
        '2026';
      const summary =
        entry.summary?.label?.trim() ||
        'Top trending cinematic release featured globally on digital film charts.';
      const director = entry['im:artist']?.label?.trim() || 'Featured Filmmaker';

      const links = Array.isArray(entry.link)
        ? entry.link
        : entry.link
          ? [entry.link]
          : [];
      const externalUrl =
        links.find((l) => l.attributes?.rel === 'alternate')?.attributes?.href ||
        links[0]?.attributes?.href ||
        'https://tv.apple.com';

      const previewVideoUrl =
        links.find(
          (l) =>
            l.attributes?.rel === 'enclosure' ||
            l.attributes?.['im:assetType'] === 'preview'
        )?.attributes?.href || null;

      return {
        id: `movie-${entry.id?.attributes?.['im:id'] ?? idx}`,
        rank: idx + 1,
        title,
        genre,
        price,
        releaseDate: releaseLabel,
        summary,
        posterUrl,
        previewVideoUrl,
        externalUrl,
        director,
        provider: 'Apple iTunes Movie Charts',
      };
    });

    const uniqueGenres = Array.from(new Set(movies.map((m) => m.genre))).sort();

    if (movies.length > 0) {
      cachedMovies = {
        data: movies,
        genres: uniqueGenres,
        expiresAt: now + 300_000,
      };
    }

    return {
      movies,
      genres: uniqueGenres,
      providers: ['Apple iTunes Movie Charts'],
      fetchedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timeout);
  }
}
