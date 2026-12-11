"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  createClient,
  resolveBrowserSupabase,
  type PublicSupabaseConfig,
} from "@/lib/supabase/client";
import { BRAND } from "@/config/brand";
import { AmbientBackdrop } from "@/components/ui/glass";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function LoginSearchState({
  onParams,
}: {
  onParams: (nextPath: string, callbackError: string | null) => void;
}) {
  const searchParams = useSearchParams();
  React.useEffect(() => {
    onParams(searchParams.get("next") || "/dashboard", searchParams.get("error"));
  }, [searchParams, onParams]);
  return null;
}

export default function LoginPage() {
  const router = useRouter();
  const [nextPath, setNextPath] = React.useState("/dashboard");
  const [callbackError, setCallbackError] = React.useState<string | null>(null);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  const [supabase, setSupabase] = React.useState<ReturnType<typeof createClient>>(() =>
    createClient()
  );
  const [runtimeCfg, setRuntimeCfg] = React.useState<PublicSupabaseConfig | null>(null);
  const [checkingConfig, setCheckingConfig] = React.useState(!supabase);

  React.useEffect(() => {
    if (supabase) {
      setCheckingConfig(false);
      return;
    }
    let cancelled = false;
    resolveBrowserSupabase().then((res) => {
      if (cancelled) return;
      if (res.client) setSupabase(res.client);
      if (res.config) setRuntimeCfg(res.config);
      setCheckingConfig(false);
    });
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  const handleParams = React.useCallback((next: string, err: string | null) => {
    setNextPath(next);
    setCallbackError(err);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    let client = supabase;
    if (!client) {
      const resolved = await resolveBrowserSupabase();
      client = resolved.client;
      if (client) {
        setSupabase(client);
        setRuntimeCfg(resolved.config);
      }
    }
    if (!client) {
      toast.error(
        "Supabase credentials are missing. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in your hosting Environment Variables and redeploy."
      );
      return;
    }
    setLoading(true);
    try {
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) throw error;
      toast.success("Signed in successfully.");
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to sign in");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    let client = supabase;
    let cfg = runtimeCfg;
    if (!client) {
      const resolved = await resolveBrowserSupabase();
      client = resolved.client;
      cfg = resolved.config;
      if (client) {
        setSupabase(client);
        setRuntimeCfg(cfg);
      }
    }
    if (!client) {
      toast.error("Supabase is not configured yet in your deployment environment variables.");
      return;
    }
    setGoogleLoading(true);
    try {
      const supaUrl = cfg?.supabaseUrl || process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supaKey =
        cfg?.supabaseKey ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      if (supaUrl && supaKey) {
        const settingsRes = await fetch(`${supaUrl}/auth/v1/settings`, {
          headers: { apikey: supaKey },
        }).catch(() => null);
        if (settingsRes?.ok) {
          const settings = await settingsRes.json().catch(() => null);
          if (settings?.external?.google === false) {
            throw new Error(
              "Google Sign-In is disabled in your Supabase project. Enable it in Supabase Dashboard → Authentication → Providers → Google, or sign in with Email & Password."
            );
          }
        }
      }

      const origin = window.location.origin;
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (error) throw error;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed";
      setCallbackError(msg);
      toast.error(msg);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <AmbientBackdrop />
      <React.Suspense fallback={null}>
        <LoginSearchState onParams={handleParams} />
      </React.Suspense>

      <div className="mb-6 text-center">
        <BrandLogo />
        <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted">
          {BRAND.tagline}
        </p>
      </div>

      <Card className="w-full max-w-md font-ui">
        <CardHeader>
          <CardTitle className="font-display text-xl">Sign in to {BRAND.name}</CardTitle>
          <CardDescription>
            Access your research-backed presentations and workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!checkingConfig && !supabase && (
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Supabase credentials are missing. Add{" "}
                <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
                <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (or{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) to your hosting Environment Variables (e.g.
                Vercel) or <code>.env.local</code>, then redeploy.
              </span>
            </div>
          )}

          {callbackError && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {callbackError === "auth_callback_failed"
                  ? "Authentication callback failed. Please try signing in again."
                  : callbackError}
              </span>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={googleLoading}
            onClick={handleGoogleLogin}
          >
            {googleLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
            )}
            <span>Continue with Google</span>
          </Button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-border" />
            <span className="mx-3 shrink text-xs text-muted">or sign in with email</span>
            <div className="flex-grow border-t border-border" />
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">Email</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-medium text-foreground">Password</label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Sign In</span>
            </Button>
          </form>

          <p className="text-center text-xs text-muted">
            Don&apos;t have an account?{" "}
            <Link href="/auth/signup" className="font-medium text-primary hover:underline">
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
