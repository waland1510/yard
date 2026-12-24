import { type Art, each, lumps, near, type Spot } from './decal-tools';
import type { Ink, PixelSheet, Region } from './pixel-sheet';
import { pickFloat } from './rng';

export const WAYS = ['RIVER', 'MARKET', 'PARK'] as const;

const IRON: Ink = [74, 73, 72];

const LETTERS: Record<string, readonly (readonly number[])[]> = {
  A: [
    [0, 0, 2, 6, 4, 0],
    [0.7, 2, 3.3, 2],
  ],
  E: [
    [4, 0, 0, 0, 0, 6, 4, 6],
    [0, 3, 3.2, 3],
  ],
  H: [
    [0, 0, 0, 6],
    [4, 0, 4, 6],
    [0, 3, 4, 3],
  ],
  I: [[2, 0, 2, 6]],
  K: [
    [0, 0, 0, 6],
    [4, 6, 0, 2.4],
    [1.3, 3.5, 4, 0],
  ],
  L: [[0, 6, 0, 0, 4, 0]],
  M: [[0, 0, 0, 6, 2, 2.4, 4, 6, 4, 0]],
  N: [[0, 0, 0, 6, 4, 0, 4, 6]],
  O: [[1, 0, 0, 1, 0, 5, 1, 6, 3, 6, 4, 5, 4, 1, 3, 0, 1, 0]],
  P: [[0, 0, 0, 6, 3, 6, 4, 5.2, 4, 3.6, 3, 2.8, 0, 2.8]],
  R: [
    [0, 0, 0, 6, 3, 6, 4, 5.2, 4, 3.8, 3, 3, 0, 3],
    [2, 3, 4, 0],
  ],
  S: [[0, 0.8, 1, 0, 3, 0, 4, 1, 4, 2.2, 3, 3, 1, 3, 0, 3.8, 0, 5, 1, 6, 3, 6, 4, 5.2]],
  T: [
    [2, 0, 2, 6],
    [0, 6, 4, 6],
  ],
  V: [[0, 6, 2, 0, 4, 6]],
  W: [[0, 6, 1, 0, 2, 4, 3, 0, 4, 6]],
};

function write(sheet: PixelSheet, region: Region, text: string, tall: number, ink: Ink, half = tall * 0.085) {
  const unit = tall / 6;
  const step = unit * 6;
  let x = region.x + region.w / 2 - (text.length * step - unit * 2) / 2;
  const y = region.y + (region.h - tall) / 2;
  for (const letter of text) {
    for (const line of LETTERS[letter] ?? []) {
      for (let i = 0; i + 3 < line.length; i += 2) {
        const [a, b] = [i, i + 2].map((k): Spot => [x + line[k] * unit, y + line[k + 1] * unit]);
        sheet.stroke(region, a, b, half, ink);
      }
    }
    x += step;
  }
}

