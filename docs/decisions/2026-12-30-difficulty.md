# ADR: The difficulty is marked in the game code

**Date:** 2026-12-30  
**Status:** Accepted

## Context

The computer always played equally well, except in a newcomer's first case. A player should be able to
choose, for quick and full games, and on either side. As with the length of a game, the server, a restart
and a reconnecting page must all agree on the choice, and the live database has no column for it.

## Decision

- The server puts `easy-` or `hard-` in the game's code, behind `quick-` if there is one. A normal game's
  code looks as it always did. `difficultyOf(channel)` in `shared-utils` is the only reader.
- The difficulty is about whoever plays **against** a person. When the computer is Mr. X, he plays at that
  level and the AI detectives beside the player keep doing their usual best. When a person is Mr. X, the AI
  detectives play at that level.
- Mr. X's level is one number, `whim`: how far below the best move he will settle.
- Easy detectives (`careless-detective-policy.ts`) play as usual, but one turn in four they go anywhere.
- Hard detectives (`sharp-detective-policy.ts`) play for the squad. They weigh the odds of catching Mr. X
  now, the stops he may reach next that no colleague can, and how far they stay from him.
- Only normal games may ask the Jev model, so that the level means the same everywhere.
- "Quick play", challenges and the first case don't offer the choice and play as before.

How often Mr. X escapes, in simulated games against the computer (600 for each quick number and 300 for
each full one, so give or take five), measured again after `2026-12-31-the-last-round.md`:

| The computer plays | Quick | Full |
|--------------------|-------|------|
| Mr. X, easy        | 20%   | 14%  |
| Mr. X, normal      | 36%   | 42%  |
| Mr. X, hard        | 48%   | 62%  |
| Detectives, easy   | 62%   | 63%  |
| Detectives, normal | 36%   | 42%  |
| Detectives, hard   | 20%   | 26%  |

Measure again after changing any of them, for example:

```bash
bun run apps/backend/src/eval/run-ai-eval.ts --arms easy,heuristic,hard --length quick --games 300
bun run apps/backend/src/eval/run-ai-eval.ts --arms heuristic --culprit hard --games 300
```

## Consequences

**Positive:**
- No migration, and a link to a game carries its difficulty.
- A turn at any level takes the server a millisecond or so.

**Negative / Trade-offs:**
- The difficulty cannot change once a game exists.
- Career points and medals are the same at every level.
- The numbers come from computers playing each other. People play differently.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Only the `whim` that already existed | It is Mr. X's alone, so nothing would change for whoever plays him |
| Weaker teammates in an easy game | It would make an easy game harder for a detective |
| Also weighing exits, tickets and the space between detectives | No reliable difference in 800 games |
