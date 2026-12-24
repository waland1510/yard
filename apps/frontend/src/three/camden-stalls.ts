import type { CamdenArt } from './camden-art';
import { rack, rail } from './camden-goods';
import { NEON, neonTube } from './camden-signs';
import { CONE, DRUM } from './front-shapes';
import { produceCrate } from './market-goods';
import { raisedWord } from './raised-word';
import type { SetKit } from './set-kit';
import { DOME, lit, type Point, type StreetKit, tinted } from './street-kit';

const STEEL = 0x9da2a6;
const IRON = 0x222127;
const PLANK = 0x7a4f34;

export const KITCHEN = { x: 4.69, counter: -10.36, wok: -10.12, cook: -11.18, back: -12.25 };

interface Kitchen {
  side: -1 | 1;
  paint: number;
  canvas: readonly [number, number];
  steam: (x: number, y: number, z: number, w: number, h: number) => void;
}

function pendant(kit: StreetKit, [x, y, z]: Point, drop: number, shadeColour: number) {
  kit.rod('iron', IRON, [x, y, z], [x, y + drop, z], 0.008);
  if (kit.fine) {
    kit.shape(CONE, 'solid', shadeColour, [x, y - 0.06, z], [0.19, 0.19, 0.19]);
    kit.shape(DOME, 'glow', lit(0xffd9a0, 1.2), [x, y - 0.055, z], [0.175, 0.02, 0.175], [Math.PI, 0, 0]);
  }
  kit.ball('glow', lit(0xffc88a, 3), [x, y - 0.08, z], [0.055, 0.07, 0.055]);
}

function canvas(kit: StreetKit, [cloth, stripe]: readonly [number, number], width: number, [y, z0, z1]: Point) {
  const stripes = Math.round(width / 0.31);
  const each = width / stripes;
  for (let i = 0; i < stripes; i++) {
    const colour = i % 2 ? stripe : cloth;
    const left = -width / 2 + i * each;
    const sag = 0.05 * Math.sin((i / (stripes - 1)) * Math.PI);
    kit.sheet('solid', tinted(colour, 0.7), [left, y - 0.31 - sag, z1], [each, 0, 0], [0, 0.3, z0 - z1]);
    kit.sheet('solid', colour, [left, y - 0.5 - sag, z1 + 0.01], [each, 0, 0], [0, 0.22, 0]);
    if (kit.fine) {
      kit.sheet('solid', tinted(colour, 0.5), [left, y - sag, z0], [each, 0, 0], [0, -0.3, z1 - z0], colour);
      kit.shape(
        DOME,
        'solid',
        colour,
        [left + each / 2, y - 0.5 - sag, z1 + 0.012],
        [each / 2, 0.09, 0.004],
        [Math.PI, 0, 0]
      );
    }
  }
}

const JARS = [0xb86a24, 0x8c2a20, 0x5d7a34, 0xc79a3a, 0x3f3a34, 0xa9421f, 0xd0c09a];

function larder(kit: StreetKit) {
  const { back } = KITCHEN;
  for (const y of [1.24, 1.84]) {
    kit.box('trim', PLANK, [0, y, back + 0.24], [1.7, 0.045, 0.32]);
    if (!kit.fine) continue;
    for (let i = 0; i < 8; i++) {
      const x = -0.74 + i * 0.211 + (kit.extra() - 0.5) * 0.03;
      const [r, h] = [0.07 + kit.extra() * 0.025, 0.2 + kit.extra() * 0.1];
      kit.shape(DRUM, 'solid', JARS[Math.floor(kit.extra() * JARS.length)], [x, y + 0.045, back + 0.24], [r, h, r]);
      kit.post('iron', i % 2 ? 0xa98a4a : STEEL, [x, y + 0.045 + h, back + 0.24], r * 1.03, 0.035);
    }
  }
  if (!kit.fine) return;
  kit.rod('iron', STEEL, [-0.7, 2.16, back + 0.4], [0.7, 2.16, back + 0.4], 0.012);
  for (let i = 0; i < 6; i++) {
    const x = -0.6 + i * 0.24;
    kit.rod('iron', STEEL, [x, 1.86, back + 0.4], [x, 2.15, back + 0.4], 0.01);
    kit.ball('iron', i % 2 ? 0x5c5f63 : STEEL, [x, 1.8, back + 0.4], [0.055, 0.065, 0.02]);
  }
}

