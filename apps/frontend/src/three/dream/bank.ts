import type { Restyle } from '../world-set';
import { cakeStand, dressedFront } from './bank-front';
import { PERCH, piggyBank, piglets } from './bank-pig';
import { coinEvery, rainbow, savings } from './bank-rainbow';
import { bankSigns, priceTape } from './bank-signs';

export const bank: Restyle = {
  without: [
    'gherkin',
    'city-towers',
    'city-tower',
    'city-beacon',
    'bank-second-hand',
    'bank-tape',
    'bank-sign',
    'bank-dial',
  ],
  *add({ kit, atlas, rng, group, london, fine, onTick, keep }) {
    dressedFront(london, kit, rng);
    yield;
    cakeStand(kit, PERCH);
    bankSigns(kit, atlas);
    rainbow(group, fine);
    yield;
    onTick(priceTape(group, keep));
    yield;
    onTick(piggyBank(group, fine, coinEvery(fine)));
    onTick(piglets(group, fine));
    onTick(savings(group, fine));
  },
};
