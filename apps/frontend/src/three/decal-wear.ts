import { type Art, each, lumps, near, type Rng, type Spot, vignette } from './decal-tools';
import type { Ink, PixelSheet, Region } from './pixel-sheet';
import { pickFloat } from './rng';

const TAR: Ink = [44, 45, 48];

function crackLine(
  sheet: PixelSheet,
  region: Region,
  rng: Rng,
  from: Spot,
  heading: number,
  steps: number,
  half: number
) {
  let at = from;
  for (let i = 0; i < steps; i++) {
    const angle = heading + (rng() - 0.5) * 1.9;
    const long = 3 + rng() * 4;
    const next: Spot = [at[0] + Math.cos(angle) * long, at[1] + Math.sin(angle) * long];
    const fade = Math.min(1, i / 4) * (1 - i / steps) ** 0.6;
    sheet.stroke(region, at, next, half * (0.55 + 0.6 * rng()), [30, 30, 32], 0.25 + 0.45 * fade);
    if (rng() < 0.1 && steps > 14)
      crackLine(sheet, region, rng, next, heading + (rng() < 0.5 ? 1 : -1), Math.floor(steps * 0.35), half * 0.75);
    at = next;
  }
}

export const WEAR = {
  cracks: (sheet, region, rng) => {
    crackLine(sheet, region, rng, [region.x + 14, region.y + 60 + rng() * 60], 0.18, 52, 0.95);
    crackLine(sheet, region, rng, [region.x + 118, region.y + 122], 1.25, 26, 0.8);
  },
  patch: (sheet, region, rng) => {
    const [broad, grit] = [lumps(rng, 512, 9), lumps(rng, 256, 100)];
    each(region, (x, y, u, v) => {
      const wander = (broad(x, y) - 0.5) * 0.02;
      const inside = Math.min(u * 2, (1 - u) * 2, v, 1 - v) + wander;
      if (inside < 0.02) return;
      const seam = near(inside - 0.045, 0.022);
      const tone = 50 + 24 * grit(x, y) + 10 * broad(y, x);
      const [r, g, b] = [tone, tone, tone + 2].map((c, i) => c * (1 - seam) + (TAR[i] - 14) * seam);
      sheet.blend(x, y, r, g, b, Math.min(1, (inside - 0.02) * 60) * (0.72 + 0.25 * seam));
    });
  },
  gum: (sheet, region, rng) => {
    for (let i = 0; i < 46; i++) {
      const [x, y] = [region.x + 8 + rng() * 240, region.y + 8 + rng() * 240];
      const size = pickFloat(rng, 1.6, 4.2);
      const tone = rng() < 0.7 ? pickFloat(rng, 48, 78) : pickFloat(rng, 165, 195);
      const squash = pickFloat(rng, 0.7, 1);
      const cover = pickFloat(rng, 0.3, 0.62);
      sheet.around(region, x, y, size + 2, (dx, dy, px, py) => {
        sheet.blend(px, py, tone, tone, tone * 0.97, Math.min(1, size - Math.hypot(dx, dy / squash)) * cover);
      });
    }
  },
  stain: (sheet, region, rng) => {
    const cloud = lumps(rng, 256, 9);
    each(region, (x, y, u, v) => {
      const r = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2) + (cloud(x, y) - 0.5) * 0.7;
      sheet.blend(x, y, 26, 25, 25, Math.min(1, Math.max(0, 0.86 - r) * 1.6) * 0.62 * vignette(u, v));
    });
  },
  grime: (sheet, region, rng) => {
    const [broad, grit] = [lumps(rng, 512, 24), lumps(rng, 512, 150)];
    each(region, (x, y, _, v) => {
      const depth = (1 - v) ** 1.7 * (0.55 + 0.75 * broad(x, y)) * (0.75 + 0.5 * grit(x, y));
      sheet.blend(x, y, 34, 32, 29, Math.min(0.8, depth) * Math.min(1, (1 - v) * 5));
    });
  },
  litter: (sheet, region, rng) => {
    for (let i = 0; i < 150; i++) {
      const [x, y] = [region.x + 8 + rng() * 496, region.y + 6 + rng() ** 2.4 * 112];
      const angle = rng() * Math.PI * 2;
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const size = pickFloat(rng, 6, 11);
      const tone = pickFloat(rng, 120, 245);
      sheet.around(region, x, y, size + 1, (dx, dy, px, py) => {
        const [along, across] = [(dx * c + dy * s) / size, (dy * c - dx * s) / size];
        const edge = 0.46 * (1 - along * along) - Math.abs(across);
        const rib = near(across, 0.09) * 26;
        sheet.blend(px, py, tone + rib, tone + rib, tone * 0.96 + rib, Math.min(1, edge * size));
      });
    }
  },
  track: (sheet, region) => {
    each(region, (x, y, u) => sheet.blend(x, y, 24, 24, 26, 0.34 * Math.sin(Math.PI * u) ** 1.6));
  },
  trench: (sheet, region, rng) => {
    const [broad, grit] = [lumps(rng, 448, 9), lumps(rng, 256, 110)];
    each(region, (x, y, u, v) => {
      const inside = Math.min(u * 3.5, v, 1 - v) + (broad(x, y) - 0.5) * 0.045;
      if (inside < 0.05) return;
      const seam = near(inside - 0.115, 0.055) * (0.55 + 0.6 * broad(y, x));
      const tone = 60 + 30 * grit(x, y) + 14 * broad(y, x + 90);
      const [r, g, b] = [tone, tone, tone + 1].map((c, i) => c * (1 - seam) + (TAR[i] - 18) * seam);
      sheet.blend(x, y, r, g, b, Math.min(1, (inside - 0.05) * 24) * Math.min(1, 0.7 + 0.4 * seam));
    });
  },
  skid: (sheet, region, rng) => {
    const [patchy, tread] = [lumps(rng, 512, 26), lumps(rng, 64, 9)];
    each(region, (x, y, u, v) => {
      const along = Math.min(1, u * 7) * (1 - u) ** 0.8;
      const across = Math.min(1, 5 * Math.min(v, 1 - v)) * (0.45 + 0.75 * tread(0, y));
      sheet.blend(x, y, 15, 15, 16, 0.75 * along * across * Math.min(1, 0.25 + 1.1 * patchy(x, y)));
    });
  },
  grit: (sheet, region, rng) => {
    for (let i = 0; i < 900; i++) {
      const [x, y] = [region.x + 4 + rng() * (region.w - 8), region.y + 3 + rng() ** 2.2 * (region.h - 6)];
      const size = 0.6 + rng() ** 3 * 1.6;
      const tone = pickFloat(rng, 70, 205);
      sheet.around(region, x, y, size + 1, (dx, dy, px, py) => {
        sheet.blend(px, py, tone * 1.04, tone, tone * 0.9, Math.min(1, size - Math.hypot(dx, dy) + 0.4) * 0.85);
      });
    }
  },
  slab: (sheet, region, rng) => {
    const [broad, grit] = [lumps(rng, 128, 5), lumps(rng, 128, 52)];
    each(region, (x, y, u, v) => {
      const inside = Math.min(u, 1 - u, v, 1 - v);
      const joint = near(inside, 0.03);
      const tone = (0.8 + 0.12 * broad(x, y) + 0.14 * (grit(x, y) - 0.5)) * (1 - 0.72 * joint) * 255;
      sheet.blend(x, y, tone, tone, tone, 0.94);
    });
  },
  broken: (sheet, region, rng) => {
    const middle: Spot = [region.x + 58, region.y + 70];
    for (let i = 0; i < 3; i++) crackLine(sheet, region, rng, middle, 0.5 + i * 2.2, 13, 1.2);
    const [cx, cy] = [region.x + region.w - 4, region.y + 6];
    const bite = lumps(rng, 128, 14);
    sheet.around(region, cx, cy, 34, (dx, dy, x, y) => {
      const far = Math.hypot(dx, dy * 1.4) + bite(x, y) * 14;
      sheet.blend(x, y, 38, 36, 32, Math.min(1, (28 - far) * 0.4) * 0.85);
    });
  },
  leaves: (sheet, region, rng) => {
    for (let i = 0; i < 9; i++) {
      const [x, y] = [region.x + 22 + (i % 5) * 52 + rng() * 8, region.y + 26 + Math.floor(i / 5) * 62 + rng() * 16];
      const turn = rng() * Math.PI * 2;
      const size = pickFloat(rng, 13, 20);
      const tone = pickFloat(rng, 135, 240);
      const lobes = 2 + Math.floor(rng() * 2);
      const outline = (angle: number) => size * (0.62 + 0.38 * Math.abs(Math.cos(angle * (lobes + 0.5))));
      sheet.around(region, x + 2.5, y - 2.5, size + 3, (dx, dy, px, py) => {
        const angle = Math.atan2(dy, dx) - turn;
        sheet.blend(px, py, 18, 16, 14, Math.min(1, outline(angle) - Math.hypot(dx, dy) + 1) * 0.38);
      });
      sheet.around(region, x, y, size + 1, (dx, dy, px, py) => {
        const angle = Math.atan2(dy, dx) - turn;
        const far = Math.hypot(dx, dy);
        const vein = Math.abs(Math.sin(angle * (lobes + 0.5))) * far < 1.1 ? 26 : 0;
        const light = tone * (0.86 + (0.22 * far) / size) + vein;
        sheet.blend(px, py, light, light * 0.98, light * 0.94, Math.min(1, outline(angle) - far));
      });
    }
  },
} as const satisfies Record<string, Art>;
