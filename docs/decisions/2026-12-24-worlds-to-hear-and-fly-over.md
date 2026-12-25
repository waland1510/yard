# ADR: Worlds to hear, to fly over and to meet in the street

**Date:** 2026-12-24  
**Status:** Accepted

## Context

Each world had its own landmarks, but three things still came from London. Every landmark played London's sounds, so a
sleeping dragon was accompanied by tourists. And the getaway film flew over the same London at night in every world,
between landmarks that no longer belonged to it. On the ordinary streets, where most turns are played, both worlds had
London's passers-by in other clothes and London's red buses in the distance.

## Decision

**Sounds.** A landmark in a world is a recipe (`core/ambience/sound-scene.ts`):

- `beds`: quiet, steady noise such as wind, water or a crowd.
- `voices`: short sounds that belong to what stands there, one at a time, never the same one twice running.
- `tune`: at some landmarks, a melody of its own. The chase music gives way to it, as it does in London.

Recipes are played as they come, one bar ahead, instead of being mixed into a buffer first. All melodies are original, and
none may resemble a film score or an advertising tune.

`startWorldAmbience(landmark, theme)` chooses between a world's recipe and London's sounds. Recipes run through the same
`location` output as London's, so `silenceLocationAudio()` still keeps Mr. X's surroundings out of voice calls.

**The film's city.** The camera's path and the plan of the river belong to the film. Everything else is a `CityLook`
(`three/city-look.ts`): paint, sky, label, which London sights to leave out, how the houses are built and what to raise in
their place. `LONDON` is one such look and is unchanged.

An upright screen shows a narrow slice of the city, so the film's camera steps back. The haze now steps back with it
(`seeFurther`), in London too: before, it hid the whole city in the closing shot on a phone.

Each city keeps to a budget, which its `film-city.spec.ts` checks:

| Quality | London | Harry Potter | Barbie | Limit |
|---------|--------|--------------|--------|-------|
| High, draw calls | 221 | 229 | 239 | 281 |
| High, triangles | 803,000 | 940,000 | 944,000 | 1,003,750 |
| Low, draw calls | 54 | 56 | 56 | 60 |
| Low, triangles | 243,000 | 225,000 | 230,000 | 260,000 |

**Street life.** Each world has performers of its own in `three/street-life.ts`: an owl post and a broom rider in Harry
Potter, a skating crew, a beginner and flamingos in Barbie. They are placed by their own random numbers, so London's
streets stay exactly as they were. `street-traffic.ts` paints the distant traffic in each world's colours.

The triangle limits in `districts.spec.ts` (350,000 on high, 70,000 on low) were not raised. Some ordinary passers-by stay
at home instead (`PERFORMERS`).

**Downloads.** The sounds and the film's city arrive the way the landmarks do, through `core/arrivals.ts`: only players of a world fetch it, and if
that fails London stands in.

## Consequences

**Positive:**
- Players of the London game download none of the sounds or cities.
- A new world needs one file of recipes and one `CityLook`; whatever it lacks falls back to London.
- `world-ambience.spec.ts` checks every recipe: each voice ends before the next begins, no two landmarks sound the same,
  and everything falls silent when a visit ends or a call begins.

**Negative / Trade-offs:**
- The street performers are part of the shared street code, so London's players download them too: about 20 KB compressed.
- A tune is written as numbers in code, so changing one takes some musical patience.
- Sounds start a moment late on the first visit if the download is still under way. London's are not played meanwhile,
  because a switch halfway through would be worse than a short silence.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Recorded sounds | Large downloads and unclear rights; every other sound in the game is made in code |
| Colouring London's film city | The skyline would still be London's, with the wrong landmarks standing in it |
| A separate film for each world | The camera work and the story of the escape would have to be kept in step three times |
