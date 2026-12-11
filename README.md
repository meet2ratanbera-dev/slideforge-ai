<div align="center">

# Slyvora

### *Ideas, intelligently presented.*

An AI-powered research, presentation generation, visual diagramming, 3-pane studio editing, and native export SaaS platform built with Next.js 15, Gemini, Tavily, and Supabase.

[![Live Demo](https://img.shields.io/badge/Live_Demo-slideforge--ai--kohl.vercel.app-536DFE?style=for-the-badge&logo=vercel&logoColor=white)](https://slideforge-ai-kohl.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

**[Launch Live App](https://slideforge-ai-kohl.vercel.app)** · **[Architecture](docs/ARCHITECTURE.md)** · **[API Reference](docs/API.md)** · **[Error Handling](docs/ERROR_HANDLING.md)**

</div>

---

## Live Deployment

> **Try Slyvora now:** **[https://slideforge-ai-kohl.vercel.app](https://slideforge-ai-kohl.vercel.app)**

---

## Overview

**Slyvora** transforms any topic, reference URL, or uploaded document (`.pdf`, `.docx`, `.txt`, `.md`) into an evidence-backed, multi-layout presentation.

Unlike generic text-to-slide generators, Slyvora runs a **9-stage research-to-QA pipeline**:
1. Executes **live web research** via Tavily (`@tavily/core`) and ranks source authority (`.gov`, `.edu`, peer-reviewed journals, official reports).
2. Synthesizes claims with **strict anti-hallucination verification** so statistics are cited rather than fabricated.
3. Lets you refine an **editable storyline outline** streamed in real time over Server-Sent Events (SSE).
4. Plans visual intelligence with **4 diagram engines** (Mermaid, D2, Excalidraw/RoughJS, Custom SVG), **8 chart types**, and **23 slide layouts** across **10 curated design systems**.
5. Exports **native editable PowerPoint (`.pptx`)**, **vector PDF (`.pdf`)** with clickable citations, **PNG slide bundles (`.zip`)**, and **Markdown outlines (`.md`)** from a unified design system.

---

## Core Capabilities

### 1. Live AI Research & Anti-Hallucination Engine
- Multi-query planning, parallel web search, and full-page extraction via `@tavily/core`.
- Source authority tiering (`government`, `academic`, `journal`, `official_report`, `reputable_news`, `web`), credibility scoring, and publication date extraction.
- Multi-provider AI routing across **Google Gemini** (`@google/genai`), **Groq**, **OpenRouter**, and **Ollama**, with task-specialized routing (`research_planning`, `content_generation`, `content_verification`, `diagram_planning`, `visual_planning`, `quality_review`, `fast_rewriting`) and automatic fallback.

### 2. Editorial Landing Experience & Guided Creation Wizard (`/create`)
- **Theme-Aware Glassmorphism UI**: Full light and dark mode support (`next-themes`) across all landing, wizard, dashboard, and studio surfaces (`GlassSurface`, `AmbientBackdrop`, `StickyWorkflowShowcase`, `HorizontalTemplateGallery`, `BeforeAfterDemo`).
- **Scroll Choreography**: GSAP `ScrollTrigger` + Framer Motion scroll progress, sticky 5-stage workflow walkthrough, parallax visual frames, and reduced-motion support.
- **7-Step Guided Creation Wizard**: Input from a prompt/topic, reference URL, or uploaded `.pdf` / `.docx` / `.txt` / `.md` document (up to 8 MB); configure **8 presentation types**, audience level, content density, citation style (`APA`, `MLA`, `IEEE`, `Chicago`, `Inline`), and research depth (`quick`, `standard`, `deep`) with real-time SSE progress (`ResearchProgressPanel`).

### 3. Visual Intelligence, 23 Layouts & 10 Curated Templates
- **23 Slide Layouts**: Full-Bleed Title, Minimal Title, Section Divider, Introduction, Text & Image, Image-Led Explanation, Two-Column Explanation, Comparison, Three-Column Cards, Full-Width Infographic, Process Flow, Timeline, Architecture Diagram, Technical Diagram, Data Visualization, Bar Chart, Line Chart, Pie/Share Chart, Statistical Highlight, Case Study, Quote Slide, Conclusion, and References.
- **4 Diagram Engines**: Common `DiagramSpec` supporting **Mermaid.js**, **D2** (`@terrastruct/d2`), **Excalidraw** (`roughjs` hand-drawn style), and **Custom SVG** across 13 diagram categories.
- **8 Chart Types**: `bar`, `horizontal_bar`, `line`, `pie`, `doughnut`, `area`, `scatter`, and `radar` rendered with Recharts.
- **10 Design Systems**: *Swiss Editorial*, *Midnight Technology*, *Academic Research*, *Modern Corporate*, *Minimalist White*, *Premium Dark*, *Creative Infographic*, *Scientific Presentation*, *Modern Gradient*, and *Consulting Style*.
- **7-Dimension Layout Scoring & QA**: Evaluates color contrast (WCAG AA), readability, content density, visual balance, diagram visibility, alignment, and whitespace with automated QA repair.

### 4. 3-Pane Studio Editor (`/editor/[id]`)
- Drag-and-drop slide reordering (`@dnd-kit`), inline text editing, live chart data editing, diagram source/engine switching, and image resolution (Unsplash, Wikimedia, SVG illustrations, or custom uploads to Supabase Storage).
- **Undo / Redo** (`Ctrl+Z` / `Ctrl+Y`), **Autosave**, and full-screen **Presenter Mode**.
- **11 AI Slide Assistant Actions** (`/api/slides/ai-edit`): `rewrite`, `professional`, `simplify`, `expand`, `shorten`, `change_layout`, `image_suggestion`, `improve_design`, `regenerate_slide`, `regenerate_diagram`, and `change_diagram_type`.

### 5. Native Unified Exports
- **PowerPoint (`.pptx`)** via `pptxgenjs` — editable native shapes, typography, speaker notes, vector-mapped diagrams, and native editable charts.
- **Vector PDF (`.pdf`)** via `pdf-lib` — exact 16:9 widescreen dimensions, vector graphics, charts, and clickable source citation hyperlinks.
- **PNG Bundle (`.zip`)** via `jszip` & **Markdown (`.md`)** outline export.

### 6. Transparent INR Pricing & Modular Billing (`src/config/pricing.ts`)
- Centralized Indian Rupee (`INR`) plan tiers with Monthly / Annual toggle:
  - **Free** (`₹0/month` · 3 decks/month)
  - **Student** (`₹99/month` or `₹999/year` · 15 decks/month)
  - **Pro** (`₹299/month` or `₹2,999/year` · 50 decks/month)
  - **Premium** (`₹599/month` or `₹5,999/year` · 120 decks/month)
- Modular checkout preview contract ready for Razorpay / Stripe INR without charging cards in preview mode.

### 7. Supabase Backend & Admin AI Console (`/dashboard/admin/ai`)
- Email/Password + Google OAuth authentication via `@supabase/ssr` with runtime public config fallback (`/api/auth/config`).
- PostgreSQL database with strict owner-scoped Row Level Security (RLS) and private Supabase Storage buckets (`slideforge-exports`, `slideforge-assets`).
- Admin console for configuring AI providers, model registries, dynamic availability checks, governance rules, and usage logs.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Framework & UI** | Next.js 15 (App Router, Turbopack), React 19, TypeScript 5, Tailwind CSS v4, Radix UI, Lucide Icons, `next-themes`, Framer Motion, GSAP (`ScrollTrigger`), Sonner |
| **AI & Web Research** | `@google/genai` (Gemini), Groq, OpenRouter, Ollama, `@tavily/core` (Tavily Search & Extract) |
| **Diagrams & Charts** | `mermaid`, `@terrastruct/d2`, `roughjs`, Custom SVG, `recharts` |
| **Document Parsing** | `unpdf` (PDF), `mammoth` (DOCX) |
| **Export Engines** | `pptxgenjs` (`.pptx`), `pdf-lib` (`.pdf`), `jszip` (`.zip` PNG bundles) |
| **Editor Interactions** | `@dnd-kit/core`, `@dnd-kit/sortable` |
| **Backend & Auth** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL with RLS, Supabase Storage |
| **Validation & Testing** | `zod`, `vitest`, ESLint 9 |

---

## Project Structure

```text
├── docs/
│   ├── ARCHITECTURE.md               # System architecture & 9-stage pipeline details
│   ├── API.md                        # Server API routes & SSE stream contract
│   └── ERROR_HANDLING.md             # Uniform error envelope & status codes
├── supabase/
│   └── migrations/
│       ├── 0001_initial_schema.sql   # Core tables, RLS policies, profile sync, storage buckets
│       ├── 0002_grant_table_privileges.sql
│       └── 0003_ai_architecture_and_upgrades.sql  # AI provider/model registry, usage logs, visual assets
└── src/
    ├── config/
    │   ├── brand.ts                  # Centralized Slyvora brand identity, tokens & bucket names
    │   └── pricing.ts                # Centralized INR pricing tiers & modular billing contract
    ├── app/
    │   ├── page.tsx                  # Landing page & interactive 5-stage hero preview
    │   ├── templates/                # Public template gallery
    │   ├── auth/                     # Login, signup, forgot/reset password, OAuth callback
    │   ├── create/                   # 7-step guided creation wizard & SSE progress
    │   ├── editor/[id]/              # 3-pane presentation studio & presenter overlay
    │   ├── dashboard/                # Presentations, research, templates, settings, admin/ai
    │   └── api/                      # REST, SSE, auth config, export & admin API routes
    ├── components/
    │   ├── landing/                  # Navbar, HeroInput, HeroPreview, StickyWorkflowShowcase, TemplateGallery, BeforeAfterDemo, Footer
    │   ├── motion/                   # ScrollProgressBar, RevealBlock, ParallaxLayer, AnimatedCounter
    │   ├── pricing/                  # PricingSection (INR billing toggle & preview dialog)
    │   ├── wizard/                   # ResearchProgressPanel
    │   ├── dashboard/                # WorkspaceShell & PresentationCard
    │   ├── editor/                   # RightInspector, SortableThumbnail, PresenterOverlay
    │   ├── slides/                   # SlideCanvas, SlideChart, DiagramRenderer, SampleDecks
    │   └── ui/                       # GlassSurface, AmbientBackdrop, Button, Dialog, Accordion, etc.
    ├── lib/
    │   ├── ai/                       # Multi-provider router, registry, schemas, slide generator, QA
    │   ├── research/                 # Tavily engine, credibility scorer, citation formatter
    │   ├── visuals/                  # Diagram engine (Mermaid/D2/Excalidraw/SVG), image resolver
    │   ├── slides/                   # 10 design templates & 7-dimension layout scoring engine
    │   ├── export/                   # Native PPTX, Vector PDF, and PNG ZIP exporters
    │   ├── supabase/                 # Browser, server, middleware, admin clients & auth guards
    │   ├── security/                 # Error handling & rate limiter
    │   ├── validation/               # Zod schemas
    │   └── __tests__/                # Vitest unit, pricing/brand, and export tests
    └── types/                        # Core TypeScript definitions (Presentation, Slide, DiagramSpec)
```

---

## Getting Started (Local Development)

### 1. Prerequisites
- **Node.js** 20+ (tested on Node 24)
- **Supabase** project ([supabase.com](https://supabase.com))
- **Google Gemini API Key** ([aistudio.google.com](https://aistudio.google.com))
- **Tavily API Key** ([app.tavily.com](https://app.tavily.com))
- *Optional*: Groq API Key, OpenRouter API Key, local Ollama instance, or Unsplash Access Key

### 2. Clone & Install Dependencies
```bash
git clone https://github.com/meet2ratanbera-dev/slideforge-ai.git
cd slideforge-ai
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Yes | Base app URL (e.g., `http://localhost:3000` or `https://slideforge-ai-kohl.vercel.app`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase Project URL (`SUPABASE_URL` server fallback also supported) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase Publishable / Anon Key (`NEXT_PUBLIC_SUPABASE_ANON_KEY` also supported) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only Supabase Service Role Key |
| `GEMINI_API_KEY` | Yes | Server-only Google Gemini API Key |
| `TAVILY_API_KEY` | Yes | Server-only Tavily Search API Key |
| `GEMINI_MODEL` | No | Primary Gemini model override (defaults to `gemini-4-hydrogen`) |
| `GEMINI_FALLBACK_MODEL` | No | Fallback model on `429` rate limits (defaults to `gemini-3.5-flash-lite`) |
| `GROQ_API_KEY` | No | Optional Groq API Key for multi-provider routing |
| `OPENROUTER_API_KEY` | No | Optional OpenRouter API Key |
| `OLLAMA_BASE_URL` | No | Optional local Ollama URL (e.g., `http://127.0.0.1:11434`) |
| `UNSPLASH_ACCESS_KEY` | No | Optional Unsplash API key for slide photo resolution |
| `ADMIN_EMAILS` | No | Comma-separated admin emails allowed to access `/dashboard/admin/ai` |
| `RATE_LIMIT_MAX_REQUESTS` | No | Sliding-window max requests (default `30`) |
| `RATE_LIMIT_WINDOW_MS` | No | Rate-limit window in milliseconds (default `60000`) |

> **Security Note:** Never commit `.env.local` or prefix server-side secrets (`GEMINI_API_KEY`, `TAVILY_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) with `NEXT_PUBLIC_`.

### 4. Apply Database Migrations & Storage Policies
Apply all SQL migrations in `supabase/migrations/` in order using the **Supabase SQL Editor** or Supabase CLI:
```bash
supabase db push
```
Migrations included:
- `0001_initial_schema.sql` — Creates `profiles`, `presentations`, `slides`, `research_sources`, `exports`, `saved_templates`, owner-scoped RLS policies, `auth.users` sync trigger, and private Storage buckets (`slideforge-exports`, `slideforge-assets`).
- `0002_grant_table_privileges.sql` — Grants required Postgres table privileges.
- `0003_ai_architecture_and_upgrades.sql` — Adds `ai_providers_config`, `ai_model_registry`, `ai_usage_logs`, `visual_assets`, and `system_settings`.

To enable **Google OAuth**, open your Supabase Dashboard -> **Authentication -> URL Configuration -> Redirect URLs**, add:
- `http://localhost:3000/auth/callback` (local dev)
- `https://slideforge-ai-kohl.vercel.app/auth/callback` (production)

### 5. Run the Development Server
```bash
npm run dev
```
Visit [http://localhost:3000](http://localhost:3000).

---

## Verification & Testing

```bash
npm run typecheck   # TypeScript strict check (tsc --noEmit)
npm run lint        # ESLint check
npm test            # Vitest unit, brand/pricing & export tests
npm run build       # Production Next.js build
```

---

## Deploying to Vercel

Slyvora is deployed at **[https://slideforge-ai-kohl.vercel.app](https://slideforge-ai-kohl.vercel.app)**.

To deploy your own instance on Vercel:
1. Import the repository in Vercel.
2. Add all required environment variables from `.env.example` in **Project Settings -> Environment Variables**, setting `NEXT_PUBLIC_APP_URL` to your Vercel URL.
3. Add `https://<your-vercel-domain>/auth/callback` to **Supabase Authentication -> Redirect URLs**.
4. Deploy (`next build`).

---

## Documentation

- [Technical Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Error Handling Guide](docs/ERROR_HANDLING.md)
- [Database Migrations](supabase/migrations/)
