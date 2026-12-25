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

function wigCap(sculpt: Sculpt, grain: Grain) {
  const [columns, rows] = grain === 'near' ? [16, 9] : [8, 5];
  return sculpt
    .ball(0, 0.082, -0.034, 0.093, 0.104, 0.098, columns, rows, 0.86)
    .ball(0, 0.134, -0.012, 0.091, 0.088, 0.108, columns, rows, 0.96);
}

/** Piled up in rolls, with one long curl over each shoulder. */
export function tower(grain: Grain) {
  const near = grain === 'near';
  const [rows, columns] = near ? [17, 16] : [7, 8];
  const sculpt = wigCap(new Sculpt(), grain).sheet(rows, columns, (r, c) => {
    const up = r / (rows - 1);
    const angle = (c / columns) * Math.PI * 2;
    const roll = Math.abs(Math.sin(up * Math.PI * 4));
    const wide = r === rows - 1 ? 0 : mix(0.098, 0.062, up) * (0.86 + 0.2 * roll) * Math.min(1, (1 - up) * 5);
    return {
      x: Math.sin(angle) * wide,
      y: 0.15 + up * 0.34,
      z: Math.cos(angle) * wide * 1.06 - 0.02 - 0.03 * up,
      tone: 0.7 + 0.36 * roll + 0.05 * Math.sin(angle * 8),
    };
  });
  const turns = near ? 9 : 5;
  for (const side of [-1, 1])
    sculpt.tube(
      Array.from({ length: turns }, (_, i) => {
        const k = i / (turns - 1);
        const girth = i === 0 || i === turns - 1 ? 0.004 : 0.021 * (i % 2 ? 1.12 : 0.86);
        return {
          at: [side * (0.088 + 0.006 * Math.sin(i * 2)), mix(-0.13, 0.09, k), -0.03] as const,
          rx: girth,
          ry: girth,
          tone: i % 2 ? 1.05 : 0.74,
        };
      }),
      near ? 7 : 4
    );
  return sculpt.finish();
}

/** Whipped up to one leaning point. */
export function swirl(grain: Grain) {
  const near = grain === 'near';
  const [rows, columns] = near ? [21, 16] : [8, 8];
  return wigCap(new Sculpt(), grain)
    .sheet(rows, columns, (r, c) => {
      const up = r / (rows - 1);
      const angle = (c / columns) * Math.PI * 2;
      const ridge = 0.5 + 0.5 * Math.cos(angle + up * Math.PI * 7);
      const wide = mix(0.122, 0.012, up ** 0.85) * (0.8 + 0.3 * ridge) * (r === rows - 1 ? 0 : 1);
      return {
        x: Math.sin(angle) * wide + 0.07 * up ** 3,
        y: 0.128 + up * 0.33,
        z: Math.cos(angle) * wide - 0.016 - 0.02 * up,
        tone: 0.66 + 0.44 * ridge,
      };
    })
    .finish();
}

/** A startled crown of points, tallest in the middle. */
export function spikes(grain: Grain) {
  const near = grain === 'near';
  const sculpt = wigCap(new Sculpt(), grain);
  const rings = near ? [1, 6, 9] : [1, 4, 5];
  rings.forEach((count, ring) => {
    for (let i = 0; i < count; i++) {
      const angle = ((i + ring * 0.5) / count) * Math.PI * 2;
      const lean = ring * 0.62;
      if (ring === 2 && Math.cos(angle) > 0.55) continue;
      const [sin, cos] = [Math.sin(lean), Math.cos(lean)];
      const way = [Math.sin(angle) * sin, cos, Math.cos(angle) * sin] as const;
      const reach = 0.33 - 0.055 * ring;
      sculpt.bar(
        [way[0] * 0.06, 0.13 + way[1] * 0.05, way[2] * 0.07 - 0.014],
        [way[0] * reach, 0.13 + way[1] * reach, way[2] * reach - 0.014],
        0.036,
        0.002,
        near ? 6 : 4,
        i % 2 ? 1.08 : 0.86
      );
    }
  });
  return sculpt.finish();
}
