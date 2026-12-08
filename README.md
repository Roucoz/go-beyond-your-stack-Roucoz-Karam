# Learning path service

A small web service where a developer says "here's what I know, here's where I want to get", and it returns a step-by-step learning path they can track progress on.

Built in **Node.js + TypeScript**: an Express 5 API, a Vite + React SPA, SQLite persistence via `better-sqlite3`, and an LLM agent (OpenAI-compatible chat completions) with a deterministic skill-graph fallback.

## Demo

Screen recording (3 minutes, all five core capabilities plus the agent failure fallback): https://www.loom.com/share/94066acb6c7b436697c3cf28af10153a

## The five core capabilities

1. **Skill profile** — store skills (with self-assessed level), years of experience, and a goal (a role, a project, or a stack).
2. **Gap analysis** — missing skills computed from the starter skill graph: the goal's target skills plus their prerequisites, minus what you already know.
3. **Learning path** — an ordered list of steps with time estimates and a total, sequenced by the graph's prerequisites.
4. **Progress check** — mark steps done or in progress, see the percentage and the next step. Progress is stored in SQLite and carries over when a path is regenerated.
5. **Agent feature** — an LLM generates and tailors the path (reasons, skip suggestions), guarded by a timeout, retries, zod output validation, and a graceful fallback to a graph-only path when the LLM fails.

## Run it locally

Requires Node.js >= 22 and npm.

```sh
npm install
npm --prefix client install

# option A: production build, one process serves API + UI
cp .env.example .env   # optional; set OPENAI_API_KEY to enable the agent
npm run build
npm start              # http://localhost:4000

# option B: development with hot reload
npm run dev            # API on http://localhost:4000
npm run dev:client     # UI on http://localhost:5173 (proxies /api)
```

The agent works without an API key: without `OPENAI_API_KEY`, or with `LLM_SIMULATE_FAILURE=true`, path generation falls back to a path built from the skill graph alone. The UI shows a badge for which mode is active, and the fallback path's notes explain why the agent was skipped.

## Environment variables

See [`.env.example`](./.env.example) for the full list. The ones that matter:

| Variable               | Default                     | Purpose                                                      |
| ---------------------- | --------------------------- | ------------------------------------------------------------ |
| `OPENAI_API_KEY`       | unset                       | Enables the agent (any OpenAI-compatible API).               |
| `OPENAI_BASE_URL`      | `https://api.openai.com/v1` | Endpoint for chat completions.                               |
| `OPENAI_MODEL`         | `gpt-4o-mini`               | Model name.                                                  |
| `LLM_TIMEOUT_MS`       | `20000`                     | Per-call timeout.                                            |
| `LLM_MAX_RETRIES`      | `2`                         | Retries for transient failures (network, timeout, 429, 5xx). |
| `LLM_SIMULATE_FAILURE` | `false`                     | Force the agent to fail, to demo the fallback.               |
| `PORT`                 | `4000`                      | API port.                                                    |

## API

- `GET /api/health` — service and agent status.
- `GET /api/skills` — the skill graph.
- `GET|POST /api/profiles`, `GET|PUT /api/profiles/:id` — skill profiles.
- `GET /api/profiles/:id/gap` — gap analysis.
- `POST /api/profiles/:id/paths` — generate a learning path (body: optional `{ "missing": ["skill", ...] }`).
- `GET /api/profiles/:id/paths`, `GET /api/paths/:id` — stored paths.
- `PATCH /api/paths/:pathId/steps/:stepId` — set a step's status (`pending` | `in_progress` | `done`).

## Tests

```sh
npm test          # Vitest unit tests (domain + agent fallback)
npm run typecheck # TypeScript, server
```

## Repository layout

```
src/             Express API (domain logic, agent, routes, SQLite store)
client/          Vite + React SPA
data/skills.json the starter skill graph
tests/           Vitest unit tests
.worklog/        decision log (see the challenge requirements)
AGENTS.md        agent guide
```
