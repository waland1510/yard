# ADR: Quick games are marked in the game code

**Date:** 2026-12-22  
**Status:** Accepted

## Context

A full game takes 24 rounds, too long for a lunch break. A shorter game needs its own number of
rounds, sighting rounds and tickets, and the server, the AI and every page in the game must agree on
them: a detective who sees Mr. X on the wrong round has been told a secret. The live database has no
column for the length, and pages opened before a release keep running after it.

## Decision

- The server puts `quick-` in front of a quick game's code. Every other code comes from base 36, digits
  and lower-case letters alone, so none can contain the hyphen.
- `rulesFor(channel)` in `shared-utils/src/lib/game-rules.ts` is the only source of the rounds,
  sightings and tickets. Code that decides who sees Mr. X takes the rules as a required argument, so
  forgetting them does not compile.
- Pages say how many rounds they expect when they fetch or join a game. The server turns away a page
  that does not name a quick game's rounds. Full games are never checked.
- The server now ends the game itself after Mr. X's last round. Before, only a page did.

The quick rules, with the crafty Mr. X against the heuristic detectives:

|                     | Quick                          | Full                           |
|---------------------|--------------------------------|--------------------------------|
| Rounds              | 12                             | 24                             |
| Mr. X is seen after | 2, 4, 7, 10, 12                | 3, 8, 13, 18, 24               |
| Detective tickets   | 8 taxi, 5 bus, 3 tube          | 10 taxi, 8 bus, 4 tube         |
| Mr. X's tickets     | 12 taxi, 4 bus, 2 tube, 2 secret, 1 double | 24 of each, 5 secret, 2 double |
| Mr. X escapes       | 38-44% (four runs of 300)      | 36-42% (four runs of 200-400)  |
| Mean rounds played  | 9.8                            | 17                             |

The times players are told allow 40 seconds a round for a game that goes the whole distance: 15 for the
moves themselves, measured in the browser with five AI seats, and about 25 to think, which is a guess.

A quick game pays about half of the career points, because the pay for the result and the medals is
scaled by the rounds. The medals that name a round have their own limit for each length.

## Consequences

**Positive:**
- No migration, and a link to a game carries its length.
- A third length is one more entry in `game-rules.ts`, with its own mark.

**Negative / Trade-offs:**
- The length cannot change once a game exists.
- Someone with an old page has to reload before joining a quick game.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| A length column on the games table | Needs a migration on the live database |
| The length in the page address | Two players could open the same game with different rules |
| 12 rounds with sightings after 2, 5, 8, 12 | Mr. X escapes 57% of the time |
| 12 of every ticket for Mr. X, or two doubles | He escapes 45-55% of the time |
