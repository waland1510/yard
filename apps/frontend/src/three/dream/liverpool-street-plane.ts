import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { HEART } from '../confections';
import { DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import { swept } from '../stagecraft/natural-history-museum-bones';
import type { Ctx } from '../street-atlas';
import type { Stage } from '../world-set';

const HOT = 0xff3f94;
const CREAM = 0xfff3e6;
const GOLD = 0xe9b85a;

const PENNANT = { long: 11.5, high: 1.7 };

function greeting(ctx: Ctx) {
  const [w, h] = [1024, 152];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ff3f94';
  ctx.fillRect(0, 0, w, 14);
  ctx.fillRect(0, h - 14, w, 14);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 104px Georgia, serif';
  ctx.fillText('WISH YOU WERE HERE ♥', w / 2, h * 0.53, w * 0.93);
}

function towed() {
  const steps = 26;
  const [spots, uvs, index]: [number[], number[], number[]] = [[], [], []];
  for (const face of [1, -1])
    for (let i = 0; i <= steps; i++)
      for (const up of [0, 1]) {
        const u = i / steps;
        spots.push(0, (up - 0.5) * PENNANT.high, -3.6 - u * PENNANT.long);
        uvs.push(face > 0 ? u : 1 - u, up);
        if (i === steps || up) continue;
        const a = (face > 0 ? 0 : (steps + 1) * 2) + i * 2;
        index.push(...(face > 0 ? [a, a + 2, a + 1, a + 1, a + 2, a + 3] : [a, a + 1, a + 2, a + 1, a + 3, a + 2]));
      }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  cloth.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  cloth.setIndex(index);
  return cloth;
}

const planeShape = () =>
  modelled((kit) => {
    const hull = swept(
      [
        [0, 0, 2],
        [0, 0.05, 1],
        [0, 0.05, -0.6],
        [0, 0.25, -2.4],
      ],
      (t) => (t < 0.12 ? 0.42 + t * 1.6 : 0.62 - (t - 0.12) * 0.55),
      14,
      18
    );
    kit.shape(hull, 'solid', HOT, [0, 0, 0], [1, 1, 1]);
    hull.dispose();
    kit.ball('solid', CREAM, [0, 0.02, 1.98], [0.42, 0.42, 0.3]);
    kit.ball('solid', 0xbfeef0, [0, 0.55, 0.35], [0.36, 0.36, 0.62]);
    for (const y of [-0.28, 1.08]) kit.slab('solid', y > 0 ? CREAM : 0xffb3d8, [0, y, 0.7], [6, 0.1, 1.05]);
    for (const side of [-1, 1]) {
      kit.rod('solid', GOLD, [side * 2.2, -0.28, 0.9], [side * 2.2, 1.08, 0.9], 0.04);
      kit.rod('solid', GOLD, [side * 2.2, -0.28, 0.4], [side * 2.2, 1.08, 0.4], 0.04);
      kit.shape(HEART, 'solid', HOT, [side * 2.5, 1.14, 1.15], [0.8, 0.8, 0.1], [-Math.PI / 2, 0, 0]);
      kit.shape(HEART, 'solid', HOT, [side * 2.4, -0.34, 1.1], [0.8, 0.8, 0.1], [-Math.PI / 2, 0, 0]);
      kit.shape(DRUM, 'solid', 0x7a4a62, [side * 0.55, -0.85, 0.9], [0.24, 0.14, 0.24], [0, 0, Math.PI / 2]);
      kit.rod('solid', CREAM, [side * 0.3, -0.35, 0.8], [side * 0.5, -0.85, 0.9], 0.04);
    }
    kit.slab('solid', CREAM, [0, 0.28, -2.2], [2.1, 0.08, 0.7]);
    kit.shape(HEART, 'solid', CREAM, [0, 0.3, -2.25], [1.1, 1.1, 0.4], [0, Math.PI / 2, 0]);
    for (const y of [-0.8, 0.8]) kit.rod('solid', CREAM, [0, 0.25, -2.6], [0, y, -3.6], 0.02);
  });

const LOOP = { y: 19.4, z: -31, wide: 20, deep: 11 };

export function postcardPlane({ group, fine, keep, onTick }: Stage) {
  const plane = new THREE.Mesh(planeShape(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }));
  plane.name = 'seaside-plane';
  const map = keep(paintTexture(1024, 152, greeting));
  const cloth = towed();
  const pennant = new THREE.Mesh(cloth, new THREE.MeshBasicMaterial({ map }));
  pennant.name = 'towed-greeting';
  pennant.frustumCulled = false;
  const blade = new THREE.Mesh(
    modelled((kit) => {
      kit.slab('solid', GOLD, [0, 0, 0], [0.14, 2, 0.05]);
      kit.ball('solid', GOLD, [0, 0, 0.05], [0.14, 0.14, 0.14]);
    }),
    plane.material
  );
  blade.position.z = 2.3;
  plane.add(pennant);
  if (fine) plane.add(blade);
  group.add(plane);
  const spots = cloth.getAttribute('position');
  onTick((t, visit = t) => {
    const a = 1.75 - visit * 0.21;
    plane.position.set(
      Math.cos(a) * LOOP.wide,
      LOOP.y - Math.sin(a) * 1.6 + Math.sin(t * 0.7) * 0.4,
      LOOP.z + Math.sin(a) * LOOP.deep
    );
    const [dx, dz] = [Math.sin(a) * LOOP.wide, -Math.cos(a) * LOOP.deep];
    plane.rotation.set(Math.sin(t * 0.7 + 1.4) * 0.05, Math.atan2(dx, dz), 0.16, 'YXZ');
    blade.rotation.z = t * 21;
    for (let i = 0; i < spots.count; i++) {
      const back = -3.6 - spots.getZ(i);
      const u = back / PENNANT.long;
      spots.setX(i, Math.sin(back * 1.1 - t * 5) * 0.2 * Math.min(1, u * 3) + u * u * 2.6);
    }
    spots.needsUpdate = true;
  });
}
