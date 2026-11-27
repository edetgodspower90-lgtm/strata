import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Type } from '@google/genai';

export const dynamic = 'force-dynamic';

export interface GeminiTrendingTopic {
  tag: string;
  category: string;
  summary: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface TrendsApiPayload {
  trends: GeminiTrendingTopic[];
  sources: GroundingSource[];
  fetchedAt: string;
  model: string;
}

let cachedPayload: { data: TrendsApiPayload; expiresAt: number } | null = null;

function sanitizeTag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .replace(/[^a-zA-Z0-9_]/g, '');
}

function extractJsonArray(rawText: string): GeminiTrendingTopic[] {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  const start = candidate.indexOf('[');
  const end = candidate.lastIndexOf(']');
  const slice =
    start !== -1 && end !== -1 && end > start
      ? candidate.slice(start, end + 1)
      : candidate;

  const parsed = JSON.parse(slice) as unknown;
  if (!Array.isArray(parsed)) return [];

  const seen = new Set<string>();
  const normalized: GeminiTrendingTopic[] = [];

  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const cleanTag = sanitizeTag(String(record.tag ?? ''));
    if (!cleanTag || seen.has(cleanTag.toLowerCase())) continue;
    seen.add(cleanTag.toLowerCase());
    normalized.push({
      tag: cleanTag,
      category: String(record.category ?? 'Global').trim() || 'Global',
      summary: String(record.summary ?? '').trim(),
    });
    if (normalized.length >= 6) break;
  }

  return normalized;
}

