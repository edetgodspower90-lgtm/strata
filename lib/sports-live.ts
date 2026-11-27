export type LeagueId = 'nba' | 'nfl' | 'epl' | 'nhl' | 'ucl' | 'mlb';

interface LeagueConfig {
  id: LeagueId;
  label: string;
  url: string;
}

const ESPN_LEAGUES: LeagueConfig[] = [
  {
    id: 'nba',
    label: 'NBA',
    url: 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard',
  },
  {
    id: 'nfl',
    label: 'NFL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard',
  },
  {
    id: 'epl',
    label: 'EPL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard',
  },
  {
    id: 'nhl',
    label: 'NHL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard',
  },
  {
    id: 'ucl',
    label: 'UCL',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard',
  },
  {
    id: 'mlb',
    label: 'MLB',
    url: 'https://site.api.espn.com/apis/site/v2/sports/baseball/mlb/scoreboard',
  },
];

export interface LiveScoreCompetitor {
  abbr: string;
  name: string;
  score: string;
  logo: string | null;
  winner: boolean;
}

export interface LiveScoreGame {
  id: string;
  league: string;
  leagueId: LeagueId | 'soccer';
  provider: string;
  shortName: string;
  state: 'in' | 'pre' | 'post';
  statusDetail: string;
  startTime: string;
  away: LiveScoreCompetitor;
  home: LiveScoreCompetitor;
}

export interface LiveSportsPayload {
  games: LiveScoreGame[];
  providers: string[];
  fetchedAt: string;
  partialError: string | null;
}

interface EspnCompetitor {
  homeAway?: string;
  score?: string;
  winner?: boolean;
  team?: {
    abbreviation?: string;
    shortDisplayName?: string;
    displayName?: string;
    logo?: string;
  };
}

interface EspnEvent {
  id?: string;
  shortName?: string;
  date?: string;
  status?: {
    type?: {
      state?: string;
      shortDetail?: string;
      detail?: string;
    };
  };
  competitions?: Array<{
    competitors?: EspnCompetitor[];
  }>;
}

