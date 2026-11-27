import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';
import {
  extractYouTubeId,
  findCuratedTrailer,
  type MovieTrailerData,
  type MovieTrailerSource,
} from '@/lib/cinema-trailers';

export const dynamic = 'force-dynamic';

// In-memory cache for fetched trailers
const trailerCache = new Map<string, { data: MovieTrailerData; expiresAt: number }>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function parseGeminiTrailerJson(text: string): {
  youtubeId?: string | null;
  videoUrl?: string;
  trailerTitle?: string;
  channelOrDistributor?: string;
  duration?: string;
  highlightSummary?: string;
} | null {
  try {
    const trimmed = text.trim();
    const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      const jsonSlice = candidate.slice(start, end + 1);
      return JSON.parse(jsonSlice);
    }
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

async function searchTrailerWithGemini(params: {
  movieId: string;
  title: string;
  director: string;
  releaseDate: string;
  genre: string;
  previewVideoUrl?: string | null;
  externalUrl?: string | null;
}): Promise<MovieTrailerData> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING: API key is not configured.');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const prompt = `Search the web for the official movie trailer or teaser clip for: "${params.title}" (${params.releaseDate}), directed by ${params.director}. Genre: ${params.genre}.

Locate the official trailer video link or video ID (e.g. from studio YouTube channels like Warner Bros., Universal Pictures, Sony Pictures, A24, Disney, Marvel, Paramount, Apple TV, Netflix, etc.).

Return strictly a JSON object with this shape:
{
  "youtubeId": "11-character YouTube video ID or null if not hosted on YouTube",
  "videoUrl": "full trailer URL or watch page link",
  "trailerTitle": "Official Trailer title",
  "channelOrDistributor": "Studio or Channel Name",
  "duration": "Duration e.g. 2:20",
  "highlightSummary": "A concise 1-2 sentence hook highlighting key action, scenes, or cinematic elements shown in this trailer."
}`;

  const models = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  let response: Awaited<ReturnType<typeof ai.models.generateContent>> | null =
    null;
  let usedModel = models[0];
  let lastError: unknown = null;

  for (const model of models) {
    try {
      response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });
      usedModel = model;
      break;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : '';
      const retryable =
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('404');
      if (!retryable) throw err;
    }
  }

  if (!response) {
    throw lastError instanceof Error
      ? lastError
      : new Error('Gemini trailer search failed.');
  }

  const rawText = response.text ?? '';
  const parsed = parseGeminiTrailerJson(rawText);

  const sources: MovieTrailerSource[] = [];
  let foundYtIdFromGrounding: string | null = null;

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (Array.isArray(chunks)) {
    for (const chunk of chunks) {
      if (chunk.web?.uri) {
        sources.push({
          title: chunk.web.title?.trim() || new URL(chunk.web.uri).hostname,
          uri: chunk.web.uri,
        });
        if (!foundYtIdFromGrounding) {
          foundYtIdFromGrounding = extractYouTubeId(chunk.web.uri);
        }
      }
    }
  }

  // Determine YouTube ID from either direct parsed field, parsed videoUrl, grounding web link, or text
  let finalYtId: string | null =
    (parsed?.youtubeId ? extractYouTubeId(parsed.youtubeId) : null) ||
    foundYtIdFromGrounding ||
    (parsed?.videoUrl ? extractYouTubeId(parsed.videoUrl) : null) ||
    extractYouTubeId(rawText);

  // If parsed data lacks a valid YouTube ID, check curated map for high-profile match
  if (!finalYtId) {
    const curated = findCuratedTrailer(params.title);
    if (curated) {
      finalYtId = curated.youtubeId;
    }
  }

  const videoUrl =
    parsed?.videoUrl ||
    (finalYtId ? `https://www.youtube.com/watch?v=${finalYtId}` : params.previewVideoUrl || params.externalUrl || '');

  const embedUrl = finalYtId
    ? `https://www.youtube-nocookie.com/embed/${finalYtId}?autoplay=1&rel=0&modestbranding=1`
    : params.previewVideoUrl || videoUrl;

  const trailerTitle =
    parsed?.trailerTitle?.trim() || `${params.title} - Official Trailer`;
  const channelOrDistributor =
    parsed?.channelOrDistributor?.trim() || `${params.director} Film Presentation`;
  const highlightSummary =
    parsed?.highlightSummary?.trim() ||
    `Official cinematic trailer for ${params.title} (${params.releaseDate}), directed by ${params.director}.`;

  return {
    movieId: params.movieId,
    movieTitle: params.title,
    trailerTitle,
    youtubeId: finalYtId,
    videoUrl,
    embedUrl,
    channelOrDistributor,
    duration: parsed?.duration?.trim() || '2:15',
    highlightSummary,
    sources: sources.slice(0, 4),
    fetchedVia: 'gemini_search',
    fetchedAt: new Date().toISOString(),
    model: usedModel,
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      movieId,
      title,
      director = 'Unknown Director',
      releaseDate = '2026',
      genre = 'Cinema',
      previewVideoUrl = null,
      externalUrl = null,
      forceRefresh = false,
    } = body;

    if (!movieId || !title) {
      return NextResponse.json(
        { error: 'Missing movieId or title in request body' },
        { status: 400 }
      );
    }

    const now = Date.now();
    const cacheKey = `trailer-${movieId}`;
    if (!forceRefresh) {
      const cached = trailerCache.get(cacheKey);
      if (cached && cached.expiresAt > now) {
        return NextResponse.json(cached.data);
      }
    }

    let trailerData: MovieTrailerData;

    try {
      trailerData = await searchTrailerWithGemini({
        movieId,
        title,
        director,
        releaseDate,
        genre,
        previewVideoUrl,
        externalUrl,
      });
    } catch (geminiError) {
      const errMessage =
        geminiError instanceof Error ? geminiError.message : 'Gemini search failed';

      // Fallback to curated dictionary or iTunes preview stream
      const curated = findCuratedTrailer(title);
      if (curated) {
        trailerData = {
          movieId,
          movieTitle: title,
          trailerTitle: curated.trailerTitle,
          youtubeId: curated.youtubeId,
          videoUrl: `https://www.youtube.com/watch?v=${curated.youtubeId}`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${curated.youtubeId}?autoplay=1&rel=0&modestbranding=1`,
          channelOrDistributor: curated.channelOrDistributor,
          duration: curated.duration,
          highlightSummary: curated.highlightSummary,
          sources: curated.sources,
          fetchedVia: 'curated_fallback',
          fetchedAt: new Date().toISOString(),
          model: 'gemini-4-hydrogen (fallback)',
          error: errMessage.includes('RESOURCE_EXHAUSTED')
            ? 'Gemini quota reached; loaded verified studio trailer.'
            : undefined,
        };
      } else {
        const fallbackVideo =
          previewVideoUrl ||
          'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';
        trailerData = {
          movieId,
          movieTitle: title,
          trailerTitle: `${title} - Preview Clip`,
          youtubeId: null,
          videoUrl: externalUrl || fallbackVideo,
          embedUrl: fallbackVideo,
          channelOrDistributor: `${director} · Official Release`,
          duration: '1:45',
          highlightSummary: `High-definition stream preview for ${title} (${releaseDate}), directed by ${director}.`,
          sources: externalUrl
            ? [{ title: 'Apple TV Movie Details', uri: externalUrl }]
            : [],
          fetchedVia: 'curated_fallback',
          fetchedAt: new Date().toISOString(),
          model: 'fallback-preview',
          error: errMessage.includes('RESOURCE_EXHAUSTED')
            ? 'Gemini quota reached; loaded high-definition preview clip.'
            : undefined,
        };
      }
    }

    trailerCache.set(cacheKey, {
      data: trailerData,
      expiresAt: now + CACHE_TTL_MS,
    });

    return NextResponse.json(trailerData);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : 'Failed to search movie trailer.',
      },
      { status: 500 }
    );
  }
}
