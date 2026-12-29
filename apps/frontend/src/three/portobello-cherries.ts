import * as THREE from 'three';
import { bushInStreet, growTree, treeThisSeason } from './foliage';
import { isTimeFor } from './foliage-season';
import type { Steps } from './in-turns';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { treePit } from './street-furniture';
import { lit, type StreetKit, tinted } from './street-kit';

const BLOSSOM = [0xfbdfe6, 0xfdeef1, 0xf8d2dc, 0xfef6f7];
const PALE = lit(0xffffff, 1.32);
const TREES = [
  { x: -7.374, height: 7.4 },
  { x: 7.374, height: 7 },
] as const;
const DEPTH = -9.784;

function cherry(kit: StreetKit, rng: () => number, height: number) {
  const tree = {
    species: 'cherry',
    height,
    colours: BLOSSOM,
    bark: 0x5b463f,
    detail: kit.fine ? 1.55 : 0.12,
  } as const;
  const { wood, leaves } = growTree(rng, treeThisSeason(tree, height % 1));
  kit.shape(wood, 'bark', 0xffffff, [0, 0, 0], [1, 1, 1]);
  kit.shape(leaves, 'leaf', PALE, [0, 0, 0], [1, 1, 1]);
  wood.dispose();
  leaves.dispose();
}

export function* cherryTrees(kit: StreetKit): Steps<void> {
  const rng = makeRng(2059);
  const upright = window.innerHeight > window.innerWidth;
  for (const { x, height } of TREES) {
    kit.at(x, 0, DEPTH, 0, () => {
      cherry(kit, rng, height);
      // Both trees stand outside an upright picture, so there each holds a great bough into it.
      if (upright) {
        const bough = new THREE.Matrix4().makeRotationZ(Math.sign(x) * 0.87).setPosition(0, height * 0.32, 0);
        kit.within(bough, () => cherry(kit, makeRng(2060 + height), height * 0.96));
      }
      if (!kit.fine) return;
      treePit(kit, 0, 0);
      for (let i = 0; i < 9; i++) {
        const angle = i * 0.698 + kit.extra() * 0.3;
        const at = [Math.cos(angle) * 0.4, 0.07, Math.sin(angle) * 0.4] as const;
        const tuft = { size: [0.13, 0.08, 0.13], colours: [0x5f8040, 0x7b9a4e], cards: 9, leaf: 0.13 } as const;
        bushInStreet(kit, kit.extra, tuft, at);
      }
    });
    yield;
  }
  const petals = isTimeFor('spring') ? (kit.fine ? 2400 : 380) : 0;
  for (let i = 0; i < petals; i++) {
    const { x } = TREES[i % 2];
    const [angle, reach] = [rng() * Math.PI * 2, 0.5 + 5.6 * rng() ** 0.8];
    const swept = i % 5 === 0;
    const spot = [
      x + Math.cos(angle) * reach * (swept ? 1.8 : 1),
      swept ? -5.42 - rng() ** 2 * 0.5 : Math.min(-5.5, DEPTH + Math.sin(angle) * reach * 0.8),
    ];
    const [turn, size] = [rng() * Math.PI * 2, (kit.fine ? 0.013 : 0.022) + rng() * 0.013];
    const [dx, dz] = [Math.cos(turn) * size, Math.sin(turn) * size];
    const tone = tinted(BLOSSOM[Math.floor(rng() * BLOSSOM.length)], 0.8 + rng() * 0.25);
    kit.sheet('trim', tone, [spot[0], 0.004 + rng() * 0.006, spot[1]], [dx, 0, dz], [dz * 1.4, 0.006, -dx * 1.4]);
  }
}

const SHED = 172;

export function fallingPetals(group: THREE.Group, quality: QualityTier) {
  const rng = makeRng(20591);
  const petal = new THREE.CircleGeometry(1, quality === 'high' ? 6 : 4);
  const petals = new THREE.InstancedMesh(
    petal,
    new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7 }),
    SHED
  );
  petals.name = 'cherry-petals';
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  petals.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3, -9), 16);
  group.add(petals);
  const paths = Array.from({ length: SHED }, (_, i) => {
    petals.setColorAt(i, new THREE.Color(BLOSSOM[i % BLOSSOM.length]));
    return {
      x: (i % 2 ? 1 : -1) * (3.4 + rng() * 7.6),
      z: -5.6 - rng() * 7.2,
      phase: rng(),
      period: 7 + 6 * rng(),
      size: 0.016 + rng() * 0.014,
    };
  });
  const part = new THREE.Object3D();
  return (t: number) => {
    paths.forEach(({ x, z, phase, period, size }, i) => {
      const u = (t / period + phase) % 1;
      const turn = i + u * 29;
      const fall = Math.min(1, u / 0.85);
      const breeze = 0.768 * Math.sin(1.144 * t);
      const w = size * Math.min(1, u * 9, (1 - u) * 10);
      part.position.set(
        x + u * (breeze - 1.874) + 0.452 * Math.sin(turn),
        0.097 + (1 - fall) * (5.4 + 0.541 * Math.sin(turn)),
        z + 0.369 * Math.cos(turn)
      );
      part.rotation.set(Math.PI / 2 + Math.sin(turn * 1.47) * (1 - fall), turn * 0.691, 0.164 * Math.cos(turn), 'YXZ');
      part.scale.set(w, w * 0.7, 1);
      part.updateMatrix();
      petals.setMatrixAt(i, part.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  };
}
