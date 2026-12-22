import { makeRng } from '../three/rng';

export type Tone = 'wall' | 'face' | 'roof' | 'accent' | 'leaf' | 'water' | 'line' | 'fine' | 'lamp' | 'beam';
export interface Stroke {
  tone: Tone;
  d: string;
}
export interface Words {
  text: string;
  x: number;
  y: number;
  size: number;
}
export type Spot = readonly [x: number, y: number];

/** Filled shapes hide what is behind them, so only these can share one path. */
const SEE_THROUGH: ReadonlySet<Tone> = new Set(['line', 'fine', 'lamp', 'beam']);
const DARK_WINDOWS = 0.22;

const round = (n: number) => Math.round(n * 10) / 10;

export type Pen = ReturnType<typeof makePen>;

export function makePen(seed: number) {
  const random = makeRng(seed);
  const strokes: Stroke[] = [];
  const words: Words[] = [];
  const shake = (reach: number) => (random() - 0.5) * 2 * reach;

  const add = (tone: Tone, d: string) => {
    const last = strokes.at(-1);
    if (last?.tone === tone && SEE_THROUGH.has(tone)) last.d += d;
    else strokes.push({ tone, d });
  };
  const trace = (spots: readonly Spot[]) => {
    const [first, ...rest] = spots;
    let [x, y] = first;
    let d = `M${round(x)} ${round(y)}`;
    for (const [tx, ty] of rest) {
      const length = Math.hypot(tx - x, ty - y) || 1;
      const bow = shake(Math.min(0.8, length * 0.022));
      const middle = [(x + tx) / 2 - ((ty - y) / length) * bow, (y + ty) / 2 + ((tx - x) / length) * bow];
      d += `Q${round(middle[0])} ${round(middle[1])} ${round(tx)} ${round(ty)}`;
      [x, y] = [tx, ty];
    }
    return d;
  };

  const pen = {
    strokes,
    words,
    path: add,
    shape(tone: Tone, ...spots: Spot[]) {
      const loose = spots.map(([x, y]): Spot => [x + shake(0.3), y + shake(0.3)]);
      add(tone, `${trace([...loose, loose[0]])}Z`);
    },
    line(tone: Tone, ...spots: Spot[]) {
      add(tone, trace(spots));
    },
    box(tone: Tone, x: number, y: number, width: number, height: number) {
      pen.shape(tone, [x, y], [x + width, y], [x + width, y + height], [x, y + height]);
    },
    gable(tone: Tone, x: number, y: number, width: number, height: number) {
      pen.shape(tone, [x, y], [x + width / 2, y - height], [x + width, y]);
    },
    disc(tone: Tone, x: number, y: number, r: number, ry = r) {
      add(tone, `M${round(x - r)} ${round(y)}a${r} ${ry} 0 1 0 ${round(r * 2)} 0a${r} ${ry} 0 1 0 ${round(r * -2)} 0Z`);
    },
    dome(tone: Tone, x: number, y: number, r: number, height = r) {
      const lean = shake(0.4);
      add(
        tone,
        `M${round(x - r)} ${y}C${round(x - r)} ${round(y - height * 0.75)} ${round(x - r * 0.45 + lean)} ${round(y - height)} ${x} ${round(y - height)}` +
          `C${round(x + r * 0.45 + lean)} ${round(y - height)} ${round(x + r)} ${round(y - height * 0.75)} ${round(x + r)} ${y}Z`
      );
    },
    arch(tone: Tone, x: number, y: number, width: number, height: number) {
      const spring = round(y - height + width / 2);
      add(
        tone,
        `M${round(x)} ${round(y)}V${spring}A${width / 2} ${width / 2} 0 0 1 ${round(x + width)} ${spring}V${round(y)}Z`
      );
    },
    posts(tone: Tone, x: number, y: number, count: number, step: number, height: number) {
      for (let i = 0; i < count; i++) pen.line(tone, [x + i * step, y], [x + i * step, y - height]);
    },
    arches(tone: Tone, x: number, y: number, count: number, step: number, width: number, height: number) {
      for (let i = 0; i < count; i++) pen.arch(tone, x + i * step, y, width, height);
    },
    windows(x: number, y: number, columns: number, rows: number, dx: number, dy: number, width = 1.6, height = 2.6) {
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          if (random() < DARK_WINDOWS) continue;
          add('lamp', `M${round(x + column * dx)} ${round(y + row * dy)}h${width}v${height}h${-width}Z`);
        }
      }
    },
    lights(r: number, ...spots: Spot[]) {
      for (const [x, y] of spots) pen.disc('lamp', x, y, r);
    },
    write(text: string, x: number, y: number, size: number) {
      words.push({ text, x, y, size });
    },
    random,
  };
  return pen;
}
