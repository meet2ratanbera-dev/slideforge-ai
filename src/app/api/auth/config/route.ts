import { NextResponse } from "next/server";
import {
  getSupabasePublishableKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Exposes ONLY the public Supabase URL and public anon/publishable key at runtime
 * so client auth works even if NEXT_PUBLIC_* env vars were added after build.
 * Never returns SUPABASE_SERVICE_ROLE_KEY or any private secret.
 */
export async function GET() {
  const configured = isSupabaseConfigured();
  return NextResponse.json({
    configured,
    supabaseUrl: configured ? getSupabaseUrl() || null : null,
    supabaseKey: configured ? getSupabasePublishableKey() || null : null,
  });
}
