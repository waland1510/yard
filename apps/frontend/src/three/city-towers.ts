import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintTexture } from './canvas-textures';
import { makeRng, pickFrom } from './rng';
import { shade } from './street-kit';

const COLUMNS = 32;
const FLOORS = 96;
/** A fifth of the real size, as the towers are. */
const OFFICE = { width: 0.52, height: 0.64 } as const;

export function towerOffices() {
  const rng = makeRng(154);
  const map = paintTexture(1024, 1536, (ctx) => {
    ctx.fillStyle = '#0a1a2a';
    ctx.fillRect(0, 0, 1024, 1536);
    for (let floor = 0; floor < FLOORS; floor++) {
      const share = pickFrom(rng, [0.05, 0.12, 0.2, 0.34, 0.5, 0.86]);
      const lamp = pickFrom(rng, ['#e9bd84', '#f3dcae', '#c9dfe2', '#ffe9c2']);
      for (let column = 0; column < COLUMNS; column++) {
        const on = rng() < share;
        ctx.fillStyle = on ? lamp : pickFrom(rng, ['#16314a', '#1b3d57', '#122a40', '#214a63']);
        ctx.fillRect(column * 32 + 2, floor * 16 + 3, 28, 11);
        if (!on) continue;
        ctx.fillStyle = 'rgba(38,30,30,.5)';
        ctx.fillRect(column * 32 + 2 + rng() * 18, floor * 16 + 9, 6 + rng() * 6, 5);
      }
    }
  });
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  return map;
}

export interface Tower {
  x: number;
  z: number;
  size: readonly [width: number, height: number, depth: number];
  yaw: number;
  tint: number;
  /** How much higher the right side of the roof is than the left. */
  slant?: number;
}

function clad({ x, z, size: [w, h, d], yaw, tint, slant = 0 }: Tower, seed: number) {
  const tower = new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
  const { position, normal, uv } = tower.attributes;
  const colours = new Float32Array(position.count * 3);
  const tone = shade(tint);
  for (let i = 0; i < position.count; i++) {
    const [px, py, pz] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (py > 0) position.setY(i, py + (px / w) * slant);
    const roof = Math.abs(normal.getY(i)) > 0.5;
    const along = Math.abs(normal.getX(i)) > 0.5 ? pz + w : px;
    uv.setXY(
      i,
      roof ? 0.001 : (along / OFFICE.width + seed * 5) / COLUMNS,
      roof ? 0.001 : (position.getY(i) / OFFICE.height + seed * 11) / FLOORS
    );
    const face = roof ? 0.6 : Math.abs(normal.getX(i)) > 0.5 ? 0.72 : 1;
    tone.toArray(colours, i * 3);
    for (let c = 0; c < 3; c++) colours[i * 3 + c] *= face;
  }
  tower.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return tower.rotateY(yaw).translate(x, 0, z);
}

export function cityTowers(towers: readonly Tower[], offices: THREE.Texture): THREE.Mesh {
  const pieces = towers.map(clad);
  const mesh = new THREE.Mesh(
    mergeGeometries(pieces),
    new THREE.MeshBasicMaterial({ map: offices, vertexColors: true })
  );
  mesh.name = 'city-towers';
  for (const piece of pieces) piece.dispose();
  return mesh;
}
