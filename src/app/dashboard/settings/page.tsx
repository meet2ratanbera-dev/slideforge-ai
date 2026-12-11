"use client";

import * as React from "react";
import { CreditCard, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/config/brand";
import {
  PRICING_TIERS,
  formatInr,
  getPaymentGatewayStatus,
} from "@/config/pricing";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function SettingsPage() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [savingPassword, setSavingPassword] = React.useState(false);

  const gateway = getPaymentGatewayStatus();

  React.useEffect(() => {
    const loadProfile = async () => {
      const supabase = createClient();
      if (!supabase) {
        setLoading(false);
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email || "");
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .single();
        setFullName(profile?.full_name || (user.user_metadata?.full_name as string) || "");
      }
      setLoading(false);
    };
    loadProfile();
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) return;
    setSavingProfile(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not signed in");

      const { error } = await supabase
        .from("profiles")
        .upsert({ id: user.id, full_name: fullName.trim(), email: user.email || email });
      if (error) throw error;
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword("");
      toast.success("Password changed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-44 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
          Account &amp; Plan Settings
        </h1>
        <p className="mt-1 text-sm text-muted">
          Manage your profile, security credentials, and INR plan summary.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
          <CardDescription>Update how your name appears in {BRAND.name}.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">Full Name</label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">Email</label>
              <Input value={email} disabled />
            </div>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save Profile</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card id="billing">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-primary" />
                <span>Plan &amp; INR Billing</span>
              </CardTitle>
              <CardDescription className="mt-1">{gateway.providerLabel}</CardDescription>
            </div>
            <Badge variant="teal">Preview Access Active</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/40 p-3.5"
              >
                <div>
                  <p className="font-display text-sm font-semibold text-foreground">
                    {tier.name}
                  </p>
                  <p className="font-mono text-[11px] text-muted">
                    {tier.monthlyDeckLimit} presentations / mo
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-base font-bold text-foreground">
                    {formatInr(tier.monthlyPriceInr)}
                    <span className="text-xs font-normal text-muted">/mo</span>
                  </p>
                  {tier.annualPriceInr > 0 && (
                    <p className="font-mono text-[10px] text-secondary">
                      {formatInr(tier.annualPriceInr)}/yr
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="rounded-lg border border-border bg-background p-3 text-xs leading-relaxed text-muted">
            {gateway.note}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>Set a new password for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordUpdate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-foreground">
                New Password (min 8 characters)
              </label>
              <Input
                type="password"
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" variant="outline" disabled={savingPassword}>
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Update Password</span>
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
