import { NextRequest, NextResponse } from 'next/server';
import { fetchLiveSportsScores } from '@/lib/sports-live';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const leagueParam = req.nextUrl.searchParams.get('league') || 'all';
  try {
    const payload = await fetchLiveSportsScores(leagueParam);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        games: [],
        providers: [],
        fetchedAt: new Date().toISOString(),
        error:
          err instanceof Error
            ? err.message
            : 'Live sports feeds are temporarily unreachable.',
      },
      { status: 502 }
    );
  }
}
