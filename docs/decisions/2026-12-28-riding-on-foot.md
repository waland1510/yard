# Riding on foot

**Date:** 2026-12-28  
**Status:** Accepted

## Context

Players could walk at a stop (see `2026-12-27-walking-at-a-stop.md`), but a ride was a short film that took the controls away and left them in the middle of the next street, where they had to click before they could walk again. Only four of the twenty vehicles could be walked into, people and traffic went through the player, and an invisible wall ended the street.

The wish was a street that answers like a first-person video game, with the turns and the rules left alone.

## Decision

### The body stays the player's

- The mouse is taken with the first click. Esc, the map, the settings and the end of the game give it back, but no ride does: a page cannot take it again without another click.
- `Gaze` in `three/controls.ts` knows where the eye is and in whose frame. `goAboard(carrier)` puts it into a vehicle, which may be moving, and `goAboard(null)` back on the street. The picture stays, and so does the stride.
- `three/stroll.ts` walks on whatever `getFooting` returns: the survey of the street, or a few boxes for the inside of a vehicle (`three/room-footing.ts`).
- The player has a clock of their own (`own` in `world.addTick`). In slow motion the street slows down and the player does not.
- New keys: E boards whatever one looks at, Space jumps in the street and skips a ride, C crouches and Z or the right mouse button looks closer while held, F is a torch, 1 and 2 are the Secret and Double tickets of Mr. X, and H lists them all. Look speed, field of view, inverted look and head bob are settings.
- Those keys go by their place on the keyboard. The older letters M, S and O go by what is typed, and by their place where the alphabet is not Latin (`letterOf` in `hud/typing-target.ts`).
- E or a click also sets off from inside a vehicle. `isShutIn` (`three/room-footing.ts`) is the one rule for both and for what the sign says. Clicks do nothing for 1.5 s after an arrival, because many a hand clicks then to get hold of the mouse.
- Touchscreens get a stick and buttons (`hud/touch-stick.tsx`) for the same `Stroll`.

### Room for the head

- The camera cuts a hole into whatever is nearer than 11 cm. `three/head.ts` treats it as a ball of that size, which leans away from walls and poles while the feet go on.
- What hangs low ahead brings the eyes down in time, steep stairs are climbed more slowly, and whoever walks at a pole or a corner slides round it.
- A `Room` (`three/vehicle-kit.ts`) lists as boxes whatever one could bump into: poles, racks and lamps as well as walls. A box that starts 88 cm above the feet or higher only bends the head. `seats` only bring the eyes down, `apron` is there only at a stop, and `gates` only during a ride.
- `three/clear-view.spec.ts` walks through every vehicle and fails where the camera comes too near to a surface that is drawn, or where a floor can no longer be reached. A new vehicle belongs in its list.

### Rides

- A vehicle with a `room` or a trip of its own (`travel`) is ridden on foot when the street is in view. From the map, and in the two faster ride settings, everything is as before.
- The page hands a trip a `RideStage` (`three/ride-stage.ts`). `changeStreets()` builds the next stop out of sight, and `reveal()` shows it.
- `three/drive.ts` is the usual trip: into the mist, and out of it into the next street. `three/mist.ts` paints houses in the world's own colours that pass by in between. The Underground (`three/tube-ride.ts`), the magic of the wizarding world (`three/wizarding/whirl.ts`) and the dream slide (`three/dream/slide-ride.ts`) have trips of their own as `vehicle.travel`.
- One arrives in the vehicle that leads back, which is parked at the next stop anyway. Where none does, the picture goes dark and one stands at the usual place.
- Whoever is put beside a vehicle, after a skipped ride for example, looks at the landmark. Where the vehicle or a wall is in the way, they look towards the crossing or wherever there is room (`three/step-out.ts`).
- A trip moves its vehicle in an animation frame of its own. Eye and floor still agree, because the world takes both from the vehicle as it stands at that moment.
- Whoever only watches still gets there: the Underground leads them through its station when they do nothing. With reduced motion a trip keeps still or fades instead.
- Skipping and leaving the page end every trip through one `signal`. A skipped trip still builds the rest of the next street at once, and the screen stays dark until that street is ready; leaving the page aborts with `LEFT` (`three/in-turns.ts`), which drops it.

