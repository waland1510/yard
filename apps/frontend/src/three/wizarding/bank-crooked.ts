import * as THREE from 'three';
import { DISC, DRUM } from '../front-shapes';
import { bent, cutAway, slopeAt } from '../stagecraft/bank-reshape';
import { type Point, type StreetKit, tinted } from '../street-kit';

const { smoothstep } = THREE.MathUtils;

const lean = (y: number) => (y < 9 ? y * 0.1 : 0.9 - (y - 9) * 0.17);
const slope = (y: number) => 0.055 * smoothstep(y, 0.8, 8) - 0.12 * smoothstep(y, 8.8, 12.8);

/** The ground floor leans one way and the storeys above lean back. */
export function askew(point: THREE.Vector3) {
  const { x, y } = point;
  const wide = 1 + 0.05 * smoothstep(y, 8.4, 9.4) * (1 - smoothstep(Math.abs(x), 7.6, 8.4));
  return point.set(x * wide + lean(y), y + x * slope(y), point.z);
}

export const leant = (x: number, y: number, z: number) => askew(new THREE.Vector3(x, y, z));

/** Draws with 0,0,0 at the point, turned the way the building leans there. */
export const onBank = (kit: StreetKit, [x, y, z]: Point, draw: () => void) =>
  kit.within(slopeAt(new THREE.Vector3(x, y, z), askew).multiply(new THREE.Matrix4().makeTranslation(x, y, z)), draw);

const COLUMNS = [
  [-5.98, 0.3, -0.1],
  [-4.46, -0.26, 0.14],
  [-2.94, 0.2, 0.12],
  [2.94, -0.3, -0.08],
  [4.46, 0.3, 0.12],
  [5.98, -0.18, -0.16],
] as const;
const [FOOT, HEAD, OUT] = [1.02, 7.18, -23.95];
const MARBLE = 0xcfc7ba;
const GILT = 0xc08a34;

function shaft(kit: StreetKit, [from, to]: readonly [THREE.Vector3, THREE.Vector3], bow: number, wave: number) {
  const [rows, sides] = kit.fine ? [22, 24] : [9, 10];
  const twist = Math.sign(bow) * 1.9;
  const column = new THREE.CylinderGeometry(1, 1, 1, sides, rows, true);
  const { position } = column.attributes;
  for (let i = 0; i < position.count; i++) {
    const share = position.getY(i) + 0.5;
    const k = i % (sides + 1);
    const angle = (k / sides) * Math.PI * 2 + share * twist;
    const radius = (0.47 - 0.09 * share + 0.03 * Math.sin(share * Math.PI)) * (k % 2 ? 0.86 : 1);
    const aside = bow * Math.sin(share * Math.PI) + wave * Math.sin(share * Math.PI * 2);
    position.setXYZ(
      i,
      from.x + (to.x - from.x) * share + aside + Math.sin(angle) * radius,
      from.y + (to.y - from.y) * share,
      from.z + Math.cos(angle) * radius
    );
  }
  column.computeVertexNormals();
  kit.shape(column, 'trim', MARBLE, [0, 0, 0], [1, 1, 1]);
  column.dispose();
}

function columns(kit: StreetKit) {
  for (const [x, bow, wave] of COLUMNS) {
    const [from, to] = [leant(x, FOOT, OUT), leant(x, HEAD, OUT)];
    shaft(kit, [from.clone().setY(from.y + 0.3), to.clone().setY(to.y - 0.5)], bow, wave);
    kit.box('trim', MARBLE, [from.x, from.y, OUT], [1.2, 0.16, 1.2]);
    kit.shape(DRUM, 'trim', GILT, [from.x, from.y + 0.16, OUT], [0.56, 0.16, 0.56]);
    kit.shape(DISC, 'trim', GILT, [from.x, from.y + 0.32, OUT], [0.56, 0.56, 1], [-Math.PI / 2, 0, 0]);
    onBank(kit, [x, HEAD, OUT], () => {
      kit.shape(DRUM, 'trim', GILT, [0, -0.52, 0], [0.45, 0.1, 0.45]);
      kit.box('trim', MARBLE, [0, -0.16, 0], [1.16, 0.18, 1.1]);
      for (const side of [-1, 1]) {
        kit.shape(DRUM, 'trim', MARBLE, [side * 0.42, -0.29, -0.46], [0.2, 0.92, 0.2], [Math.PI / 2, 0, 0]);
        kit.shape(DISC, 'trim', tinted(GILT, 1), [side * 0.42, -0.29, 0.465], [0.13, 0.13, 1]);
      }
      kit.shape(DRUM, 'trim', MARBLE, [0, -0.44, 0], [0.42, 0.3, 0.42]);
    });
  }
}

export function crookedBank(london: THREE.Group, kit: StreetKit) {
  const box = (from: Point, to: Point) => new THREE.Box3(new THREE.Vector3(...from), new THREE.Vector3(...to));
  cutAway(london, box([-1.5, 15.5, -27], [1.5, 20, -23]));
  for (const side of [-1, 1]) cutAway(london, box([side * 4.5 - 2.1, FOOT, -24.7], [side * 4.5 + 2.1, 7.24, -23.2]));
  bent(london, { within: box([-16.4, -0.1, -37.2], [16.4, 20, -20.6]), move: askew });
  columns(kit);
}
