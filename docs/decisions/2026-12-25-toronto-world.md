# ADR: A fifth world, Toronto

**Date:** 2026-12-25  
**Status:** Accepted

## Context

The other four worlds are London in costume. A fifth was asked for that is another real city, Toronto, with jokes about
how slow its public transit is.

A board of Toronto would mean a new graph of 200 stops, new coordinates, a new deduction prior and new balance. A world
over the existing board needs none of that.

## Decision

The world's id is `toronto`. The board, the rules and the 27 landmark stops stay; every one of them gets a Toronto name.
Rocco, a raccoon in a trench coat, is the fugitive. Queenie, Duff, Dina, Winston and Roncy hunt him by City Bike,
Streetcar, Subway and Island Ferry, with the Shuttle Bus for a secret move and a Streetcar Pair for a double one.

- **It is not in London.** `isInLondon(theme)` in `core/theme-registry.ts` says which city a world is in. Landmark names
  come from `landmarkNames(theme)` and `places.landmarksIn(theme)`, and every line that names the city, its river or its
  police chooses by theme. The Google map and the photo tours show London, so they are switched off here.
- **The delays are only words.** A turn takes as long as in any other world. The joke lives in the wording, the signs and
  the station announcements.
- **Announcements.** A calm station loudspeaker and Gord, an old regular on the bench, follow the chase in the slot the
  Hunger Games presenters use. `SHOWS` in `core/radio-lines.ts` holds one show for each world that has one.
- **Rides are read aloud**, as in London, by a station voice of their own (`loudspeaker` in `i18n/*/radio.ts`). Where
  the device has no such voice, the dispatcher's reads the line. The other worlds only show theirs.
- **London's hour stays.** The other themed worlds bring one sky for all their landmarks. Toronto's stand under the sky
  London gave each of them, so `worlds.ts` lets a world leave out its `hour`.
- **Streets** (`three/look-toronto.ts`) are the East End's brick quarter with its own shops, streetcar tracks and wires,
  and condo towers, cranes and the CN Tower on the horizon. Around landmarks the towers are left out, as London leaves
  its own out there: the plain fog of the low tier turned them into pale cut-outs.
- **Landmarks** (`three/toronto/`) restyle London's sets from one shared kit (`pieces.ts`, `signs.ts`).
- **The getaway film drives on the right.** `keepsRight` in a city's `paint.streets` moves its cars across the road, and
  the streetcars follow. Old City Hall stands beside its stop, with open ground before the clock.

The jokes are about the system and never about its staff. The world uses no logo, map, typeface or chime of the TTC, and
no shop's or team's own marks. Its signs, livery, chimes and characters are the game's own.

## Consequences

**Positive:**
- A world can now be somewhere other than London, and the compiler lists what it has to name.
- The East End's street builder takes its shops and signs as settings, so another brick quarter is one short file.

**Negative / Trade-offs:**
- The board is still London's: the river, the ferry stops and the distances are not Toronto's.
- People know what the CN Tower and City Hall look like, so likeness matters more here than in an invented place.
- Many jokes are local.
- The streets at ground level still drive on the left. Stops, parked vehicles, cyclists and cross traffic share one
  layout in every world, so they can only change sides together.
- The theme's id is stored in games (`shared-utils` `THEMES`), so the backend and the frontend must be deployed together.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| A real board of Toronto | A new graph, new balance and a second set of everything drawn on the map; a different project |
| Real delays: turns that wait, rides that stall | Funny once, then only slow |
| A human fugitive | The raccoon needs no licence and mocks nobody |
| Bilingual announcements as the French joke | The TTC announces in English only |
