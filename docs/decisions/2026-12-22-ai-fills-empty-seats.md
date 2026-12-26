# The AI plays every seat nobody sits in

- **Date:** 2026-12-22
- **Status:** Accepted

## Context

A game needs six seats. Without exactly six people, players had to choose between an all-AI table and
switching between detectives by hand. A player who closed their tab stopped the game for everyone.

## Decision

The server owns who plays a seat, through the existing `isAI` flag:

- **Joining** a seat turns its AI off, at any point in the game, even while the AI is choosing a move.
- **`fillSeats`** (new client message, no payload) hands every seat without a connected player to the AI.
  The lobby sends it when somebody presses "Start now". After the first move the server ignores it.
- **An absent player** is covered once a turn has waited 20 seconds for them. They get the seat back by rejoining.
- Before the first move nothing is covered, because friends are still gathering.

Seat changes reach everyone as `updateGameState`.

## Consequences

- The message is additive: older clients keep working, and an older server ignores it.
- Presence lives in memory. After a server restart a seat counts as empty until its player reconnects,
  which the client does within a few seconds, well inside the 20.
- With nobody connected the AI doesn't move, so an abandoned game simply waits.
