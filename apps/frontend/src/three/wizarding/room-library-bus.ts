import type { Interior } from '../interior';
import type { TubeKit } from '../tube-light';
import { bookcase } from './room-library-bookcase';
import { cab } from './room-library-cab';
import { cocoon } from './room-library-cocoon';
import { shellOf } from './room-library-decks';
import { lendingDesk } from './room-library-desk';
import { Alcove, Press } from './room-library-kit';
import { deckLight, OUTSIDE, wallLamps } from './room-library-lights';
import type { Deck } from './room-library-plan';
import { libraryPrints } from './room-library-prints';
import { quietRoom } from './room-library-quiet';
import { readingRoom } from './room-library-reading';
import { returns } from './room-library-returns';
import { pouffes, sofas, windowSeatsOf } from './room-library-seats';
import { LOOSE, LOOSE_PARTS, libraryStir } from './room-library-stir';
import { tortoise } from './room-library-tortoise';

function deck(which: Deck) {
  let press = new Press();
  return {
    light: () => deckLight(which),
    build: (kit: TubeKit, fine: boolean) => {
      press = new Press();
      const den = new Alcove(kit, press, fine);
      shellOf(den, which);
      wallLamps(den, which);
      windowSeatsOf(den, which);
      if (which === 0) {
        cab(den);
        bookcase(den, LOOSE.ladder);
        lendingDesk(den, LOOSE.keeper);
        returns(den);
        tortoise(den, LOOSE.neck, LOOSE.tortoise);
      }
      if (which === 1) {
        cocoon(den, LOOSE.cocoon, LOOSE.moths);
        readingRoom(den, LOOSE.trolleys, LOOSE.halves);
      }
      if (which === 2) {
        sofas(den);
        pouffes(den);
        quietRoom(den, LOOSE.readers, LOOSE.needles);
      }
    },
    prints: () => press.sheets(),
    outside: OUTSIDE,
  };
}

export const libraryInterior: Interior = {
  key: 'night-library',
  reach: 9,
  print: { picture: libraryPrints.picture, gloss: 0.26 },
  parts: [deck(0), deck(1), deck(2)],
  stir: { parts: LOOSE_PARTS, start: libraryStir },
};
