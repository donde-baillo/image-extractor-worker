# Progress

- What works
  - Endpoints: `/`, `/health`, `/status`, `/extract`, `/extract-form`, `/extract-form-enhance` wired via Hono.
  - Validation, error handling, JSON logging, performance metrics.
  - Compression service integration with timeouts and error handling.
  - AI vision integration with strict prompt, timeout, and fallback.
- What's left
  - Add tests for happy-path and failure-path (compression timeout, invalid image, AI fallback).
  - Align `config.endpoints` list with actual routes.
  - Verify `wrangler.jsonc` compatibility_date and bindings for environments.
- Known issues
  - `config.endpoints` currently only lists `/extract`, `/health` (missing others).
  - Vision model neuronCosts: both primary and fallback set to 280; confirm pricing/neurons per chosen models.
