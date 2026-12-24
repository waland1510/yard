import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { DISC, DRUM } from '../front-shapes';
import { modelled } from '../modelled';
import type { Point } from '../street-kit';

const WIDE = 0.26;
const STEPS = 72;
const LONG = 3.3;

const tape = () =>
  paintTexture(1024, 64, (ctx) => {
    ctx.fillStyle = '#ffd860';
    ctx.fillRect(0, 0, 1024, 64);
    ctx.fillStyle = '#5a2410';
    for (const y of [2, 58]) ctx.fillRect(0, y, 1024, 3);
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 32; i++) {
      ctx.fillRect(i * 32, 0, 3, i % 4 ? 13 : 24);
      ctx.fillRect(i * 32, i % 4 ? 51 : 40, 3, i % 4 ? 13 : 24);
      if (i % 4 === 2) ctx.fillText(`${Math.floor(i / 4) + 13}`, i * 32 + 1, 33);
    }
  });

/** A tape measure that takes everybody's measurements, asked or not. It flies round the point given. */
export function restlessTape(
  group: THREE.Group,
  keep: <T extends THREE.Texture>(texture: T) => T,
  [cx, cy, cz]: Point,
  [rx, ry, rz]: Point
) {
  const map = keep(tape());
  map.wrapS = THREE.RepeatWrapping;
  const shape = new THREE.BufferGeometry();
  const count = (STEPS + 1) * 2;
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const [uv, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= STEPS; i++) {
    uv.push((i / STEPS) * 2, 1, (i / STEPS) * 2, 0);
    if (i < STEPS) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  shape.setAttribute('position', position);
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  const ribbon = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, color: 0xe8d8c8 }));
  ribbon.name = 'restless-tape';
  ribbon.frustumCulled = false;
  const reel = new THREE.Mesh(
    modelled((kit) => {
      const lying: Point = [Math.PI / 2, 0, 0];
      kit.shape(DRUM, 'solid', 0xd89a3a, [0, 0, -0.16], [0.4, 0.32, 0.4], lying);
      for (const side of [-1, 1]) {
        kit.shape(DISC, 'solid', 0xf0bc58, [0, 0, side * 0.16], [0.4, 0.4, 1], [0, side < 0 ? Math.PI : 0, 0]);
        kit.shape(DISC, 'solid', 0x7a2a3a, [0, 0, side * 0.17], [0.28, 0.28, 1], [0, side < 0 ? Math.PI : 0, 0]);
        kit.ball('solid', 0xfff0c8, [0, 0, side * 0.17], [0.07, 0.07, 0.05]);
      }
      kit.rod('solid', 0xf0bc58, [0.36, -0.2, 0], [0.62, -0.32, 0], 0.05);
    }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: 0x2a1608 })
  );
  reel.name = 'tape-reel';
  reel.scale.setScalar(0.74);
  group.add(ribbon, reel);
  const [here, next, along, side] = Array.from({ length: 4 }, () => new THREE.Vector3());
  const path = (s: number, out: THREE.Vector3) =>
    out.set(cx + Math.cos(s) * rx, cy + Math.sin(s * 1.5 + 0.6) * ry, cz + Math.sin(s) * rz);
  return (t: number) => {
    const front = t * 0.62 + 1.9;
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS;
      const s = front - LONG * u;
      const ripple = Math.sin(u * 22 - t * 5) * 0.09 * (0.3 + u);
      path(s, here);
      along
        .copy(path(s + 0.01, next))
        .sub(here)
        .normalize();
      const twist = Math.sin(u * 7 + t * 1.6) * 0.9;
      side.set(-along.z * Math.sin(twist), Math.cos(twist), along.x * Math.sin(twist)).multiplyScalar(WIDE / 2);
      here.y += ripple;
      if (i === 0) reel.rotation.y = Math.atan2(-along.z, along.x);
      if (i === STEPS) reel.position.copy(here);
      position.setXYZ(i * 2, here.x + side.x, here.y + side.y, here.z + side.z);
      position.setXYZ(i * 2 + 1, here.x - side.x, here.y - side.y, here.z - side.z);
    }
    reel.rotation.z = -t * 3;
    position.needsUpdate = true;
  };
}
