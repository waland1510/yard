# ADR: A simpler menu, one page of setup, and an ending that says what happened

**Date:** 2026-12-26  
**Status:** Accepted

## Context

A newcomer's title page had eleven things to press, and a new game took four more screens, most of them with one obvious answer.

At the end of a game the getaway film started the moment the last move arrived. It covered the board before the piece had moved, opened on a title that said nothing about the result, and nobody had asked for it. Players could not tell whether Mr. X had been caught or had escaped, or why they were watching a film.

## Decision

**Title page**
- Two large buttons at most: Continue (or Quick play when there is nothing to continue) and New game.
- Newcomers are offered the training case. Everybody else gets Today's case and their file as plain links. The training stays under "How to play" for all.
- The tour moves to the foot of the page, and sound becomes an icon.

**Setup**
- One page with every choice already made: world, role, other seats, length and name. Start works at once.
- A game started without a name goes ahead as the newcomer's name, as Quick play and challenge links already did.
- Renaming the detectives is folded away.

**Ending**
- A game that ends while the map is open leaves the board on show for 2.4 seconds, so that the last piece arrives. Mr. X is shown to everybody once the game is over.
- A card then says who won, how it ended, and in one or two sentences who did it, where and in which round.
- The film starts only from that card's button, which says what the film is. It opens and closes with the same result.

## Consequences

**Positive:**
- New game to playing is two presses instead of at least six.
- The result is the first thing anybody reads, whichever view they were in, and also for those who ask for less motion.

**Negative / Trade-offs:**
- The film takes one more press.
- Quick play is not offered while a game can be continued. New game is one press further.
- A full game can no longer be started straight from the title page.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Keep the film automatic with a clearer title | It would still cover the last move, and still start unasked |
| Start the film by itself a few seconds after the card | Whoever is still reading loses the card |
| Keep the setup steps and only preselect the answers | Still four screens to click through |
