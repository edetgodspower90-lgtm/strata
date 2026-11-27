import { NextRequest } from 'next/server';
import { fetchLiveSportsScores, type LiveScoreGame } from '@/lib/sports-live';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const leagueParam = req.nextUrl.searchParams.get('league') || 'all';
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const previousScores = new Map<string, string>();
      let pollTimer: ReturnType<typeof setTimeout> | null = null;
      let keepAliveTimer: ReturnType<typeof setInterval> | null = null;

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (pollTimer) clearTimeout(pollTimer);
        if (keepAliveTimer) clearInterval(keepAliveTimer);
        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      };

      req.signal.addEventListener('abort', cleanup);

      const sendEvent = (eventName: string, data: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch {
          cleanup();
        }
      };

      const pollOnce = async () => {
        if (closed) return;
        let hasLiveGames = false;

        try {
          const payload = await fetchLiveSportsScores(leagueParam);
          const changedIds: string[] = [];

          for (const game of payload.games) {
            if (game.state === 'in') hasLiveGames = true;
            const signature = `${game.away.score}:${game.home.score}:${game.state}`;
            const prevSig = previousScores.get(game.id);
            if (prevSig && prevSig !== signature && game.state === 'in') {
              changedIds.push(game.id);
            }
            previousScores.set(game.id, signature);
          }

          sendEvent('scores', {
            ...payload,
            changedGameIds: changedIds,
          });

          if (changedIds.length > 0) {
            const changedGames = payload.games.filter((g: LiveScoreGame) =>
              changedIds.includes(g.id)
            );
            sendEvent('score_update', {
              games: changedGames,
              timestamp: payload.fetchedAt,
            });
          }
        } catch (err) {
          sendEvent('stream_error', {
            error:
              err instanceof Error
                ? err.message
                : 'Transient error polling sports feeds.',
          });
        }

        if (!closed) {
          // Poll every 10s when live games are active, otherwise 25s
          const nextDelay = hasLiveGames ? 10000 : 25000;
          pollTimer = setTimeout(pollOnce, nextDelay);
        }
      };

      keepAliveTimer = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(': keepalive\n\n'));
        } catch {
          cleanup();
        }
      }, 15000);

      await pollOnce();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
