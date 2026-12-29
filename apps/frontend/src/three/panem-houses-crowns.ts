import { beam, CONE, DISC, DRUM, ledge, TRIANGLE } from './front-shapes';
import { BOW } from './panem-houses-classic';
import { CREAM, down, eagle, finial, frieze, GOLD, GRANITE, METAL, type Site, whiteRoses } from './panem-houses-parts';
import { domeFor, MELON } from './panem-houses-shapes';
import { fireBowl } from './panem-street-pieces';

export type Crown = 'eagle' | 'crest' | 'balustrade' | 'halfdome' | 'pediment' | 'garden' | 'flag' | 'braziers';

type Top = (site: Site, w: number, depth: number) => void;

function urn(site: Site, x: number, y: number, z: number, size: number) {
  const { kit, near, fine } = site;
  kit.box('trim', CREAM, [x, y, z], [0.42 * size, 0.3 * size, 0.42 * size]);
  kit.shape(CONE, 'trim', CREAM, [x, y + 0.86 * size, z], [0.32 * size, -0.56 * size, 0.32 * size]);
  if (fine) kit.shape(DRUM, METAL, GOLD, [x, y + 0.82 * size, z], [0.35 * size, 0.06 * size, 0.35 * size]);
  if (near) whiteRoses(site, [x, y + 1.02 * size, z], [0.36 * size, 0.27 * size, 0.36 * size], 8, 0.36 * size);
}

function railing(site: Site, from: number, to: number, z = 0.16) {
  const { kit, near } = site;
  const w = to - from;
  ledge(kit, CREAM, [(from + to) / 2, 0, z - 0.14], [w, 0.12, 0.28]);
  if (near) frieze(site, 'rail', [from, to], [0.1, 0.8, z]);
  else kit.sheet('cutout', 0xffffff, [from, 0.1, z], [w, 0, 0], [0, 0.8, 0], 0xffffff, site.art.rail);
  if (!near) return;
  const posts = Math.max(1, Math.round(w / 1.8));
  for (let i = 0; i <= posts; i++) kit.relief('trim', CREAM, [from + (i / posts) * w, 0.1, z], [0.22, 0.88, 0.22]);
}

const attic: Top = (site, w) => {
  const { kit, wall, near } = site;
  kit.box('wall', wall, [0, 0, -0.5], [w - 0.3, 0.8, 1]);
  kit.box('wall', wall, [0, 0, -0.42], [2.5, 1.5, 1.1]);
  kit.box('trim', CREAM, [0, 1.5, -0.38], [2.8, 0.16, 1.3]);
  if (near) {
    ledge(kit, CREAM, [0, 0.72, 0], [w - 0.2, 0.13, 0.14]);
    frieze(site, 'laurels', [-1.2, 1.2], [0.94, 0.42, 0.14]);
    for (const side of [-1, 1]) finial(site, [side * (w / 2 - 0.4), 0.84, -0.2], 0.62);
  }
  eagle(kit, [0, 1.7, -0.1], near ? 1.75 : 1.6);
};

/** The sun coming up behind the middle pier. */
const crest: Top = ({ kit, wall, near }, w) => {
  for (const [i, [wide, tall]] of (
    [
      [w * 0.86, 0.5],
      [w * 0.6, 1.3],
      [w * 0.34, 2.1],
    ] as const
  ).entries())
    kit.box('wall', i % 2 ? down(wall, 0.94) : wall, [0, 0, -0.6 + i * 0.12], [wide, tall, 0.9]);
  const blades = near ? 11 : 5;
  for (let i = 0; i < blades; i++) {
    const turn = ((i + 0.5) / blades - 0.5) * Math.PI * 0.94;
    const long = (i % 2 ? 1.5 : 1.15) + 0.5 * Math.cos(turn);
    const reach = 0.42 + long / 2;
    kit.slab(
      METAL,
      GOLD,
      [Math.sin(turn) * reach, 1.75 + Math.cos(turn) * reach, -0.12],
      [near ? 0.15 : 0.26, long, 0.08],
      [0, 0, -turn]
    );
  }
  kit.shape(DISC, METAL, GOLD, [0, 1.75, 0.02], [0.52, 0.52, 1]);
  if (near) kit.shape(DISC, 'trim', GRANITE, [0, 1.75, 0.035], [0.38, 0.38, 1]);
  if (near) eagle(kit, [0, 1.48, 0.06], 0.5);
};

const balustrade: Top = (site, w) => {
  railing(site, -w / 2 + 0.1, w / 2 - 0.1);
  if (site.near) for (const side of [-1, 1]) urn(site, side * (w / 2 - 0.25), 0.98, 0.16, 0.95);
};

const halfdome: Top = (site, w) => {
  const { kit, near, fine } = site;
  const [r, out] = [BOW.half + 0.08, BOW.out + 0.08];
  kit.shape(fine ? MELON : domeFor(kit), METAL, GOLD, [0, -0.08, 0], [r, 1.87, out]);
  if (near) {
    kit.shape(DRUM, METAL, down(GOLD, 0.8), [0, 0, 0], [r + 0.06, 0.16, out + 0.06]);
    finial(site, [0, 1.7, 0], 0.72);
  }
  if (w / 2 - r > 0.5)
    for (const side of [-1, 1])
      railing(site, side > 0 ? r + 0.1 : -w / 2 + 0.05, side > 0 ? w / 2 - 0.05 : -r - 0.1, 0.1);
};

