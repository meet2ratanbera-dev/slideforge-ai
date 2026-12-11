import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BRAND } from "@/config/brand";
import { AmbientBackdrop } from "@/components/ui/glass";
import { Navbar } from "@/components/landing/navbar";
import { HeroInput } from "@/components/landing/hero-input";
import { HeroInteractivePreview } from "@/components/landing/hero-preview";
import { LandingSections } from "@/components/landing/landing-sections";
import { Footer } from "@/components/landing/footer";
import { ScrollProgressBar } from "@/components/motion/scroll-primitives";
import { Button } from "@/components/ui/button";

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
    <div className="relative min-h-screen bg-background text-foreground">
      <AmbientBackdrop />
      <ScrollProgressBar />
      <Navbar isAuthenticated={isAuthenticated} transparentAtTop />

      <main>
        {/* SECTION 1: HERO & INTERACTIVE TRANSFORMATION DEMO */}
        <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-18">
          <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
            <div className="glass-surface-subtle inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#536DFE] to-[#8B5CF6]" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-foreground">
                {BRAND.name}
              </span>
              <span>·</span>
              <span>{BRAND.tagline}</span>
            </div>

            <h1 className="mx-auto mt-6 max-w-4xl font-display text-4xl font-bold tracking-[-0.025em] text-foreground sm:text-6xl lg:text-[66px] lg:leading-[1.04]">
              Turn Complex Ideas Into{" "}
              <span className="font-editorial italic font-normal bg-gradient-to-r from-[#536DFE] to-[#8B5CF6] bg-clip-text text-transparent">
                Remarkable
              </span>{" "}
              Presentations.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Research deeply. Visualize intelligently. Create presentations that make every idea clear, compelling and memorable.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" asChild className="h-11 px-6">
                <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
                  <span>Create Your Presentation</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="h-11 px-6">
                <Link href="/templates">Explore Templates</Link>
              </Button>
            </div>

            <HeroInput isAuthenticated={isAuthenticated} />

            <HeroInteractivePreview />

            {/* Subtle Scroll Indicator */}
            <div className="mt-12 flex justify-center">
              <a
                href="#product"
                className="glass-surface-subtle inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted transition-colors hover:text-foreground"
              >
                <span>Scroll to explore</span>
                <ArrowDown className="h-3.5 w-3.5 animate-bounce" />
              </a>
            </div>
          </div>
        </section>

        <LandingSections isAuthenticated={isAuthenticated} />
      </main>

      <Footer />
    </div>
  );
}
