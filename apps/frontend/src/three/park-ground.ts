import * as THREE from 'three';
import { grassTufts, type Tuft } from './grass-tufts';
import { GROUND_TILE, type GroundKind, groundMaterial } from './ground-surfaces';
import { makeRng, pickFloat, pickFrom } from './rng';

const COURT = { z: -19, radius: 5.1 } as const;
const GREENS = [0x6d7a35, 0x7c8640, 0x5b6a2f, 0x8b8a48] as const;

export function pathEdge(depth: number, side: number): number {
  const wander =
    0.13 * Math.sin(depth * 1.1 + side) + 0.07 * Math.sin(depth * 2.9 + side * 2) + 0.04 * Math.sin(depth * 7.3);
  const court = COURT.radius ** 2 - (depth + COURT.z) ** 2;
  return Math.max(2.5, court > 0 ? Math.sqrt(court) : 0) + wander;
}

function gravel(): THREE.BufferGeometry {
  const rows = 150;
  const [from, to] = [10, 47];
  const across = [-1, -0.86, -0.4, 0.4, 0.86, 1];
  const [position, normal, uv, colour]: [number[], number[], number[], number[]] = [[], [], [], []];
  const index: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const depth = from + ((to - from) * row) / rows;
    across.forEach((share, i) => {
      const x = share * pathEdge(depth, Math.sign(share));
      position.push(x, 0.075, -depth);
      normal.push(0, 1, 0);
      uv.push(x / GROUND_TILE.gravel, -depth / GROUND_TILE.gravel);
      const tone = Math.abs(share) === 1 ? 0.5 : Math.abs(share) > 0.8 ? 0.8 : 1;
      colour.push(tone, tone * 0.98, tone * (Math.abs(share) === 1 ? 0.8 : 0.95));
      if (row === rows || i === across.length - 1) return;
      const at = row * across.length + i;
      index.push(at, at + 1, at + across.length + 1, at, at + across.length + 1, at + across.length);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geometry.setIndex(index);
  return geometry;
}

function lawnTufts(rng: () => number): Tuft[] {
  const tufts: Tuft[] = [];
  while (tufts.length < 1600) {
    const verge = rng() < 0.45;
    const side = rng() < 0.5 ? -1 : 1;
    const depth = verge ? pickFloat(rng, 11.9, 30) : 10.2 + rng() ** 1.7 * 11;
    const x = verge ? pathEdge(depth, side) - 0.12 + rng() ** 2 * 0.7 : 3.9 + rng() * 17;
    if (!verge && x < pathEdge(depth, side) + 0.2) continue;
    const colour = new THREE.Color(pickFrom(rng, GREENS)).multiplyScalar(pickFloat(rng, 0.72, 1.1));
    const height = verge ? pickFloat(rng, 0.07, 0.17) : pickFloat(rng, 0.06, 0.15);
    tufts.push({ at: [side * x, 0.045, -depth], height, spread: pickFloat(rng, 0.16, 0.34), colour });
  }
  return tufts;
}

/** Without 'none' the landmark finish would declare `emboss` in this shader a second time. */
function laid(kind: GroundKind, tint: number, vertexColors = false) {
  const material = groundMaterial(kind, { quality: 'high', tint, vertexColors });
  material.userData.surface = 'none';
  return material;
}

export function parkGround(group: THREE.Group): (t: number) => void {
  const strip = (
    width: number,
    start: number,
    end: number,
    y: number,
    kind: 'grass' | 'paving',
    material: THREE.Material
  ) => {
    const geometry = new THREE.PlaneGeometry(width, end - start);
    const uv = geometry.getAttribute('uv');
    const tile = GROUND_TILE[kind];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / tile, (uv.getY(i) * (end - start)) / tile);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(0, y, -(start + end) / 2);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const paving = laid('paving', 0xe6d3b2);
  strip(130, 7.8, 70, 0.043, 'grass', laid('grass', 0xc9c68a));
  strip(15.6, 5.3, 7.8, 0.054, 'paving', paving);
  strip(18, 7.8, 10, 0.069, 'paving', paving);
  strip(7.36, 7.8, 11.8, 0.081, 'paving', paving);
  const path = new THREE.Mesh(gravel(), laid('gravel', 0xd9bf94, true));
  path.receiveShadow = true;
  group.add(path);
  const grass = grassTufts(lawnTufts(makeRng(1838)), { seed: 21, slender: 0.03 });
  group.add(grass.mesh);
  return grass.tick;
}
