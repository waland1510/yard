import type { CamdenArt } from './camden-art';
import type { UvRect } from './mesh-batch';
import type { Point, StreetKit } from './street-kit';

const ZINC = 0x8a8e93;
const DYES = [0x8c2f3a, 0x35557c, 0xc79a3a, 0x2f6f66, 0x9a5a86, 0xb8b0a0, 0x2c2a33, 0xc46a35, 0x5c7a46, 0xd2c6b2];
const HIDES = [0x1f1c20, 0x3a241c, 0x5a2a22, 0x2b2f3a, 0x42464f, 0x6a4a30];

type Garment = 'shirt' | 'jacket' | 'frock';

const SIZES: Record<Garment, readonly [number, number]> = {
  shirt: [0.62, 0.7],
  jacket: [0.66, 0.78],
  frock: [0.62, 1.04],
};

const pick = <T>(list: readonly T[], dice: number) => list[Math.floor(dice * list.length) % list.length];

export function hung(kit: StreetKit, art: CamdenArt, kind: Garment, [x, y, z]: Point, turn: number, size = 1) {
  const dice = kit.extra();
  const [w, h] = SIZES[kind].map((n) => n * size);
  const picture = kind === 'shirt' ? pick(art.shirts, dice * 7.3) : kind === 'jacket' ? art.jacket : art.frock;
  const dye = pick(kind === 'jacket' ? HIDES : DYES, dice);
  kit.at(x, y, z, turn, () => {
    kit.sheet('cloth', dye, [-w / 2, -0.09 - h, 0], [w, 0, 0], [0, h, 0], dye, picture);
    kit.rod('iron', ZINC, [0, 0.02, 0], [0, -0.1, 0], 0.008);
    kit.rod('trim', 0x9a7a52, [-w * 0.28, -0.14, 0], [w * 0.28, -0.14, 0], 0.014);
  });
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
  kit.rod('iron', ZINC, [x - width / 2 - 0.05, y, z], [x + width / 2 + 0.05, y, z], 0.018);
  const count = Math.floor(width / step);
  for (let i = 0; i < count; i++) {
    const kind = kinds[Math.floor(kit.extra() * kinds.length)];
    hung(kit, art, kind, [x + ((i + 0.5) / count - 0.5) * width, y, z], turn + (kit.extra() - 0.5) * 0.3);
  }
}

export function rack(kit: StreetKit, art: CamdenArt, kinds: readonly Garment[], x: number, z: number, width: number) {
  rail(kit, art, kinds, [x, 1.62, z], width, 0.95);
  for (const side of [-1, 1]) {
    const px = x + (side * width) / 2;
    kit.rod('iron', ZINC, [px, 0.09, z], [px, 1.66, z], 0.018);
    kit.rod('iron', ZINC, [px, 0.12, z - 0.24], [px, 0.12, z + 0.24], 0.018);
    for (const dz of [-0.24, 0.24]) kit.ball('iron', 0x17171b, [px, 0.045, z + dz], [0.03, 0.045, 0.045]);
  }
  kit.rod('iron', ZINC, [x - width / 2, 0.2, z], [x + width / 2, 0.2, z], 0.014);
}

export function posters(kit: StreetKit, gigs: readonly UvRect[], [x, y, z]: Point, [w, h]: readonly [number, number]) {
  const [pw, ph] = [0.62, 0.86];
  const [across, up] = [Math.max(1, Math.round(w / 0.6)), Math.max(1, Math.round(h / 0.84))];
  for (let layer = 0; layer < (kit.fine ? 2 : 1); layer++) {
    for (let i = 0; i < across; i++) {
      for (let k = 0; k < up; k++) {
        const [a, b, c, d] = [kit.extra(), kit.extra(), kit.extra(), kit.extra()];
        if (layer && a > 0.62) continue;
        const lean = kit.fine ? (b - 0.5) * 0.16 : 0;
        const size = layer ? 0.8 + c * 0.4 : 1;
        const cx = x + ((i + 0.5) / across - 0.5) * (w - pw * 0.3) + (kit.fine ? (c - 0.5) * 0.14 : 0);
        const cy = y + ((k + 0.5) / up) * h + (kit.fine ? (d - 0.5) * 0.16 : 0);
        const [half, tall] = [(pw * size) / 2, (ph * size) / 2];
        const out = z + 0.006 + layer * 0.009 + a * 0.004;
        const corner: Point = [cx - half + lean * tall, cy - tall - lean * half, out];
        const grime = 0.62 + (kit.fine ? b * 0.3 : 0.2);
        const tone = [0xffffff, 0xf2e6d6, 0xdfe2ea][(i + k) % 3];
        kit.sheet(
          'cutout',
          kit.fine ? shaded(tone, grime) : tone,
          corner,
          [half * 2, lean * half * 2, 0],
          [-lean * tall * 2, tall * 2, layer ? 0.02 : 0],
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
