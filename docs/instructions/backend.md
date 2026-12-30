# Backend Standards

> **Note**: The backend is a first-class part of the stack — modify it when a feature calls for it, following the standards below. Game-rule validation currently lives client-side; that is the present architecture, not a prohibition on backend work. Any change to the WebSocket protocol or `shared-utils` contracts must be coordinated across frontend and backend.

## Fastify Routes

- One file per route group in `src/app/routes/`.
- Every file in that folder is served to anybody. Delete a route nobody calls, and list a new one in `routes.spec.ts`.
- Register plugins via `fastify.register()` — never mutate the fastify instance directly.
- Validate request bodies with JSON Schema via `schema: { body: ... }` on route options.
- Return typed responses — define a `Reply` type for each route.

## Drizzle ORM

- Schema definitions in `src/app/migrations/` — never auto-generate schema from the DB.
- Use `db.select()`, `db.insert()`, `db.update()`, `db.delete()` — no raw SQL unless unavoidable.
- Parameterized queries only — never string-interpolate user input into SQL.
- Transactions for multi-table writes: `db.transaction(async (tx) => { ... })`.
- Open the database with `openDatabase`. A connection that drops makes room for a new one, and ten seconds without an answer count as a refusal.
- Expect any call to be refused. What fails for a table goes to `tryAgain` in `src/main.ts`, or its game stands still.

## WebSocket Protocol

- Event types are defined in `shared-utils` — add new events there first.
- Payload shape changes are a **breaking change** — flag `breaking_change: true` and coordinate frontend.
- Server emits events via `socket.send(JSON.stringify({ type, payload }))`.
- Anybody can send anything. Read what arrives with `readMessage`, and add a field to its list when the server keeps it or passes it on.
- All WebSocket handlers are in `src/main.ts`.

## AI Helpers

- AI player logic lives in `src/app/helpers/`.
- Jev is the only external AI call. It always has a local heuristic fallback (see Detective AI).
- Never expose the `TYPESAFE_API_KEY` in logs or responses.

## Environment Variables

```
DATABASE_URL         PostgreSQL connection string (Neon)
IPINFO_TOKEN         ipinfo.io token for /api/geo lookups (optional; unauthenticated is rate-limited)
TYPESAFE_API_KEY     Jev decision model key. Only used when AI_DETECTIVE_POLICY is `jev`.
AI_DETECTIVE_POLICY  heuristic | jev (default: heuristic). Anything other than `jev` means heuristic.
JEV_MODEL            Jev model id (default: jev-latest)
JEV_TIMEOUT_MS       Per-attempt timeout for a Jev call (default: 4000)
JEV_MIN_CONFIDENCE   Below this Jev confidence, fall back to the heuristic (default: 0)
AI_DEBUG_BROADCAST   `true` sends the AI detectives' decisions to every page (default: off). For development.
FRONTEND_URL         Allowed CORS origin
ALLOWED_ORIGINS      Extra CORS origins, comma-separated (e.g. preview deployments)
IS_PULL_REQUEST      Set by Render: `true` on the server of a pull request, which also accepts Vercel preview pages.
HOST                 Server host (default: 0.0.0.0)
PORT                 Server port (default: 3000)
```

## Pull Request Previews

Every pull request gets a page on Vercel and a server on Render, and they find each other without settings:

- The page is built for `yard-1-pr-<number>.onrender.com` (`apps/frontend/src/net/preview-server.mts`).
- That server accepts any preview page of this project (`src/app/helpers/preview-page.ts`). The live server does not.
- A branch pushed before its pull request exists is built for the live server. Redeploy it, or push again.
- The free server falls asleep. The first request can take a minute.

## Difficulty

A game is easy, normal or hard, and its code says which: `difficultyOf(channel)`. The level is for whoever
plays against a person. See `docs/decisions/2026-12-30-difficulty.md` before changing how the AI plays.

## Detective AI

`AI_DETECTIVE_POLICY` decides who plays the AI detectives. Nobody is ever asked to
choose, so a turn never waits for a human.

- `heuristic` (default): Jev never runs.
- `jev`: with a `TYPESAFE_API_KEY`, Jev runs beside the heuristic, and its move is
  committed when it answers above `JEV_MIN_CONFIDENCE`. Otherwise the heuristic plays.

Both picks go to the server log. With `AI_DEBUG_BROADCAST=true` they also travel to every
page at the table as `aiDecision` on the `makeMove` broadcast, and render in the Ctrl+D
debug overlay. Leave it off in production. Never log the API key.

### Comparing deciders offline

`apps/backend/src/eval/` plays full games in memory with no database or socket.
Every arm gets the same seeded starting positions, so results are paired per seed.
Mr. X is always the crafty culprit (`crafty-culprit.ts`), with his whims seeded by the position so
runs repeat; arms differ only in detective play.

```bash
bun nx eval backend --args="--games 30 --arms legacy,heuristic,jev --out apps/backend/eval-results/run.json"
# or directly:
bun --env-file=apps/backend/.env.development run apps/backend/src/eval/run-ai-eval.ts --games 30
```

Arms: `legacy` (pre-policy greedy BFS), `heuristic` (candidate scoring, the normal level), `easy`, `hard`, `jev`
(Jev with heuristic fallback; skipped without `TYPESAFE_API_KEY` and `AI_DETECTIVE_POLICY=jev`). `--prior a,b,c`
overrides the deduction engine's flee prior for the heuristic and jev arms (see
`docs/decisions/2026-09-20-flee-prior-in-deduction-weights.md`). Reports win
rate, mean capture round, mean possible-set size after detective moves, and for
Jev the fallback rate, agreement with the heuristic, latency, and token cost.
`--length quick` plays quick games instead of full ones, and `--culprit easy|hard` changes Mr. X's level. Treat 30 games as a smoke test; differences under ~15 points need more seeds.

## Commands

```bash
bun nx serve backend     # dev with watch
bun nx build backend     # esbuild production bundle
bun nx test backend      # Vitest unit tests
```
