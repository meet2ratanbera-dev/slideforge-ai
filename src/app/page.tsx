import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/landing/navbar";
import { HeroInput } from "@/components/landing/hero-input";
import { HeroInteractivePreview } from "@/components/landing/hero-preview";
import { LandingSections } from "@/components/landing/landing-sections";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";

export default async function HomePage() {
  let isAuthenticated = false;
  try {
    const supabase = await createClient();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      isAuthenticated = Boolean(data?.user);
    }
  } catch {
    isAuthenticated = false;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar isAuthenticated={isAuthenticated} />

      <main>
        {/* HERO SECTION */}
        <section className="relative overflow-hidden py-16 sm:py-24">
          <div className="pointer-events-none absolute inset-x-0 -top-40 mx-auto h-96 max-w-4xl rounded-full bg-primary/8 blur-3xl" />

          <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
            <Badge variant="teal" className="mx-auto">
              Visual Intelligence · Multi-Model AI · Verified Citations
            </Badge>

            <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[58px] leading-[1.06]">
              Research Deeply. Design Brilliantly. Present Confidently.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base text-muted sm:text-lg leading-relaxed">
              Turn any topic into a beautifully designed, research-backed presentation with
              intelligent diagrams, data visualizations and professional layouts.
            </p>

            <HeroInput isAuthenticated={isAuthenticated} />

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs text-muted">
              <span>Multi-Source Academic &amp; Web Research</span>
              <span>·</span>
              <span>Mermaid, D2, Excalidraw &amp; SVG Diagrams</span>
              <span>·</span>
              <span>23 Intelligent Layouts &amp; 8 Chart Types</span>
              <span>·</span>
              <span>Editable PowerPoint (.pptx) &amp; Vector PDF</span>
            </div>

            <HeroInteractivePreview />
          </div>
        </section>

        <LandingSections isAuthenticated={isAuthenticated} />
      </main>

      {/* FOOTER */}
      <footer className="border-t border-border bg-surface py-12">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-6">
          <div>
            <BrandLogo />
            <p className="mt-2 text-xs text-muted">
              Research Deeply. Design Brilliantly. © {new Date().getFullYear()} SlideForge AI.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-sm text-muted">
            <Link href="/#features" className="hover:text-foreground">
              Features
            </Link>
            <Link href="/templates" className="hover:text-foreground">
              Templates
            </Link>
            <Link href="/#how-it-works" className="hover:text-foreground">
              How It Works
            </Link>
            <Link href="/#pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link href="/auth/login" className="hover:text-foreground">
              Sign In
            </Link>
            <Link href="/auth/signup" className="hover:text-foreground">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
