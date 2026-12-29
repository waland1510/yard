import type { Restyle } from '../world-set';
import { crookedBank } from './bank-crooked';
import { countingDesk } from './bank-desk';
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
  *add(stage) {
    const { kit, atlas, group, london, fine, onTick } = stage;
    crookedBank(london, kit);
    yield;
    bankSigns(kit, atlas);
    fetters(kit);
    hoard(stage);
    yield;
    goblinStaff(kit);
    countingDesk(kit, 12.5, -24.95, -0.3);
    rooftopRailway(kit);
    yield;
    for (const tick of [guardDragon, goldSlide, vaultCarts, dialHand]) onTick(tick(group, fine));
  },
};
