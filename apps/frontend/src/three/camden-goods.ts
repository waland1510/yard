import type { CamdenArt } from './camden-art';
import { type Garment, hang } from './clothes-rail';
import { peg } from './court-kit';
import type { UvRect } from './mesh-batch';
import type { Point, StreetKit } from './street-kit';

const ZINC = 0x8a8e93;
const DYES = [0x8c2f3a, 0x35557c, 0xc79a3a, 0x2f6f66, 0x9a5a86, 0xb8b0a0, 0x2c2a33, 0xc46a35, 0x5c7a46, 0xd2c6b2];
const HIDES = [0x2b272d, 0x4a2f24, 0x6b352a, 0x343a4a, 0x4c515c, 0x7a5638];

const pick = <T>(list: readonly T[], dice: number) => list[Math.floor(dice * list.length) % list.length];
const between = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

function hung(kit: StreetKit, art: CamdenArt, kind: Garment, at: Point, turn: number, size = 1) {
  const dice = kit.extra();
  const heavy = kind === 'jacket' || kind === 'coat';
  const picture = kind === 'shirt' ? pick(art.shirts, dice * 7.3) : heavy ? art.jacket : art.frock;
  hang(kit, { kind, dye: pick(heavy ? HIDES : DYES, dice), cloth: 'cloth', wire: 'iron', picture }, at, turn, size);
}

export function onABracket(
  kit: StreetKit,
  art: CamdenArt,
  kind: Garment,
  [x, y, z]: Point,
  turn: number,
  size: number
) {
  kit.box('iron', 0x2b2c31, [x, y - 0.05, 0.05], [0.07, 0.1, 0.1]);
  peg(kit, 'iron', ZINC, [x, y, 0], [x, y, z], 0.012);
  peg(kit, 'iron', ZINC, [x - 0.07, y, z], [x + 0.07, y, z], 0.014);
  hung(kit, art, kind, [x, y, z], turn, size);
}

export function rail(
  kit: StreetKit,
  art: CamdenArt,
  kinds: readonly Garment[],
  [x, y, z]: Point,
  width: number,
  turn: number,
  step = 0.17
) {
  peg(kit, 'iron', ZINC, [x - width / 2 - 0.05, y, z], [x + width / 2 + 0.05, y, z], 0.016);
  const count = Math.floor(width / step);
  for (let i = 0; i < count; i++) {
    const kind = kinds[Math.floor(kit.extra() * kinds.length)];
    hung(kit, art, kind, [x + ((i + 0.5) / count - 0.5) * width, y, z], turn + (kit.extra() - 0.5) * 0.24);
  }
}

export function rack(kit: StreetKit, art: CamdenArt, kinds: readonly Garment[], x: number, z: number, width: number) {
  const top = 1.62;
  rail(kit, art, kinds, [x, top, z], width, 0.95);
  for (const side of [-1, 1]) {
    const px = x + side * (width / 2 + 0.05);
    peg(kit, 'iron', ZINC, [px, 0.12, z], [px, top + 0.016, z], 0.018);
    peg(kit, 'iron', ZINC, [px, 0.12, z - 0.26], [px, 0.12, z + 0.26], 0.018);
    for (const out of [-0.24, 0.24]) {
      kit.box('iron', 0x2b2c31, [px, 0.07, z + out], [0.05, 0.05, 0.035]);
      peg(kit, 'iron', 0x17171b, [px - 0.013, 0.04, z + out], [px + 0.013, 0.04, z + out], 0.04);
    }
  }
  peg(kit, 'iron', ZINC, [x - width / 2 - 0.05, 0.2, z], [x + width / 2 + 0.05, 0.2, z], 0.013);
}

export function posters(kit: StreetKit, gigs: readonly UvRect[], [x, y, z]: Point, [w, h]: readonly [number, number]) {
  const across = Math.max(1, Math.round(w / 0.56));
  const wide = Math.min(0.6, (w / across) * 0.93);
  const high = wide * 1.38;
  const up = Math.max(1, Math.round(h / high));
  for (let layer = 0; layer < (kit.fine ? 2 : 1); layer++) {
    for (let i = 0; i < across; i++) {
      for (let k = 0; k < up; k++) {
        const [a, b, c, d] = [kit.extra(), kit.extra(), kit.extra(), kit.extra()];
        if (layer && a > 0.55) continue;
        const loose = kit.fine ? 1 : 0;
        const lean = (b - 0.5) * 0.1 * loose;
        const size = Math.min(1, h / high) * (layer ? 0.7 + c * 0.2 : 1);
        const [half, tall] = [(wide * size) / 2, (high * size) / 2];
        const reach = [half + Math.abs(lean) * tall, tall + Math.abs(lean) * half] as const;
        const cx = x + ((i + 0.5) / across - 0.5) * w + (c - 0.5) * 0.2 * loose;
        const cy = y + ((k + 0.5) / up) * h + (d - 0.5) * 0.24 * loose;
        const [mx, my] = [
          between(cx, x - w / 2 + reach[0], x + w / 2 - reach[0]),
          between(cy, y + reach[1], y + h - reach[1]),
        ];
        const out = z + 0.004 + (layer * 3 + ((i + k) % 2)) * 0.004;
        const tone = [0xffffff, 0xf2e6d6, 0xdfe2ea][(i + k) % 3];
        kit.sheet(
          'cutout',
          kit.fine ? shaded(tone, 0.62 + b * 0.3) : tone,
          [mx - half + lean * tall, my - tall - lean * half, out],
          [half * 2, lean * half * 2, 0],
          [-lean * tall * 2, tall * 2, layer ? 0.012 : 0],
          tone,
          gigs[(i * 3 + k * 5 + layer * 2 + Math.floor(a * 8)) % gigs.length]
        );
      }
    }
  }
}

function shaded(colour: number, by: number) {
  const [r, g, b] = [16, 8, 0].map((shift) => Math.round(((colour >> shift) & 255) * by));
  return (r << 16) | (g << 8) | b;
}