function wok(kit: StreetKit, x: number, side: -1 | 1) {
  const z = KITCHEN.wok;
  const top = 1.34;
  kit.shape(DOME, 'iron', 0x2a2a2e, [x, top, z], [0.42, 0.24, 0.36], [Math.PI, 0, 0]);
  const food = side < 0 ? [0xd9a85c, 0xc98f3f, 0x6a8a3a, 0xb0432a] : [0x7a3416, 0x9a4a1e, 0x5a2410, 0x86903a];
  kit.ball('solid', food[0], [x, top - 0.01, z], [0.37, 0.06, 0.31]);
  if (!kit.fine) return;
  kit.shape(DRUM, 'iron', 0x3a3a40, [x, 1.1, z], [0.2, 0.09, 0.2]);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    kit.shape(
      CONE,
      'glow',
      lit(i % 3 ? 0x3f7dff : 0xffa040, 1.2),
      [x + Math.cos(a) * 0.15, 1.17, z + Math.sin(a) * 0.15],
      [0.022, 0.06, 0.022]
    );
  }
  kit.rod('trim', 0x6a452c, [x + side * 0.4, top - 0.02, z + 0.1], [x + side * 0.78, top + 0.12, z + 0.2], 0.022);
  for (let i = 0; i < 26; i++) {
    const [a, r] = [kit.extra() * 6.28, Math.sqrt(kit.extra()) * 0.33];
    const at: Point = [x + Math.cos(a) * r, top + 0.04 + kit.extra() * 0.045, z + Math.sin(a) * r * 0.85];
    const tone = food[Math.floor(kit.extra() * food.length)];
    if (side > 0) kit.slab('solid', tone, at, [0.1, 0.045, 0.065], [0, a, kit.extra() * 0.5]);
    else
      kit.rod(
        'solid',
        tone,
        at,
        [at[0] + Math.cos(a * 3) * 0.12, at[1] + 0.012, at[2] + Math.sin(a * 3) * 0.12],
        0.011
      );
  }
}

function clutter(kit: StreetKit, side: -1 | 1) {
  const top = 1.13;
  const at = (dx: number) => dx * side;
  for (let i = 0; i < 4; i++) {
    const x = at(1.36 + i * 0.13);
    kit.post('solid', [0xa9281e, 0xc79024, 0x4c7a2c, 0xa9281e][i], [x, top, -9.99], 0.036, 0.17);
    kit.shape(CONE, 'solid', 0xd8d0bf, [x, top + 0.17, -9.99], [0.026, 0.07, 0.026]);
  }
  if (!kit.fine) return;
  for (let i = 0; i < 6; i++) {
    kit.box(
      'trim',
      i % 2 ? 0xcfc4ac : 0xc2b69c,
      [at(1.02) + (i % 2) * 0.012, top + i * 0.075, -10.3],
      [0.24, 0.073, 0.2]
    );
    kit.box('trim', i % 2 ? 0xc2b69c : 0xcfc4ac, [at(-0.36), top + i * 0.03, -10.3], [0.2, 0.028, 0.18]);
  }
  kit.box('iron', STEEL, [at(1.96), top, -10.02], [0.16, 0.2, 0.13]);
  kit.box('trim', 0xe6e0d2, [at(1.96), top + 0.2, -10.02], [0.12, 0.03, 0.09]);
  kit.post('trim', 0xb9c4c0, [at(-1.86), top, -9.98], 0.06, 0.16);
  kit.post('solid', 0x9a7434, [at(-1.86), top + 0.005, -9.98], 0.052, 0.07);
}

export function kitchen(set: SetKit, art: CamdenArt, { side, paint, canvas: stripes, steam }: Kitchen) {
  const { kit } = set;
  const x = side * KITCHEN.x;
  const { board, word } = art.kitchens[side < 0 ? 0 : 1];
  const neon = side < 0 ? NEON.pink : NEON.teal;
  kit.at(x, 0, 0, 0, () => {
    const boards = kit.fine ? 19 : 1;
    for (let i = 0; i < boards; i++) {
      const w = 4.5 / boards;
      const tone = tinted(PLANK, 0.72 + (kit.fine ? kit.extra() * 0.4 : 0.2));
      kit.box('trim', tone, [-2.25 + (i + 0.5) * w, 0, KITCHEN.back], [w - (kit.fine ? 0.012 : 0), 2.6, 0.06]);
    }
    larder(kit);
    for (const end of [-1, 1]) {
      kit.pane(art.slates[side < 0 ? 0 : 1], end * 1.35, 1.2, KITCHEN.back + 0.1, 0.94, 1.12);
      const px = end * 2.18;
      for (const z of [-9.72, -12.2]) kit.box('iron', IRON, [px, 0, z], [0.08, 2.72, 0.08]);
      kit.box('trim', tinted(PLANK, 0.6), [end * 2.24, 0, -11.55], [0.05, 2.6, 1.3], PLANK);
      neonTube(kit, neon, [px, 0.16, -9.66], [px, 2.5, -9.66], 0.016);
      pendant(kit, [end * 1.68, 2.12, -9.98], 0.5, paint);
    }
    kit.box('solid', paint, [0, 0.08, KITCHEN.counter], [4.4, 0.98, 0.94]);
    kit.box('iron', STEEL, [0, 1.06, KITCHEN.counter], [4.56, 0.07, 1.12]);
    if (kit.fine) {
      for (let i = 0; i < 15; i++) {
        const tone = tinted(paint, 0.7 + kit.extra() * 0.5);
        kit.box('solid', tone, [-2.05 + i * 0.293, 0.12, KITCHEN.counter + 0.48], [0.27, 0.86, 0.03]);
      }
      kit.box('iron', 0x3a3c42, [0, 0.1, KITCHEN.counter + 0.5], [4.4, 0.14, 0.03]);
    }
    neonTube(kit, neon, [-2.1, 1.02, -9.78], [2.1, 1.02, -9.78], 0.014);
    for (const dx of [-1.14, 0.62]) {
      const u = dx * side;
      wok(kit, u, side);
      steam(x + u, 1.389, -9.91 + side * dx * 0.21, 1.5, 1.8);
      steam(x + u + 0.08, 1.382, -9.73, 1, 1.4);
    }
    clutter(kit, side);
    canvas(kit, stripes, 4.9, [2.86, -9.7, -8.86]);
    kit.sheet(
      'solid',
      tinted(stripes[0], 0.34),
      [-2.4, 2.7, -12.4],
      [4.8, 0, 0],
      [0, 0.1, 2.7],
      tinted(stripes[0], 0.6)
    );
    kit.box('iron', IRON, [0, 2.8, -9.76], [4.7, 1.08, 0.14]);
    kit.pane(board, 0, 2.84, -9.68, 4.61, 1);
    raisedWord(kit, word, [0, 2.97, -9.66], [3.5, 0.74], 0.12, side < 0 ? 0x6a1526 : 0x0e4a48);
    kit.light({ colour: side < 0 ? 0xff4a78 : 0x4ce0d0, intensity: 0.34, reach: 7, size: 1.8 }, [0, 3, -8.8]);
    kit.light({ colour: 0xffbd7a, intensity: 0.5, reach: 6, size: 1, key: true }, [0, 2.2, -10.05]);
    if (!kit.fine) return;
    produceCrate(kit, -1.6 * side, -9.4, side < 0 ? 0x5d7f35 : 0xc7802a);
    produceCrate(kit, 1.5 * side, -9.42, side < 0 ? 0xb5402a : 0x4f7a30);
    kit.post('iron', 0x4a5a4a, [side * 2.62, 0, -11.2], 0.17, 0.72);
    kit.post('iron', 0x4a5a4a, [side * 2.62, 0.72, -11.2], 0.07, 0.16);
  });
}