async function callTrendsModel(
  ai: GoogleGenAI,
  model: string,
  prompt: string
): Promise<{ responseText: string; sources: GroundingSource[] }> {
  let responseText = '';
  let sources: GroundingSource[] = [];

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              tag: {
                type: Type.STRING,
                description: 'Hashtag identifier without leading # symbol.',
              },
              category: {
                type: Type.STRING,
                description: 'Short 1-2 word topic category.',
              },
              summary: {
                type: Type.STRING,
                description: 'Brief 1-sentence explanation of why it is trending.',
              },
            },
            required: ['tag', 'category', 'summary'],
          },
        },
      },
    });
    responseText = response.text ?? '';
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      sources = chunks
        .map((c) => c.web)
        .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
        .slice(0, 3)
        .map((w) => ({
          title: w.title?.trim() || new URL(w.uri).hostname,
          uri: w.uri,
        }));
    }
  } catch (primaryErr) {
    const msg = primaryErr instanceof Error ? primaryErr.message : '';
    const isSchemaToolConflict =
      msg.includes('400') ||
      msg.toLowerCase().includes('json') ||
      msg.toLowerCase().includes('schema');

    if (!isSchemaToolConflict) {
      throw primaryErr;
    }

    const fallbackResponse = await ai.models.generateContent({
      model,
      contents:
        prompt +
        ' Format strictly as raw JSON array: [{"tag":"ExampleTag","category":"Tech","summary":"..."}]',
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    responseText = fallbackResponse.text ?? '';
    const chunks =
      fallbackResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (Array.isArray(chunks)) {
      sources = chunks
        .map((c) => c.web)
        .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
        .slice(0, 3)
        .map((w) => ({
          title: w.title?.trim() || new URL(w.uri).hostname,
          uri: w.uri,
        }));
    }
  }

  return { responseText, sources };
}

async function fetchTrendsWithGemini(): Promise<TrendsApiPayload> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY_MISSING: Configure GEMINI_API_KEY in Settings > Secrets to fetch live global trends.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const today = new Date().toISOString().slice(0, 10);
  const prompt = `Identify 6 currently popular global social media hashtags and trending topics as of ${today} across technology, culture, sports, entertainment, and music. For each item return a concise hashtag without the # symbol (tag), a short 1-2 word category (category), and a crisp 1-sentence reason it is trending right now (summary). Return strictly a JSON array.`;

  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let lastError: unknown = null;

  for (const model of models) {
    try {
      const { responseText, sources } = await callTrendsModel(ai, model, prompt);
      const trends = extractJsonArray(responseText);
      if (trends.length > 0) {
        return {
          trends,
          sources,
          fetchedAt: new Date().toISOString(),
          model,
        };
      }
      lastError = new Error('Gemini returned an empty trend list.');
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const retryable =
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('404');
      if (!retryable) {
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Unable to fetch Gemini trends.');
}

function titleToPascalTag(rawTitle: string): string {
  const words = rawTitle
    .replace(/[_()\-:]/g, ' ')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3);
  if (words.length === 0) return '';
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
}

async function fetchLivePublicWebTrends(): Promise<TrendsApiPayload> {
  const collected: GeminiTrendingTopic[] = [];
  const sources: GroundingSource[] = [];
  const seen = new Set<string>();

  // 1. Live Hacker News Top Stories (Tech & Culture)
  const hnPromise = (async () => {
    const idsRes = await fetch(
      'https://hacker-news.firebaseio.com/v0/topstories.json',
      { signal: AbortSignal.timeout(4500), cache: 'no-store' }
    );
    if (!idsRes.ok) return;
    const ids = (await idsRes.json()) as number[];
    if (!Array.isArray(ids)) return;
    const stories = await Promise.all(
      ids.slice(0, 5).map(async (id) => {
        const r = await fetch(
          `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
          { signal: AbortSignal.timeout(3500), cache: 'no-store' }
        );
        if (!r.ok) return null;
        return (await r.json()) as { title?: string; score?: number };
      })
    );
    let addedHnSource = false;
    for (const story of stories) {
      if (!story?.title) continue;
      const tag = sanitizeTag(titleToPascalTag(story.title));
      if (!tag || seen.has(tag.toLowerCase())) continue;
      seen.add(tag.toLowerCase());
      collected.push({
        tag,
        category: 'Tech',
        summary: story.title.trim(),
      });
      if (!addedHnSource) {
        sources.push({
          title: 'Hacker News Top',
          uri: 'https://news.ycombinator.com/',
        });
        addedHnSource = true;
      }
      if (collected.length >= 3) break;
    }
  })().catch(() => {});

  // 2. Live Wikimedia Top Viewed Articles (Culture, World, Cinema)
  const wikiPromise = (async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    const yyyy = yesterday.getUTCFullYear();
    const mm = String(yesterday.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(yesterday.getUTCDate()).padStart(2, '0');
    const res = await fetch(
      `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${yyyy}/${mm}/${dd}`,
      {
        headers: { 'User-Agent': 'BLIP-App/1.0 (https://blip.app)' },
        signal: AbortSignal.timeout(4500),
        cache: 'no-store',
      }
    );
    if (!res.ok) return;
    const data = (await res.json()) as {
      items?: { articles?: { article?: string; views?: number }[] }[];
    };
    const articles = data.items?.[0]?.articles ?? [];
    let addedWikiSource = false;
    for (const entry of articles) {
      const rawName = entry.article ?? '';
      if (
        !rawName ||
        rawName === 'Main_Page' ||
        rawName === '-' ||
        rawName.includes(':')
      ) {
        continue;
      }
      const readable = decodeURIComponent(rawName).replace(/_/g, ' ');
      const tag = sanitizeTag(titleToPascalTag(readable));
      if (!tag || seen.has(tag.toLowerCase())) continue;
      seen.add(tag.toLowerCase());
      collected.push({
        tag,
        category: 'Culture',
        summary: `Top global topic: ${readable} (${(
          entry.views ?? 0
        ).toLocaleString()} daily readers).`,
      });
      if (!addedWikiSource) {
        sources.push({
          title: 'Wikipedia Trending',
          uri: 'https://en.wikipedia.org/wiki/Wikipedia:Top_25_Report',
        });
        addedWikiSource = true;
      }
      if (collected.length >= 6) break;
    }
  })().catch(() => {});

  await Promise.all([hnPromise, wikiPromise]);

  if (collected.length === 0) {
    throw new Error('Live web trend providers are temporarily unreachable.');
  }

  return {
    trends: collected.slice(0, 6),
    sources,
    fetchedAt: new Date().toISOString(),
    model: 'live-web-trends',
  };
}

export async function GET(req: NextRequest) {
  const forceRefresh = req.nextUrl.searchParams.get('refresh') === '1';
  const now = Date.now();

  if (!forceRefresh && cachedPayload && cachedPayload.expiresAt > now) {
    return NextResponse.json(cachedPayload.data);
  }

  try {
    const payload = await fetchTrendsWithGemini();
    cachedPayload = {
      data: payload,
      expiresAt: now + 300_000,
    };
    return NextResponse.json(payload);
  } catch (err) {
    // Gracefully fall back to live Wikimedia + Hacker News feeds when Gemini quota or key prevents search grounding
    try {
      const liveFallback = await fetchLivePublicWebTrends();
      cachedPayload = {
        data: liveFallback,
        expiresAt: now + 180_000,
      };
      return NextResponse.json(liveFallback);
    } catch {
      const rawMsg =
        err instanceof Error ? err.message : 'Unable to fetch global trends.';
      const missingKey = rawMsg.startsWith('GEMINI_API_KEY_MISSING');
      const isQuotaError =
        rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('"code":429');
      const isKeyError =
        rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('API_KEY_INVALID');

      let cleanMsg = rawMsg;
      if (missingKey) {
        cleanMsg =
          'Add GEMINI_API_KEY in Settings > Secrets to enable live global hashtag trends.';
      } else if (isQuotaError) {
        cleanMsg =
          'Gemini API quota limit reached. Select a billing-enabled API key in Settings > Secrets or retry shortly.';
      } else if (isKeyError) {
        cleanMsg = 'Check your GEMINI_API_KEY in Settings > Secrets.';
      }

      return NextResponse.json(
        {
          trends: [],
          sources: [],
          fetchedAt: new Date().toISOString(),
          error: cleanMsg,
          missingKey,
        },
        { status: missingKey ? 503 : isQuotaError ? 429 : 502 }
      );
    }
  }
}
