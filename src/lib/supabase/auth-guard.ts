import { createClient } from "@/lib/supabase/server";
import { AppError } from "@/lib/security/errors";
import { isSupabaseConfigured } from "@/lib/env";

export async function requireAuthenticatedUser() {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      503,
      "MISSING_SUPABASE_CONFIG"
    );
  }

  const supabase = await createClient();
  if (!supabase) {
    throw new AppError("Failed to initialize Supabase client.", 500, "SUPABASE_INIT_ERROR");
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new AppError("Authentication required. Please sign in to continue.", 401, "UNAUTHORIZED");
  }

  return { supabase, user };
}
