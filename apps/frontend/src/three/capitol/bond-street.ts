import * as THREE from 'three';
import { roseUrn } from '../panem-roses';
import type { Point, StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { fittingNotice, SHOWPIECE, shopName, showpiece } from './bond-street-atelier';
import { type Gown, gown } from './gowns';
import { banner, CRIMSON, capitolArt, GILT, MARBLE, SOOT, standard } from './pieces';
import { flames, hovercraft } from './sky';

const FRONTS = [
  { text: 'PLUME & POWDER', field: '#1c1a22', x: -18.41, z: -30.17, yaw: -Math.PI / 4 },
  { text: 'GILDED LASH', field: '#4a1014', x: -10.07, z: -21.82, yaw: -Math.PI / 4 },
  { text: 'CINDER & SILK', field: '#6d1418', x: 0, z: -17.65, yaw: 0 },
  { text: 'PARADE ATELIER', field: '#4a1014', x: 10.07, z: -21.82, yaw: Math.PI / 4 },
  { text: 'SILVER THIMBLE', field: '#1c1a22', x: 18.41, z: -30.17, yaw: Math.PI / 4 },
] as const;

const PAVEMENT = 0.07;
const DAIS = { x: 3.3, z: -16.55, width: 3.5, depth: 1.05, height: 0.3 } as const;
const GOWNS: readonly Gown[] = [
  { cloth: 0x8e1420, wig: 'tower', hair: 0xf1d9a0, glance: 0.3 },
  { cloth: 0x2b2632, wig: 'horn', hair: 0xc8452a, glance: -0.2 },
  { cloth: 0xd9a521, wig: 'cloud', hair: 0xf4efe6, glance: 0.25 },
  { cloth: 0xf1ede4, wig: 'cloud', hair: 0x2fa79a, glance: -0.25 },
  { cloth: 0x6a2058, wig: 'tower', hair: 0xe8e2f0, glance: 0.2 },
  { cloth: 0xc9461e, wig: 'horn', hair: 0x3a2f46, glance: -0.3 },
];
const TURNTABLE: Point = [0, PAVEMENT, -15.3];

function easel(kit: StreetKit, notice: Parameters<StreetKit['pane']>[0]) {
  for (const side of [-1, 1]) kit.rod('solid', GILT, [side * 0.75, 0, 0.12], [side * 0.3, 2.45, -0.12], 0.03);
  kit.rod('solid', GILT, [0, 0, -0.75], [0, 2.45, -0.12], 0.03);
  kit.box('solid', GILT, [0, 0.98, 0.1], [1.7, 0.06, 0.12]);
  kit.slab('solid', SOOT, [0, 1.56, 0.02], [1.82, 1.14, 0.06]);
  kit.pane(notice, 0, 1.04, 0.06, 1.7, 1.02);
}

export const bondStreet: Restyle = {
  atlas: [1024, 512],
  without: ['boutique-name', 'boutique-banner'],
  *add({ kit, atlas, group, fine, onTick }) {
    const art = capitolArt(atlas);
    const notice = atlas.cell('fitting-notice', 320, 192, fittingNotice);
    const [high, out] = fine ? [3.82, 0.37] : [3.94, 0.41];
    for (const [i, { text, field, x, z, yaw }] of FRONTS.entries()) {
      const middle = i === 2;
      const board = atlas.cell(text, middle ? 860 : 480, middle ? 100 : 56, shopName(text, field));
      kit.at(x, 0, z, yaw, () => kit.pane(board, 0, high, out, 8.06, 0.94));
    }
    for (const side of [-1, 1]) {
      banner(kit, art.banner, [side * 11.8, 8.78, -20.08], [1.62, 3.35]);
      standard(kit, art.banner, [side * 5.3, PAVEMENT, -16.6], 7.6, side > 0 ? Math.PI : 0);
      roseUrn(kit, [side * 1.12, PAVEMENT, -16.95], 0.72, { stone: 'solid' });
    }

    const hems: THREE.Vector3[] = [];
    const top = PAVEMENT + DAIS.height;
    for (const side of [-1, 1]) {
      kit.box('solid', MARBLE, [side * DAIS.x, PAVEMENT, DAIS.z], [DAIS.width, DAIS.height, DAIS.depth], CRIMSON);
      kit.box('solid', GILT, [side * DAIS.x, top - 0.06, DAIS.z + DAIS.depth / 2 + 0.01], [DAIS.width, 0.06, 0.03]);
      for (let i = 0; i < 3; i++) {
        const x = side * (DAIS.x + (i - 1) * 1.12);
        hems.push(...gown(kit, [x, top, DAIS.z], GOWNS[i + (side > 0 ? 3 : 0)], side * (i - 1) * -0.3));
        yield;
      }
    }
    onTick(flames(group, hems, 0.36));

    const [tx, ty, tz] = TURNTABLE;
    kit.post('solid', MARBLE, [tx, ty, tz], 1.3, 0.3);
    kit.post('solid', GILT, [tx, ty, tz], 1.2, 0.37);
    kit.post('solid', CRIMSON, [tx, ty, tz], 1.14, 0.4);
    const turning = new THREE.Mesh(
      showpiece(fine),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, emissive: 0x1a0606 })
    );
    turning.name = 'capitol-showpiece';
    turning.position.set(tx, ty + 0.4, tz);
    group.add(turning);
    const count = fine ? 9 : 6;
    const train = Array.from({ length: count }, (_, i) => {
      const turn = (i / count) * Math.PI * 2;
      return new THREE.Vector3(tx + Math.cos(turn) * SHOWPIECE.hem, ty + 0.44, tz + Math.sin(turn) * SHOWPIECE.hem);
    });
    onTick(flames(group, train, 0.62));
    onTick((t) => {
      turning.rotation.y = t * 0.4;
    });

    kit.at(2.5, PAVEMENT, -14.9, -0.22, () => easel(kit, notice));
    onTick(hovercraft(group, [{ centre: [0, 25, -18], radius: 34, speed: 6, from: 2.1 }]));
  },
};