export function clothesStall({ kit }: SetKit, art: CamdenArt, stripes: readonly [number, number]) {
  const [half, high] = [1.75, 2.5];
  for (const x of [-half, half]) {
    for (const z of [0, -2]) kit.rod('iron', STEEL, [x, 0, z], [x, high + (z ? 0.25 : 0), z], 0.024);
    kit.rod('iron', STEEL, [x, high, 0], [x, high + 0.25, -2], 0.024);
  }
  for (const z of [0, -2])
    kit.rod('iron', STEEL, [-half, high + (z ? 0.25 : 0), z], [half, high + (z ? 0.25 : 0), z], 0.024);
  kit.at(0, 0, 0, 0, () => canvas(kit, stripes, half * 2 + 0.3, [high + 0.36, -0.05, 0.42]));
  kit.sheet(
    'solid',
    tinted(stripes[0], 0.4),
    [-half, high + 0.27, -2.05],
    [half * 2, 0, 0],
    [0, -0.22, 2.05],
    tinted(stripes[0], 0.7)
  );
  kit.sheet(
    'solid',
    tinted(stripes[0], 0.5),
    [-half, 0.1, -2.02],
    [half * 2, 0, 0],
    [0, high, 0],
    tinted(stripes[0], 0.8)
  );
  kit.box('trim', 0x7a5a3c, [0.3, 0.72, -0.5], [2.3, 0.05, 0.8]);
  kit.sheet('solid', stripes[0], [-0.85, 0.04, -0.09], [2.3, 0, 0], [0, 0.7, 0]);
  kit.light({ colour: 0xffc283, intensity: 0.5, reach: 6, size: 1 }, [0, 2.1, 0.2]);
  for (const x of [-1.1, 0.2, 1.3]) pendant(kit, [x, 2.16, -0.25], 0.36, 0x2f4a44);
  if (!kit.fine) return;
  const folded = [0x35557c, 0x2b2f3a, 0x8c2f3a, 0xc79a3a, 0x5c7a46, 0xb8b0a0];
  for (let i = 0; i < 6; i++) {
    const tall = 2 + Math.floor(kit.extra() * 4);
    for (let k = 0; k < tall; k++) {
      const tone = tinted(folded[(i + k * 2) % folded.length], 0.8 + kit.extra() * 0.4);
      kit.box('solid', tone, [-0.66 + i * 0.39, 0.77 + k * 0.05, -0.42], [0.31, 0.047, 0.36]);
    }
  }
  rail(kit, art, ['shirt', 'jacket', 'shirt', 'frock'], [0, 2.36, -1.7], 3.2, 0.25, 0.4);
  rail(kit, art, ['jacket', 'shirt', 'frock'], [0, 2.42, 0.02], 3.3, 0.5, 0.62);
  for (const side of [-1, 1]) {
    kit.at(side * half, 0, -1, (side * Math.PI) / 2, () =>
      rail(kit, art, ['shirt', 'frock'], [0, 2.3, 0.05], 1.6, 0.4, 0.3)
    );
  }
  rack(kit, art, ['jacket', 'frock', 'shirt'], -1.05, 0.72, 1.5);
}
