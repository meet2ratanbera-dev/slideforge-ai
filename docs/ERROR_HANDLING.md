# SlideForge AI — Error Handling Guide

All JSON error responses follow a uniform envelope:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation",
    "details": []
  }
}
```

## Standard Error Codes

| HTTP | Code | Meaning & Resolution |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Request failed Zod schema validation. Check `error.details` for field-level issues. |
| `400` | `UNSUPPORTED_FILE_TYPE` | File extension/MIME is not allowed (`.pdf`, `.docx`, `.txt`, `.md` for docs; `.png`, `.jpg`, `.webp` for slide images). |
| `400` | `FILE_TOO_LARGE` | Upload exceeds limits (8 MB for documents, 5 MB for images). |
| `401` | `UNAUTHORIZED` | Missing or expired Supabase user session. Redirect user to `/auth/login`. |
| `404` | `NOT_FOUND` | Presentation does not exist or belongs to a different user (enforced by RLS). |
| `422` | `EMPTY_DOCUMENT_TEXT` | Uploaded PDF/DOCX contained no extractable text (e.g., scanned image-only PDF). |
| `429` | `RATE_LIMITED` | Per-user/IP sliding window limit exceeded. Wait 60 seconds and retry. |
| `502` | `AI_PROVIDER_ERROR` | Gemini API returned an error or malformed output. Retry or inspect `GEMINI_API_KEY` / quota. |
| `502` | `RESEARCH_SEARCH_ERROR` | Tavily web search failed. Verify `TAVILY_API_KEY` and network access. |
| `503` | `MISSING_SUPABASE_CONFIG` | `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing in `.env.local`. |
| `503` | `MISSING_GEMINI_API_KEY` | `GEMINI_API_KEY` is missing or still set to placeholder text. |
| `503` | `MISSING_TAVILY_API_KEY` | `TAVILY_API_KEY` is missing or still set to placeholder text. |

## SSE Research Stream Errors
`/api/research/outline` emits an `event: error` frame if a downstream provider fails mid-stream, allowing the Creation Wizard UI (`ResearchProgressPanel`) to pinpoint the interrupted stage and present a Retry button without losing the user's configuration.
