"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [oauthError, setOauthError] = React.useState<string | null>(null);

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

  const handleSignup = async (e: React.FormEvent) => {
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
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await client.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;

      if (data.session) {
        toast.success(`Account created! Welcome to ${BRAND.name}.`);
        router.push("/dashboard");
        router.refresh();
      } else {
        toast.success("Check your email to confirm your account before signing in.");
        router.push("/auth/login");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create account");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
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
    setOauthError(null);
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
              "Google Sign-In is disabled in your Supabase project. Enable it in Supabase Dashboard → Authentication → Providers → Google, or register with Email & Password below."
            );
          }
        }
      }

      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (error) throw error;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-up failed";
      setOauthError(msg);
      toast.error(msg);
      setGoogleLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <AmbientBackdrop />
      <div className="mb-6 text-center">
        <BrandLogo />
        <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted">
          {BRAND.tagline}
        </p>
      </div>
      <Card className="w-full max-w-md font-ui">
        <CardHeader>
          <CardTitle className="font-display text-xl">Create your {BRAND.name} account</CardTitle>
          <CardDescription>
            Start generating research-backed presentations in minutes.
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

          {oauthError && (
            <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{oauthError}</span>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={googleLoading}
            onClick={handleGoogleSignup}
          >
            {googleLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Continue with Google</span>
          </Button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-border" />
            <span className="mx-3 shrink text-xs text-muted">or register with email</span>
            <div className="flex-grow border-t border-border" />
          </div>

          <form onSubmit={handleSignup} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">Full Name</label>
              <Input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">Work Email</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@company.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                Password (min 8 characters)
              </label>
              <Input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Create Account</span>
            </Button>
          </form>

          <p className="text-center text-xs text-muted">
            Already have an account?{" "}
            <Link href="/auth/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
