# ADR: Landmarks in every world

**Date:** 2026-12-24  
**Status:** Accepted

## Context

London has 27 hand-built landmarks. The Harry Potter and Barbie worlds had none of them: at those stops a player saw an
ordinary themed street. Building 54 more sets from nothing would double the 3D code, and every later repair to a London
set would have to be made three times.

## Decision

A world restyles London's set instead of building its own. `three/world-set.ts` takes the London staging and one
`Restyle` per landmark (`three/wizarding/`, `three/dream/`):

- `paint` changes every colour in the set, and `signs` rewrites the letters on it.
- The crowd dresses from the world's own wardrobe (`set-dress.ts`).
- London's sky, moon and reflections are dropped, because the world brings its own.
- `without` takes named parts away, and `add` builds what only this world has: the reason to visit.

Helpers that both worlds use live in `three/stagecraft/`; neither world imports from the other.

A world's sets are fetched only by the players of that world (`loadWorld(theme)` in `three/worlds.ts`), before their first
street is built. If the download fails, London's landmarks stand in under the world's own sky.

`landmarkScene(node)` therefore no longer asks for a theme. Whether a stop is a landmark is a fact about the map, and what
it looks like is up to `landmarkStaging(landmark, theme)`.

Mr. X has a look of his own in each world, too. `standardLook(theme)` is what every detective sees, whatever he chose to
wear, so his clothes still give nothing away.

## Consequences

**Positive:**
- A repair to a London set reaches all three worlds.
- Collisions, stops and the player's place are London's, so the game plays the same everywhere.
- `world-sets.spec.ts` holds every set to the same limits: drawing cost, clear roads, nothing left behind on the graphics
  card.
- Players of the London game download none of it, and a themed game only its own world.

**Negative / Trade-offs:**
- Restyles find parts of a London set by name. Renaming a part there can quietly undo a change here.
- A themed landmark costs a little more to draw than London's, within the limits in the spec.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| 54 sets of their own | Three times the upkeep, and the worlds would drift apart in where one can walk |
| A colour filter over London | Cheap, but nothing to discover: the same street in pink |
| Imported 3D models | Large downloads and unclear rights, and the rest of the city is built in code |
