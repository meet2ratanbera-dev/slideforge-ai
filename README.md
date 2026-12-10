# SlideForge AI

> **Research Smarter. Present Better.**
> An AI-powered research, presentation generation, editing, and native export SaaS platform.

SlideForge AI transforms any topic, URL, or uploaded document into an evidence-backed, multi-layout presentation. Unlike generic text-to-slide tools, it executes live web research via Tavily, ranks authoritative sources (`.gov`, `.edu`, peer-reviewed journals, official reports), cross-checks statistics without fabricating numbers, lets you refine an editable outline, and exports native editable **PowerPoint (`.pptx`)** and **vector PDF (`.pdf`)** from a single unified design system.

---

## Core Capabilities

- **Live AI Research Engine**: Multi-query planning, parallel web search & full-page extraction (`@tavily/core`), source authority classification, publication date extraction, and strict anti-hallucination synthesis via **Gemini (`@google/genai`, `gemini-4-hydrogen`)**.
- **7-Step Guided Creation Wizard**: Topic/DOCX/PDF upload, 8 presentation types, strict slide counts (5–20 or custom), 10 curated templates, palette/typography/audience/citation controls, Quick/Standard/Deep research depth, and an interactive outline editor with live SSE progress.
- **15 Intelligent Slide Layouts**: Title, Introduction, Text & Image, Two-Column Comparison, Timeline, Process Diagram, Statistical Dashboard, Bar/Line/Pie Charts (Recharts), Infographic, Quote, Case Study, Conclusion, and References.
- **3-Pane Studio Editor**: Drag-and-drop slide reordering (`@dnd-kit`), inline text editing, live chart data editor, image upload to Supabase Storage, Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), Autosave, Full-screen Presenter Mode, and 8 AI Slide Assistant tools.
- **Native Unified Exports**:
  - **PowerPoint (`.pptx`)** via `pptxgenjs` with editable shapes, text, speaker notes, and native editable charts.
  - **Vector PDF (`.pdf`)** via `pdf-lib` with exact 16:9 dimensions (`960 x 540 pt`), vector charts, and clickable citation hyperlinks.
  - **PNG Slide Bundle (`.zip`)** & **Markdown Outline (`.md`)**.
- **Supabase Backend**: Email/Password + Google OAuth authentication, PostgreSQL schema with Row Level Security (RLS), and private Storage buckets for uploaded assets and archived exports.

---

## Quick Setup

### 1. Prerequisites
- **Node.js** 20+ (tested on Node 24)
- **Supabase** project ([supabase.com](https://supabase.com))
- **Google Gemini API Key** ([aistudio.google.com](https://aistudio.google.com))
- **Tavily API Key** ([app.tavily.com](https://app.tavily.com))

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your credentials:
```bash
cp .env.example .env.local
```

Required variables:
- `NEXT_PUBLIC_APP_URL` — e.g. `http://localhost:3000`
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase Project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase Publishable / Anon Key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase Service Role Key (server-only)
- `GEMINI_API_KEY` — Google Gemini API Key (server-only)
- `TAVILY_API_KEY` — Tavily Search API Key (server-only)

### 4. Apply Database Schema & Storage Policies
Run the migration in `supabase/migrations/0001_initial_schema.sql` using the **Supabase SQL Editor** or Supabase CLI:
```bash
supabase db push
```
This creates:
- `public.profiles`, `public.presentations`, `public.slides`, `public.research_sources`, `public.exports`, `public.saved_templates`
- Strict owner-scoped Row Level Security (`(select auth.uid()) = user_id`)
- Automatic `profiles` sync trigger on `auth.users`
- Private Storage buckets `slideforge-exports` and `slideforge-assets`

To enable **Google OAuth**, add `<your-origin>/auth/callback` to **Authentication -> URL Configuration -> Redirect URLs** in your Supabase Dashboard and enable the Google provider.

### 5. Run Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Verification & Testing

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint check
npm test            # Vitest unit & export tests (PPTX, PDF, credibility, validation)
npm run build       # Production Next.js build
```

---

## Project Documentation
- [Technical Architecture](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Error Handling Guide](docs/ERROR_HANDLING.md)
- [Database Migration](supabase/migrations/0001_initial_schema.sql)
