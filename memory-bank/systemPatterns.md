# System Patterns

- Architecture
  - Cloudflare Worker using Hono for routing (`src/index.ts`, `src/routes/imageRoutes.ts`).
  - Services: `compressService` (external HTTP service), `visionService` (Cloudflare AI binding), `imageProcessor` (pipeline + metadata), utils (`logger`, `errorHandler`, `validation`), config in `src/config.ts`.
- Core Flow (extract)
  1) Validate buffer and format (JPEG/PNG/WebP) and options
  2) Analyze image to pick recommended model
  3) Compress (when applicable) via `COMPRESS_SERVICE_URL`
  4) Run AI model with strict prompt and timeout + fallback model
  5) Validate description and build `ProcessingMetadata`
  6) Respond with `ApiResponse`
- Error Handling
  - Central `AppError` with `code`, `statusCode`, `details`; `handleError` converts to `ApiError`.
- Logging
  - Structured JSON with levels; performance timers per stage; singleton `logger`.
- Config & Env
  - `config` holds limits, prompts, timeouts, costs; env var `COMPRESS_SERVICE_URL` overrides default.
- Resilience
  - Timeouts for compression and AI
  - Fallback model on AI failure
