import { ring } from './arch-work';
import { type Bunch, flowerBucket } from './market-goods';
import { type Shade, type StreetKit, tinted } from './street-kit';

const WOOD = 0x6d4630;
const IRON = 0x1f1e22;
const GILT = 0xa9803c;

const BUNCHES: readonly Bunch[] = [
  { colours: [0xb02a48, 0xc23a56], roses: true },
  { colours: [0xd9a0ac, 0xe6bcc0, 0xc97f92] },
  { colours: [0xe2dac6, 0xd8cdb0], roses: true },
  { colours: [0x8562a6, 0x9c7cba, 0x6f4f92] },
  { colours: [0xd9a63a, 0xe3bb58] },
  { colours: [0xc96a3a, 0xd88a4a], roses: true },
  { colours: [0xe6e0d2, 0xd2c7dc] },
];

function wheel(kit: StreetKit, x: number, z: number, paint: Shade) {
  const [y, r] = [0.5, 0.5];
  const round = { to: Math.PI * 2, steps: kit.fine ? 28 : 14 };
  ring(kit, 'iron', IRON, [x, y, z + 0.04], [r - 0.03, r], { ...round, rim: 0.08 });
  ring(kit, 'solid', paint, [x, y, z + 0.035], [r - 0.095, r - 0.03], { ...round, soffit: kit.fine ? 0.07 : 0 });
  const spokes = kit.fine ? 6 : 3;
  for (let i = 0; i < spokes; i++) {
    kit.slab('solid', paint, [x, y, z], [0.035, (r - 0.08) * 2, 0.04], [0, 0, (i / spokes) * Math.PI]);
  }
  kit.ball('solid', paint, [x, y, z + 0.02], [0.085, 0.085, 0.09]);
  kit.ball('iron', GILT, [x, y, z + 0.09], [0.045, 0.045, 0.04]);
}

export function flowerBarrow(kit: StreetKit, paint: number, first: number) {
  const [wide, deep, bed] = [3.5, 1.35, 0.86];
  kit.box('solid', paint, [0, bed, 0], [wide, 0.34, deep], WOOD);
  kit.box('iron', GILT, [0, bed + 0.06, deep / 2 + 0.005], [wide - 0.12, 0.035, 0.012]);
  kit.box('iron', GILT, [0, bed + 0.26, deep / 2 + 0.005], [wide - 0.12, 0.035, 0.012]);
  if (kit.fine) {
    kit.box('trim', WOOD, [0, bed + 0.33, deep / 2], [wide + 0.08, 0.05, 0.07]);
    for (let i = 0; i < 7; i++) {
      const x = (i / 6 - 0.5) * (wide - 0.1);
      kit.box('solid', tinted(paint, 0.7), [x, bed + 0.02, deep / 2 + 0.012], [0.06, 0.3, 0.03]);
    }
    for (const side of [-1, 1]) {
      kit.rod('trim', WOOD, [(side * wide) / 2, bed + 0.1, 0.42], [side * (wide / 2 + 0.55), bed + 0.18, 0.42], 0.028);
    }
    kit.box('solid', tinted(paint, 0.55), [0, 0.52, 0], [2.3, 0.1, 0.1]);
    for (const x of [-1.5, 1.5]) kit.rod('trim', WOOD, [x, 0, -0.4], [x, bed, -0.4], 0.035);
  }
  for (const x of [-1.05, 1.05]) for (const z of [-0.6, 0.72]) wheel(kit, x, z, tinted(paint, 1.25));
  [0, 1, 2].forEach((step) => {
    const [y, z] = [bed + 0.34 + step * 0.27, 0.42 - step * 0.42];
    if (step) kit.box('trim', WOOD, [0, bed + 0.34, z], [wide - 0.1, step * 0.27, 0.4]);
    const count = kit.fine ? 8 : 6;
    for (let i = 0; i < count; i++) {
      const bunch = BUNCHES[(i * 2 + step * 3 + first) % BUNCHES.length];
      const x = ((i + 0.5) / count - 0.5) * (wide - 0.16) + (kit.fine ? (kit.extra() - 0.5) * 0.05 : 0);
      flowerBucket(kit, [x, y, z], bunch, kit.fine ? 0.95 + kit.extra() * 0.2 : 1.25);
    }
  });
}