export const FITTINGS = {
  cover: (sheet, region, rng) => {
    const grit = lumps(rng, 192, 60);
    each(region, (x, y, u, v) => {
      const [dx, dy] = [u - 0.5, v - 0.5];
      const r = Math.hypot(dx, dy);
      const cover = Math.min(1, (0.485 - r) * 90);
      const rim = near(r - 0.405, 0.012) + near(r - 0.47, 0.014);
      const studs = r < 0.38 ? Math.max(0, Math.sin(u * 70) * Math.sin(v * 70)) : 0.3;
      const light = 0.7 + 0.55 * studs - 0.6 * Math.min(1, rim) + 0.25 * (grit(x, y) - 0.5) + dy * 0.25;
      const rust = grit(y, x) * 0.12;
      sheet.blend(x, y, IRON[0] * light * (1 + rust), IRON[1] * light, IRON[2] * light * (1 - rust), cover * 0.96);
    });
  },
  lid: (sheet, region, rng) => {
    const grit = lumps(rng, 192, 64);
    each(region, (x, y, u, v) => {
      const inside = Math.min(u * 1.5, (1 - u) * 1.5, v, 1 - v);
      const seam = near(inside - 0.09, 0.022) + near(u - 0.5, 0.012);
      const tread = Math.abs(Math.sin((u * 1.5 + v) * 38)) * Math.abs(Math.sin((u * 1.5 - v) * 38));
      const light = 0.84 + 0.3 * tread - 0.62 * Math.min(1, seam) + 0.24 * (grit(x, y) - 0.5);
      sheet.blend(x, y, IRON[0] * light, IRON[1] * light, IRON[2] * light, Math.min(1, inside * 60) * 0.95);
    });
  },
  gully: (sheet, region) => {
    each(region, (x, y, u, v) => {
      const inside = Math.min(u, 1 - u, v, 1 - v);
      const slot = inside > 0.13 && Math.abs(((u - 0.13) * 7) % 1) < 0.52 && Math.abs(v - 0.5) > 0.035;
      const tone = slot ? 0.12 : 0.92 - near(inside - 0.1, 0.02) * 0.5;
      sheet.blend(x, y, IRON[0] * tone, IRON[1] * tone, IRON[2] * tone, Math.min(1, inside * 50));
    });
  },
  blister: (sheet, region, rng) => {
    const grit = lumps(rng, 128, 40);
    each(region, (x, y, u, v) => {
      const [a, b] = [((u * 6) % 1) - 0.5, ((v * 6) % 1) - 0.5];
      const r = Math.hypot(a, b);
      const bump = r < 0.32 ? 0.1 + (b - a) * 0.5 : r < 0.42 ? -0.14 : 0;
      const joint = Math.min(u, 1 - u, v, 1 - v) < 0.014 ? 0.45 : 0;
      const tone = (0.84 + bump - joint + (grit(x, y) - 0.5) * 0.16) * 255;
      sheet.blend(x, y, tone, tone, tone, 0.94);
    });
  },
  telephone: (sheet, region) => write(sheet, region, 'TELEPHONE', 40, [28, 24, 22]),
  bin: (sheet, region) => write(sheet, region, 'LITTER', 34, [226, 214, 178]),
  ways: (sheet, region) => {
    WAYS.forEach((text, i) => write(sheet, { ...region, y: region.y + i * 42, h: 42 }, text, 24, [240, 236, 222], 2.4));
  },
  pit: (sheet, region, rng) => {
    const grit = lumps(rng, 256, 90);
    each(region, (x, y, u, v) => {
      const [dx, dy] = [u - 0.5, v - 0.5];
      const r = Math.hypot(dx, dy);
      const inside = Math.min(u, 1 - u, v, 1 - v);
      const slot = r > 0.17 && inside > 0.05 && Math.abs((Math.atan2(dy, dx) * 6.4 + 40) % 1) < 0.42;
      const ring = near(r - 0.3, 0.014) + near(r - 0.42, 0.012);
      const tone = r < 0.16 ? 0.42 : slot && ring < 0.4 ? 0.22 : 0.95;
      const light = tone + (grit(x, y) - 0.5) * 0.24;
      sheet.blend(x, y, IRON[0] * light, IRON[1] * light, IRON[2] * light, Math.min(1, inside * 80));
    });
  },
  plate: (sheet, region) => {
    each(region, (x, y, u, v) => {
      const inside = Math.min(u, 1 - u, v, 1 - v);
      if (inside > 0.02) sheet.blend(x, y, 240, 234, 216, inside < 0.06 ? 0 : 1);
    });
    for (let i = 0; i < 7; i++) {
      const y = region.y + 26 + i * 11;
      const [left, right] = [region.x + 22, region.x + 106 - ((i * 17) % 34)];
      sheet.stroke(region, [left, y], [right, y], i === 6 ? 4 : 1.5, [70, 62, 58]);
    }
  },
  parking: (sheet, region) => {
    each(region, (x, y, u, v) => {
      const inside = Math.min(u * 0.66, (1 - u) * 0.66, v, 1 - v);
      if (inside < 0.015) return;
      const blue = v > 0.42 && inside > 0.04;
      sheet.blend(x, y, blue ? 34 : 240, blue ? 84 : 240, blue ? 158 : 236, 1);
    });
    write(sheet, { ...region, y: region.y + 78, h: 110 }, 'P', 72, [244, 244, 240], 7);
    for (let i = 0; i < 4; i++)
      sheet.stroke(
        region,
        [region.x + 26, region.y + 20 + i * 14],
        [region.x + 102 - i * 9, region.y + 20 + i * 14],
        2.6,
        [52, 54, 60]
      );
  },
  news: (sheet, region) => {
    each(region, (x, y, u, v) => {
      if (Math.min(u, 1 - u, v, 1 - v) > 0.015) sheet.blend(x, y, 236, 230, 214, 1);
    });
    for (const [text, y] of [
      ['WHERE', 128],
      ['IS HE', 78],
      ['NOW', 28],
    ] as const)
      write(sheet, { ...region, y: region.y + y, h: 40 }, text, 34, [30, 28, 28], 4.2);
  },
  menu: (sheet, region, rng) => {
    each(region, (x, y, u, v) => {
      if (Math.min(u, 1 - u, v, 1 - v) > 0.02) sheet.blend(x, y, 38, 42, 40, 1);
    });
    for (let i = 0; i < 6; i++) {
      const y = region.y + 18 + i * 14;
      const hue: Ink = i % 3 === 1 ? [236, 178, 190] : [228, 226, 214];
      for (let x = 18 + rng() * 10; x < 100; x += pickFloat(rng, 9, 17))
        sheet.stroke(region, [region.x + x, y], [region.x + x + 6, y + (rng() - 0.5) * 4], 1.5, hue);
    }
    write(sheet, { ...region, y: region.y + 100, h: 24 }, 'TEA', 16, [240, 226, 170], 2);
  },
  coal: (sheet, region, rng) => {
    const grit = lumps(rng, 128, 44);
    each(region, (x, y, u, v) => {
      const [dx, dy] = [u - 0.5, v - 0.5];
      const r = Math.hypot(dx, dy);
      const spoke = r > 0.13 && r < 0.27 && Math.abs((Math.atan2(dy, dx) * 2.55 + 20) % 1) < 0.4;
      const rings = near(r - 0.1, 0.02) + near(r - 0.3, 0.018);
      const light = (spoke ? 1.35 : 0.86) - 0.4 * Math.min(1, rings) + 0.3 * (grit(x, y) - 0.5) + dy * 0.4;
      const gap = near(r - 0.4, 0.03);
      const tone = light * (1 - gap * 0.85);
      sheet.blend(x, y, IRON[0] * tone, IRON[1] * tone, IRON[2] * tone, Math.min(1, (0.44 - r) * 60));
    });
  },
  grate: (sheet, region, rng) => {
    const grit = lumps(rng, 128, 44);
    each(region, (x, y, u, v) => {
      const inside = Math.min(u, 1 - u, v, 1 - v);
      const bar = Math.abs(((u * 11) % 1) - 0.5) < 0.2 || Math.abs(v - 0.5) < 0.035;
      const frame = inside < 0.11;
      const tone = frame ? 1.05 - near(inside - 0.1, 0.03) * 0.6 : bar ? 0.85 : 0.1;
      const light = tone + (grit(x, y) - 0.5) * 0.2;
      sheet.blend(x, y, IRON[0] * light, IRON[1] * light, IRON[2] * light, Math.min(1, inside * 50));
    });
  },
} as const satisfies Record<string, Art>;
