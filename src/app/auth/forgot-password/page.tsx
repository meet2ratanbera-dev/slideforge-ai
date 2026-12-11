"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { resolveBrowserSupabase } from "@/lib/supabase/client";
import { BRAND } from "@/config/brand";
import { AmbientBackdrop } from "@/components/ui/glass";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ForgotPasswordPage() {
  const [email, setEmail] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [sent, setSent] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { client: supabase } = await resolveBrowserSupabase();
    if (!supabase) {
      toast.error("Supabase is not configured.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
      });
      if (error) throw error;
      setSent(true);
      toast.success("Password reset email sent.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send reset email");
    } finally {
      setLoading(false);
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
          <CardTitle className="font-display text-xl">Reset your password</CardTitle>
          <CardDescription>
            Enter your email and we&apos;ll send a secure password recovery link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-secondary" />
              <p className="text-sm text-foreground">
                We sent a reset link to <strong>{email}</strong>. Check your inbox and follow the link to choose a new password.
              </p>
              <Button variant="outline" asChild className="w-full">
                <Link href="/auth/login">Back to Sign In</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Send Reset Link</span>
              </Button>
              <p className="text-center text-xs text-muted">
                <Link href="/auth/login" className="text-primary hover:underline">
                  Return to Sign In
                </Link>
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
