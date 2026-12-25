# ADR: Mr. X sees what the detectives can work out

**Date:** 2026-12-25  
**Status:** Accepted

## Context

Detectives can light every stop Mr. X could be at. Mr. X could not, so AI detectives seemed to know his hidden
position. They do not: with his unseen positions replaced by random ones, none of 22,122 simulated decisions changed.
They only keep track better than a person can in their head.

## Decision

- Mr. X gets the same lamps, last-seen marker and closing net, on both maps. They come from `whereabouts`, which never
  reads a hidden position.
- On his turn, a row says how many stops would be left to search after each ticket he can play (`searchAfter`). It is
  left out before a move that shows him anyway.
- The wording takes a `Reader`, so each language can speak to Mr. X as "you".
- It starts off, as it does for detectives.

## Consequences

**Positive:**
- A player can see why they were found, and what a secret ticket buys.
- In 8,369 simulated positions the AI never ruled out a stop that the map still lit.

**Negative / Trade-offs:**
- The map is slightly stricter than the AI detectives (16.6 stops against 19.1 on average in a full game), so it can show
  Mr. X in more danger than he is.
- Mr. X becomes a little stronger against friends who play without the lamps.

## Alternatives Considered

| Alternative | Why Rejected |
|-------------|-------------|
| Make the AI detectives play worse | They play fairly already, and it teaches the player nothing |
| Show the AI's own belief, stop by stop | It says nothing about human detectives, and lives on the server |
