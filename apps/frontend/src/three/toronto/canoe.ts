import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { limb } from '../stagecraft/bank-limb';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';

const HALF = 2.5;
const CEDAR = 0xc08c50;

const beam = (t: number) => 0.45 * Math.max(0, 1 - Math.abs(t) ** 2.3) ** 0.72;
const rim = (t: number) => 0.44 + 0.2 * t ** 4;
const keel = (t: number) => 0.1 * t ** 8;

function section(t: number, turn: number, inset: number): Point {
  const [across, down] = [Math.cos(turn), Math.sin(turn)];
  const bulge = Math.sign(across) * Math.abs(across) ** 0.7;
  const [half, foot] = [Math.max(0.004, beam(t) - inset), keel(t) + inset];
  return [t * HALF, rim(t) - (rim(t) - foot) * down ** 0.75, bulge * half];
}

function shell(lengths: number, around: number, inset: number): THREE.BufferGeometry {
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= lengths; i++) {
    const t = Math.sin(((i / lengths) * 2 - 1) * 1.35) / Math.sin(1.35);
    for (let k = 0; k <= around; k++) {
      position.push(...section(t * 0.995, (k / around) * Math.PI, inset));
      uv.push(i / lengths, k / around);
      if (i === lengths || k === around) continue;
      const [a, b] = [i * (around + 1) + k, (i + 1) * (around + 1) + k];
      if (inset > 0) index.push(a, b, a + 1, a + 1, b, b + 1);
      else index.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

const kept = new Map<string, THREE.BufferGeometry>();
function once(name: string, make: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const known = kept.get(name);
  if (known) return known;
  const made = make();
  kept.set(name, made);
  return made;
}

const gunwale = (side: number) =>
  once(`gunwale ${side}`, () => {
    const along = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1];
    const joints = along.map((t) => [t * HALF, rim(t) + 0.004, side * beam(t), 0.026] as const);
    return limb(joints, { sides: 6, steps: 26 });
  });

const rib = (t: number) =>
  once(`rib ${t}`, () => {
    const turns = [0.12, 0.6, 1.1, Math.PI / 2, 2.04, 2.54, 3.02];
    const joints = turns.map((turn) => [...section(t, turn, 0.024), 0.013] as const);
    return limb(joints, { sides: 4, steps: 10 });
  });

const thin = (kit: StreetKit, t: number, y: number, long: number, tall: number) =>
  kit.shape(bevelled(long, tall, beam(t) * 2 - 0.03, 0.006), 'solid', darker(CEDAR, 0.8), [t * HALF, y, 0], WHOLE);

export function canoe(kit: StreetKit, paint: number, stripe = 0xf4ead0) {
  const [lengths, around] = kit.fine ? [18, 10] : [8, 4];
  kit.shape(
    once(`hull ${lengths}`, () => shell(lengths, around, 0)),
    'solid',
    paint,
    [0, 0, 0],
    WHOLE
  );
  kit.shape(
    once(`inside ${lengths}`, () => shell(lengths, around, 0.018)),
    'solid',
    CEDAR,
    [0, 0, 0],
    WHOLE
  );
  if (!kit.fine) {
    for (const t of [-0.55, 0.55]) kit.box('solid', stripe, [t * HALF, 0.36, 0], [0.26, 0.03, beam(t) * 2]);
    return;
  }
  for (const side of [-1, 1]) kit.shape(gunwale(side), 'solid', stripe, [0, 0, 0], WHOLE);
  for (const t of [-0.72, -0.4, -0.2, 0.2, 0.4, 0.72])
    kit.shape(rib(t), 'solid', darker(CEDAR, 0.72), [0, 0, 0], WHOLE);
  for (const t of [-0.6, 0.52]) thin(kit, t, 0.36, 0.26, 0.026);
  thin(kit, 0, 0.42, 0.07, 0.03);
  for (const side of [-1, 1]) thin(kit, side * 0.9, rim(0.9) - 0.012, 0.36, 0.02);
}
