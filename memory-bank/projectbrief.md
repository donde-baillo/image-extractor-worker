# Project Brief

- Name: Image Extractor Worker
- Purpose: Cloudflare Worker that accepts an image, optionally compresses it, runs a vision/OCR model, and returns OCR text and structured key details.
- Primary Users: Upstream services that need robust OCR + summary via HTTP API.
- Scope:
  - Endpoints: `/` (info), `/health`, `/status`, `/extract`, `/extract-form`, `/extract-form-enhance`.
  - Image validation, optional compression via external service, AI vision integration, structured response with metadata and cost estimates.
- Non-goals:
  - Persistent storage, user auth, frontend UI, batch processing.
- Success Criteria:
  - Low-latency extraction with clear error reporting, stable API, and predictable costs.
