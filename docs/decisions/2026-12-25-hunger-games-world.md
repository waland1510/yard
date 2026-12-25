# ADR: A fourth world, the Hunger Games

**Date:** 2026-12-25  
**Status:** Accepted. Its streets, rides, film city and ticket names were replaced the same day by
[The Hunger Games world gets its own city and a live broadcast](2026-12-25-hunger-games-own-city-and-broadcast.md).

## Context

The game had three worlds: London, Harry Potter and Barbie. A fourth was asked for, with what the others have: its own
cast, tickets, wording in every language, streets, landmarks, sounds, rides, wardrobe and getaway film.

The two themed worlds each grew to about 20,000 lines of 3D of their own. A third on that scale would add as much again
to build, test and download.

## Decision

The world's id is `hunger-games`; its 3D and sound modules are called `capitol`, as the others are `wizarding` and `dream`.
London is the Capitol of Panem at ember dusk. President Snow is the fugitive; Katniss, Peeta, Gale, Finnick and Johanna
hunt him by Chariot, Peacekeeper Truck, Tribute Train and Hovercraft, with Camouflage for a secret move and a Sponsor Gift
for a double one.

It goes through the same seams as the other two (`ThemeName` makes the compiler list them), and reuses more of London:

- **Streets** (`three/look-capitol.ts`) are Kensington's terraces in white, without chimneys, under banners, with a glass
  skyline. The other worlds draw every house themselves.
- **Rides** (`three/capitol-vehicles.ts`) are London's taxi, bus, ferry and station house repainted and fitted out, as
  London's own special liveries are.
- **Landmarks** (`three/capitol/`) are restyles like the others, built from one shared kit of the Capitol's things
  (`pieces.ts`, `sky.ts`): banners, braziers, screens, the Cornucopia, sponsors' gifts, hovercraft, searchlights.
- **The getaway film** (`three/capitol/film-city.ts`) keeps London's sights and houses in the Capitol's colours, and adds
  patrols, searchlights and the arena's force field. The other two build a city of their own.
- **Sounds** (`core/ambience/capitol*.ts`) are the world's own: 27 scenes and eight tunes.

Nothing is copied from the books or films. The portraits, the emblem (a torch in a laurel ring), every sign and every
tune are the game's own; there is no mockingjay pin, no seal of Panem and no four-note whistle.

## Consequences

**Positive:**
- The world is about 6,500 lines, a third of what each of the other two took, and a repair to a London
  house, cab or landmark reaches it too.
- The specs that hold the other worlds to their budgets and wording rules now hold this one: landmarks, streets, rides,
  sounds, film city and all five languages.

**Negative / Trade-offs:**
- Its ordinary streets and its film city are recognisably London's underneath. Players of the other two worlds get a
  stranger place.
- Kensington's houses alone are over the street budget at a four-road stop, which only showed once a world used them
  everywhere; the Capitol's go without chimneys to stay inside it.
- The theme's id is stored in games (`shared-utils` `THEMES`), so the backend and the frontend must be deployed together.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Build the streets, rides and city from nothing, as the first two worlds did | Three to four times the code for a first version; can be done later, seam by seam |
| Set the world in the arena instead of the Capitol | The board is a city with a river, an Underground and 27 landmarks; the Capitol has all of those and the arena none |
| Use the books' own emblems and melodies | They are somebody else's work; see the same rule for tunes in the ADR on worlds to hear |
