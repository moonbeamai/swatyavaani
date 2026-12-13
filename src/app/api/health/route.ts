import { connection, NextResponse } from "next/server";
import type { HealthApiResponse } from "@/lib/types";

export async function GET(): Promise<NextResponse<HealthApiResponse>> {
  await connection();
  return NextResponse.json({
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    sarvamConfigured: Boolean(process.env.SARVAM_API_KEY?.trim()),
  });
}
