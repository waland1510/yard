import * as THREE from 'three';
import { Grove, growTree, treeThisSeason } from './foliage';
import { crownColours } from './foliage-season';
import type { landmarkDetails } from './landmark-details';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';

const TREES_AT = 10.04;
const BEHIND = [
  [22.6, -20.5, 8.5],
  [21.4, -34, 10.5],
  [24.6, -41.5, 12],
  [19.6, -49.5, 11],
  [10.6, -51.5, 12.5],
] as const;

export function courtTrees(details: ReturnType<typeof landmarkDetails>, group: THREE.Group, quality: QualityTier) {
  if (quality === 'low') {
    plainTrees(details);
    return;
  }
  const grove = new Grove(makeRng(851), 1);
  for (const [i, side] of [-1, 1].entries()) {
    const spec = { species: 'bare', height: 13.4, colours: [0x9a4322, 0x7c3a22, 0xb0642a], bark: 0x5a4a44 } as const;
    const tree = growTree(makeRng(851 + i * 37), treeThisSeason({ ...spec, detail: 1.5 }, 1));
    grove.specimen(tree, new THREE.Matrix4().makeTranslation(side * TREES_AT, 0.15, -12.67));
  }
  for (const [x, z, height] of BEHIND)
    for (const side of [-1, 1]) grove.tree('bare', [side * (x + side * 0.7), 0, z], height, 0x7c3a22, 0.6, 0x5a4a44);
  grove.addTo(group);
}

// Bare plane trees silhouetted against the upper storeys. All forks and twigs
// use the same tapered segment, including the fine branches at the crown.
function plainTrees({ block }: ReturnType<typeof landmarkDetails>) {
  const rng = makeRng(851);
  const wood = new THREE.MeshStandardMaterial({ color: 0x251820, roughness: 0.96 });
  const bark = new THREE.CylinderGeometry(0.75, 1, 1, 7, 1, true);
  const leaf = new THREE.OctahedronGeometry();
  const canopy = crownColours([0x843219, 0x5d2718, 0x9e5018], 1)
    .slice(0, 3)
    .map((color) => new THREE.MeshStandardMaterial({ color }));
  function branch(start: THREE.Vector3, yaw: number, lean: number, length: number, radius: number, order: number) {
    const end = new THREE.Vector3(Math.sin(lean) * Math.cos(yaw), Math.cos(lean), -Math.sin(lean) * Math.sin(yaw))
      .multiplyScalar(length)
      .add(start);
    const mid = start.clone().lerp(end, 0.5);
    block(wood, mid.x, mid.y, mid.z, radius, length + radius * 0.39, radius, yaw, bark, -lean);
    if (order === 0) {
      if (rng() > 0.56) {
        for (const mat of canopy) {
          for (let i = 0; i < 3; i++) {
            block(
              mat,
              end.x + rng() * 0.46 - 0.23,
              end.y + rng() * 0.4 - 0.2,
              end.z + rng() * 0.55 - 0.25,
              0.054,
              0.148,
              0.047,
              rng() * Math.PI,
              leaf,
              rng() * Math.PI
            );
          }
        }
      }
      return;
    }
    branch(end, yaw + rng() * 0.99 - 0.495, lean * 0.78 + rng() * 0.54 - 0.16, length * 0.75, radius * 0.69, order - 1);
    branch(
      end,
      yaw + (rng() > 0.5 ? 1 : -1) * (0.91 + rng() * 0.92),
      lean * 0.42 + rng() * 0.85 + 0.3,
      length * 0.69,
      radius * 0.56,
      order - 1
    );
  }
  function tree(x: number, z: number, boughs: number, forks: number) {
    block(wood, x, 1.84, z, 0.51, 3.2, 0.51, 0, bark);
    for (let j = 0; j < boughs; j++) {
      const lean = 0.18 + (j * 0.784) / boughs;
      branch(new THREE.Vector3(x, 3.14, z), j * 2.39, lean, 2.33 + rng() * 0.71, 0.23 + rng() * 0.13, forks);
    }
  }
  for (const side of [-1, 1]) {
    tree(side * TREES_AT, -12.67, 7, 6);
    for (const [x, z] of BEHIND.slice(0, 2)) tree(side * x, z, 5, 4);
  }
}
