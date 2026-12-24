import type { Restyle } from '../world-set';
import { crookedBank } from './bank-crooked';
import { goblinStaff } from './bank-goblins';
import { goldSlide, hoard } from './bank-gold';
import { fetters, guardDragon } from './bank-guard';
import { rooftopRailway, vaultCarts } from './bank-railway';
import { bankSigns, dialHand } from './bank-signs';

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
  add: ({ kit, atlas, group, london, fine, onTick }) => {
    crookedBank(london, kit);
    bankSigns(kit, atlas);
    fetters(kit);
    hoard(kit);
    goblinStaff(kit);
    rooftopRailway(kit);
    for (const tick of [guardDragon, goldSlide, vaultCarts, dialHand]) onTick(tick(group, fine));
  },
};
