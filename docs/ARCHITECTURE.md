# SlideForge AI — Upgraded Technical Architecture

## 1. Product Vision
**SlideForge AI** (*"Research Deeply. Design Brilliantly. Present Confidently."*) is an end-to-end research-backed presentation studio combining a multi-provider AI router, a 9-stage research-to-QA pipeline, a Napkin-inspired Visual Intelligence & Diagram Engine (Mermaid, D2, Excalidraw, Custom SVG), 23 intelligent layouts, 10 curated design systems, and unified native `.pptx` / vector `.pdf` exports.

## 2. System Architecture

```
Browser (Next.js 15 App Router + Tailwind v4 + Framer Motion + Recharts + RoughJS + Mermaid)
 ├── Public Pages: / (Landing + Interactive Preview), /templates, /auth/*
 ├── Authenticated Workspace: /dashboard, /dashboard/presentations, /dashboard/templates, /dashboard/research, /dashboard/settings
 ├── Admin Console: /dashboard/admin/ai (Providers, Model Registry, Task Routing, Usage Logs)
 ├── Creation Workspace: /create (7-step wizard + 9-stage live SSE pipeline + outline editor)
 └── Studio Editor: /editor/[id] (3-pane canvas + Diagram/Chart/Image Studio + Visual Library + QA Report + Undo/Redo)
        │
        ▼  Server API Routes (Zod validated, Auth-checked, Rate-limited)
 ├── /api/parse-document       (PDF via unpdf, DOCX via mammoth, TXT)
 ├── /api/research/outline     (SSE: Stage 01 Topic Analysis -> Stage 02 Deep Research -> Stage 03 Storyline & Outline)
 ├── /api/presentations        (GET list, POST + SSE: Stages 04-09 Slide Dev, Visual Planning, Diagrams, QA, Export Prep)
 ├── /api/presentations/[id]   (GET, PATCH, DELETE, duplicate)
 ├── /api/slides/ai-edit       (Targeted AI slide/diagram mutations + visual resolution)
 ├── /api/visuals/diagram      (Diagram rebuild/convert + Visual Library assets)
 ├── /api/visuals/resolve-image (Unsplash / Wikimedia / SVG technical illustrations)
 ├── /api/admin/ai-config      (Admin-only provider, model registry, dynamic availability, governance & logs)
 ├── /api/export/pptx          (PptxGenJS native 16:9 editable shapes for diagrams + native charts + notes)
 └── /api/export/pdf           (pdf-lib vector 16:9 slides + vector diagrams + charts + clickable citations)
```

## 3. Core Subsystems
- **AI Router & Registry (`src/lib/ai/`)**: Multi-provider support (Google Gemini, Groq, OpenRouter, Ollama) with task-specialized routing (`research_planning`, `content_generation`, `content_verification`, `diagram_planning`, `quality_review`, `fast_rewriting`), dynamic free-tier availability checking, exponential-backoff fallback, and server-side credential isolation.
- **9-Stage Pipeline (`src/lib/research/engine.ts`, `src/lib/ai/slide-generator.ts`, `src/lib/ai/quality-assurance.ts`)**: Topic Understanding → Deep Research Knowledge Base → Content Architecture Storyline → Slide-by-Slide Authoring → Visual Intelligence Planning → Diagram & Asset Generation → Layout Scoring & Optimization → Multi-Stage QA & Auto-Repair → Export Packaging.
- **Visual & Diagram Layer (`src/lib/visuals/`, `src/lib/slides/`)**: Common `DiagramSpec` interface across Mermaid.js, D2, Excalidraw (RoughJS + Excalidraw JSON), and Custom SVG; 8 chart types; 23 layouts with 7-dimension scoring; 10 design systems.
- **Database Schema (`supabase/migrations/0001..0003`)**: Additive Postgres schema preserving `profiles`, `presentations`, `slides`, `research_sources`, `exports`, and `saved_templates`, extended with `ai_providers_config`, `ai_model_registry`, `ai_usage_logs`, `visual_assets`, and `system_settings`.
