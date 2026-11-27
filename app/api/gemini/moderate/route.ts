import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { text?: string };
    const text = (body.text || '').trim();

    if (!text) {
      return NextResponse.json({ flagged: false, reason: 'Empty text' }, { status: 200 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return NextResponse.json({ flagged: false, reason: 'API key not configured' }, { status: 200 });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });

    const prompt = `Analyze the following user-generated text for severe hate speech, harassment, explicit threats, or malicious abuse. Return strictly a JSON object: {"flagged": boolean, "reason": "short explanation if flagged or clean"}\n\nText:\n"${text}"`;

    let response;
    try {
      response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
    } catch {
      response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: { responseMimeType: 'application/json' },
      });
    }

    const raw = response.text ?? '{}';
    let parsed: { flagged?: boolean; reason?: string } = {};
    try {
      parsed = JSON.parse(raw);
    } catch {
      const start = raw.indexOf('{');
      const end = raw.lastIndexOf('}');
      if (start !== -1 && end > start) {
        parsed = JSON.parse(raw.slice(start, end + 1));
      }
    }

    return NextResponse.json({
      flagged: Boolean(parsed.flagged),
      reason: parsed.reason || 'Checked by Gemini AI Safety',
    });
  } catch (err) {
    return NextResponse.json(
      {
        flagged: false,
        error: err instanceof Error ? err.message : 'Moderation check failed',
      },
      { status: 200 }
    );
  }
}
