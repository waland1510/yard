import * as THREE from 'three';
import { lunetteBars, ring, vault } from './arch-work';
import { DISC } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { INDOORS } from './set-kit';
import { lit, type StreetKit } from './street-kit';

interface Shed {
  x: number;
  spring: number;
  radius: number;
  length: number;
  board: UvRect;
}

const BAY = 5;
const HAZE = new THREE.Color(0.1, 0.085, 0.085);

const seen = (r: number, g: number, b: number, far: number) =>
  new THREE.Color(r, g, b).lerp(HAZE, Math.min(1, far * 0.8));

function train(kit: StreetKit, x: number, near: number, length: number, side: -1 | 1, coat: THREE.Color) {
  const [half, foot, top] = [1.4, 0.55, 3.75];
  const face = near + 0.02;
  const far = (z: number) => (near - z) / (length + 14);
  const panel = (colour: THREE.Color, x0: number, y0: number, w: number, h: number, out = 0, head = colour) =>
    kit.sheet(INDOORS, colour, [x + x0 - w / 2, y0, face + out], [w, 0, 0], [0, h, 0], head);
  panel(seen(0.02, 0.022, 0.028, 0), 0, foot, half * 2, 0.5);
  panel(coat, 0, foot + 0.5, half * 2, top - foot - 0.5, 0, coat.clone().multiplyScalar(0.55));
  panel(seen(0.5, 0.31, 0.03, 0), 0, foot + 0.5, half * 1.5, 0.62, 0.01, seen(0.42, 0.26, 0.03, 0));
  panel(seen(0.02, 0.035, 0.05, 0), 0, foot + 1.42, half * 1.62, 1.02, 0.01, seen(0.1, 0.13, 0.15, 0));
  panel(seen(0.05, 0.05, 0.055, 0), 0, foot + 1.42, 0.08, 1.02, 0.02);
  panel(lit(0xffa030, 1.7), 0, top - 0.42, 0.92, 0.2, 0.02);
  for (const dx of [-0.98, 0.98]) {
    panel(lit(0xfff2dc, 7), dx, foot + 0.86, 0.2, 0.15, 0.02);
    panel(lit(0xff2a18, 2.4), dx * 0.74, foot + 0.88, 0.12, 0.12, 0.02);
  }
  const flank = x + side * half;
  const strip = (colour: THREE.Color, y: number, h: number, from: number, to: number, out: number) =>
    kit.sheet(
      INDOORS,
      colour,
      [flank + side * out, y, side > 0 ? from : to],
      [0, 0, side > 0 ? to - from : from - to],
      [0, h, 0]
    );
  for (let z = near; z > near - length; z -= 2.2) {
    const deep = far(z);
    strip(coat.clone().lerp(HAZE, deep * 0.8), foot + 0.2, top - foot - 0.2, z, z - 2.2, 0);
    strip(lit(0xffd9a0, 1.45 - deep * 0.7), foot + 1.45, 0.86, z - 0.3, z - 1.9, 0.02);
  }
}

interface ShedRoof {
  x: number;
  spring: number;
  radius: number;
  length: number;
  from: number;
  dim?: number;
}

export function shedRoof(kit: StreetKit, { x, spring, radius, length, from, dim = 1 }: ShedRoof) {
  const bays = Math.round(length / BAY);
  const share = radius / 6.5;
  const iron = (r: number, g: number, b: number, far: number) => seen(r * dim, g * dim, b * dim, far);
  vault(kit, {
    at: [x, spring, from],
    radius,
    length,
    bays,
    steps: kit.fine ? 20 : 10,
    tone: (round, along) => {
      if (Math.abs(round - 0.5) < 0.2) return iron(0.06, 0.075, 0.12, along * 0.6);
      const low = Math.abs(round - 0.5) * 2;
      return iron(0.12 + low * 0.5, 0.075 + low * 0.3, 0.045 + low * 0.15, along);
    },
  });
  for (let i = 1; i <= bays; i++) {
    const z = from - i * BAY + 0.6;
    const deep = i / bays;
    ring(kit, INDOORS, iron(0.62, 0.46, 0.27, deep), [x, spring, z], [radius - 0.42 * share, radius], {
      steps: kit.fine ? 20 : 10,
      soffit: 0.4,
      under: iron(0.2, 0.13, 0.08, deep),
    });
    for (const dx of [-3.4 * share, 0, 3.4 * share]) {
      const y = spring + (3.9 - Math.abs(dx) * 0.16) * share;
      kit.shape(DISC, INDOORS, lit(0xffd49a, 5.5 - deep * 2.5), [x + dx, y, z], [0.2 * share, 0.15 * share, 1]);
      kit.sheet(INDOORS, iron(0.05, 0.05, 0.05, deep), [x + dx - 0.02, y + 0.2, z], [0.04, 0, 0], [0, 2.4 * share, 0]);
    }
  }
  for (const angle of [0.32, 0.6, 0.88, 1.16]) {
    for (const turn of [angle, Math.PI - angle]) {
      const [px, py] = [x + Math.cos(turn) * (radius - 0.15), spring + Math.sin(turn) * (radius - 0.15)];
      kit.rod(INDOORS, iron(0.17, 0.14, 0.1, 0.3), [px, py, from - 0.05], [px, py, from - length], 0.05 * share);
    }
  }
}

