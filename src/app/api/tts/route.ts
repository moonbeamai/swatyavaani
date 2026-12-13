import { NextRequest, NextResponse } from "next/server";
import { synthesizeWithSarvam } from "@/lib/sarvam";
import type { TtsApiResponse } from "@/lib/types";

interface TtsRequestBody {
  text?: unknown;
  languageCode?: unknown;
  pace?: unknown;
}

export async function POST(
  req: NextRequest
): Promise<NextResponse<TtsApiResponse>> {
  let body: TtsRequestBody;
  try {
    body = (await req.json()) as TtsRequestBody;
  } catch {
    return NextResponse.json({
      engine: "browser-fallback",
      audioBase64: null,
      errorReason: "Invalid JSON payload",
    });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  const languageCode =
    typeof body.languageCode === "string" && body.languageCode.trim()
      ? body.languageCode.trim()
      : "kn-IN";
  const pace =
    typeof body.pace === "number" && body.pace >= 0.5 && body.pace <= 1.5
      ? body.pace
      : 0.92;

  if (!text) {
    return NextResponse.json({
      engine: "browser-fallback",
      audioBase64: null,
      errorReason: "Empty text",
    });
  }

  if (!process.env.SARVAM_API_KEY?.trim()) {
    return NextResponse.json({
      engine: "browser-fallback",
      audioBase64: null,
      errorReason: "SARVAM_API_KEY not configured",
    });
  }

  try {
    const result = await synthesizeWithSarvam(text, languageCode, pace);
    return NextResponse.json({
      engine:
        result.model === "bulbul:v4-flash"
          ? "sarvam-bulbul-v4-flash"
          : "sarvam-bulbul-v3",
      audioBase64: result.audioBase64,
      mimeType: "audio/mpeg",
      speaker: result.speaker,
    });
  } catch (err) {
    const errorReason =
      err instanceof Error ? err.message : "Sarvam TTS request failed";
    console.warn("Sarvam TTS fallback triggered:", errorReason);
    return NextResponse.json({
      engine: "browser-fallback",
      audioBase64: null,
      errorReason,
    });
  }
}
