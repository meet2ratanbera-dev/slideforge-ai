import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AmbientBackdrop } from "@/components/ui/glass";
import { Navbar } from "@/components/landing/navbar";
import { Footer } from "@/components/landing/footer";
import { SLIDE_TEMPLATES } from "@/lib/slides/templates";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { Button } from "@/components/ui/button";

export default async function TemplatesGalleryPage() {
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
      <Navbar isAuthenticated={isAuthenticated} />
      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-8">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              10 Curated Design Systems
            </span>
            <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Presentation Template Gallery
            </h1>
            <p className="mt-2.5 text-base text-muted">
              Select any curated visual system below to launch Slyvora&apos;s creation wizard with its typography, spacing rules, and color tokens preloaded.
            </p>
          </div>
          <Button asChild size="lg">
            <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
              Create Custom Deck <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SLIDE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="glass-surface group flex flex-col overflow-hidden rounded-[20px] transition-all hover:-translate-y-0.5 hover:border-primary/50"
            >
              <div className="border-b border-border">
                <SlideCanvas
                  templateId={tpl.id}
                  totalSlides={10}
                  slide={{
                    slideNumber: 1,
                    title: tpl.name,
                    subtitle: `${tpl.category} · ${tpl.typography.fontLabel}`,
                    mainContent: "",
                    bulletPoints: [],
                    statistics: [],
                    layoutType: "title",
                    sourceKeys: [],
                    speakerNotes: "",
                  }}
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-foreground">
                    {tpl.name}
                  </h2>
                  <span className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-muted">
                    {tpl.category}
                  </span>
                </div>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {tpl.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
                  <div className="flex items-center gap-1.5">
                    {[
                      tpl.colors.background,
                      tpl.colors.surface,
                      tpl.colors.primary,
                      tpl.colors.secondary,
                    ].map((c, i) => (
                      <span
                        key={i}
                        title={c}
                        className="h-3.5 w-3.5 rounded-full border border-border"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <span className="ml-2 font-mono text-[11px] text-muted">
                      {tpl.typography.fontLabel}
                    </span>
                  </div>
                  <Button size="sm" variant="outline" asChild>
                    <Link
                      href={
                        isAuthenticated
                          ? `/create?template=${tpl.id}`
                          : `/auth/signup?next=${encodeURIComponent(`/create?template=${tpl.id}`)}`
                      }
                    >
                      Use style
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
