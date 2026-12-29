import * as THREE from 'three';
import { lathed } from './lathe';
import { bankHeight } from './park-bank';
import { type StreetKit, tinted } from './street-kit';

/** Its steps and its kerb stay clear of the hedge that shuts the park, 39.4 m out. */
const SITE = { x: 34.2, z: -18.4 } as const;
const SIDES = 8;
const RADIUS = 3.5;
const FLOOR = 0.95;
const EAVES = FLOOR + 3.1;
const APOTHEM = RADIUS * Math.cos(Math.PI / SIDES);
const SPAN = 2 * RADIUS * Math.sin(Math.PI / SIDES);

const STONE = 0xa99f8c;
const IRON = 0x2c4a40;
const CREAM = 0xd6ccb2;
const LEAD = 0x66716e;
const GILT = 0xc99a45;

function faceted(source: THREE.BufferGeometry): THREE.BufferGeometry {
  const made = source.toNonIndexed();
  made.computeVertexNormals();
  return made;
}
const HOOP = new THREE.TorusGeometry(1, 0.09, 5, 24);
const DRUM = faceted(new THREE.CylinderGeometry(1, 1, 1, SIDES).translate(0, 0.5, 0));
const ROOF = faceted(
  lathed(
    [
      [4.15, 0],
      [3.62, 0.24],
      [2.5, 0.62],
      [1.5, 1.2],
      [0.8, 1.9],
      [0.46, 2.4],
      [0.02, 2.62],
    ],
    SIDES
  )
);

export function crowdsBandstand(x: number, z: number): boolean {
  return Math.hypot(x - SITE.x, z - SITE.z) < 9;
}

function side(kit: StreetKit, open: boolean) {
  const rail = (y: number, thick: number) => kit.slab('solid', IRON, [0, y, 0], [SPAN, thick, thick]);
  rail(EAVES - 0.07, 0.08);
  rail(EAVES - 0.5, 0.05);
  for (let i = 0; i < 7; i++) {
    const x = ((i + 0.5) / 7 - 0.5) * (SPAN - 0.1);
    kit.shape(HOOP, 'solid', i % 2 ? CREAM : IRON, [x, EAVES - 0.285, 0], [0.16, 0.16, 0.2]);
  }
  for (const end of [-1, 1])
    kit.shape(HOOP, 'solid', IRON, [end * (SPAN / 2 - 0.3), EAVES - 0.8, 0], [0.25, 0.25, 0.3]);
  if (open) return;
  rail(FLOOR + 0.98, 0.07);
  rail(FLOOR + 0.16, 0.045);
  for (let i = 1; i < 14; i++) kit.slab('solid', IRON, [(i / 14 - 0.5) * SPAN, FLOOR + 0.57, 0], [0.024, 0.8, 0.024]);
}

export function bandstand(kit: StreetKit): void {
  const ground = bankHeight(SITE.x, SITE.z) - 0.05;
  const towardsViewer = Math.atan2(-SITE.x, -SITE.z) - Math.PI / SIDES;
  kit.at(SITE.x, ground, SITE.z, towardsViewer, () => {
    kit.shape(DRUM, 'solid', STONE, [0, 0, 0], [RADIUS + 0.3, FLOOR - 0.1, RADIUS + 0.3]);
    kit.shape(DRUM, 'solid', tinted(STONE, 1.15), [0, FLOOR - 0.12, 0], [RADIUS + 0.44, 0.12, RADIUS + 0.44]);
    kit.shape(DRUM, 'solid', CREAM, [0, EAVES, 0], [RADIUS + 0.4, 0.2, RADIUS + 0.4]);
    kit.shape(ROOF, 'solid', LEAD, [0, EAVES + 0.18, 0], [1, 1, 1]);
    kit.post('solid', LEAD, [0, EAVES + 2.7, 0], 0.07, 0.6);
    kit.ball('solid', GILT, [0, EAVES + 3.34, 0], [0.16, 0.2, 0.16]);
    for (let i = 0; i < SIDES; i++) {
      const turn = (i / SIDES) * Math.PI * 2;
      kit.at(0, 0, 0, turn, () => {
        kit.box('solid', CREAM, [0, FLOOR, RADIUS - 0.05], [0.26, 0.34, 0.26]);
        kit.post('solid', IRON, [0, FLOOR + 0.34, RADIUS - 0.05], 0.065, EAVES - FLOOR - 0.34);
        kit.slab('solid', CREAM, [0, EAVES - 0.62, RADIUS - 0.05], [0.2, 0.1, 0.2]);
      });
      kit.at(0, 0, 0, turn + Math.PI / SIDES, () => kit.at(0, 0, APOTHEM - 0.05, 0, () => side(kit, i === 0)));
    }
    kit.at(0, 0, 0, Math.PI / SIDES, () => {
      for (let i = 0; i < 5; i++)
        kit.box('solid', tinted(STONE, 1.08), [0, 0, APOTHEM + 0.36 + i * 0.3], [1.9, FLOOR * (1 - (i + 1) / 6), 0.32]);
    });
  });
}
