import * as THREE from 'three';
import { fallenLeaf, Grove, LEAF_CUTOUT } from './foliage';
import { bushColours, crownTone, isTimeFor, parkLuckAt } from './foliage-season';
import { foliageSheet } from './foliage-sheet';
import { behindPlot } from './park-plot';
import type { QualityTier } from './post-processing';
import { makeRng, pickFrom } from './rng';

const DRIFTS = [
  [0xd9a441, 0xe2bd6b],
  [0xb5523a, 0xc97a4c],
  [0xe7dcc0, 0xd8c79a],
  [0x8c5a86, 0xa97fa2],
] as const;

function border(grove: Grove, side: number, rng: () => number) {
  for (const [row, tall, heads] of [
    [2.86, 0.24, 3],
    [3.24, 0.42, 3],
    [3.66, 0.72, 4],
  ]) {
    for (let i = 0; i < 17; i++) {
      const depth = 13.4 + i * 0.225 + rng() * 0.14;
      const x = side * (row + (rng() - 0.5) * 0.16);
      const height = tall * (0.84 + rng() * 0.32);
      const drift = DRIFTS[Math.floor((depth + row * 3.1) / 1.25) % DRIFTS.length];
      grove.bush([x, height * 0.46, -depth], [0.25, height * 0.5, 0.25], 0x4f6a32, { cards: 14 });
      for (let k = 0; k < heads; k++) {
        const [dx, dz] = [(rng() - 0.5) * 0.36, (rng() - 0.5) * 0.36];
        const size = 0.075 + rng() * 0.05;
        const spot = [x + dx, height * (0.88 + rng() * 0.22), -depth + dz] as const;
        grove.bush(spot, [size, size * 0.8, size], pickFrom(rng, drift), { spray: 'blossom', cards: 8 });
      }
    }
  }
  grove.hedge([side * 2.52, 0.2, -15.25], [0.26, 0.3, 4], 0x4b6430);
}