export function trainShed(kit: StreetKit, { x, spring, radius, length, board }: Shed) {
  const wide = radius + 0.5;
  const bays = Math.round(length / BAY);
  const end = -0.95 - length;
  shedRoof(kit, { x, spring, radius: wide, length, from: -0.95 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < bays; i++) {
      const [from, to] = [-0.95 - i * BAY, -0.95 - (i + 1) * BAY];
      const [a, b] = [seen(0.5, 0.33, 0.18, i / bays), seen(0.72, 0.47, 0.26, i / bays)];
      const run = side < 0 ? to - from : from - to;
      const start = side < 0 ? from : to;
      kit.sheet(INDOORS, a, [x + side * wide, 0, start], [0, 0, run], [0, spring, 0], b);
      const arch = side < 0 ? from - 1 : to + 1;
      const inner = side < 0 ? run + 2 : run - 2;
      kit.sheet(
        INDOORS,
        seen(0.13, 0.085, 0.055, i / bays),
        [x + side * (wide - 0.03), 0.9, arch],
        [0, 0, inner],
        [0, 2.7, 0]
      );
    }
  }
  kit.sheet(
    INDOORS,
    seen(0.42, 0.29, 0.18, 0),
    [x - wide, 0.09, -0.95],
    [wide * 2, 0, 0],
    [0, 0, -8],
    seen(0.26, 0.18, 0.12, 0)
  );
  kit.sheet(
    INDOORS,
    seen(0.1, 0.08, 0.07, 0.2),
    [x - wide, 0.09, -8.95],
    [wide * 2, 0, 0],
    [0, 0, 8.95 - length],
    HAZE
  );
  kit.sheet(INDOORS, seen(0.12, 0.14, 0.2, 0.3), [x - wide, 0, end], [wide * 2, 0, 0], [0, spring + wide, 0], HAZE);
  lunetteBars([wide, spring], [-6, -4, -2, 0, 2, 4, 6], [-2, 0, 2, 4], (a, b) =>
    kit.rod(
      INDOORS,
      seen(0.03, 0.035, 0.05, 0),
      [x + a[0], spring + a[1], end + 0.1],
      [x + b[0], spring + b[1], end + 0.1],
      0.07
    )
  );
  const inward = x > 0 ? -1 : 1;
  const [platform, edge] = [seen(0.4, 0.28, 0.18, 0.1), seen(0.85, 0.66, 0.24, 0)];
  kit.sheet(INDOORS, seen(0.22, 0.15, 0.1, 0), [x - 1.9, 0.09, -8], [3.8, 0, 0], [0, 0.86, 0]);
  kit.sheet(INDOORS, platform, [x - 1.9, 0.95, -8], [3.8, 0, 0], [0, 0, 8 - length], HAZE);
  for (const side of [-1, 1]) {
    kit.sheet(INDOORS, edge, [x + side * 1.72 - 0.07, 0.96, -8], [0.14, 0, 0], [0, 0, 8 - length], HAZE);
  }
  train(kit, x + 3.55 * inward, -8.6, length - 14, inward, new THREE.Color(0.055, 0.09, 0.17));
  train(kit, x - 3.55 * inward, -10.4, length - 14, inward, new THREE.Color(0.2, 0.045, 0.05));
  kit.sheet(INDOORS, seen(0.02, 0.022, 0.026, 0), [x - 2.5, 2.52, -6.05], [5, 0, 0], [0, 1.25, 0]);
  kit.pane(board, x, 2.6, -6, 4.8, 1.1);
}