### Building while the picture goes on

- Whatever a street is made of is built by generators that pause after every part: the street, the landmark sets and what a world adds to them. `inTurns` (`three/in-turns.ts`) gives them a few milliseconds of each picture, and `atOnce` runs them through. One long step is one long picture, so a new builder has to `yield` as well. Textures (`three/paint-later.ts`) and the survey take turns of their own.
- A call of such a builder without `yield*` does nothing, and nothing complains.
- Never `yield` inside `kit.at`, `growIn`, a repaint or a dressing: they hold a frame, a season or a colour for whatever is built meanwhile. `atInTurns`, `growInTurns`, `repaintInTurns` and `dressInTurns` are for that. Figures that take long are prepared with `sculptAhead`.
- Music is written note by note in the same way (`core/recording.ts`).
- `world.prepareHidden` draws a hidden set once, in small turns, because compiling and uploading would otherwise wait for the first picture that shows it.
- The number of lights in a scene never changes, since that recompiles every shader. A lamp is a mark (`markLamp`), and the 16 marks that count most in the view light the street, or 4 at low quality.
- The vehicles of a world are fetched together with its landmarks (`loadWorld` in `three/worlds.ts`), and only by its players. Until then London's stand in for them, without a complaint: a test of another world has to wait for `loadWorld`.

### A street with an end, and people in it

- A barrier closes the road 39.4 m from the crossing, dressed for each world (`three/street-cordon.ts`). Its gates open for passers-by, cyclists and departing vehicles, and are always shut to the player.
- A landmark that is open elsewhere names its edges in `limits`, and in `reach` how far one can walk if that is past the ends of the roads. A set with a gap lets the player out of the world.
- People step round the player and look at them, and cyclists ring (`three/manners.ts`). They are circles that move (`three/throng.ts`), not part of the survey. A ride on a bike takes the lane where nobody stands (`three/arrival-way.ts`), and whoever walks there steps out of it.
- Passers-by go to and fro between two places where they stand about (`three/crowd-rounds.ts`), so nobody appears or vanishes in view.
- At high quality the windows within 10 m have a real furnished room behind the glass, up to eight for a row of houses (`three/window-keeper.ts`). From farther away the room is painted on it.
- Scenery was built without the faces that cannot be seen from the crossing. `showBacks` (`three/both-sides.ts`) closes it with the insides of its walls. In `StreetKit` a `box` now has every face that somebody within 60 m of the crossing can see, but its underside only if that is higher than 0.9 m. What leaves out more says so: `relief`, `tooth` and `shelved` stand against something, and `frontage` draws what is only seen from the road.
- Nothing falls under a roof: `three/shelter.ts` takes one picture of each street from straight above, and drops and flakes end at whatever it shows. Vehicles may drive away and are not in it, so the six rooms nearest to the camera are passed as boxes (`setRoofs`).

## Consequences

**Positive:**
- A turn can be played from the first to the last ride without letting go of the controls.
- All twenty vehicles in the five worlds can be entered on foot, at low quality too.
- Changing streets no longer stops the picture. The longest pause is about 0.1 s, at the first visit to a big landmark, and was 0.3 s.

**Negative / Trade-offs:**
- The next street stands beside the old vehicle for a moment, so memory is highest during a ride.
- A new vehicle stays with the film until it has a `room` or a `travel`, and needs an `entrance` to be walked into. Whatever is added to an old one needs its box in the `room`.
- A ride on foot takes 10 to 20 seconds, and the film took a few. Space skips either.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Driving through the real streets between two stops | The city between the stops does not exist, and building it is far beyond a board game. |
| A loading screen between streets | It is what the film was, and it lets go of the player. |
| A physics engine | One body on flat floors needs a height and a distance to the walls, which the survey already gives. |
| Building streets in a web worker | The builders paint on canvases and share geometry with the scene, and pausing them was a far smaller change. |
