# Image Extractor Worker

Cloudflare Worker that accepts an image, optionally compresses it, runs a vision/OCR model, and returns OCR text plus structured key details with processing metadata.

## Features
- Binary upload (`/extract`) and form-data upload (`/extract-form`, `/extract-form-enhance`)
- Validation for size and supported formats (JPEG/PNG/WebP) up to 10MB
- Optional external compression via `COMPRESS_SERVICE_URL`
- Cloudflare AI vision with timeout + fallback model
- Structured JSON response with metadata (sizes, ratios, model, neurons, estimated cost)
- JSON structured logging with performance timing per stage

## Architecture
- Runtime: Cloudflare Workers + Hono router
- Entry: `src/index.ts` → routes in `src/routes/imageRoutes.ts`
- Services: `src/services/compressService.ts`, `src/services/visionService.ts`, `src/services/imageProcessor.ts`
- Utils: `src/utils/logger.ts`, `src/utils/errorHandler.ts`, `src/utils/validation.ts`
- Config: `src/config.ts` (limits, prompts, timeouts, costs)

## Endpoints
- GET `/` — basic service info
- GET `/health` — health check
- GET `/status` — status + config snapshot + AI binding availability
- POST `/extract` — binary image in request body
- POST `/extract-form` — multipart form-data with field `image`
- POST `/extract-form-enhance` — same as above, runs external enhancement first

## Environment & Config
- Worker config: see `wrangler.jsonc`
  - `compatibility_flags`: `nodejs_compat`
  - `vars.COMPRESS_SERVICE_URL`: default `https://compress-image.fly.dev` (override per env)
- App config: `src/config.ts`
  - `image.maxSizeBytes`: 10MB, `allowedFormats`: JPEG/PNG/WebP
  - Vision models: primary `@cf/meta/llama-3.2-11b-vision-instruct`, fallback `@cf/llava-hf/llava-1.5-7b-hf`, `maxTokens: 1000`
  - Timeouts: compression 15s, model 45s, total 60s
  - Costing: `$0.00001` per neuron; metadata includes neurons + estimated USD cost

Note: The binding `AI` is configured by Wrangler/Workers; you don’t pass keys directly here.

## Quickstart
1) Install deps
```bash
pnpm i  # or npm i
```
2) Develop locally
```bash
pnpm dev  # or npm run dev
```
3) Deploy
```bash
pnpm deploy  # or npm run deploy
```
4) Optional: generate durable types from your worker env
```bash
pnpm cf-typegen
```

## Usage Examples
- Binary upload (`/extract`)
```bash
curl -X POST \
  -H "Content-Type: image/png" \
  --data-binary @path/to/image.png \
  http://127.0.0.1:8787/extract
```

- Form-data (`/extract-form`)
```bash
curl -X POST -F image=@path/to/image.png http://127.0.0.1:8787/extract-form
```

- Enhanced form-data (`/extract-form-enhance`)
```bash
curl -X POST -F image=@path/to/image.png http://127.0.0.1:8787/extract-form-enhance
```

- Status/Health
```bash
curl http://127.0.0.1:8787/status
curl http://127.0.0.1:8787/health
```

## Response Shape
Successful extraction:
```json
{
  "success": true,
  "data": {
    "success": true,
    "description": "<<<OCR>>>...<<<END>>>\n--- KEY INFO ---\n• ...\n--- SUMMARY ---\n...",
    "metadata": {
      "originalSize": 123456,
      "processedSize": 23456,
      "compressionRatio": 0.19,
      "processingTime": 842,
      "format": "image/webp",
      "neuronsUsed": 280,
      "estimatedCost": 0.0028,
      "modelUsed": "@cf/meta/llama-3.2-11b-vision-instruct"
    }
  }
}
```

Error (standardized):
```json
{
  "success": false,
  "error": { "code": "INVALID_IMAGE", "message": "...", "details": "..." }
}
```

Error codes:
- `INVALID_IMAGE`, `PROCESSING_FAILED`, `COMPRESSION_FAILED`, `VISION_MODEL_FAILED`, `SERVICE_UNAVAILABLE`, `INTERNAL_ERROR`

## Testing
- Local utilities: `test-local.js` and `create-test-image.js`
- Quick test
```bash
node test-local.js
```
- Recommendation: add integration tests for
  - happy path `/extract`
  - compression timeout/failure
  - invalid image format/oversize
  - vision model fallback path

## Logging
- JSON logs to stdout with levels: debug/info/warn/error
- Performance metrics per stage (`compression`, `vision`, full processing) when enabled in config

## Notes & Limits
- Max image size: 10MB
- Supported: JPEG, PNG, WebP
- External services
  - Compression: `COMPRESS_SERVICE_URL` (overridable per env). If unavailable, request fails gracefully with `COMPRESSION_FAILED` or `SERVICE_UNAVAILABLE`.
  - Vision: Cloudflare AI `AI` binding with fallback model logic and timeouts.

## Troubleshooting
- 415/400 errors: verify `Content-Type` and format; ensure <10MB
- Compression errors: confirm `COMPRESS_SERVICE_URL` is reachable; adjust timeout in `config`
- Vision errors: check Workers AI availability in `/status`; logs will include model and error details
