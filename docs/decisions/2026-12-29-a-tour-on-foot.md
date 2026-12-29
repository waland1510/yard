# A tour on foot

**Date:** 2026-12-29  
**Status:** Accepted

## Context

The tour at `/tour` was a slideshow of eleven scenes, made before anybody could walk (see `2026-12-27-walking-at-a-stop.md`). Nothing else teaches walking either: the first case in `src/training` is about the rules. A newcomer had to find out alone that the street can be walked and the vehicles ridden.

## Decision

- `/tour` is a guided walk through the game itself: look round Westminster, walk, take the taxi to Buckingham Palace, the bus to Oxford Circus and the Underground to Piccadilly Circus, open the map, and light the lamps.
- It is a demo game (`TOUR_CHANNEL`), so it needs no server and counts for no record. `core/tour-walk.ts` holds the route and a chase of five rounds. Mr. X was sighted two moves ago, which leaves nine lamps at the end, and he is under one of them.
- `stores/tour-store.ts` knows the step. A step ends when the visitor has done what it asks. Rides end by arriving, however one got there, so whoever runs ahead of the guide is not held back. Skipping a step does it for the visitor: a ride puts them down where it leads, and the map and the lamps appear.
- While the guide leads, only the vehicle of the next ride has a sign and can be boarded.
- `tour/tour-guide.tsx` is the card with the hint, and `tour/waypoint.tsx` the gold marker. After a ride the marker first leads out of the vehicle, because one arrives inside it, and through the door on the pavement's side, because no other opens.
- The street is shown by `stageSurface` in the runner store. It covers the player's own choice of map or street and is not saved.
- The slideshow stays. It fills the wait for the server (`tour/waiting-room.tsx`), and `/tour` shows it where 3D or a keyboard is missing, or when the address ends with `#pictures`. It has a new scene about walking.

## Consequences

- A change to the board, to the landmarks or to the rules can break the route. `core/tour-walk.spec.ts` checks that every ride exists, that the chase breaks no rule and that the lamps stay few.
- Another round or another stop in the chase changes the lamps. Nobody of the squad may stand on the route.
- Touchscreens keep the pictures, although they can walk: the guide's hints name keys.
