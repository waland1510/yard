import * as THREE from 'three';
import { seasonNow } from './foliage-season';
import { underRoof } from './ground-cover';
import { landmarkDetails } from './landmark-details';
import { pickFloat } from './rng';
import { WATER_LEVEL } from './serpentine';

const PADS = [0x4f7a42, 0x5f8544, 0x7a8a48, 0x486b45] as const;
const FROSTED = [0x5d5f3a, 0x6b5a34, 0x4c5a3c, 0x57492f] as const;
const PETALS = [0xf2dfe0, 0xe9b9c2, 0xf4ece0] as const;

interface Raft {
  count: number;
  level: number;
  sizes: readonly [number, number];
  spot: (index: number) => readonly [x: number, z: number];
}

export function waterLilies(group: THREE.Group, rng: () => number): void {
  floatPads(group, rng, {
    count: 74,
    level: WATER_LEVEL,
    sizes: [0.1, 0.25],
    spot: (i) => [(i % 2 ? 1 : -1) * (2.7 + rng() * 3.6), -7.7 - rng() * 2.1],
  });
}

function roomFor(
  taken: (readonly [x: number, z: number, size: number])[],
  size: number,
  spot: Raft['spot'],
  index: number
) {
  for (let tries = 0; tries < 12; tries++) {
    const [x, z] = spot(index);
    if (taken.some(([a, b, r]) => Math.hypot(a - x, b - z) < (r + size) * 0.9)) continue;
    taken.push([x, z, size]);
    return { x, z };
  }
  return null;
}

export function floatPads(group: THREE.Group, rng: () => number, { count, level, sizes, spot }: Raft): void {
  const { block, addTo } = landmarkDetails();
  const winter = seasonNow()?.season === 'winter';
  const pads = (winter ? FROSTED : PADS).map((color) =>
    underRoof(new THREE.MeshStandardMaterial({ color, roughness: 0.42, side: THREE.DoubleSide }))
  );
  const petals = PETALS.map(
    (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide })
  );
  const pollen = new THREE.MeshStandardMaterial({ color: 0xe0a93c, roughness: 0.8 });
  const pad = new THREE.CircleGeometry(1, 20, 0.22, Math.PI * 2 - 0.44).rotateX(-Math.PI / 2);
  const at = pad.getAttribute('position');
  for (let i = 1; i < at.count; i++) at.setY(i, 0.03 + 0.02 * Math.sin(i * 1.9));
  pad.computeVertexNormals();
  const petal = new THREE.SphereGeometry(1, 6, 4).scale(1, 0.34, 0.42).translate(0.86, 0, 0);
  const heart = new THREE.SphereGeometry(1, 8, 5);
  const taken: (readonly [number, number, number])[] = [];
  for (let i = 0; i < count; i++) {
    const size = pickFloat(rng, ...sizes);
    const turn = rng() * 6;
    const place = roomFor(taken, size, spot, i);
    if (!place || (winter && i % 3 === 2)) continue;
    const { x, z } = place;
    block(pads[i % 4], x, level + 0.012 + i * 0.0004, z, size, 0.4, size, turn, pad);
    if (winter || i % 9 !== 0) continue;
    const blush = petals[Math.floor(rng() * 3)];
    for (let ring = 0; ring < 3; ring++) {
      for (let k = 0; k < 8 - ring; k++) {
        const yaw = ((k + ring * 0.5) / (8 - ring)) * Math.PI * 2;
        const long = 0.062 - ring * 0.012;
        block(blush, x, level + 0.05 + ring * 0.018, z, long, long * 1.2, long, yaw, petal, 0.3 + ring * 0.38);
      }
    }
    block(pollen, x, level + 0.085, z, 0.02, 0.018, 0.02, 0, heart);
  }
  addTo(group);
}
