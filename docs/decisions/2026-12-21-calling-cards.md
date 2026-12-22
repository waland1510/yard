# The server keeps Mr. X's calling cards until they are found

Date: 2026-12-21
Status: accepted

## Context

Mr. X can leave up to three taunts per game, each at a stop he has just left. A
detective who reaches the stop finds the card. Every client receives every broadcast,
so a card sent to clients early would give away where he has been.

## Decision

- The card travels inside Mr. X's own `makeMove` as `taunt`. The server removes it
  before broadcasting the move, and only accepts it from a socket seated as Mr. X.
- The server works out the stop and the round from the stored game, not the client.
- `cardHand` tells Mr. X alone how many cards he has left. `cardFound` tells everyone.
- The card button stays hidden until `cardHand` arrives, so a frontend deployed
  before the backend simply has no cards.
- Finding a card reveals the round he was there. That is the price of a taunt.
- An AI Mr. X leaves cards too, on about a quarter of its moves.

## Consequences

- Cards live in server memory, like open AI proposals. A restart loses unfound cards
  and deals Mr. X a fresh three. Keeping them would need a database table.
- AI detectives do not use what a found card tells them.
