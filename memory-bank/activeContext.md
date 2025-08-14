# Active Context

- Current Focus: Initialize Memory Bank and align documentation with codebase.
- Recent Changes: Added Memory Bank core files; documented architecture, tech, and product context.
- Next Steps:
  - Keep config.endpoints in sync with actual routes (`/status`, `/extract-form`, `/extract-form-enhance` are present but not listed in `config.endpoints`).
  - Define test strategy (integration tests for routes, golden sample images).
  - Confirm compression service availability in each env.
- Decisions:
  - Use fallback AI model when primary fails.
  - Structured logging with performance metrics enabled.
