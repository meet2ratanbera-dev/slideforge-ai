import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/landing/navbar";
import { SLIDE_TEMPLATES } from "@/lib/slides/templates";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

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
    <div className="min-h-screen bg-background text-foreground">
      <Navbar isAuthenticated={isAuthenticated} />
      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <Badge variant="default">10 Curated Templates</Badge>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">Presentation Design Gallery</h1>
            <p className="mt-2 text-base text-muted">
              Choose any visual system below to launch the creation wizard with its palette and typography preloaded.
            </p>
          </div>
          <Button asChild>
            <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
              Create Custom Deck <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {SLIDE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-soft"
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
                  <h2 className="text-base font-semibold text-foreground">{tpl.name}</h2>
                  <Badge variant="neutral">{tpl.category}</Badge>
                </div>
                <p className="mt-2 flex-1 text-sm text-muted">{tpl.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-1.5">
                    {[tpl.colors.background, tpl.colors.surface, tpl.colors.primary, tpl.colors.secondary].map(
                      (c, i) => (
                        <span
                          key={i}
                          title={c}
                          className="h-4 w-4 rounded-full border border-border"
                          style={{ backgroundColor: c }}
                        />
                      )
                    )}
                    <span className="ml-2 text-xs text-muted">{tpl.typography.fontLabel}</span>
                  </div>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={isAuthenticated ? `/create?template=${tpl.id}` : `/auth/signup`}>
                      Use
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
