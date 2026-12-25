# ADR: The Hunger Games world gets its own city and a live broadcast

**Date:** 2026-12-25  
**Status:** Accepted. Replaces the streets, rides, film city and ticket names of
[A fourth world, the Hunger Games](2026-12-25-hunger-games-world.md); its cast, landmarks kit and originality rule stand.

## Context

The first version of the world reused London: Kensington's terraces in white, London's vehicles refitted, London's film
city recoloured. That kept it to about 6,500 lines, and the record said the rest could follow "seam by seam".

A second build of the same world existed, unfinished, on another branch. It told a different story (Katniss on the run)
and most of its landmarks were stubs, but on screen its streets, rides, film city and four of its landmarks were plainly
better than the reused London ones, and it had three things no world had: presenters who comment on the game, the
fugitive's portrait in the sky at a sighting, and a gift that floats down when a hidden ticket is played.

## Decision

Keep the story (President Snow runs; Katniss, Peeta, Gale, Finnick and Johanna hunt him) and take from the second build
whatever looked better or was new.

- **Streets** are the Capitol's own (`three/look-panem.ts`, `three/panem-*.ts`, `three/street-*.ts`): gilded mansions,
  torch lamps, a monument skyline, citizens in wigs, ushers, pipers, geese. Streets are in daylight; landmarks keep the
  hour their set was built for, and stand among the same houses.
- **Rides** are built, not refitted: a horse-drawn chariot, a hover-coach, a District 4 boat and a station of its own,
  each with a cabin to ride in.
- **Tickets** follow the rides: Chariot, Hovercraft, Tribute Train, District 4 Boat, with a Silver Parachute for a secret
  move and a Quarter Quell for a double one.
- **Landmarks**: Piccadilly Circus, Trafalgar Square, Covent Garden and King's Cross come from the second build, re-pointed
  to this story; the other 23 are the first version's. `ThemedWorld.finishes` in `three/worlds.ts` lets one landmark
  differ from its world in paint, walls and hour.
- **The getaway film** flies over a city of its own (`three/capitol/film-*.ts`): a marble town in a ring of mountains
  with the arena under a dome.
- **A live broadcast**, in this world only: two presenters speak in place of the detectives' radio
  (`core/radio-lines.ts` `LIVE_SHOW`, `i18n/*/live-show.ts`), three judges score the fugitive from 1 to 12 on a keepsake
  (`core/scorecard.ts`), and the game ends with an interview (`core/live-ending.ts`). A setting turns the commentary off.
- **In every world**: the fugitive's portrait goes up at a sighting (`hud/sky-portrait.tsx`) and a gift arrives with a
  hidden ticket (`hud/hidden-gift.tsx`), each drawn in the world's own manner: a police bulletin and an umbrella in
  London, a Ministry notice and an owl, an instant photograph and heart balloons, a hologram and a silver parachute.

Two code names remain and mean different things: `capitol` is the landmark kit, the film city and the sounds; `panem` is
the streets and the rides.

The originality rule of the first record holds. Where the second build drew the franchise's own marks they were replaced:
its eagle-in-laurel seal by the torch emblem, its mockingjay badge by an arrow through a ring, its bird whistle by a
phrase of our own, and the dress that burned into black wings by one that burns into gold plumes.

## Consequences

**Positive:**
- The world no longer looks like London underneath, on the street or from the air.
- Three features reach all four worlds, not one.

**Negative / Trade-offs:**
- The world is now about 20,000 lines of 3D and sound, the size of each of the other two. A repair to a London house or
  cab no longer reaches it.
- Phone budgets are close: King's Cross has two draws to spare on the low tier and Piccadilly Circus five; Trafalgar
  Square has under 5,000 triangles to spare on the high tier.
- The presenters' lines name what stands at each landmark, so a landmark that changes needs its exchange rewritten in
  five languages.
- The ticket names changed after the first version shipped. They are wording only (`shared-utils` `THEMES` keeps the
  same ids), but frontend and backend should still be deployed together.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Switch to the second build's story, with Katniss on the run | The owner chose to keep Snow as the fugitive |
| Take all of the second build's landmarks | 22 of its 27 were empty, and its Westminster repeated Waterloo's clock and was far over budget |
| Keep the presenters, portrait and gift for this world alone | The portrait and the gift fit any world; only the broadcast is this world's own idea |
