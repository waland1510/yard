# ADR: A cornered Mr. X is caught, and one function decides it

**Date:** 2026-12-22  
**Status:** Accepted

## Context

When detectives stood on every stop Mr. X could reach, a human Mr. X had no move and nothing ended the
game. In simulated games this happens in 17-19% of them. Whose turn it is, and whether the game is over,
was worked out separately by the server, the page and the simulator, and they disagreed: after a detective
without a move was skipped, a reloaded page waited for that detective for ever.

## Decision

- `nextStep` in `shared-utils/src/lib/next-step.ts` answers both questions for the server, the page, demo
  games and the simulator. A game ends `caught`, `cornered`, `escaped` or `stranded`.
- Mr. X is cornered when his turn comes and no stop is free that he holds a ticket for. A secret ticket
  opens every route, ferries included. After his last round he has escaped, walled in or not.
- A detective without a move is skipped. If none of the five can move, Mr. X escapes.
- In a game on the server, only the server ends it. A page's own `endGame` message is ignored.
- The server names the detective who closed the last way out as the winner. Pages opened before the
  release already read a detective's name there as an arrest, so the message did not have to change.
- The page refuses a double move whose second half would have nowhere to go.

## Consequences

**Positive:**
- Two pages reporting an ending at once, a reload and an absent player all give the same result.

**Negative / Trade-offs:**
- A new page on an old server still waits when he is cornered. The server has to be released first.
- An old page can still start a double move with no second half, and is then cornered.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Skip his turn when he is walled in | The board game counts it as a capture |
| Let each page decide | A page that has missed a move could end the game for everyone |
| A new ending field in `endGame` | Old pages would ignore it and show an escape |
