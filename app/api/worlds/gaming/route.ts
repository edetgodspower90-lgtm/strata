import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export interface GamingTitleItem {
  id: string;
  title: string;
  thumbnail: string;
  shortDescription: string;
  gameUrl: string;
  genre: string;
  platform: string;
  publisher: string;
  releaseDate: string;
}

const FALLBACK_GAMES: GamingTitleItem[] = [
  {
    id: 'ftg-540',
    title: 'Overwatch 2',
    thumbnail: 'https://www.freetogame.com/g/540/thumbnail.jpg',
    shortDescription:
      'Team-based hero shooter featuring 5v5 competitive arenas and seasonal hero abilities.',
    gameUrl: 'https://www.freetogame.com/open/overwatch-2',
    genre: 'Shooter',
    platform: 'PC (Windows)',
    publisher: 'Activision Blizzard',
    releaseDate: '2022-10-04',
  },
  {
    id: 'ftg-521',
    title: 'Diablo Immortal',
    thumbnail: 'https://www.freetogame.com/g/521/thumbnail.jpg',
    shortDescription:
      'Action RPG set across Sanctuary with cross-play dungeons and guild raids.',
    gameUrl: 'https://www.freetogame.com/open/diablo-immortal',
    genre: 'MMORPG',
    platform: 'PC (Windows)',
    publisher: 'Blizzard Entertainment',
    releaseDate: '2022-06-02',
  },
  {
    id: 'ftg-516',
    title: 'PUBG: BATTLEGROUNDS',
    thumbnail: 'https://www.freetogame.com/g/516/thumbnail.jpg',
    shortDescription:
      'Tactical 100-player battle royale across evolving maps and squad modes.',
    gameUrl: 'https://www.freetogame.com/open/pubg',
    genre: 'Shooter',
    platform: 'PC (Windows)',
    publisher: 'KRAFTON, Inc.',
    releaseDate: '2022-01-12',
  },
  {
    id: 'ftg-475',
    title: 'Genshin Impact',
    thumbnail: 'https://www.freetogame.com/g/475/thumbnail.jpg',
    shortDescription:
      'Open-world elemental action RPG set in the fantasy realm of Teyvat.',
    gameUrl: 'https://www.freetogame.com/open/genshin-impact',
    genre: 'Action RPG',
    platform: 'PC (Windows)',
    publisher: 'miHoYo',
    releaseDate: '2020-09-28',
  },
  {
    id: 'ftg-57',
    title: 'Fortnite',
    thumbnail: 'https://www.freetogame.com/g/57/thumbnail.jpg',
    shortDescription:
      'Fast-paced battle royale, zero-build playlists, and creator-built UEFN islands.',
    gameUrl: 'https://www.freetogame.com/open/fortnite-battle-royale',
    genre: 'Shooter',
    platform: 'PC (Windows)',
    publisher: 'Epic Games',
    releaseDate: '2017-09-26',
  },
  {
    id: 'ftg-23',
    title: 'Apex Legends',
    thumbnail: 'https://www.freetogame.com/g/23/thumbnail.jpg',
    shortDescription:
      'Squad-based hero shooter battle royale driven by high-mobility movement tech.',
    gameUrl: 'https://www.freetogame.com/open/apex-legends',
    genre: 'Shooter',
    platform: 'PC (Windows)',
    publisher: 'Electronic Arts',
    releaseDate: '2019-02-04',
  },
];

let cache: {
  key: string;
  games: GamingTitleItem[];
  provider: string;
  fetchedAt: string;
  expiresAt: number;
} | null = null;

export async function GET(req: NextRequest) {
  const genre = (req.nextUrl.searchParams.get('genre') || 'all').toLowerCase();
  const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';

  const now = Date.now();
  if (
    !forceRefresh &&
    cache &&
    cache.key === genre &&
    cache.expiresAt > now
  ) {
    return NextResponse.json({
      games: cache.games,
      provider: cache.provider,
      fetchedAt: cache.fetchedAt,
    });
  }

  try {
    const url =
      genre && genre !== 'all'
        ? `https://www.freetogame.com/api/games?sort-by=popularity&category=${encodeURIComponent(
            genre
          )}`
        : 'https://www.freetogame.com/api/games?sort-by=popularity';

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`FreeToGame API error: ${res.status}`);
    }

    const raw = (await res.json()) as Array<{
      id: number;
      title: string;
      thumbnail: string;
      short_description: string;
      game_url: string;
      genre: string;
      platform: string;
      publisher: string;
      release_date: string;
    }>;

    const games: GamingTitleItem[] = (Array.isArray(raw) ? raw : [])
      .slice(0, 12)
      .map((item) => ({
        id: `ftg-${item.id}`,
        title: item.title,
        thumbnail: item.thumbnail,
        shortDescription: item.short_description,
        gameUrl: item.game_url,
        genre: item.genre,
        platform: item.platform,
        publisher: item.publisher,
        releaseDate: item.release_date,
      }));

    const fetchedAt = new Date().toISOString();
    cache = {
      key: genre,
      games,
      provider: 'FreeToGame Live Catalog',
      fetchedAt,
      expiresAt: now + 10 * 60 * 1000,
    };

    return NextResponse.json({
      games,
      provider: 'FreeToGame Live Catalog',
      fetchedAt,
    });
  } catch {
    const filtered =
      genre === 'all'
        ? FALLBACK_GAMES
        : FALLBACK_GAMES.filter((g) => g.genre.toLowerCase().includes(genre));
    return NextResponse.json({
      games: filtered.length > 0 ? filtered : FALLBACK_GAMES,
      provider: 'BLIP Gaming Directory',
      fetchedAt: new Date().toISOString(),
    });
  }
}
