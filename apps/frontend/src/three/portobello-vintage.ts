import { type Garment, hang } from './clothes-rail';
import { darker, peg, WHOLE } from './court-kit';
import { DISC } from './front-shapes';
import { BOWLER, BRIM, HOOP, RIBBON, SHOE, TRILBY, TURNED_STEM } from './goods-shapes';
import { COUNTER, price } from './market-stall';
import { riser, stores, suitcase, tablecloth } from './portobello-trimmings';
import { bevelled } from './street-furniture';
import { type Point, type Shade, type StreetKit, tinted } from './street-kit';

const STEEL = 0x8f9396;
const DYES = [0x7b2b3a, 0x2f4f6b, 0xc79a3c, 0x4f6b4a, 0xd9cdb8, 0x8a4f7a, 0x2a2c33, 0xc05f3c, 0x5f7f8f, 0xe2b8b4];
const FELTS = [0x2c2529, 0x5b4433, 0x7a333d, 0x3a4a5c, 0x94897a, 0x46583f];
const BANDS = [0x191517, 0x8a6f4a, 0x7d2a30, 0xd9cdb2];
const LEATHER = [0x6b3a22, 0x2a1c18, 0x7c2329, 0x2c3f5c, 0x8f6a42];
const RAIL = { y: 1.98, z: 0.5, held: 2.34 } as const;
const SELLER = 0.36;

const RACKED: readonly { kind: Garment; size: number }[] = [
  { kind: 'frock', size: 0.93 },
  { kind: 'jacket', size: 1 },
  { kind: 'coat', size: 0.9 },
  { kind: 'shirt', size: 1 },
  { kind: 'frock', size: 0.88 },
  { kind: 'jacket', size: 1 },
];

function clothesRail(kit: StreetKit, wide: number) {
  const { y, z, held } = RAIL;
  const end = wide / 2 + 0.01;
  peg(kit, 'iron', STEEL, [-end, y, z], [end, y, z], 0.016);
  for (const x of [-end + 0.02, end - 0.02]) peg(kit, 'iron', STEEL, [x, y, z], [x, held, z], 0.009);
  const count = 18;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * wide * 0.95;
    if (Math.abs(x) < SELLER) continue;
    const { kind, size } = RACKED[i % RACKED.length];
    const dye = tinted(DYES[(i * 7) % DYES.length], 0.8 + kit.extra() * 0.35);
    const turn = Math.sign(x) * (Math.PI / 2 - 0.2 - kit.extra() * 0.3);
    hang(kit, { kind, dye, cloth: 'cloth', wire: 'iron', picture: [0, 0, 0, 1] }, [x, y, z], turn, size);
  }
}

function hat(kit: StreetKit, [x, y, z]: Point, tall: number, i: number) {
  const [felt, band, round] = [FELTS[i % FELTS.length], BANDS[(i * 3) % BANDS.length], i % 3 === 1];
  const size: Point = [0.094, 0.1, 0.106];
  kit.shape(TURNED_STEM, 'solid', 0x6b4529, [x, y, z], [0.075, tall, 0.075]);
  kit.at(x, y + tall, z, (kit.extra() - 0.5) * 1.8, () => {
    kit.shape(BRIM, 'solid', felt, [0, 0, 0], round ? [0.08, 0.12, 0.094] : size);
    kit.shape(round ? BOWLER : TRILBY, 'solid', felt, [0, 0, 0], size);
    kit.shape(RIBBON, 'solid', band, [0, 0.006, 0], [round ? 0.095 : 0.0865, 0.028, 0.107]);
  });
}

function pairOfShoes(kit: StreetKit, [x, y, z]: Point, leather: Shade, turn: number) {
  for (const side of [-1, 1])
    kit.at(x + side * 0.055, y, z, turn + side * 0.06, () => {
      kit.shape(SHOE.upper, 'solid', leather, [0, 0, 0], WHOLE);
      kit.shape(SHOE.sole, 'solid', 0x17110f, [0, 0, 0], WHOLE);
      kit.slab('solid', 0x17110f, [0, 0.008, -0.1], [0.068, 0.017, 0.066]);
      const opening: Point = [-Math.PI / 2 - 0.09, 0, 0];
      kit.shape(DISC, 'solid', 0x8a6a48, [0, 0.0825, -0.07], [0.026, 0.053, 1], opening);
      kit.shape(HOOP, 'solid', darker(leather, 0.7), [0, 0.083, -0.07], [0.0275, 0.054, 0.035], opening);
      kit.slab('solid', darker(leather, 0.82), [0, 0.0905, -0.004], [0.032, 0.006, 0.04], [0.16, 0, 0]);
      for (let i = 0; i < 3; i++)
        kit.slab('solid', 0xc9b89a, [0, 0.089 - i * 0.0055, 0.006 + i * 0.0145], [0.034, 0.004, 0.005], [0.4, 0, 0]);
    });
}

function knitwear(kit: StreetKit, [x, y, z]: Point, count: number, i: number) {
  for (let k = 0; k < count; k++) {
    const dye = tinted(DYES[(i * 3 + k * 4) % DYES.length], 0.85 + kit.extra() * 0.3);
    const at: Point = [x, y + 0.027 + k * 0.05, z];
    kit.shape(bevelled(0.34, 0.05, 0.27, 0.02), 'solid', dye, at, WHOLE, [0, (kit.extra() - 0.5) * 0.12, 0]);
  }
}

export function vintage(kit: StreetKit, wide: number) {
  tablecloth(kit, wide + 0.22, 0.69, 0x5a3340);
  riser(kit, wide, [COUNTER + 0.01, -0.46], [0.2, 0.32], 0x7c5636);
  clothesRail(kit, wide);
  for (let i = 0; i < 6; i++) {
    const x = ((i + 0.5) / 6 - 0.5) * wide * 0.92;
    hat(kit, [x, COUNTER + 0.21, -0.46], 0.14 + (i % 2) * 0.1, i);
    if (i % 2) knitwear(kit, [x, COUNTER + 0.01, -0.02], 2 + (i % 3), i);
    else pairOfShoes(kit, [x, COUNTER + 0.01, -0.02], LEATHER[i % LEATHER.length], 0.3 - i * 0.12);
  }
  stores(kit, wide, 'clothes');
  suitcase(kit, [-0.3 * wide, 0, 1.04], [0.7, 0.22, 0.46], 0x3f5a5e);
  suitcase(kit, [0.34 * wide, 0, 1.02], [0.62, 0.2, 0.42], 0x6e4a2c);
  suitcase(kit, [0.35 * wide, 0.2, 1.01], [0.5, 0.17, 0.36], 0x8a6a3e);
  kit.at(0.05 * wide, 0, 1.0, 0, () => {
    riser(kit, 1.34, [0, 0], [0.2, 0.36], 0x8f6d46);
    for (let i = 0; i < 4; i++)
      pairOfShoes(kit, [-0.48 + i * 0.32, 0.2, 0], LEATHER[(i * 2 + 1) % LEATHER.length], 0.25 - i * 0.16);
    price(kit, [0, 0.22, 0.17]);
  });
}
