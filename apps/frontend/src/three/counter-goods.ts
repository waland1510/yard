import * as THREE from 'three';
import { DISC } from './front-shapes';
import type { Goods } from './shop-bay';
import { turned } from './street-furniture';
import { type Shade, type StreetKit, tinted } from './street-kit';

const WHOLE = [1, 1, 1] as const;
const TIERS = 3;

export const KNOB = new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.68);

const pick = <T>(list: readonly T[], share: number): T =>
  list[Math.min(list.length - 1, Math.floor(share * list.length))];

function staging(kit: StreetKit, width: number, depth: number, rise: number, board: Shade) {
  const each = depth / TIERS;
  return Array.from({ length: TIERS }, (_, tier) => {
    const [y, z] = [tier * rise, depth - (tier + 0.5) * each];
    if (tier > 0) kit.box('solid', board, [0, 0, z], [width, y, each]);
    return { y: tier > 0 ? y : 0, z };
  });
}

export const BINDINGS = [
  0x7d2b22, 0x24465a, 0x355b42, 0xb48a3e, 0x3b2f4c, 0xd8cbb0, 0x8f4d2e, 0x20252e, 0x9b3a4a, 0x4f7f86,
];
const PAPERS = [0xf0e6cf, 0xe3b84f, 0xd9cdb6, 0xc85f43, 0xe9e2d3];

export const books: Goods = (kit, width, depth) => {
  const rng = kit.extra;
  for (const { y, z } of staging(kit, width, depth, 0.29, 0x5d4027)) {
    for (let x = -width / 2 + 0.08; x < width / 2 - 0.1; ) {
      const cover = tinted(pick(BINDINGS, rng()), 0.85 + rng() * 0.4);
      if (rng() < 0.2) {
        for (let i = 0; i < 4; i++)
          kit.box('solid', pick(BINDINGS, rng()), [x + 0.09 + rng() * 0.02, y + i * 0.035, z], [0.2, 0.03, 0.15]);
        x += 0.25;
        continue;
      }
      const [w, h] = [0.14 + rng() * 0.06, 0.2 + rng() * 0.07];
      const back = -h * 0.24;
      kit.sheet('solid', cover, [x, y, z + 0.05], [w, 0, 0], [0, h, back]);
      const band = rng();
      kit.sheet(
        'solid',
        pick(PAPERS, rng()),
        [x + w * 0.14, y + h * (0.12 + band * 0.4), z + 0.054 + back * (0.12 + band * 0.4)],
        [w * 0.72, 0, 0],
        [0, h * (0.2 + band * 0.14), back * (0.2 + band * 0.14)]
      );
      x += w + 0.025 + rng() * 0.04;
    }
  }
};

const SLEEVES = [0xd2573f, 0x3f8f8a, 0xe1a23f, 0x9d4470, 0xe6d9bb, 0x2c3a5c, 0x6f8f4d, 0x1f1d22];

export const records: Goods = (kit, width, depth) => {
  const rng = kit.extra;
  const count = Math.max(2, Math.floor(width / 0.37));
  for (const { y, z } of staging(kit, width, depth, 0.4, 0x2a2630)) {
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * width;
      const [side, back] = [0.31, -0.08];
      if (rng() < 0.4) {
        kit.shape(DISC, 'iron', 0x141316, [x + 0.12, y + 0.16, z + 0.02], [0.148, 0.148, 1], [-0.25, 0, 0]);
        kit.shape(DISC, 'solid', pick(SLEEVES, rng()), [x + 0.12, y + 0.16, z + 0.025], [0.05, 0.05, 1], [-0.25, 0, 0]);
      }
      kit.sheet('solid', pick(SLEEVES, rng()), [x - side / 2, y, z + 0.08], [side, 0, 0], [0, side, back]);
      const art = pick(SLEEVES, rng());
      if (rng() < 0.55) kit.shape(DISC, 'solid', art, [x, y + 0.15, z + 0.047], [0.1, 0.1, 1], [-0.25, 0, 0]);
      else kit.sheet('solid', art, [x - 0.12, y + 0.05, z + 0.071], [0.24, 0, 0], [0, 0.13, back * 0.42]);
    }
  }
};

const CRUSTS = [0xb87333, 0xa05f2a, 0xc98b45, 0x8d5426];
const STAND = [
  [0.075, 0],
  [0.02, 0.025],
  [0.018, 0.13],
  [0.15, 0.14],
  [0.15, 0.155],
] as const;
const ICING = [0xf4ead8, 0xe7a9b0, 0x5c3524, 0xf0d9a0];

export const bakes: Goods = (kit, width, depth) => {
  const rng = kit.extra;
  for (const [tier, { y, z }] of staging(kit, width, depth, 0.27, 0xb58c5c).entries()) {
    if (tier === 0) {
      const count = Math.max(2, Math.floor(width / 0.42));
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5) / count - 0.5) * width;
        const icing = pick(ICING, rng());
        kit.shape(turned('cake stand', STAND, 12), 'solid', 0xe8e4da, [x, y, z], WHOLE);
        kit.post('solid', icing, [x, y + 0.155, z], 0.115, 0.09);
        for (let k = 0; k < 6; k++) {
          const angle = k * 1.047;
          kit.shape(
            KNOB,
            'solid',
            pick([0xa3202c, 0xf6efe2], rng()),
            [x + Math.cos(angle) * 0.085, y + 0.245, z + Math.sin(angle) * 0.085],
            [0.02, 0.022, 0.02]
          );
        }
      }
      continue;
    }
    for (let x = -width / 2 + 0.12; x < width / 2 - 0.1; x += 0.2 + rng() * 0.05) {
      const crust = tinted(pick(CRUSTS, rng()), 0.9 + rng() * 0.35);
      const long = 0.075 + rng() * 0.045;
      kit.shape(KNOB, 'solid', crust, [x, y + 0.03, z], [long, 0.075, 0.12], [0, rng() - 0.5, 0]);
      kit.shape(KNOB, 'solid', crust.clone().multiplyScalar(0.85), [x + 0.05, y + 0.09, z - 0.02], [long, 0.06, 0.09]);
    }
  }
};
