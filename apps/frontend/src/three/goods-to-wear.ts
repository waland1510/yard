import { DISC, DRUM } from './front-shapes';
import { BOOT_LEG, BOWLER, BRIM, HOOP, PEA, PUMP, RIBBON, SHOE, TRILBY, TURNED_STEM, WIRE } from './goods-shapes';
import { pickFrom } from './rng';
import { along, BRASS, boxOfGoods, DARK, disc, PALE, type Stand, shelf, steppedStand, tag } from './shop-stand';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';

const LEATHER = [0x241c1c, 0x6b3a22, 0x7c2329, 0x2c3f5c, 0x9a6234, 0x3c4a34];
const WHOLE: Point = [1, 1, 1];
const darker = (colour: Shade, by: number) => shade(colour).clone().multiplyScalar(by);

type Style = 'brogue' | 'court' | 'boot';

function shoe(kit: StreetKit, style: Style, colour: Shade, at: Point, way: number) {
  kit.at(...at, way, () => {
    const lining = 0xa8825a;
    if (style === 'court') {
      kit.shape(PUMP.upper, 'ware', colour, [0, 0, 0], WHOLE);
      kit.shape(PUMP.sole, 'ware', 0x2a1a14, [0, 0, 0], WHOLE);
      kit.shape(DISC, 'ware', lining, [0, 0.089, -0.026], [0.0215, 0.083, 1], [-Math.PI / 2 + 0.4, 0, 0]);
      kit.shape(
        HOOP,
        'ware',
        darker(colour, 0.72),
        [0, 0.0895, -0.026],
        [0.0225, 0.084, 0.03],
        [-Math.PI / 2 + 0.4, 0, 0]
      );
      kit.rod('ware', darker(colour, 0.6), [0, 0.068, -0.094], [0, 0, -0.1], 0.0085);
      return;
    }
    kit.shape(SHOE.upper, 'ware', colour, [0, 0, 0], WHOLE);
    kit.shape(SHOE.sole, 'ware', 0x17110f, [0, 0, 0], WHOLE);
    kit.slab('ware', 0x17110f, [0, 0.008, -0.1], [0.068, 0.017, 0.066]);
    if (style === 'boot') {
      kit.shape(BOOT_LEG, 'ware', colour, [0, 0, 0], WHOLE);
      kit.shape(DISC, 'ware', 0x1a1210, [0, 0.196, -0.076], [0.04, 0.054, 1], [-Math.PI / 2, 0, 0]);
      kit.shape(HOOP, 'ware', darker(colour, 0.7), [0, 0.2, -0.076], [0.042, 0.056, 0.035], [-Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) {
        const y = 0.09 + i * 0.022;
        kit.rod('ware', 0xd8cbb0, [-0.015, y, -0.012], [0.015, y + 0.008, -0.013], 0.0026);
      }
    } else {
      kit.shape(DISC, 'ware', lining, [0, 0.082, -0.07], [0.026, 0.053, 1], [-Math.PI / 2 - 0.09, 0, 0]);
      kit.shape(
        HOOP,
        'ware',
        darker(colour, 0.7),
        [0, 0.0825, -0.07],
        [0.0275, 0.054, 0.035],
        [-Math.PI / 2 - 0.09, 0, 0]
      );
      kit.slab('ware', darker(colour, 0.82), [0, 0.0905, -0.004], [0.032, 0.006, 0.04], [0.16, 0, 0]);
    }
    for (let i = 0; i < 4; i++) {
      const z = 0.004 + i * 0.0125;
      const y = 0.0885 - i * 0.0052;
      kit.rod(
        'ware',
        style === 'boot' ? 0xd8cbb0 : darker(colour, 0.35),
        [-0.017, y, z],
        [0.017, y + 0.001, z + 0.004],
        0.0027
      );
    }
    kit.shape(WIRE, 'ware', darker(colour, 0.5), [0, 0.031, 0.094], [0.045, 0.036, 0.04], [0.35, 0, 0]);
  });
}

export function shoes(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x7a6248);
  const styles: readonly Style[] = ['brogue', 'court', 'boot', 'brogue', 'court'];
  for (const [row, [y, z]] of [
    [0, depth * 0.75],
    [0.34, depth * 0.3],
    [0.95, 0.12],
    [1.35, 0.12],
  ].entries()) {
    if (y > 0.5) shelf(stand, y, 0.12, 0.28);
    for (const [x, i] of along(stand, 0.36)) {
      if (row === 1 && i % 5 === 2) {
        for (let k = 0; k < 2; k++)
          boxOfGoods(
            kit,
            pickFrom(rng, [0xb9a27c, 0x8d9a8c, 0x7f4a3c, 0x59677a]),
            [x, y + k * 0.115, z],
            [0.3, 0.112, 0.2],
            (rng() - 0.5) * 0.2
          );
        continue;
      }
      const [style, colour, way] = [styles[(i * 2 + row) % 5], pickFrom(rng, LEATHER), 0.5 + rng() * 0.5];
      const turned = i % 3 === 1 ? -way : way;
      shoe(kit, style, colour, [x + 0.052, y, z], turned);
      const other = turned + (rng() - 0.5) * 0.24;
      if (row < 2 || style === 'boot') shoe(kit, style, colour, [x - 0.052, y, z - 0.03], other);
      if (row < 2) tag(kit, [x + 0.02, y, z + 0.17], way * 0.2);
    }
  }
}

