import * as THREE from 'three';
import { ATTIC_BASE, BALUSTER, columnShaft, leafCapital, stoneFigure, URN } from './classical-parts';
import type { landmarkDetails } from './landmark-details';
import { lathed } from './lathe';
import type { SurfaceKind } from './surface-detail';

function standard(options: THREE.MeshStandardMaterialParameters, surface: SurfaceKind | 'none' = 'stone') {
  const material = new THREE.MeshStandardMaterial(options);
  material.userData.surface = surface;
  return material;
}

const SLIM = 0.58;
const FOOT = { base: 0.075, plinth: 0.3 };

export function cathedralFinish(fine: boolean) {
  const saint = stoneFigure(1);
  return {
    stone: standard({ color: 0xd6c9b4, roughness: 0.9 }),
    marble: standard({ color: 0xe9dfcd, roughness: 0.86 }),
    shade: standard({ color: 0x9c8f80, roughness: 0.94 }),
    recess: standard({ color: 0x3d3634, roughness: 0.9 }, 'none'),
    bronze: standard({ color: 0x453028, roughness: 0.53 }, 'metal'),
    gold: standard({ color: 0xffc44c, metalness: 0.62, roughness: 0.3, emissive: 0x3a2206 }, 'none'),
    lead: standard({ color: 0x77848c, metalness: 0.22, roughness: 0.52 }, 'metal'),
    ribs: standard({ color: 0x8d989e, metalness: 0.18, roughness: 0.5 }, 'none'),
    iron: standard({ color: 0x24202a }, 'none'),
    sphere: new THREE.SphereGeometry(1, 12, 9),
    shaft: fine ? columnShaft(0) : new THREE.CylinderGeometry(0.84, 1, 1, 16).translate(0, 0.5, 0),
    base: lathed(
      ATTIC_BASE.map(([radius, y]) => [1 + (radius - 1) * SLIM, y] as const),
      20
    ),
    capital: leafCapital(),
    baluster: lathed(BALUSTER, 6),
    urn: lathed(URN, 10),
    figures: fine ? ([stoneFigure(-1), stoneFigure(0), saint] as const) : ([saint, saint, saint] as const),
  };
}

export type CathedralFinish = ReturnType<typeof cathedralFinish>;
export type Details = ReturnType<typeof landmarkDetails>;

export function cathedralColumn(
  { block, round }: Details,
  { marble, stone, sphere, shaft, base, capital }: CathedralFinish,
  [x, y, z]: readonly [number, number, number],
  r: number,
  h: number,
  carved: boolean
) {
  block(marble, x, y + h * 0.05, z, r, h * 0.88, r, 0, shaft);
  if (carved) {
    const plinth = r * FOOT.plinth;
    block(marble, x, y + plinth, z, r, h * FOOT.base - plinth, r, 0, base);
    block(marble, x, y + plinth / 2, z, r * 2.5, plinth, r * 2.5);
    block(marble, x, y + h - r * 2.1, z, r * 0.86, r * 2.1, r * 0.86, 0, capital);
    return;
  }
  for (const [level, width, height] of [
    [0.035, 1.29, 0.07],
    [0.092, 1.13, 0.033],
    [0.89, 1.02, 0.039],
    [0.94, 1.24, 0.054],
  ]) {
    block(stone, x, y + h * level, z, r * width, h * height, r * width, 0, round);
  }
  block(marble, x, y + h * 0.98, z, r * 2.81, h * 0.06, r * 2.81);
  if (r < 0.22) return;
  for (const side of [-1, 1]) {
    block(marble, x + side * r, y + h * 0.93, z + r * 0.66, r * 0.47, r * 0.45, r * 0.46, 0, sphere);
  }
}

export function balustrade(
  { block }: Details,
  { marble, baluster }: CathedralFinish,
  [x, y, z]: readonly [number, number, number],
  length: number
) {
  block(marble, x, y + 0.07, z, length, 0.14, 0.34);
  block(marble, x, y + 0.86, z, length, 0.14, 0.36);
  const count = Math.round(length / 0.34);
  for (let i = 0; i < count; i++) {
    const s = ((i + 0.5) / count - 0.5) * length;
    block(marble, x + s, y + 0.14, z, 0.2, 0.66, 0.2, 0, baluster);
  }
  const piers = Math.max(1, Math.round(length / 3.2));
  for (let i = 0; i <= piers; i++) {
    const s = (i / piers - 0.5) * length;
    block(marble, x + s, y + 0.47, z, 0.36, 0.94, 0.4);
  }
}

export function gildedCross(
  { block }: Details,
  { gold }: CathedralFinish,
  x: number,
  y: number,
  z: number,
  size: number
) {
  block(gold, x, y + size * 0.5, z, 0.095 * size, size, 0.08 * size);
  block(gold, x, y + size * 0.66, z, 0.65 * size, 0.098 * size, 0.086 * size);
}
