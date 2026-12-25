import { DISC, DRUM, RING } from './front-shapes';
import type { House } from './house-plan';
import { BRONZE, CREAM, eagle, GOLD, GRANITE, METAL, type PanemArt, whiteRoses } from './panem-houses-parts';
import { LAUREL } from './panem-houses-shapes';
import { delivery, paleBench, roseUrn, screenStand, sentryBox } from './panem-street-furniture';
import { torchLamp } from './panem-street-lamps';
import { fireBowl } from './panem-street-pieces';
import { districtStall, type Goods } from './panem-street-stalls';
import { makeRng, pickInt } from './rng';
import { type StreetKit, tinted } from './street-kit';
import { houseRow } from './theme-houses';

type Rng = () => number;

function steps(kit: StreetKit, tiers: readonly (readonly [r: number, y: number, h: number, colour: number])[]) {
  for (const [r, y, h, colour] of tiers) {
    const layer = colour === GOLD ? METAL : 'trim';
    kit.shape(DRUM, layer, colour, [0, y, 0], [r, h, r]);
    kit.shape(DISC, layer, colour, [0, y + h, 0], [r, r, 1], [-Math.PI / 2, 0, 0]);
  }
}

const SPREAD = 2.72;

/** A wreath to stand inside and be photographed in, three metres across. Everybody gets to be a victor for a minute. */
function victorsWreath(kit: StreetKit, art: PanemArt, rng: Rng) {
  steps(kit, [
    [2.75, 0, 0.16, CREAM],
    [2.35, 0.16, 0.17, GRANITE],
    [2.38, 0.3, 0.035, GOLD],
    [1.95, 0.33, 0.17, CREAM],
  ]);
  const [r, mid] = [1.5, 2.02];
  kit.shape(RING, METAL, BRONZE, [0, mid, 0], [r, r, 1.6]);
  const leaves = kit.fine ? 17 : 11;
  for (const side of [-1, 1])
    for (let i = 0; i < leaves; i++) {
      const turn = -Math.PI / 2 + side * (0.2 + (i / (leaves - 1)) * SPREAD);
      const lie = turn + (side * Math.PI) / 2;
      const size = (0.86 - i * (kit.fine ? 0.013 : 0.02)) * (kit.fine ? 1 : 1.2);
      for (const [lean, out, tone] of [
        [0.62, 0.1, 1],
        [-0.62, 0.02, 0.8],
        [0.02, 0.16, 1.12],
      ])
        kit.shape(
          LAUREL,
          METAL,
          tinted(GOLD, tone),
          [Math.cos(turn) * r, mid + Math.sin(turn) * r, out],
          [size, size, size],
          [0, 0, lie - Math.PI / 2 - side * lean * -1]
        );
      if (kit.fine && i % 3 === 1)
        kit.ball(
          METAL,
          GOLD,
          [Math.cos(turn) * (r - 0.18), mid + Math.sin(turn) * (r - 0.18), 0.14],
          [0.06, 0.06, 0.06]
        );
    }
  kit.box('trim', GRANITE, [0, 0.5, 0.05], [1.5, 0.3, 0.5]);
  kit.pane(art.plates.photo, 0, 0.53, 0.315, 1.4, 0.24);
  for (const side of [-1, 1]) {
    kit.box('trim', GRANITE, [side * 2.05, 0.33, 0.1], [0.5, 0.72, 0.5]);
    kit.box(METAL, GOLD, [side * 2.05, 1.05, 0.1], [0.56, 0.06, 0.56]);
    fireBowl(kit, art, [side * 2.05, 1.11, 0.1], 0.36);
    whiteRoses({ kit, art, rng }, [side * 1.2, 0.58, 0.35], [0.5, 0.16, 0.2], 9, 0.34);
  }
}

const GOODS: readonly Goods[] = ['coal', 'nets', 'apples', 'bread', 'wool'];

export function court(kit: StreetKit, rng: Rng, art: PanemArt, house: (rng: Rng) => House) {
  const own = makeRng(pickInt(rng, 1, 1_000_000));
  const first = Math.floor(own() * GOODS.length);
  const turned = (x: number, z: number, yaw: number, draw: () => void) => kit.at(x, 0, z, Math.PI + yaw, draw);
  turned(0, 14.6, 0, () => victorsWreath(kit, art, own));
  for (const side of [-1, 1]) {
    const which = (first + (side > 0 ? 2 : 0)) % GOODS.length;
    turned(side * 5.6, 11.4, side * 0.62, () => districtStall(kit, own, GOODS[which], art.crates[which]));
    turned(side * 3.5, 9, 0, () => torchLamp(kit, art, true));
    turned(side * 6.6, 17.8, side * 0.5, () =>
      side < 0 ? screenStand({ kit, art, rng: own }, art.screens[0]) : sentryBox({ kit, art, rng: () => 0.9 })
    );
    turned(side * 3.3, 17.6, side * 0.3, () => paleBench(kit));
    turned(side * 4.6, 14.7, 0, () => roseUrn({ kit, art, rng: own }, 0.95));
  }
  turned(7.1, 9.3, 0.9, () => delivery({ kit, art, rng: own }));
  if (kit.fine) turned(0, 14.6, 0, () => eagle(kit, [0, 3.72, 0.02], 0.7));
  houseRow(kit, rng, house);
}
