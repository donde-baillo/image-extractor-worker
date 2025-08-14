# Tasks

## VAN Analysis
- Scope: Small service with clear routing, 6-7 files touched for typical changes, limited architectural impact.
- Files affected often: `src/routes/imageRoutes.ts`, `src/services/*`, `src/config.ts`, `wrangler.jsonc`.
- Integrations: External compression service, Cloudflare AI binding.
- Complexity Level: Level 2 (Simple Enhancement Planning).

## Plan (Level 2)
- Overview of changes
  - Sync `config.endpoints` with actual routes.
  - Add minimal integration tests (local) for `/extract` happy-path using a small PNG.
  - Add CI-friendly notes on env and secrets for `COMPRESS_SERVICE_URL`.
- Files to modify
  - `src/config.ts`
  - `test-local.js` (extend or add tests folder later)
  - `README.md` (optional, if desired)
- Implementation steps
  1) Update `config.endpoints` to include `/status`, `/extract-form`, `/extract-form-enhance`.
  2) Add a small sample test invocation to `test-local.js` for `/extract-form` and `/status`.
  3) Document env expectations in Memory Bank `techContext.md` or README.
- Potential challenges
  - Compression service availability across envs; timeouts.
  - AI binding requires Workers environment; local mocks for tests may be needed.
- Testing strategy
  - Use `wrangler dev` and `test-local.js` to POST a small image and verify JSON structure.
