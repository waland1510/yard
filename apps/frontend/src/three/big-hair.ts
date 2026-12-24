import { type Grain, mix, Sculpt, smooth } from './figure-sculpt';
import { makeRng } from './rng';

interface Mane {
  locks: number;
  /** How far the ends fall below the middle of the head, and how far they stand off it. */
  drop: number;
  spread: number;
  /** Side to side swings in one lock. */
  waves: number;
  thick: number;
  /** Half the width of the parting left for the face, in radians. */
  open: number;
  seed: number;
}

/** Hair with a will of its own: thick locks from the crown, falling behind the face. For a head at full figure size. */
export function mane(grain: Grain, { locks, drop, spread, waves, thick, open, seed }: Mane) {
  const rng = makeRng(seed);
  const sculpt = new Sculpt();
  const [rings, columns] = grain === 'near' ? [11, 7] : [6, 4];
  const layers = [
    { from: 0.35, out: 0.112, lift: 0.0 },
    { from: 0.15, out: 0.126, lift: 0.014 },
  ];
  layers.forEach(({ from, out, lift }, layer) => {
    for (let i = 0; i < locks; i++) {
      const k = (i + layer / 2) / (locks - 1 + layer / 2);
      const angle = mix(open, Math.PI * 2 - open, Math.min(1, k)) + (rng() - 0.5) * 0.12;
      const low = drop * (0.78 + 0.34 * rng());
      const wide = spread * (0.7 + 0.6 * rng());
      const start = rng() * 6;
      const tone = 0.8 + 0.4 * rng();
      sculpt.tube(
        Array.from({ length: rings }, (_, r) => {
          const t = r / (rings - 1);
          const over = Math.sin(Math.min(1, t * 2.6) * (Math.PI / 2));
          const away = mix(from * out, out, over) + wide * smooth(0.3, 1, t);
          const turn =
            angle + (0.16 * Math.sin(start + t * waves * Math.PI * 2) * smooth(0.15, 0.5, t)) / (1 + away * 3);
          const y =
            t < 0.385
              ? mix(0.148, 0.05, 1 - Math.cos((t / 0.385) * (Math.PI / 2)))
              : mix(0.05, -low, (t - 0.385) / 0.615);
          const girth = thick * mix(1.05, 0.12, smooth(0.62, 1, t)) * (0.75 + 0.25 * smooth(0, 0.3, t));
          return {
            at: [Math.sin(turn) * away * 0.9, y + lift * (1 - t), Math.cos(turn) * away * 1.06 - 0.012] as const,
            rx: girth,
            ry: girth,
            tone: tone * (r % 2 ? 1.06 : 0.92),
          };
        }),
        columns
      );
    }
  });
  return sculpt.finish();
}

/** One great round cloud, set far enough back for the face to look out of it. */
export function afro(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [19, 30] : [9, 14];
  return new Sculpt()
    .sheet(rows, columns, (r, c) => {
      const up = (r / (rows - 1)) * Math.PI;
      const angle = (c / columns) * Math.PI * 2;
      const lump = Math.sin(angle * 9 + r * 1.9) * Math.sin(up * 11 + Math.sin(angle * 4) * 1.4);
      const radius = 0.183 * (1 + 0.035 * lump);
      return {
        x: Math.sin(up) * Math.sin(angle) * radius,
        y: 0.1 - Math.cos(up) * radius,
        z: Math.sin(up) * Math.cos(angle) * radius - 0.098,
        tone: 0.95 + 0.32 * lump,
      };
    })
    .finish();
}
