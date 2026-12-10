import { createBrowserClient } from "@supabase/ssr";
import {
  getSupabasePublishableKey,
  getSupabaseUrl,
  isSupabaseConfigured,
} from "@/lib/env";

export interface PublicSupabaseConfig {
  supabaseUrl: string;
  supabaseKey: string;
}

export function createClient(override?: PublicSupabaseConfig) {
  if (override?.supabaseUrl && override?.supabaseKey) {
    return createBrowserClient(override.supabaseUrl, override.supabaseKey);
  }

  if (!isSupabaseConfigured()) {
    return null;
  }

  return createBrowserClient(
    getSupabaseUrl()!,
    getSupabasePublishableKey()!
  );
}

/**
 * Resolves Supabase browser client using build-time NEXT_PUBLIC_* vars first,
 * falling back to runtime /api/auth/config if env vars were injected at runtime.
 */
export async function resolveBrowserSupabase(): Promise<{
  client: ReturnType<typeof createBrowserClient> | null;
  config: PublicSupabaseConfig | null;
}> {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (isSupabaseConfigured() && url && key) {
    return {
      client: createBrowserClient(url, key),
      config: { supabaseUrl: url, supabaseKey: key },
    };
  }

  try {
    const res = await fetch("/api/auth/config", { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as {
        configured?: boolean;
        supabaseUrl?: string | null;
        supabaseKey?: string | null;
      };
      if (data.configured && data.supabaseUrl && data.supabaseKey) {
        return {
          client: createBrowserClient(data.supabaseUrl, data.supabaseKey),
          config: { supabaseUrl: data.supabaseUrl, supabaseKey: data.supabaseKey },
        };
      }
    }
  } catch {
    // Network error
  }

  return { client: null, config: null };
}
