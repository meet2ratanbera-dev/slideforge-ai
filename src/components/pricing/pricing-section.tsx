"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Info, Sparkles } from "lucide-react";
import {
  PRICING_TIERS,
  buildModularCheckoutPreview,
  getPaymentGatewayStatus,
  getTierPriceDisplay,
  type BillingInterval,
  type PricingTier,
} from "@/config/pricing";
import { GlassSurface } from "@/components/ui/glass";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function PricingSection({
  isAuthenticated = false,
  compact = false,
}: {
  isAuthenticated?: boolean;
  compact?: boolean;
}) {
  const [interval, setInterval] = React.useState<BillingInterval>("monthly");
  const [selectedTier, setSelectedTier] = React.useState<PricingTier | null>(null);

  const gatewayStatus = getPaymentGatewayStatus();
  const previewSession = selectedTier
    ? buildModularCheckoutPreview(selectedTier.id, interval)
    : null;

  return (
    <div id="pricing" className={cn(compact ? "py-4" : "")}>
      <div className="text-center">
        <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
          Transparent INR Pricing
        </span>
        <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Simple plans built for students, researchers &amp; teams
        </h2>
        <p className="mx-auto mt-2.5 max-w-2xl text-base text-muted">
          Start free with verified research and PDF export. Upgrade seamlessly in Indian Rupees as your presentation volume grows.
        </p>

        {/* Monthly / Annual Billing Toggle */}
        <div className="glass-surface-subtle mt-7 inline-flex items-center rounded-xl p-1">
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setInterval("monthly")}
            className={cn(
              "rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              interval === "monthly"
                ? "bg-primary text-primary-foreground"
                : "text-muted hover:text-foreground"
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setInterval("annual")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
              interval === "annual"
                ? "bg-primary text-primary-foreground"
                : "text-muted hover:text-foreground"
            )}
          >
            <span>Annual</span>
            <span
              className={cn(
                "rounded px-1.5 py-0.5 font-mono text-[10px]",
                interval === "annual"
                  ? "bg-white/20 text-white"
                  : "bg-secondary/15 text-secondary"
              )}
            >
              Save ~16%
            </span>
          </button>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PRICING_TIERS.map((tier) => {
          const { priceText, periodText, annualSavingsPct } = getTierPriceDisplay(
            tier,
            interval
          );

          return (
            <GlassSurface
              key={tier.id}
              variant={tier.highlighted ? "elevated" : "default"}
              interactive
              spotlight
              selected={Boolean(tier.highlighted)}
              className="flex flex-col rounded-[20px] p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-foreground">
                  {tier.name}
                </h3>
                {tier.badge && (
                  <Badge variant={tier.highlighted ? "default" : "teal"}>
                    {tier.badge}
                  </Badge>
                )}
              </div>

              <div className="mt-4 flex items-baseline gap-1">
                <span className="font-display text-3xl font-bold tracking-tight text-foreground tabular-nums">
                  {priceText}
                </span>
                <span className="text-xs font-medium text-muted">{periodText}</span>
              </div>

              {interval === "annual" && annualSavingsPct > 0 ? (
                <p className="mt-1 font-mono text-[11px] text-secondary">
                  Billed annually · Save {annualSavingsPct}%
                </p>
              ) : (
                <p className="mt-1 font-mono text-[11px] text-muted">
                  {tier.monthlyDeckLimit} decks / month
                </p>
              )}

              <p className="mt-3 text-xs leading-relaxed text-muted">{tier.description}</p>

              <ul className="mt-5 flex-1 space-y-2.5 border-t border-border pt-5 text-xs">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2 text-foreground">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-secondary" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              {tier.monthlyPriceInr === 0 ? (
                <Button asChild variant="outline" className="mt-6 w-full">
                  <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
                    {tier.ctaLabel}
                  </Link>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant={tier.highlighted ? "default" : "outline"}
                  className="mt-6 w-full"
                  onClick={() => setSelectedTier(tier)}
                >
                  {tier.ctaLabel}
                </Button>
              )}
            </GlassSurface>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-muted">
        <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
        <span>{gatewayStatus.note}</span>
      </div>

      {/* Modular Payment Gateway Preview Dialog */}
      <Dialog open={Boolean(selectedTier)} onOpenChange={(open) => !open && setSelectedTier(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">
              {selectedTier?.name} Plan Summary ({interval === "annual" ? "Annual" : "Monthly"})
            </DialogTitle>
            <DialogDescription>
              {gatewayStatus.providerLabel}
            </DialogDescription>
          </DialogHeader>

          {selectedTier && previewSession && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-surface-muted/50 p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-foreground">
                    Slyvora {selectedTier.name}
                  </span>
                  <span className="font-display text-2xl font-bold text-foreground">
                    {getTierPriceDisplay(selectedTier, interval).priceText}
                    <span className="text-xs font-normal text-muted">
                      {getTierPriceDisplay(selectedTier, interval).periodText}
                    </span>
                  </span>
                </div>
                <p className="mt-1 font-mono text-xs text-muted">
                  Allowance: {selectedTier.monthlyDeckLimit} presentations / month
                </p>
              </div>

              <div className="rounded-lg border border-primary/25 bg-primary/5 p-3.5 text-xs leading-relaxed text-foreground">
                <p className="font-semibold text-primary">Modular Billing Preview</p>
                <p className="mt-1 text-muted">{previewSession.message}</p>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={() => setSelectedTier(null)}>
                  Close
                </Button>
                <Button asChild>
                  <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>{isAuthenticated ? "Launch Creation Wizard" : "Continue Free"}</span>
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
