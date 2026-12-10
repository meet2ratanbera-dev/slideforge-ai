# SlideForge AI — API Documentation

All API routes run server-side inside Next.js App Router (`src/app/api/**`). Secrets (`GEMINI_API_KEY`, `TAVILY_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are never exposed to client bundles.

---

## 1. Health Check
**`GET /api/health`**
- **Auth**: Public
- **Response (`200`)**:
```json
{
  "status": "ok",
  "services": {
    "supabase": true,
    "gemini": true,
    "tavily": true
  },
  "timestamp": "2026-12-07T18:00:00.000Z"
}
```

---

## 2. Document Parsing
**`POST /api/parse-document`**
- **Auth**: Public / Rate-limited (20 req/min)
- **Content-Type**: `multipart/form-data` with field `file` (`.pdf`, `.docx`, `.txt`, `.md`, max 8 MB)
- **Response (`200`)**:
```json
{
  "fileName": "brief.pdf",
  "text": "Extracted normalized text...",
  "charCount": 14280,
  "wasTruncated": false
}
```

---

## 3. Research & Outline Generation (SSE Stream)
**`POST /api/research/outline`**
- **Auth**: Required (Supabase session cookie)
- **Rate Limit**: 10 requests / minute per user
- **Request Body**: Validated by `researchOutlineRequestSchema` (`topic`, `presentationType`, `slideCount`, `templateId`, `customization`, `researchDepth`, optional `referenceUrl`, `uploadedDocumentText`).
- **Response**: `text/event-stream` emitting:
  - `event: progress` -> `{ stage, stepNumber, label, detail, status, sourcesFound? }`
  - `event: complete` -> `{ sources: ResearchSource[], outline: PresentationOutline }`
  - `event: error` -> `{ code, message }`

---

## 4. Presentations Collection
### `GET /api/presentations`
- **Auth**: Required
- **Query Params**: `search`, `type`, `sort` (`updated_at` | `created_at` | `title` | `slide_count`)
- **Response (`200`)**: `{ presentations: PresentationSummary[] }`

### `POST /api/presentations`
- **Auth**: Required · Rate-limited (10 req/min)
- **Body**: `{ config, outline, sources }`
- **Action**: Generates structured slide deck via `GeminiAIProvider`, inserts into `presentations`, `slides`, and `research_sources` with RLS ownership.
- **Response (`201`)**: `{ id, presentation, slides }`

---

## 5. Single Presentation Operations
**`/api/presentations/[id]`** (Auth Required, owner-checked)
- **`GET`**: Returns `{ presentation, slides, sources, exports }`.
- **`PATCH`**: Autosave updates `{ title?, templateId?, customization?, slides? }`.
- **`DELETE`**: Permanently deletes presentation and cascading rows.
- **`POST`** (`{ action: "duplicate" }`): Clones presentation, slides, and sources.

---

## 6. AI Slide Assistant
**`POST /api/slides/ai-edit`**
- **Auth**: Required · Rate-limited (25 req/min)
- **Body**: `{ presentationId?, action, targetLayout?, slide, topic, sources, language }`
- **Actions**: `rewrite`, `professional`, `simplify`, `expand`, `shorten`, `change_layout`, `image_suggestion`, `improve_design`.
- **Response (`200`)**: `{ slide: SlideContent }`

---

## 7. Native Exports
### `POST /api/export/pptx`
- Generates 16:9 editable PowerPoint (`.pptx`) via PptxGenJS with native charts, speaker notes, and source links. Archives to Supabase Storage `slideforge-exports` when `presentationId` is provided.
- **Response**: Binary stream (`application/vnd.openxmlformats-officedocument.presentationml.presentation`).

### `POST /api/export/pdf`
- Generates 16:9 vector PDF (`960 x 540 pt`) via `pdf-lib` with vector charts and clickable URI link annotations. Archives to Supabase Storage `slideforge-exports`.
- **Response**: Binary stream (`application/pdf`).

---

## 8. Slide Asset Upload
**`POST /api/upload-image`**
- **Auth**: Required
- **Content-Type**: `multipart/form-data` (`file`: PNG/JPEG/WebP <= 5 MB, `presentationId`)
- **Response (`200`)**: `{ url, path }` (signed 7-day URL from Supabase Storage `slideforge-assets`).

---

## 9. Saved Custom Templates
- **`GET /api/saved-templates`**: List user's saved template presets.
- **`POST /api/saved-templates`**: Save `{ name, baseTemplateId, customization }`.
- **`DELETE /api/saved-templates?id=<uuid>`**: Remove saved preset.

---

## 10. Visual & Diagram Endpoints
- **`GET /api/visuals/diagram`**: List saved `visual_assets` for the Visual Library.
- **`POST /api/visuals/diagram`**: Rebuild/convert a `DiagramSpec` across `mermaid`, `d2`, `excalidraw`, and `svg` engines with theme palette overrides.
- **`POST /api/visuals/resolve-image`**: Resolve context-matched photography (Unsplash / Wikimedia Commons) or custom SVG technical illustrations.

## 11. Administrator AI Configuration
- **`GET /api/admin/ai-config`** (Admin role required): Returns masked provider status (never raw secrets), model registry, governance settings, and recent `ai_usage_logs`.
- **`POST /api/admin/ai-config`** (Admin role required): Update providers, toggle/upsert models, assign primary task routing, update research/image limits, or run `refresh_availability`.
