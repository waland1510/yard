# Walking at a stop

**Date:** 2026-12-27  
**Status:** Accepted

## Context

In the street the player stood on one spot at the crossing and could only look around. The wish was to move as in a first-person video game: to walk from one vehicle to the next.

Every world and every landmark dresses its streets differently, and none of them says what is solid.

## Decision

- WASD or the up and down arrows walk, the left and right arrows turn, and Shift runs while the mouse belongs to the street. Clicking a vehicle boards it from any distance, as before. Tickets, turns and rules have not changed, and nothing about walking is sent to the server.
- `three/footing.ts` reads what is solid from the shapes in the scene: a grid of 20 cm cells, each with the heights from -0.6 to 2.6 m that are filled. It is made in slices of a few milliseconds after a street is ready.
- A steep triangle is cut exactly to each cell it crosses. Otherwise a thin strip along a gangplank reads as a wall as high as the plank.
- `three/stroll.ts` moves the camera over that grid. Kerbs and steps up to 30 cm are walked up, and walls are slid along.
- Water is flat and looks like a road to the grid, so each water surface is marked with `markWater`. A new one has to be marked too.
- Whatever moves (`markRestless`) or writes no depth is not in the way. Glass is, although it writes no depth (`isGlass` in `three/mesh-flags.ts`).
- A jump only ends where the player could also have walked, or in a small nook they can get out of again (`three/landings.ts`). So nobody hops over a fence into scenery that has no back.
- The player always arrives on the ground. The raised viewpoints at landmarks are for films and cameras only.
- The walk ends at a barrier across the road, 39.4 m from the crossing (see `2026-12-28-riding-on-foot.md`). Where a landmark is open to the side, `three/street-limits.ts` says how it is closed off.

### Getting in

- A vehicle may have an `entrance` (`three/vehicle-kit.ts`): the way to its door, the way through it, what is solid about it, and the room under its roof. `three/boarding.ts` plays it before the ride.
- Vehicles and stations can be walked into. Their visible shapes do not count for the survey; their `solids` do. The London taxi keeps its door shut until somebody boards.
- E or a click sets off, from inside as well as from the street (see `2026-12-28-riding-on-foot.md`).
- Ferries lie beside a pier (`three/river-pier.ts`) with a gate in the quay railing. In the other worlds the boats keep their looks and use the same berth.
- Snow and rain stay out from under roofs (see `2026-12-28-riding-on-foot.md`), and materials marked `underRoof` get no snow on them.

### Details

- Shops are open rooms with goods in them, and lit windows show furnished rooms with people. The pictures are painted in code, like everything else in the street.
- The triangle limits of streets have not changed. A walkable Underground station has 5,500 triangles at low quality instead of 3,500. What only shows from close by is made when the player comes near:
  - `StreetKit.stall` draws a shop's goods, a café table or a planter as a rough sketch. `StallKeeper` builds the real one within 12 m and drops back to the sketch beyond 15 m.
  - `CloseUp` holds the small parts of a vehicle or a booking hall, made on the first approach.
- A stall must depend on nothing but its place and what is passed to it, because it is drawn twice.

## Consequences

**Positive:**
- It works at every stop in every world without a map drawn by hand.
- Streets are as light from afar as before.

**Negative / Trade-offs:**
- S walks backwards in the street, so it turns the sound off only while the mouse is free.
- The wet road shows its old reflection until the player stops.
- Close to a row of shops up to about 100,000 triangles are drawn on top of the street's limit.
- At low quality shops keep the sketch of their goods.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| A real-time chase on a page of its own | More than was wanted. The game stays turn-based. |
| Rays against the scene in every frame | Too slow for streets merged into a few very large meshes. |
