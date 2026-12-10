function cleanEnvValue(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim().replace(/^["']|["']$/g, "");
  return trimmed || undefined;
}

export function getSupabaseUrl(): string | undefined {
  const pub = cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (pub) return pub;
  if (typeof window === "undefined") {
    return cleanEnvValue(process.env.SUPABASE_URL);
  }
  return undefined;
}

export function getSupabasePublishableKey(): string | undefined {
  const pub =
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) ||
    cleanEnvValue(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  if (pub) return pub;
  if (typeof window === "undefined") {
    return (
      cleanEnvValue(process.env.SUPABASE_ANON_KEY) ||
      cleanEnvValue(process.env.SUPABASE_PUBLISHABLE_KEY)
    );
  }
  return undefined;
}

export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const key = getSupabasePublishableKey();
  if (!url || !key) return false;
  if (url.includes("your-project-ref") || key.includes("your-supabase")) return false;
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function isGeminiConfigured(): boolean {
  const key = cleanEnvValue(process.env.GEMINI_API_KEY);
  return Boolean(key && !key.includes("your-gemini-api-key"));
}

export function isGroqConfigured(): boolean {
  const key = cleanEnvValue(process.env.GROQ_API_KEY);
  return Boolean(key && !key.includes("your-groq-api-key"));
}

export function isOpenRouterConfigured(): boolean {
  const key = cleanEnvValue(process.env.OPENROUTER_API_KEY);
  return Boolean(key && !key.includes("your-openrouter-api-key"));
}

export function isOllamaConfigured(): boolean {
  return Boolean(cleanEnvValue(process.env.OLLAMA_BASE_URL) || process.env.ENABLE_OLLAMA === "true");
}

export function isTavilyConfigured(): boolean {
  const key = cleanEnvValue(process.env.TAVILY_API_KEY);
  return Boolean(key && !key.includes("your-tavily-api-key"));
}

export function isUnsplashConfigured(): boolean {
  const key = cleanEnvValue(process.env.UNSPLASH_ACCESS_KEY);
  return Boolean(key && !key.includes("your-unsplash"));
}

export function getAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}
