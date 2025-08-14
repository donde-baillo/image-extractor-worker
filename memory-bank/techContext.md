# Tech Context

- Stack: TypeScript, Hono, Cloudflare Workers (Wrangler), Cloudflare AI binding, Node.js compatibility flag.
- Entry: `src/index.ts`; Routes: `src/routes/imageRoutes.ts`.
- Scripts: `dev` (wrangler dev), `deploy` (wrangler deploy --minify), `cf-typegen`, `test` (node test-local.js).
- Dependencies: `hono`; Dev: `wrangler`, `typescript`, `@types/node`.
- Config: `wrangler.jsonc` uses `nodejs_compat`, sets `AI` binding, and `COMPRESS_SERVICE_URL` var (prod default `https://compress-image.fly.dev`).
- Limits: image size ≤ 10MB; target compression ~300KB; AI tokens ≤ 1000; multiple timeouts.
- Build: ESM modules, `tsconfig.json` present.