export function hats(stand: Stand): void {
  const { kit, rng, depth } = stand;
  steppedStand(stand, 0x6b5a48);
  const felts = [0x2c2529, 0x5b4433, 0x7a333d, 0x3a4a5c, 0x94897a, 0x46583f];
  for (const row of [0, 1]) {
    for (const [x, i] of along(stand, 0.62)) {
      const [colour, band, bowler] = [
        pickFrom(rng, felts),
        pickFrom(rng, [0x191517, 0x8a6f4a, 0x7d2a30, 0xd9cdb2]),
        (i + row) % 3 === 0,
      ];
      const foot = row ? 0.34 : 0;
      const [z, stem] = [row ? depth * 0.3 : depth * 0.75, 0.2 + ((i * 7) % 3) * 0.12 + row * 0.12];
      const at = x + row * 0.3 * (x > 0 ? -1 : 1);
      kit.shape(TURNED_STEM, 'ware', i % 2 ? BRASS : 0x5d3a24, [at, foot, z], [0.07, stem, 0.07]);
      kit.at(at, foot + stem, z, (rng() - 0.5) * 1.6, () => {
        const size: Point = [0.094, 0.1, 0.106];
        kit.shape(BRIM, 'ware', colour, [0, 0, 0], bowler ? [0.08, 0.12, 0.094] : size);
        kit.shape(bowler ? BOWLER : TRILBY, 'ware', colour, [0, 0, 0], size);
        kit.shape(RIBBON, 'ware', band, [0, 0.006, 0], [bowler ? 0.095 : 0.0865, 0.028, 0.107]);
        kit.slab('ware', band, [bowler ? -0.098 : -0.089, 0.02, 0], [0.012, 0.032, 0.05]);
        if (!bowler && i % 2) {
          kit.rod('ware', 0xb5563a, [-0.092, 0.02, -0.01], [-0.1, 0.13, -0.05], 0.004);
          kit.shape(PEA, 'ware', 0xd98a4a, [-0.099, 0.1, -0.038], [0.005, 0.045, 0.014], [-0.35, 0, 0]);
        }
      });
      if (row === 0 && i % 2 === 0) tag(kit, [at + 0.12, 0, z + 0.06], 0.2);
      if (row === 1 && i % 3 === 1) {
        const box = pickFrom(rng, [0xd8b7a4, 0xb9c6c2, 0xdccfa6, 0x8d5a62]);
        disc(kit, box, [at + 0.3, foot, z - 0.02], 0.13, 0.14);
        disc(kit, darker(box, 0.86), [at + 0.3, foot + 0.12, z - 0.02], 0.136, 0.034);
        kit.shape(DRUM, 'ware', 0x5a2a30, [at + 0.3, foot + 0.05, z - 0.02], [0.1315, 0.022, 0.1315]);
      }
    }
  }
}

