# Four seasons in London and Toronto

**Date:** 2026-12-25  
**Status:** Accepted

## Context

The worlds look the same all year. Sealed orders bring a player back every Monday, but nothing marks the
time of year. We wanted seasonal events with a mission and a reward of their own, starting with Classic
London and Toronto, without changing the rules or the server.

## Decision

**Calendar.** `core/seasons.ts` names four runs a year, by the player's own date:

| Season | From | To |
|--------|------|----|
| Winter | 15 December | 31 January |
| Spring | 20 March | 16 April |
| Summer | 21 June | 18 July |
| Autumn | 10 October | 6 November |

A run is called after the year it begins in, so `winter-2026` keeps its name over New Year. Between the runs
both cities look as they always did. `?season=winter` in the address shows any season on any day, and
`?season=none` shows none. It changes the look only, never the missions.

**Setting.** In London and Toronto the settings panel offers the same choice: follow the calendar, one season, or the
usual streets. It is kept with the other preferences on that device, and the street is rebuilt behind the open
panel. A season in the address comes first until the player picks one, and is never saved.

**Missions.** Each season has one mission per city, in `core/season-missions.ts`, beside the week's three orders
and not among them: the weekly ones are drawn by week number, so a new entry would change letters people are
halfway through. Either side can do them, and only by winning. In 100 simulated full games per mission, a player
who went for it succeeded in 25–46% as Mr. X and 47–60% as a detective, much like the two-stop weekly order (30%
and 58%). Two stops are hard to fit in a quick game as Mr. X (3–15%), so Play opens a full game for those.

**Rewards.** A mission opens a disguise in its city for good. Both in one run earn the season's wax seal, kept in
the player's file with its year. A game counts for the season it began in. Everything returns the next year, so
nothing can be missed for good. Progress is kept in the browser under `yard-seasons`, like medals.

**Look.** A season is held in `three/foliage-season.ts` while a street or a set is being built (`growIn`), because
trees are planted deep inside every set and all are built in one go. Snow, petals and leaves on the ground are
added to the shared shaders in `three/ground-cover.ts`; water opts out with `UNCOVERED`. Anything with a roof is
marked `indoors` in its sky. The title page is London, so it follows the season too.

**Budgets.** Decorations come in two sizes. The full one is for the lamps beside the player on a desktop. Distant
lamps and phones get a light one, and phones only decorate the two nearest lamps and strings of each road. Every
phone street stays under the 45,000 triangles and 12 draws it had. A desktop street may cost up to 25,000 triangles
more than its usual self, which takes a few busy London stops past the usual 200,000.

## Consequences

**Positive:**
- The two cities change with the year, in the streets, the rides, the film's street scenes, the CCTV stills and the
  title page.
- No change to the server, the database or `shared-utils`, so frontend and backend can be deployed apart.
- Another world can join by adding its name, two missions a season, disguises and decorations.

**Negative / Trade-offs:**
- Progress does not follow a player to another device.
- The dates suit the northern half of the world.
- Every world's shaders now carry the ground cover, which does nothing outside a season.
- Snow lies on the ground and on upward faces only. Cars, people and signs stay clear.
- The board and the film's view from the air look the same all year.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Missions among the weekly orders | It would change letters that are already open |
| Missions that change the rules, such as fog | They need server work and balancing, so they are a later step |
| Repainted copies of every set per season | 27 sets in two worlds and four seasons is too much to download and keep |
| Seasons in all five worlds | Each needs its own missions, disguises and decorations; two show whether players care |