const pediment: Top = (site, w) => {
  const { kit, art, near, wall, marble } = site;
  const [rise, z] = [w * 0.24, 0.8];
  kit.shape(TRIANGLE, 'trim', marble, [0, 0, z], [w, rise, 1]);
  const slope = Math.atan2(rise, w / 2);
  const long = Math.hypot(rise, w / 2) + 0.24;
  for (const side of [-1, 1]) {
    kit.slab('trim', CREAM, [(side * w) / 4, rise / 2 + 0.06, 0.2], [long, 0.2, 1.7], [0, 0, -side * slope]);
    if (near)
      kit.slab(METAL, GOLD, [(side * w) / 4, rise / 2 - 0.05, 0.95], [long - 0.2, 0.07, 0.08], [0, 0, -side * slope]);
    kit.sheet(
      'wall',
      down(wall, 0.8),
      side > 0 ? [w / 2, 0, 0.8] : [-w / 2, 0, -5],
      [0, 0, side > 0 ? -5.8 : 5.8],
      [(-side * w) / 2, rise, 0]
    );
  }
  const size = rise * 0.78;
  kit.sheet(
    'cutout',
    0xffffff,
    [-size * 1.15, 0.04, z + 0.02],
    [size * 2.3, 0, 0],
    [0, size * 1.15, 0],
    0xffffff,
    art.sunburst
  );
  if (!near) return;
  eagle(kit, [0, rise + 0.16, 0.6], 1.2);
  for (const side of [-1, 1]) finial(site, [side * (w / 2 - 0.1), 0.12, 0.66], 0.8);
};

/** A roof garden: clipped cones, roses, and somebody's gold pergola. */
const garden: Top = (site, w) => {
  const { kit, near } = site;
  railing(site, -w / 2 + 0.1, w / 2 - 0.1, 0.1);
  for (const x of near ? [-w * 0.36, -w * 0.12, w * 0.36] : [-w * 0.3, w * 0.36]) {
    kit.box('trim', GRANITE, [x, 0.1, -0.5], [0.5, 0.44, 0.5]);
    kit.shape(CONE, 'trim', 0x4d6b3c, [x, 0.5, -0.5], [0.42, 1.9, 0.42]);
  }
  if (!near) return;
  const [x, half] = [w * 0.13, w * 0.15];
  for (const dx of [-half, half])
    for (const z of [-0.45, -1.9]) kit.box(METAL, GOLD, [x + dx, 0.1, z], [0.1, 2.3, 0.1]);
  for (let i = 0; i < 5; i++)
    kit.slab(METAL, GOLD, [x + (i / 4 - 0.5) * half * 2, 2.46, -1.15], [0.06, 0.1, 2], [0, 0, 0]);
  beam(kit, METAL, GOLD, [x - half - 0.15, 2.3, x + half + 0.15, 2.42], -0.5, 0.1);
  whiteRoses(site, [x, 2.55, -0.55], [half * 1.15, 0.26, 0.4], 14, 0.5);
};

const flag: Top = (site, w) => {
  const { kit, art, near, marble } = site;
  const x = -w * 0.18;
  for (const [i, r] of [1.5, 1.15, 0.8].entries()) {
    kit.shape(DRUM, i % 2 ? 'trim' : 'wall', i % 2 ? marble : site.wall, [x, i * 0.62, -1], [r, 0.62, r]);
    kit.shape(DISC, 'trim', CREAM, [x, i * 0.62 + 0.62, -1], [r, r, 1], [-Math.PI / 2, 0, 0]);
    if (near) kit.shape(DRUM, METAL, GOLD, [x, i * 0.62 + 0.52, -1], [r + 0.05, 0.08, r + 0.05]);
  }
  kit.box('wall', site.wall, [0, 0, -0.4], [w, 0.6, 0.7]);
  kit.rod(METAL, GOLD, [x, 1.8, -1], [x, 5.2, -1], 0.05);
  kit.sheet('cloth', 0xffffff, [x + 0.08, 2.7, -1], [1.05, 0, 0], [0, 2.3, 0], 0xffffff, art.banners[1]);
  if (near) finial(site, [x, 5.1, -1], 0.4);
  if (near) for (const side of [0.18, 0.4]) urn(site, w * side, 0.6, -0.3, 0.9);
};

const braziers: Top = (site, w) => {
  const { kit, art, near, wall } = site;
  kit.box('wall', wall, [0, 0, -0.5], [w, 0.7, 1]);
  kit.box('trim', CREAM, [0, 0.7, -0.45], [w + 0.1, 0.14, 1.2]);
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.75);
    kit.box('wall', wall, [x, 0.84, -0.4], [0.9, 0.5, 0.8]);
    fireBowl(kit, art, [x, 1.34, -0.4], 0.46, near);
  }
  if (near) eagle(kit, [0, 0.86, -0.2], 1.25);
};

export const CROWNS: Record<Crown, Top> = {
  eagle: attic,
  crest,
  balustrade,
  halfdome,
  pediment,
  garden,
  flag,
  braziers,
};
