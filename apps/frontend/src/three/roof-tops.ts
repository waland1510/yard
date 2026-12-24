import { sash } from './carved-front';
import { beam, ledge } from './front-shapes';
import { bevelled, turned } from './street-furniture';
import { type Point, type Shade, type StreetKit, shade, tinted } from './street-kit';

const SLATES = [0x565d68, 0x4b515c, 0x626873, 0x4f5560, 0x5d606b];
const LEAD = 0x767b81;
const BRICK = 0x8a5a41;

export function slates(kit: StreetKit, [x, y, z]: Point, width: number, [rise, back]: readonly [number, number]) {
  const rng = kit.extra;
  const rows = Math.max(2, Math.round(Math.hypot(rise, back) / 0.24));
  const count = Math.max(2, Math.round(width / 0.32));
  const each = width / count;
  kit.sheet('solid', 0x33363d, [x, y, z - 0.02], [width, 0, 0], [0, rise, -back]);
  for (let row = 0; row < rows; row++) {
    const at = row / rows;
    const shift = row % 2 ? each / 2 : 0;
    for (let i = 0; i < count + (shift ? 1 : 0); i++) {
      const left = Math.max(0, i * each - shift);
      const right = Math.min(width, (i + 1) * each - shift);
      const tone = tinted(SLATES[Math.floor(rng() * SLATES.length)], 0.78 + rng() * 0.36);
      kit.sheet(
        'solid',
        tone,
        [x + left + 0.006, y + rise * at, z - back * at + 0.03],
        [right - left - 0.012, 0, 0],
        [0, (rise / rows) * 1.06, (-back / rows) * 1.06 - 0.022]
      );
    }
  }
}

const POT = [
  [0.13, 0],
  [0.115, 0.05],
  [0.105, 0.42],
  [0.135, 0.44],
  [0.135, 0.52],
  [0.1, 0.52],
  [0.09, 0.4],
] as const;

export function stack(
  kit: StreetKit,
  [w, h, d]: Point,
  pots: number,
  brick: Shade = BRICK,
  wall: 'wall' | 'solid' = 'solid'
) {
  const rng = kit.extra;
  const soot = shade(brick).clone().multiplyScalar(0.6);
  kit.box(wall, brick, [0, 0, 0], [w, h, d], soot);
  for (const [y, out] of [
    [h - 0.34, 0.05],
    [h - 0.24, 0.09],
  ])
    kit.shape(bevelled(1, 0.09, 1, 0.006), 'solid', soot, [0, y, 0], [w + out * 2, 1, d + out * 2]);
  kit.shape(bevelled(1, 0.08, 1, 0.02), 'solid', 0x9a9488, [0, h, 0], [w + 0.02, 1, d + 0.02]);
  for (let i = 0; i < pots; i++) {
    const clay = tinted(0xb0694a, 0.72 + rng() * 0.45);
    const tall = 0.85 + rng() * 0.45;
    kit.shape(
      turned('chimney pot', POT, 9),
      'solid',
      clay,
      [((i + 0.5) / pots - 0.5) * w * 0.94, h + 0.03, 0],
      [1, tall, 1]
    );
  }
}

export function dormer(
  kit: StreetKit,
  [x, y]: readonly [number, number],
  [w, h]: readonly [number, number],
  trim: Shade,
  light: number
) {
  kit.at(x, y, 0, 0, () => {
    kit.sheet('solid', 0x41454d, [-w / 2, 0, -1.3], [0, 0, 1.3], [0, h, 0]);
    kit.sheet('solid', 0x41454d, [w / 2, 0, 0], [0, 0, -1.3], [0, h, 0]);
    for (const side of [-1, 1]) {
      const at = side * (w / 2 - 0.08);
      beam(kit, 'trim', trim, [at - 0.08, 0, at + 0.08, h], 0, 0.04);
    }
    beam(kit, 'trim', trim, [-w / 2, h - 0.16, w / 2, h], 0, 0.05);
    ledge(kit, trim, [0, 0, 0], [w + 0.12, 0.09, 0.12]);
    const hole = { x: 0, y: 0.09, w: w - 0.32, h: h - 0.25 };
    sash(kit, hole, -0.04, [2, 2], trim);
    kit.room(
      { kind: 'home', room: [w + 0.8, 2.3, 3, 0.7], panes: [2, 2], light, drapes: 1 },
      [0, hole.y, -0.04],
      [hole.w, hole.h]
    );
    kit.shape(bevelled(1, 0.09, 1, 0.03), 'solid', LEAD, [0, h + 0.045, -0.56], [w + 0.24, 1, 1.4]);
  });
}

export function downpipe(kit: StreetKit, x: number, height: number, paint: Shade) {
  kit.rod('iron', paint, [x, 0.1, 0.075], [x, height, 0.075], 0.045);
  kit.shape(bevelled(0.24, 0.2, 0.18, 0.03), 'iron', paint, [x, height, 0.09], [1, 1, 1]);
  for (let y = 1.2; y < height - 0.4; y += 1.9) kit.box('iron', paint, [x, y, 0.045], [0.16, 0.05, 0.1]);
}
