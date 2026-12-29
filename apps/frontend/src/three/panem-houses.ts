import { distantFront, isDistant } from './distant-front';
import { within } from './front-shapes';
import type { House } from './house-plan';
import { onApproach } from './near-front';
import { bow, colossus, type Facade, loggia, temple } from './panem-houses-classic';
import { CROWNS, type Crown } from './panem-houses-crowns';
import { type Ground, groundFloor } from './panem-houses-ground';
import { glassbox, imperial, piers, streamline } from './panem-houses-moderne';
import { CREAM, GOLD, type PanemArt, type PanemShop, type Site } from './panem-houses-parts';
import { makeRng, pickFloat, pickFrom, pickInt } from './rng';
import type { StreetKit } from './street-kit';

type Upper = 'colossus' | 'loggia' | 'bow' | 'temple' | 'piers' | 'glassbox' | 'streamline' | 'imperial';

export interface Mansion {
  front: Upper;
  crown: Crown;
  ground: Ground;
  floors: number;
  width: readonly [number, number];
}

export const MANSIONS: readonly Mansion[] = [
  { front: 'colossus', crown: 'eagle', ground: 'salon', floors: 3, width: [6.6, 7.2] },
  { front: 'loggia', crown: 'balustrade', ground: 'arcade', floors: 2, width: [6.2, 6.8] },
  { front: 'piers', crown: 'crest', ground: 'theatre', floors: 3, width: [6.4, 7] },
  { front: 'bow', crown: 'halfdome', ground: 'portal', floors: 2, width: [6.2, 6.8] },
  { front: 'glassbox', crown: 'garden', ground: 'bowfront', floors: 2, width: [6, 6.6] },
  { front: 'temple', crown: 'pediment', ground: 'arcade', floors: 2, width: [6.8, 7.4] },
  { front: 'streamline', crown: 'flag', ground: 'cafe', floors: 2, width: [6.2, 6.8] },
  { front: 'imperial', crown: 'braziers', ground: 'portal', floors: 3, width: [6, 6.6] },
  { front: 'colossus', crown: 'balustrade', ground: 'bowfront', floors: 2, width: [6.2, 6.8] },
  { front: 'piers', crown: 'crest', ground: 'salon', floors: 2, width: [5.8, 6.4] },
];

export const GROUND_HEIGHT = 4.4;
export const FLOOR_HEIGHT = 3.2;

const FRONTS: Record<Upper, Facade> = { colossus, loggia, bow, temple, piers, glassbox, streamline, imperial };

const STONES = [0xf0e9dc, 0xe2d5bd, 0xe9dbc0, 0xddd0c6, 0xd3d3c9, 0xf3e6d2, 0xd9c4ab];
const MARBLES = [0x24252b, 0x5a1c24, 0x1d5350, 0x3b2a5e, 0x24252b, 0x1f4a37, 0x24252b];

export function mansion(art: PanemArt, plan: Mansion, shop: PanemShop, rng: () => number, corner = false): House {
  const seed = pickInt(rng, 1, 1_000_000);
  const wall = pickFrom(rng, STONES);
  const { front, crown, ground, floors } = plan;
  return {
    width: pickFloat(rng, ...plan.width),
    depth: 8,
    floors,
    groundHeight: GROUND_HEIGHT,
    floorHeight: FLOOR_HEIGHT,
    wall,
    trim: CREAM,
    roof: GOLD,
    windows: { every: 2, width: 1, height: 1.9, rise: 0.6 },
    dark: art.sky,
    lit: art.lit,
    casement: { panes: [2, 3], frame: 0x5c3f22, head: 'none' },
    home: 0.3,
    top: 'flat',
    ground: () => undefined,
    build: (kit, { width: w, depth }, close) => {
      const own = makeRng(seed);
      const marble = pickFrom(own, MARBLES);
      const site: Site = {
        kit,
        art,
        rng: own,
        near: close && (kit.fine || within(kit, 20)),
        fine: kit.fine && close && within(kit, 33),
        wall,
        marble,
        shop,
      };
      if (isDistant(kit)) {
        distantFront(kit, {
          width: w,
          depth,
          groundHeight: GROUND_HEIGHT,
          floorHeight: FLOOR_HEIGHT,
          floors,
          wall,
          windows: [...art.sky, ...art.lit],
          door: pickFrom(own, art.doors),
          shop: shop.window,
          sign: shop.sign,
          trim: CREAM,
          top: 'flat',
          roof: { cell: art.obsidian, colour: GOLD },
        });
        return;
      }
      const side = own() < 0.5 ? 1 : -1;
      const part = (salt: number, draw: (site: Site) => void) => {
        const drawn = (own: StreetKit, full: boolean) =>
          draw({ ...site, kit: own, fine: full, rng: makeRng(seed + salt) });
        if (site.fine || !close) drawn(kit, site.fine);
        else onApproach(kit, drawn, { parts: 2, rooms: true });
      };
      part(1, (own) => groundFloor(own, ground, { w, h: GROUND_HEIGHT, depth, side, setback: !corner }));
      const h = floors * FLOOR_HEIGHT;
      kit.at(0, GROUND_HEIGHT, 0, 0, () =>
        part(2, (own) => FRONTS[front](own, { w, h, storey: FLOOR_HEIGHT, floors, depth }))
      );
      kit.at(0, GROUND_HEIGHT + h, 0, 0, () => CROWNS[crown]({ ...site, rng: makeRng(seed + 9) }, w, depth));
    },
  };
}
