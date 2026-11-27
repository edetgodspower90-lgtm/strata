import { NextRequest, NextResponse } from 'next/server';
import { fetchMusicCharts } from '@/lib/music-charts';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const genre = req.nextUrl.searchParams.get('genre') || 'all';
  const refresh = req.nextUrl.searchParams.get('refresh') === '1';

  try {
    const payload = await fetchMusicCharts(genre, refresh);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        activeGenre: genre,
        activeGenreName: 'Music & Sound',
        tracks: [],
        genreRankings: [],
        providers: [],
        fetchedAt: new Date().toISOString(),
        error:
          err instanceof Error
            ? err.message
            : 'Live music chart feeds are temporarily unreachable.',
      },
      { status: 502 }
    );
  }
}
