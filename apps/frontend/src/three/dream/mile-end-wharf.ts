import * as THREE from 'three';
import { HEART, heart, SWEETS } from '../confections';
import { DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { nameBoard } from '../name-board';
import type { Hanging } from '../stagecraft/mile-end-wharf';
import type { StreetAtlas } from '../street-atlas';
import { BULB, lit, type StreetKit } from '../street-kit';
import { bead, rose } from './blooms';
import { PAPER_HEART } from './hyde-park-loft';

type Rng = () => number;

const [HOT, PINK, CREAM] = [0xff4f9f, 0xff9cc8, 0xfffaf2];

/** A white frame with bulbs all round, like a film star's mirror. */
export function starFrame(kit: StreetKit, { x, y, z, w, h }: Hanging) {
  const t = 0.4;
  kit.at(x, y, z, 0, () => {
    for (const side of [-1, 1]) {
      kit.slab('trim', CREAM, [side * (w / 2 + t / 2 - 0.05), 0, 0.08], [t, h + t * 1.8, 0.26]);
      kit.slab('trim', CREAM, [0, side * (h / 2 + t / 2 - 0.05), 0.08], [w + t * 1.8, t, 0.26]);
      kit.slab('trim', HOT, [side * (w / 2 + 0.01), 0, 0.2], [0.08, h, 0.06]);
      kit.slab('trim', HOT, [0, side * (h / 2 + 0.01), 0.2], [w, 0.08, 0.06]);
      const [across, up] = kit.fine ? [15, 9] : [8, 5];
      for (let i = 0; i <= across; i++)
        kit.shape(
          BULB,
          'glow',
          lit(0xfff0c4, 1.5),
          [(i / across - 0.5) * (w + 0.3), side * (h / 2 + 0.16), 0.24],
          [0.1, 0.1, 0.08]
        );
      for (let i = 1; i < up; i++)
        kit.shape(
          BULB,
          'glow',
          lit(0xfff0c4, 1.5),
          [side * (w / 2 + 0.16), (i / up - 0.5) * (h + 0.3), 0.24],
          [0.1, 0.1, 0.08]
        );
    }
    for (const side of [-1, 1])
      kit.shape(
        kit.fine ? HEART : PAPER_HEART,
        'trim',
        HOT,
        [side * (w / 2 + 0.15), h / 2 - 0.35, 0.24],
        [1.15, 1.15, 1.15]
      );
  });
}

const cursive = (text: string, field: string) =>
  nameBoard({
    text,
    field,
    ink: '#ffffff',
    edge: '#ffe3ef',
    font: 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive',
    size: 0.74,
    glow: 0.45,
  });

export function wharfNames(kit: StreetKit, atlas: StreetAtlas) {
  const canal = atlas.cell('canal', 380, 58, cursive('♥ Regent’s Canal ♥', '#e0307f'));
  if (!kit.fine) {
    kit.pane(canal, 0, 5.36, -34.74, 8.6, 1.2);
    return;
  }
  kit.pane(canal, 0, 5.8, -34.88, 5.7, 0.86);
  kit.pane(atlas.cell('tea', 480, 64, cursive('Tansley’s Tea & Cake', '#e0307f')), -13.24, 15.3, -30.54, 7.4, 1);
  kit.pane(atlas.cell('roses', 480, 64, cursive('Hallam & Rose · Flowers', '#1fa89a')), 14.79, 11.86, -30.47, 7.4, 1);
}

/** Roses along the arch of the bridge. */
export function roseArch(kit: StreetKit, rng: Rng) {
  const count = 44;
  for (let i = 0; i <= count; i++) {
    const [angle, size, spin] = [(i / count) * Math.PI, 0.24 + rng() * 0.14, rng() * 6];
    if (!kit.fine && i % 2) continue;
    const [x, y] = [6.75 * Math.cos(angle), 1.16 + 3.98 * Math.sin(angle)];
    const colour = i % 5 === 0 ? CREAM : i % 3 ? HOT : PINK;
    if (kit.fine) rose(kit, colour, [x, y, -34.55], [0, 0.2, 1], size * 1.15, { spin, light: true });
    else bead(kit, 'trim', colour, [x, y, -34.55], size * 1.6, spin);
  }
  heart(kit, [0, 4.5, -34.5], 1.3, HOT);
}

interface Stack {
  x: number;
  z: number;
  tall: number;
}
const stacks = (fine: boolean): readonly Stack[] =>
  fine
    ? [
        { x: -12.7, z: -37, tall: 25 },
        { x: 18.4, z: -39, tall: 19.5 },
      ]
    : [
        { x: -12.7, z: -37, tall: 24 },
        { x: 18, z: -37, tall: 18.6 },
      ];

/** Chimneys in peppermint stripes. */
export function rockChimneys(kit: StreetKit) {
  for (const { x, z, tall } of stacks(kit.fine)) {
    for (let y = tall - 0.55, i = 0; y > tall * 0.45; y -= 1.15, i++) {
      const r = (kit.fine ? 0.79 + ((tall - y) / tall) * 0.56 : 1.02) + (i === 0 ? 0.3 : 0.03);
      kit.shape(DRUM, 'trim', i % 2 ? CREAM : PINK, [x, y - 0.6, z], [r, 1.15, r]);
    }
  }
}

const PUFFS = 12;

/** What comes out of them. */
export function heartSmoke(group: THREE.Group, fine: boolean) {
  const puffs = new THREE.InstancedMesh(
    modelled((kit) => {
      if (fine) kit.shape(HEART, 'solid', 0xffffff, [0, -0.5, 0], [1, 1, 1.9]);
      else
        for (const face of [0, Math.PI])
          kit.shape(PAPER_HEART, 'solid', 0xffffff, [0, -0.5, 0], [1, 1, 3], [0, face, 0]);
    }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    PUFFS
  );
  puffs.name = 'heart-smoke';
  puffs.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  puffs.frustumCulled = false;
  for (let i = 0; i < PUFFS; i++) puffs.setColorAt(i, new THREE.Color(SWEETS[[0, 1, 2, 5][i % 4]]));
  group.add(puffs);
  const puff = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < PUFFS; i++) {
      const { x, z, tall } = stacks(fine)[i % 2];
      const u = (t * 0.085 + i / PUFFS) % 1;
      puff.position.set(x + u * 2.6 + 0.6 * Math.sin(t * 0.8 + i), tall + 0.4 + u * 9, z);
      puff.rotation.set(0, 0.6 * Math.sin(t * 0.7 + i), 0.25 * Math.sin(t + i));
      puff.scale.setScalar((0.5 + u * 1.5) * Math.min(1, u * 8, (1 - u) * 4));
      puff.updateMatrix();
      puffs.setMatrixAt(i, puff.matrix);
    }
    puffs.instanceMatrix.needsUpdate = true;
  };
}
