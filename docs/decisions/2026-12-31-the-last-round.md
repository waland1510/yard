# ADR: The detectives answer Mr. X's last move

**Date:** 2026-12-31  
**Status:** Accepted

## Context

A game was over the moment Mr. X made the last move of the last round, so the detectives never got their
turn in it. His last move is always a sighting. They saw him surface one stop away, with tickets in hand, and
the game had already ended.

## Decision

- The last round is played like any other: Mr. X moves, then every detective who can. If nobody lands on
  him, he has escaped. `nextStep` in `shared-utils` decides this for the server, the pages and the simulator.
- He can't use a double ticket on his last move, because there is no round left for the second leg.
- The page waits for the server to end the game. Demo games have no server and still end on his last move.
- The film of a sighting also plays for his last move, now that somebody can act on it.

## Consequences

**Positive:**
- The last sighting matters. In quick games about one in twelve now ends with an arrest in the last round.

**Negative / Trade-offs:**
- Mr. X escapes a little less often in quick games: 36% instead of about 42%. Full games are rarely decided
  that late and stay at 42%. The table in `2026-12-30-difficulty.md` has the new numbers.
- A game saved under the old rule stops on his last move. It still counts as his escape, but its case review
  can't be opened any more, because the log looks unfinished.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Give Mr. X more tickets to make up for it | The levels are still far enough apart |
| Remember in each game which rule it was played under | The database has no column for it, and only old reviews would gain |
