# Agent guide

This repository is a Node.js + TypeScript solution for the "Go beyond your stack" challenge: a learning-path service with a skill profile, gap analysis, ordered learning path, progress tracking and an LLM agent.

## Layout

- `src/` — Express 5 API (server).
  - `src/domain/` — pure logic: skill graph, gap analysis, fallback path. No I/O besides reading `data/skills.json`.
  - `src/agent/` — the LLM feature: HTTP client, zod schemas, prompt, orchestration.
  - `src/routes/` — Express routers.
  - `src/store.ts` — SQLite persistence via `better-sqlite3`.
- `client/` — Vite + React SPA.
- `data/skills.json` — the starter skill graph (do not edit).
- `tests/` — Vitest unit tests for the domain and the agent fallback.

## Conventions

- TypeScript strict mode, ESM (`"type": "module"`), relative imports use `.js` extensions.
- Pure domain logic stays free of Express and SQLite imports so it is unit-testable.
- Runtime validation uses zod; LLM output is validated with zod before it is trusted.
- Never commit secrets. API keys come from environment variables (see `.env.example`).
- Keep the work log in `.worklog/README.md` updated: each decision has an ID and its commits carry a `Decision: D<n>` trailer.

## Commands

```sh
npm run dev          # API with tsx watch (http://localhost:4000)
npm run dev:client   # Vite dev server with /api proxy (http://localhost:5173)
npm run build        # build client + compile server
npm start            # run the built server (serves the built client)
npm test             # Vitest
npm run typecheck    # tsc --noEmit
```

## Testing the agent

The agent talks to any OpenAI-compatible chat completions endpoint. Set `OPENAI_API_KEY` (and optionally `OPENAI_BASE_URL`, `OPENAI_MODEL`) to enable it. Without a key, or with `LLM_SIMULATE_FAILURE=true`, path generation falls back to the deterministic skill-graph path.
