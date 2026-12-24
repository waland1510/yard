import { lunetteBars, overArch, ring } from './arch-work';
import type { CamdenArt } from './camden-art';
import { hung, posters, rack, rail } from './camden-goods';
import { sash } from './carved-front';
import { beam, ledge } from './front-shapes';
import type { SetKit } from './set-kit';
import { lit, type Shade, shade, tinted, wallUv } from './street-kit';

const SOOT = 0x6e4c40;
const RINGS = 0xb98a6c;
const STONE = 0x93877a;
const IRON = 0x25242b;
const GREEN = 0x23443c;

interface Lockup {
  r: number;
  spring: number;
  width: number;
  top: number;
  goods: 'clothes' | 'shop' | 'shut' | 'jackets';
  lamp?: number;
  near?: boolean;
}

function shutter({ kit }: SetKit, r: number, high: number, z: number) {
  const slats = Math.round(high / 0.11);
  for (let i = 0; i < slats; i++) {
    const tone = i % 2 ? 0x4d5358 : 0x3c4146;
    kit.sheet('iron', tone, [-r, (i / slats) * high, z], [r * 2, 0, 0], [0, high / slats, i % 2 ? -0.03 : 0.03]);
  }
  kit.box('iron', 0x2c3034, [0, high, z], [r * 2, 0.24, 0.3]);
}

export function lockup(set: SetKit, art: CamdenArt, wall: Shade, unit: Lockup) {
  const { kit, rng } = set;
  const { r, spring, width, top, goods, lamp = 0, near = true } = unit;
  const luck = rng();
  const [half, back] = [width / 2, -0.6];
  if (lamp > 0) kit.light({ colour: 0xffb56a, intensity: lamp, reach: 6, size: 1.3 }, [0, spring + 0.5, 0.7]);
  if (!kit.fine) {
    if (goods === 'shut') kit.box('iron', 0x3f454a, [0, 0, 0.02], [r * 2, spring + r * 0.6, 0.06]);
    else {
      const [low, high] = [lit(0xd88a4a, 0.42), lit(0xffc888, 0.86)];
      kit.sheet('glow', low, [-r, 0.4, 0.05], [r * 2, 0, 0], [0, spring + r * 0.6 - 0.4, 0], high);
      for (const x of [-r, -r * 0.4, r * 0.4, r]) {
        kit.box('iron', IRON, [x, 0, 0.06], [0.1, spring + r * 0.6, 0.1]);
      }
      kit.box('iron', IRON, [0, spring - 0.05, 0.06], [r * 2, 0.12, 0.1]);
    }
    ring(kit, 'wall', RINGS, [0, spring, 0.08], [r * 0.98, r + 0.3], { steps: 8 });
    return;
  }
  for (const side of [-1, 1]) {
    const from = side < 0 ? -half : r;
    kit.sheet(
      'wall',
      tinted(0xffffff, 0.72).multiply(shade(wall)),
      [from, 0, 0],
      [half - r, 0, 0],
      [0, top, 0],
      wall,
      wallUv(from, 0, from + half - r, top)
    );
    const x = side * r;
    kit.sheet(
      'wall',
      SOOT,
      [x, 0, side < 0 ? 0.04 : back],
      [0, 0, side < 0 ? back - 0.04 : 0.04 - back],
      [0, spring, 0]
    );
    ledge(kit, STONE, [side * (r + 0.16), spring - 0.16, 0], [0.4, 0.16, 0.12]);
  }
  overArch(kit, wall, [0, spring, 0], r, top - spring, 18);
  ring(kit, 'wall', RINGS, [0, spring, 0.045], [r, r + 0.34], { steps: 20, soffit: 0.645, rim: 0.045, under: SOOT });
  if (goods === 'shut') {
    shutter(set, r, spring + 0.1, back);
    kit.sheet('solid', 0x1b1a1f, [-r, spring + 0.1, back - 0.02], [r * 2, 0, 0], [0, r, 0]);
    return;
  }
  const bar = (wide: number) => (a: readonly [number, number], b: readonly [number, number]) => {
    const [w, h] = a[0] === b[0] ? [wide, 0] : [0, wide];
    beam(
      kit,
      'iron',
      GREEN,
      [a[0] - w / 2, spring + a[1] - h / 2, b[0] + w / 2, spring + b[1] + h / 2],
      back,
      wide + 0.03
    );
  };
  lunetteBars([r, 0], [-r * 0.6, -r * 0.2, r * 0.2, r * 0.6], [r * 0.52], bar(0.035));
  lunetteBars([r, 0], [], [0], bar(0.12));
  kit.room(
    { kind: 'shop', room: [r * 2, 3.2, 5, 0], panes: [4, 3], light: 0.5 + luck * 0.3, drapes: 0 },
    [0, 0.04, back - 0.02],
    [r * 2, spring + r - 0.04]
  );
  for (const side of [-1, 1]) {
    kit.box('solid', GREEN, [side * r * 0.72, 0, back], [r * 0.56, 0.55, 0.09]);
    sash(kit, { x: side * r * 0.72, y: 0.55, w: r * 0.56, h: spring - 0.55 }, back, [1, 2], GREEN);
    kit.box('solid', GREEN, [side * r * 0.42, 0, back], [0.09, spring, 0.12]);
  }
  if (!near) return;
  const kinds = goods === 'jackets' ? (['jacket'] as const) : (['shirt', 'frock', 'shirt', 'jacket'] as const);
  for (const side of [-1, 1]) {
    const x = side * (r + (half - r) * 0.56);
    posters(kit, art.gigs, [x, 0.2, 0.01], [Math.max(0.55, half - r), goods === 'shop' ? 2.6 : 1.7]);
    if (goods !== 'shop') hung(kit, art, kinds[side < 0 ? 0 : kinds.length - 1], [x, 2.92, 0.13], side * 0.14, 0.92);
  }
  if (goods === 'shop') return;
  rail(kit, art, kinds, [0, spring + 0.1, 0.1], r * 1.5, 0.35, 0.36);
  rack(kit, art, kinds, -r * 0.62, 0.62, r * 0.9);
}