// The park is built in entrance-local coordinates. Negative Z is into the garden.
export function plantGarden(group: THREE.Group, reducedMotion: boolean, quality: QualityTier) {
  const grove = quality === 'high' ? new Grove(makeRng(3121), undefined, parkLuckAt) : null;
  const random = makeRng(1853);
  const detail = makeRng(2704);
  const dummy = new THREE.Object3D();
  const bark = [0x442f28, 0x513e31, 0x67432c];
  const autumn = grove
    ? [0x76803f, 0xa3954a, 0xa8783f, 0x8b5a36, 0x5b6a35, 0xb8954c]
    : [0x76833c, 0xb7a133, 0xd57629, 0xab4523, 0x536731, 0xe7a035];
  const foliage = new THREE.DodecahedronGeometry(1, 0);
  const wood = new THREE.CylinderGeometry(0.55, 1, 1, 7);
  const instances = new Map<THREE.BufferGeometry, { matrix: THREE.Matrix4; color: THREE.Color }[]>();

  function plant(
    shape: THREE.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
    yaw = 0
  ) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(0, yaw, tilt, 'YXZ');
    dummy.updateMatrix();
    const batch = instances.get(shape) ?? [];
    batch.push({ matrix: dummy.matrix.clone(), color: new THREE.Color(color) });
    instances.set(shape, batch);
  }

  function tree(x: number, z: number, height: number, usual: number) {
    if (grove) {
      const near = Math.abs(x) < 14 && z > -28;
      grove.tree(near && z < -14 ? 'lime' : 'plane', [x, 0, z], height * 1.06, usual, near ? 1 : 0.4);
      return;
    }
    const color = crownTone(usual, parkLuckAt(x, z));
    const trunk = height * 0.045;
    const timber = pickFrom(random, bark);
    plant(wood, timber, x, height * 0.35, z, trunk, height * 0.7, trunk, (random() - 0.5) * 0.1);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + random() * 0.6;
      const reach = height * (0.13 + random() * 0.14);
      const dx = Math.cos(a) * reach;
      const dz = Math.sin(a) * reach;
      const rise = height * (0.2 + random() * 0.13);
      const fork = height * (0.28 + j * 0.048);
      plant(
        wood,
        timber,
        x + dx * 0.5,
        fork + rise * 0.5,
        z + dz * 0.5,
        trunk * 0.55,
        Math.hypot(reach, rise),
        trunk * 0.55,
        -Math.atan2(reach, rise),
        -a
      );
      const radius = height * (0.16 + random() * 0.1);
      plant(foliage, color, x + dx, fork + rise + radius * 0.42, z + dz, radius * 1.15, radius, radius, random(), a);
      // Small sunlit clumps give the nearer trees a ragged silhouette.
      if (Math.abs(x) < 14 && z > -28) {
        for (let n = 0; n < 23; n++) {
          const azimuth = detail() * Math.PI * 2;
          const elevation = detail() * 2 - 1;
          const distance = Math.sqrt(1 - elevation * elevation) * radius;
          const r = radius * (0.09 + detail() * 0.24);
          const shade = new THREE.Color(color).offsetHSL((detail() - 0.5) * 0.055, 0, (detail() - 0.36) * 0.25);
          plant(
            foliage,
            shade.getHex(),
            x + dx + Math.cos(azimuth) * distance * 1.05,
            fork + rise + radius * (0.42 + elevation * 0.9),
            z + dz + Math.sin(azimuth) * distance,
            r,
            r * 0.82,
            r,
            azimuth,
            elevation
          );
        }
      }
      // Smaller clusters break the canopy silhouette and catch the morning light.
      const tip = new THREE.Color(color).multiplyScalar(1.1 + random() * 0.65);
      plant(
        foliage,
        tip.getHex(),
        x + dx * 1.35,
        fork + rise + radius * 0.92,
        z + dz * 1.35,
        radius * 0.72,
        radius * 0.61,
        radius * 0.8,
        random(),
        a
      );
    }
  }
  function shrub(color: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    if (grove) grove.bush([x, y, z], [w, h, d], color);
    else plant(foliage, bushColours([color])[0], x, y, z, w, h, d, random(), random());
  }

  for (const side of [-1, 1]) {
    // An open allée leads the eye to the fountain. The outer rows screen the streets.
    tree(
      side * 6.75,
      -12.7,
      side === -1 ? 10.6 : 12.4,
      side === -1 ? (grove ? 0x9e6633 : 0xc7551f) : grove ? 0xb8923f : 0xdb9021
    );
    for (let i = 0; i < 8; i++) {
      tree(side * (6.4 + random() * 2), -18 - i * 5.6, 8 + random() * 6, pickFrom(random, autumn));
    }
    for (let i = 0; i < 38; i++) {
      const x = 11 + random() * 38;
      const depth = behindPlot(side, x, 12 + random() * 44, 0.5);
      tree(side * x, -depth, 7 + random() * 10, pickFrom(random, autumn));
    }
    for (let i = 0; i < 105; i++) {
      const x = 4.5 + random() * 25;
      const green = pickFrom(random, [0x243e2d, 0x426033, 0x657633]);
      const depth = behindPlot(side, x, Math.max(11.95, 11 + random() * 24), 1.7);
      shrub(green, side * x, 0.48, -depth, 1.6, 0.5 + random() * 0.9, 1.4);
    }
    if (grove) border(grove, side, random);
    for (let i = 0; !grove && i < 135; i++) {
      const x = 2.6 + random() * 1.15;
      const depth = 13.4 + random() * 3.7;
      plant(foliage, 0x3c632c, side * x, 0.19, -depth, 0.3, 0.3, 0.3);
      const bloom = pickFrom(random, [0xf5b428, 0xe65136, 0xffe2a4, 0xc33d3d]);
      plant(foliage, bloom, side * x, 0.4 + random() * 0.2, -depth, 0.11, 0.1, 0.11);
    }
  }
  for (let i = 0; i < 9; i++)
    tree((random() - 0.5) * 19, -44 - random() * 8, 8 + random() * 5, pickFrom(random, autumn));

  // An irregular carpet of wind-blown leaves spanning the footway and kerb.
  const leaf = grove ? fallenLeaf(0) : new THREE.OctahedronGeometry(1);
  const cutout = grove ? { map: foliageSheet().texture, ...LEAF_CUTOUT } : {};
  const colors = [0xe8a328, 0xb34d21, 0x8c3a19, 0xe87f21, 0xf1bf55];
  const strewn = isTimeFor('autumn') ? 680 : 0;
  for (let i = 0; i < strewn; i++) {
    const depth = 1.5 + random() * 13;
    const x = (random() - 0.5) * 21;
    if (Math.abs(x) < 2 && random() < 0.65) continue;
    const y = depth < 5 ? 0.019 : depth < 5.3 ? 0.195 : depth < 7.8 ? 0.073 : 0.103;
    const size = 0.045 + random() * 0.07;
    const width = size * (grove ? 0.95 : 0.55);
    plant(leaf, pickFrom(random, colors), x, y, -depth, size, 0.013, width, 0.07, random() * Math.PI);
  }
  for (const [geometry, items] of instances) {
    const mesh = new THREE.InstancedMesh(
      geometry,
      new THREE.MeshStandardMaterial({ flatShading: !grove, roughness: 0.9, ...cutout }),
      items.length
    );
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = geometry !== leaf;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const sway = grove?.addTo(group);
  if (reducedMotion) return;
  if (strewn === 0) return sway;
  const falling = new THREE.InstancedMesh(leaf, new THREE.MeshBasicMaterial(cutout), 64);
  const leaves = Array.from({ length: falling.count }, (_, i) => {
    falling.setColorAt(i, new THREE.Color(pickFrom(random, colors)));
    return { phase: random(), x: random() * 18 - 10, z: -4 - random() * 14, speed: 0.085 + random() * 0.08 };
  });
  falling.name = 'falling-leaves';
  falling.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  falling.frustumCulled = false;
  group.add(falling);
  return (t: number) => {
    sway?.(t);
    leaves.forEach(({ phase, x, z, speed }, i) => {
      const age = (phase + t * speed) % 1;
      const spin = i + t * 2;
      dummy.position.set(x + age * 3 + Math.sin(spin) * 0.46, 8 * (1 - age) + 0.1, z + Math.cos(spin * 0.6) * 0.45);
      dummy.rotation.set(spin, spin * 0.7, Math.cos(spin));
      dummy.scale.set(0.095, 0.01, grove ? 0.085 : 0.053).multiplyScalar(Math.min(1, (1 - age) * 15, age * 12));
      dummy.updateMatrix();
      falling.setMatrixAt(i, dummy.matrix);
    });
    falling.instanceMatrix.needsUpdate = true;
  };
}