export function spectacles(stand: Stand): void {
  const { kit, rng, depth } = stand;
  const pair = (x: number, y: number, z: number, size: number, rim: Shade) => {
    for (const side of [-1, 1]) {
      kit.shape(HOOP, 'ware', rim, [x + side * size * 1.15, y, z], [size, size * 0.86, size]);
      kit.shape(DISC, 'glass', 0xffffff, [x + side * size * 1.15, y, z], [size * 0.95, size * 0.82, 1]);
      kit.shape(
        PEA,
        'ware',
        0xc9a14c,
        [x + side * size * 2.12, y + size * 0.3, z],
        [size * 0.12, size * 0.16, size * 0.14]
      );
      kit.rod(
        'ware',
        rim,
        [x + side * size * 2.14, y + size * 0.3, z],
        [x + side * size * 1.95, y + size * 0.26, z - size * 2.9],
        size * 0.07
      );
      kit.rod(
        'ware',
        rim,
        [x + side * size * 1.95, y + size * 0.26, z - size * 2.9],
        [x + side * size * 1.86, y - size * 0.4, z - size * 3.5],
        size * 0.085
      );
    }
    kit.rod('ware', rim, [x - size * 0.2, y + size * 0.16, z], [x, y + size * 0.3, z], size * 0.1);
    kit.rod('ware', rim, [x, y + size * 0.3, z], [x + size * 0.2, y + size * 0.16, z], size * 0.1);
  };
  steppedStand(stand, 0x8a8f90);
  for (const [y, z] of [
    [0.05, depth * 0.8],
    [0.4, depth * 0.42],
    [0.98, 0.16],
    [1.32, 0.16],
  ]) {
    if (y > 0.6) shelf(stand, y - 0.05, 0.12, 0.24, 0xb8bcbc);
    for (const [x, i] of along(stand, 0.3)) {
      const rim = pickFrom(rng, [DARK, 0x6d3322, BRASS, 0x35506a, 0xb0a894, 0x7a2f3a]);
      if (i % 4 === 3) {
        boxOfGoods(
          kit,
          pickFrom(rng, [0x5a2a30, 0x2c3f5c, 0x46583f]),
          [x, y - 0.05, z - 0.03],
          [0.17, 0.045, 0.07],
          0.2
        );
        continue;
      }
      kit.shape(TURNED_STEM, 'ware', 0xc9cccb, [x, y - 0.05, z - 0.03], [0.035, 0.055, 0.035]);
      pair(x, y + 0.035, z, 0.031, rim);
    }
  }
  pair(0.1, 1.85, 0.3, 0.24, 0xb08a3e);
  const [x, wide] = [-stand.width / 2 + 0.55, 0.62];
  kit.slab('ware', 0x3a2a20, [x, 1.75, 0.052], [wide + 0.05, 0.9, 0.02]);
  kit.slab('ware', 0xf4f1e6, [x, 1.75, 0.06], [wide, 0.85, 0.02]);
  for (let i = 0; i < 6; i++)
    for (let k = 0; k <= i; k++)
      letterE(kit, [x + (k - i / 2) * (0.28 - i * 0.032), 2.06 - i * 0.125, 0.074], 0.13 - i * 0.017, (i * 2 + k) % 4);
  kit.sheet('ware', PALE, [x - 0.05, 1.335, 0.075], [0.1, 0, 0], [0, 0.01, 0]);
}

function letterE(kit: StreetKit, [x, y, z]: Point, size: number, quarter: number) {
  const turn = (quarter * Math.PI) / 2;
  const bar = (dx: number, dy: number, w: number, h: number) => {
    const [cx, cy] = [Math.cos(turn) * dx - Math.sin(turn) * dy, Math.sin(turn) * dx + Math.cos(turn) * dy];
    kit.slab('ware', DARK, [x + cx * size, y + cy * size, z], [w * size, h * size, 0.003], [0, 0, turn]);
  };
  bar(-0.4, 0, 0.2, 1);
  for (const dy of [-0.4, 0, 0.4]) bar(0.1, dy, 0.8, 0.2);
}
