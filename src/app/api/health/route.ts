import { NextResponse } from "next/server";
import {
  isGeminiConfigured,
  isGroqConfigured,
  isOllamaConfigured,
  isOpenRouterConfigured,
  isSupabaseConfigured,
  isTavilyConfigured,
  isUnsplashConfigured,
} from "@/lib/env";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    services: {
      supabase: isSupabaseConfigured(),
      gemini: isGeminiConfigured(),
      groq: isGroqConfigured(),
      openrouter: isOpenRouterConfigured(),
      ollama: isOllamaConfigured(),
      tavily: isTavilyConfigured(),
      unsplash: isUnsplashConfigured(),
    },
    timestamp: new Date().toISOString(),
  });
}
