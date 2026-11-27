import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: string;
      action?: 'polish' | 'hashtags' | 'ir_copilot';
      worldName?: string;
    };

    const text = (body.text || '').trim();
    const action =
      body.action === 'hashtags'
        ? 'hashtags'
        : body.action === 'ir_copilot'
          ? 'ir_copilot'
          : 'polish';
    const worldName = (body.worldName || '').trim();

    if (!text) {
      return NextResponse.json(
        { error: 'Write a short draft or idea first so AI can assist.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return NextResponse.json(
        {
          error:
            'GEMINI_API_KEY is not configured in the server environment yet.',
        },
        { status: 503 }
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

    const prompt =
      action === 'hashtags'
        ? `Suggest 4 to 6 concise, relevant lowercase hashtags (no # symbol, single words or hyphenated slugs, comma-separated or JSON array) for this social post${
            worldName ? ` in the "${worldName}" community` : ''
          }:\n\n"${text}"\n\nReturn strictly a JSON object: {"hashtags": ["tag1", "tag2", "tag3", "tag4"]}`
        : action === 'ir_copilot'
          ? `You are the IR Copilot inside a live virtual social room${
              worldName ? ` named "${worldName}"` : ''
            }. Based on the host's prompt or room theme, generate a crisp, engaging 1-2 sentence conversation starter or activity prompt to post in room chat.\n\nTopic:\n"${text}"\n\nReturn strictly a JSON object: {"polishedText": "..."}`
          : `Rewrite and tighten the following social post caption to be sharper, vivid, and engaging while preserving the author's voice and meaning${
              worldName ? ` for the "${worldName}" community` : ''
            }. Keep it concise (1-3 sentences) without adding robotic buzzwords.\n\nDraft:\n"${text}"\n\nReturn strictly a JSON object: {"polishedText": "..."}`;

    let usedModel = 'gemini-4-hydrogen';
    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });
    } catch (primaryErr) {
      const msg = primaryErr instanceof Error ? primaryErr.message : '';
      if (
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('429') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('404')
      ) {
        usedModel = 'gemini-3.1-flash-lite';
        response = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
          },
        });
      } else {
        throw primaryErr;
      }
    }

    const raw = response.text ?? '';
    let parsed: { polishedText?: string; hashtags?: string[] } = {};
    try {
      parsed = JSON.parse(raw) as {
        polishedText?: string;
        hashtags?: string[];
      };
    } catch {
      const start = raw.indexOf('{');
      const end = raw.lastIndexOf('}');
      if (start !== -1 && end > start) {
        parsed = JSON.parse(raw.slice(start, end + 1)) as {
          polishedText?: string;
          hashtags?: string[];
        };
      }
    }

    if (action === 'hashtags') {
      const tags = Array.isArray(parsed.hashtags)
        ? parsed.hashtags
            .map((t) =>
              String(t)
                .replace(/^#/, '')
                .replace(/[^a-zA-Z0-9_-]/g, '')
                .toLowerCase()
            )
            .filter(Boolean)
            .slice(0, 6)
        : [];
      return NextResponse.json({ hashtags: tags, model: usedModel });
    }

    const polishedText = parsed.polishedText?.trim();
    if (!polishedText) {
      return NextResponse.json(
        { error: 'Unable to parse polished response from Gemini.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      polishedText,
      model: usedModel,
    });
  } catch (err) {
    const rawMsg =
      err instanceof Error ? err.message : 'Gemini assistant request failed.';
    const isQuota = rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429');
    const isUnavailable = rawMsg.includes('503') || rawMsg.includes('UNAVAILABLE');
    const status = isQuota ? 429 : isUnavailable ? 503 : 500;
    return NextResponse.json(
      {
        error: isQuota
          ? 'Gemini API quota reached right now. Please try again in a moment.'
          : isUnavailable
            ? 'AI Copilot is temporarily busy right now. Please try again in a few seconds.'
            : rawMsg,
      },
      { status }
    );
  }
}