async function fetchEspnLeague(league: LeagueConfig): Promise<LiveScoreGame[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);

  try {
    const res = await fetch(league.url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`${league.label} returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as { events?: EspnEvent[] };
    const events = Array.isArray(json.events) ? json.events : [];

    return events
      .map((ev): LiveScoreGame | null => {
        const competitors = ev.competitions?.[0]?.competitors ?? [];
        const homeRaw =
          competitors.find((c) => c.homeAway === 'home') ?? competitors[0];
        const awayRaw =
          competitors.find((c) => c.homeAway === 'away') ?? competitors[1];

        if (!homeRaw || !awayRaw) return null;

        const rawState = ev.status?.type?.state;
        const state: 'in' | 'pre' | 'post' =
          rawState === 'in' || rawState === 'post' ? rawState : 'pre';

        const statusDetail =
          ev.status?.type?.shortDetail ||
          ev.status?.type?.detail ||
          (state === 'in' ? 'LIVE' : state === 'post' ? 'Final' : 'Scheduled');

        return {
          id: `${league.id}-${ev.id ?? Math.random().toString(36).slice(2)}`,
          league: league.label,
          leagueId: league.id,
          provider: 'ESPN Live',
          shortName: ev.shortName || '',
          state,
          statusDetail,
          startTime: ev.date || new Date().toISOString(),
          away: {
            abbr: awayRaw.team?.abbreviation || 'AWY',
            name:
              awayRaw.team?.shortDisplayName ||
              awayRaw.team?.displayName ||
              'Away',
            score: state === 'pre' ? '-' : (awayRaw.score ?? '0'),
            logo: awayRaw.team?.logo || null,
            winner: Boolean(awayRaw.winner),
          },
          home: {
            abbr: homeRaw.team?.abbreviation || 'HME',
            name:
              homeRaw.team?.shortDisplayName ||
              homeRaw.team?.displayName ||
              'Home',
            score: state === 'pre' ? '-' : (homeRaw.score ?? '0'),
            logo: homeRaw.team?.logo || null,
            winner: Boolean(homeRaw.winner),
          },
        };
      })
      .filter((g): g is LiveScoreGame => g !== null);
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchApiSportsLive(apiKey: string): Promise<LiveScoreGame[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(
      'https://v3.football.api-sports.io/fixtures?live=all',
      {
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'x-apisports-key': apiKey },
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      response?: Array<{
        fixture?: {
          id?: number;
          date?: string;
          status?: { elapsed?: number | null; short?: string };
        };
        league?: { name?: string };
        teams?: {
          home?: { name?: string; logo?: string; winner?: boolean | null };
          away?: { name?: string; logo?: string; winner?: boolean | null };
        };
        goals?: { home?: number | null; away?: number | null };
      }>;
    };

    return (data.response ?? []).slice(0, 20).map((item) => {
      const homeName = item.teams?.home?.name || 'Home';
      const awayName = item.teams?.away?.name || 'Away';
      const elapsed = item.fixture?.status?.elapsed;
      return {
        id: `apisports-${item.fixture?.id ?? Math.random().toString(36).slice(2)}`,
        league: item.league?.name?.slice(0, 12) || 'LIVE',
        leagueId: 'soccer',
        provider: 'API-SPORTS',
        shortName: `${awayName} vs ${homeName}`,
        state: 'in',
        statusDetail: elapsed
          ? `${elapsed}'`
          : item.fixture?.status?.short || 'LIVE',
        startTime: item.fixture?.date || new Date().toISOString(),
        away: {
          abbr: awayName.slice(0, 3).toUpperCase(),
          name: awayName,
          score: String(item.goals?.away ?? 0),
          logo: item.teams?.away?.logo || null,
          winner: Boolean(item.teams?.away?.winner),
        },
        home: {
          abbr: homeName.slice(0, 3).toUpperCase(),
          name: homeName,
          score: String(item.goals?.home ?? 0),
          logo: item.teams?.home?.logo || null,
          winner: Boolean(item.teams?.home?.winner),
        },
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchFootballDataLive(apiKey: string): Promise<LiveScoreGame[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(
      'https://api.football-data.org/v4/matches?status=LIVE',
      {
        cache: 'no-store',
        signal: controller.signal,
        headers: { 'X-Auth-Token': apiKey },
      }
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      matches?: Array<{
        id?: number;
        utcDate?: string;
        minute?: number | null;
        competition?: { code?: string };
        homeTeam?: { tla?: string; shortName?: string; crest?: string };
        awayTeam?: { tla?: string; shortName?: string; crest?: string };
        score?: {
          fullTime?: { home?: number | null; away?: number | null };
        };
      }>;
    };

    return (data.matches ?? []).slice(0, 20).map((m) => {
      const homeName = m.homeTeam?.shortName || 'Home';
      const awayName = m.awayTeam?.shortName || 'Away';
      return {
        id: `fdata-${m.id ?? Math.random().toString(36).slice(2)}`,
        league: m.competition?.code || 'SOC',
        leagueId: 'soccer',
        provider: 'Football-Data.org',
        shortName: `${awayName} vs ${homeName}`,
        state: 'in',
        statusDetail: m.minute ? `${m.minute}'` : 'LIVE',
        startTime: m.utcDate || new Date().toISOString(),
        away: {
          abbr: m.awayTeam?.tla || awayName.slice(0, 3).toUpperCase(),
          name: awayName,
          score: String(m.score?.fullTime?.away ?? 0),
          logo: m.awayTeam?.crest || null,
          winner: false,
        },
        home: {
          abbr: m.homeTeam?.tla || homeName.slice(0, 3).toUpperCase(),
          name: homeName,
          score: String(m.score?.fullTime?.home ?? 0),
          logo: m.homeTeam?.crest || null,
          winner: false,
        },
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchLiveSportsScores(
  leagueParam = 'all'
): Promise<LiveSportsPayload> {
  const normalized = leagueParam.toLowerCase();
  const selected =
    normalized === 'all'
      ? ESPN_LEAGUES
      : ESPN_LEAGUES.filter((l) => l.id === normalized);
  const targetLeagues = selected.length > 0 ? selected : ESPN_LEAGUES;

  const providers: string[] = ['ESPN Live'];
  const tasks: Promise<LiveScoreGame[]>[] = targetLeagues.map(fetchEspnLeague);

  const apiSportsKey = process.env.API_SPORTS_KEY?.trim();
  if (apiSportsKey && (normalized === 'all' || normalized === 'epl' || normalized === 'ucl')) {
    providers.push('API-SPORTS');
    tasks.push(fetchApiSportsLive(apiSportsKey));
  }

  const footballDataKey = process.env.FOOTBALL_DATA_API_KEY?.trim();
  if (footballDataKey && (normalized === 'all' || normalized === 'epl' || normalized === 'ucl')) {
    providers.push('Football-Data.org');
    tasks.push(fetchFootballDataLive(footballDataKey));
  }

  const results = await Promise.allSettled(tasks);

  const games: LiveScoreGame[] = [];
  let failedCount = 0;
  const seenKeys = new Set<string>();

  for (const res of results) {
    if (res.status === 'fulfilled') {
      for (const game of res.value) {
        const dedupeKey = `${game.league}-${game.away.abbr}-${game.home.abbr}-${game.startTime.slice(0, 10)}`;
        if (!seenKeys.has(dedupeKey)) {
          seenKeys.add(dedupeKey);
          games.push(game);
        }
      }
    } else {
      failedCount += 1;
    }
  }

  const stateRank: Record<'in' | 'post' | 'pre', number> = {
    in: 0,
    post: 1,
    pre: 2,
  };

  games.sort((a, b) => {
    const rankDiff = stateRank[a.state] - stateRank[b.state];
    if (rankDiff !== 0) return rankDiff;
    return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
  });

  if (games.length === 0 && failedCount === tasks.length) {
    throw new Error('Live sports feeds are temporarily unreachable.');
  }

  return {
    games,
    providers,
    fetchedAt: new Date().toISOString(),
    partialError:
      failedCount > 0 ? `${failedCount} sports feed(s) unavailable` : null,
  };
}
