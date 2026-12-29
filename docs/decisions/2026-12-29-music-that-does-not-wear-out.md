# Music that does not wear out

**Date:** 2026-12-29  
**Status:** Accepted

## Context

The band behind the hunt played the same four bars all through a chapter, always in D minor, with the same instruments in every world and without a pause. After each sighting film or change of tab it began again from the top. Somebody who plays a lot heard little else. Rides, the turn chime, the menu tune and the drums of a sighting were the same every time too, and so were many spoken lines.

## Decision

- **One shuffle for everything.** `shuffledLine` in `core/dialogue.ts` deals from a deck: everything is heard once before anything comes back, and never twice running. The spoken lines, the tunes and the effects all use it.
- **Tunes instead of a loop.** `core/chase-tunes.ts` deals a tune for each chapter: chords, melody, key, rhythm, form, and who plays. Until the last rounds each world has a band and, for the first two chapters, chords of its own. Melodies are written from a seed. Long notes belong to the chord, short ones lead to the next.
- **Rests.** After a tune the street has the sound to itself: about a minute early in the game, less later, and never in the last rounds. While the band waits for a sighting it drops out every other phrase.
- **It goes on where the last game stopped.** `stores/set-list-store.ts` keeps a seed and a count per chapter in the browser, so the next game opens with another tune. After a pause in the middle of a tune the band starts the next one.
- **Smaller sounds.** A ride detunes its engine a little and meets something on the way (`core/journey-passing.ts`). Sounds heard every turn change their pitch. The menu plays its own tune first, then new ones, and leaves one chorus in four to the rain. Sightings change drums and key.

## Consequences

- The music still follows the public scoreboard only, because others can hear it through a microphone. What a ride meets on the way is the same with a hidden ticket, so it gives nothing away.
- Warnings, switches and the bells of the vehicles keep one voice, because players know them by it.
- A new instrument needs its level in `GUESTS` (`core/chase-band.ts`). The present ones were measured to be as loud as the muted trumpet.
- A chord in the books must be one that `QUALITIES` knows.
