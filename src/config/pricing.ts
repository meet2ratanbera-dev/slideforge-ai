/**
 * Centralized INR Pricing & Modular Billing Configuration for Slyvora.
 * All displayed prices across marketing, billing, and FAQ views derive from this file.
 */

export type BillingInterval = "monthly" | "annual";
export type PlanTierId = "free" | "student" | "pro" | "premium";

export interface PricingTier {
  id: PlanTierId;
  name: string;
  badge?: string;
  highlighted?: boolean;
  description: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  monthlyDeckLimit: number;
  ctaLabel: string;
  features: string[];
  capabilities: {
    researchDepth: "limited" | "standard" | "advanced" | "deep";
    exports: ("pdf" | "pptx" | "png")[];
    speakerNotes: boolean;
    diagrams: "none" | "standard" | "advanced";
    priorityQueue: boolean;
  };
}

export const PRICING_CURRENCY = {
  code: "INR",
  symbol: "₹",
  locale: "en-IN",
} as const;

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "free",
    name: "Free",
    description: "Explore live-researched slide generation with essential exports.",
    monthlyPriceInr: 0,
    annualPriceInr: 0,
    monthlyDeckLimit: 3,
    ctaLabel: "Start Free",
    features: [
      "3 presentations per month",
      "Basic curated templates",
      "Limited web research grounding",
      "Vector PDF export",
      "Standard generation queue",
    ],
    capabilities: {
      researchDepth: "limited",
      exports: ["pdf"],
      speakerNotes: false,
      diagrams: "none",
      priorityQueue: false,
    },
  },
  {
    id: "student",
    name: "Student",
    badge: "Academic Pick",
    description: "Designed for lectures, thesis defenses, seminars, and coursework.",
    monthlyPriceInr: 99,
    annualPriceInr: 999,
    monthlyDeckLimit: 15,
    ctaLabel: "Choose Student",
    features: [
      "15 presentations per month",
      "Academic & editorial templates",
      "Verified research citations (APA, IEEE, MLA)",
      "Editable PPTX & vector PDF export",
      "AI-generated speaker notes",
      "Standard diagram generation",
    ],
    capabilities: {
      researchDepth: "standard",
      exports: ["pdf", "pptx"],
      speakerNotes: true,
      diagrams: "standard",
      priorityQueue: false,
    },
  },
  {
    id: "pro",
    name: "Pro",
    badge: "Most Popular",
    highlighted: true,
    description: "Built for analysts, founders, consultants, and product teams.",
    monthlyPriceInr: 299,
    annualPriceInr: 2999,
    monthlyDeckLimit: 50,
    ctaLabel: "Choose Pro",
    features: [
      "50 presentations per month",
      "Advanced multi-query web & doc research",
      "All 10 design systems & custom palettes",
      "Advanced D2, Mermaid, Excalidraw & SVG diagrams",
      "8 interactive Recharts data visualizations",
      "Editable PPTX, vector PDF & PNG bundles",
      "Priority generation queue",
    ],
    capabilities: {
      researchDepth: "advanced",
      exports: ["pdf", "pptx", "png"],
      speakerNotes: true,
      diagrams: "advanced",
      priorityQueue: true,
    },
  },
  {
    id: "premium",
    name: "Premium",
    description: "Maximum depth and throughput for research-heavy organizations.",
    monthlyPriceInr: 599,
    annualPriceInr: 5999,
    monthlyDeckLimit: 120,
    ctaLabel: "Choose Premium",
    features: [
      "120 presentations per month",
      "Deep cross-checked research synthesis",
      "Premium visual & diagram intelligence",
      "All curated & saved brand templates",
      "Advanced studio editing & QA repair",
      "Priority processing & higher limits",
    ],
    capabilities: {
      researchDepth: "deep",
      exports: ["pdf", "pptx", "png"],
      speakerNotes: true,
      diagrams: "advanced",
      priorityQueue: true,
    },
  },
];

export function formatInr(amount: number): string {
  return `₹${new Intl.NumberFormat(PRICING_CURRENCY.locale, {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function getTierPriceDisplay(tier: PricingTier, interval: BillingInterval): {
  priceText: string;
  periodText: string;
  annualSavingsPct: number;
} {
  if (tier.monthlyPriceInr === 0) {
    return {
      priceText: formatInr(0),
      periodText: interval === "annual" ? "/year" : "/month",
      annualSavingsPct: 0,
    };
  }

  if (interval === "annual") {
    const monthlyTotal = tier.monthlyPriceInr * 12;
    const savingsPct = Math.round(((monthlyTotal - tier.annualPriceInr) / monthlyTotal) * 100);
    return {
      priceText: formatInr(tier.annualPriceInr),
      periodText: "/year",
      annualSavingsPct: Math.max(0, savingsPct),
    };
  }

  return {
    priceText: formatInr(tier.monthlyPriceInr),
    periodText: "/month",
    annualSavingsPct: 0,
  };
}

/**
 * Modular Payment Gateway Integration Contract.
 * Preserves honest state: paid plan billing activates only when an Indian or global
 * payment provider (e.g., Razorpay / Cashfree / Stripe INR) is connected server-side.
 */
export interface PaymentCheckoutSession {
  provider: "razorpay" | "stripe_inr" | "unconfigured";
  ready: boolean;
  planId: PlanTierId;
  interval: BillingInterval;
  amountInr: number;
  message: string;
}

export function getPaymentGatewayStatus(): {
  configured: boolean;
  providerLabel: string;
  note: string;
} {
  return {
    configured: false,
    providerLabel: "Modular INR Billing (Razorpay / Stripe INR Ready)",
    note: "All core generation, research, editing, and export features are currently available in preview mode without charging your card. Paid quota enforcement activates only when a payment gateway is connected.",
  };
}

export function buildModularCheckoutPreview(
  planId: PlanTierId,
  interval: BillingInterval
): PaymentCheckoutSession {
  const tier = PRICING_TIERS.find((t) => t.id === planId) || PRICING_TIERS[0];
  const amountInr = interval === "annual" ? tier.annualPriceInr : tier.monthlyPriceInr;
  return {
    provider: "unconfigured",
    ready: false,
    planId: tier.id,
    interval,
    amountInr,
    message:
      amountInr === 0
        ? "Free workspace access is active immediately with no payment required."
        : `Selected ${tier.name} (${formatInr(amountInr)}/${interval === "annual" ? "year" : "month"}). Billing gateway checkout is in modular preview mode — no charge will be made.`,
  };
}
