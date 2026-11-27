import { NextRequest, NextResponse } from 'next/server';
import { fetchTopMovies } from '@/lib/cinema-movies';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const refresh = req.nextUrl.searchParams.get('refresh') === '1';

  try {
    const payload = await fetchTopMovies(refresh);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        movies: [],
        genres: [],
        providers: [],
        fetchedAt: new Date().toISOString(),
        error:
          err instanceof Error
            ? err.message
            : 'Live cinema movie charts are temporarily unreachable.',
      },
      { status: 502 }
    );
  }
}
