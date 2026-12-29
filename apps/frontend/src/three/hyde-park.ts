import * as THREE from 'three';
import { bandstand, crowdsBandstand } from './bandstand';
import { boardwalk } from './boardwalk';
import { raiseFronts } from './carved-front';
import { disposeLandmark } from './dispose-landmark';
import { fallenLeaf, Grove, LEAF_CUTOUT } from './foliage';
import { crownTone, isTimeFor, seasonNow } from './foliage-season';
import { foliageSheet } from './foliage-sheet';
import { underRoof } from './ground-cover';
import { winterTrees } from './hyde-park-winter';
import { atOnce } from './in-turns';
import { landmarkDetails } from './landmark-details';
import { parkBanks, plantBanks } from './park-bank';
import { parkBoat } from './park-boat';
import { parkSwans } from './park-swans';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { ARCH_SPAN, BRIDGE_DISTANCE, serpentine, WATER_LEVEL } from './serpentine';
import { StreetKit } from './street-kit';
import { waterLilies } from './water-lilies';

const surface = (color: number, emissive = 0) => new THREE.MeshStandardMaterial({ color, emissive, roughness: 0.86 });

function bridge(group: THREE.Group) {
  const { block, round, cube, addTo } = landmarkDetails();
  const stone = surface(0xbb8c62, 0x382829);
  const trim = surface(0xffdb96, 0x64462d);
  const shadow = surface(0x463348);
  const z = -BRIDGE_DISTANCE;
  const half = ARCH_SPAN / 2;
  const face = new THREE.Shape();
  face.moveTo(-half, 0);
  face.lineTo(-4.85, 0);
  face.absellipse(0, 0.34, 4.85, 3.78, Math.PI, 0, true, 0);
  face.lineTo(4.85, 0);
  face.lineTo(half, 0);
  face.lineTo(half, 4.97);
  face.lineTo(-half, 4.97);
  face.closePath();
  const masonry = new THREE.ExtrudeGeometry(face, { depth: 4, bevelEnabled: false, curveSegments: 24 });
  for (let i = -2; i <= 2; i++) {
    const x = i * ARCH_SPAN;
    block(stone, x, 0, z - 4, 1, 1, 1, 0, masonry);
    for (let j = 0; j < 27; j++) {
      const a = ((j + 0.5) * Math.PI) / 27;
      block(
        trim,
        x + 5.04 * Math.cos(a),
        0.34 + 3.97 * Math.sin(a),
        z + 0.036,
        0.114 * Math.hypot(5.04 * Math.sin(a), 3.97 * Math.cos(a)),
        j === 13 ? 0.723 : 0.392,
        0.252,
        0,
        cube,
        Math.atan2(-3.97 * Math.cos(a), 5.04 * Math.sin(a))
      );
    }
    for (let j = -10; j <= 10; j++) block(trim, x + j * 0.52, 5.391, z, 0.212, 0.82, 0.29);
  }
  for (let i = -3; i <= 2; i++) {
    const x = (i + 0.5) * ARCH_SPAN;
    block(stone, x, 2.4, z, 0.933, 5, 0.932, 0, round);
    block(trim, x, 0.549, z, 1.12, 0.86, 1.19, 0, round);
    block(trim, x, 4.824, z, 1.03, 0.309, 1.08, 0, round);
    block(stone, x, 5.426, z, 0.98, 1.12, 1.25);
    block(trim, x, 6.02, z, 1.18, 0.174, 1.43);
    block(shadow, x, 6.758, z, 0.062, 1.4, 0.062, 0, round);
    block(trim, x, 7.54, z, 0.259, 0.525, 0.259, 0, round);
    block(shadow, x, 7.873, z, 0.346, 0.191, 0.346, 0, round);
  }
  for (const y of [4.94, 5.816]) block(trim, 0, y, z, 5 * ARCH_SPAN, 0.181, 0.7);
  addTo(group);
}

function* woodland(group: THREE.Group) {
  const rng = makeRng(77);
  const grove = new Grove(rng);
  plantBanks(grove, rng, crowdsBandstand);
  yield;
  const kit = new StreetKit(true, makeRng(6));
  boardwalk(kit);
  bandstand(kit);
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1 }, shine: 0 }, group);
  waterLilies(group, makeRng(1899));
  const sway = grove.addTo(group, false);
  yield;
  const stir = parkBanks(group);
  return (t: number) => {
    sway?.(t);
    stir(t);
  };
}

function shore(group: THREE.Group, pictures: THREE.Texture[]): undefined {
  const details = landmarkDetails();
  const { block, cube, round, addTo } = details;
  const bare = seasonNow()?.season === 'winter' ? winterTrees(details) : null;
  if (bare) pictures.push(bare.twigs);
  const rng = makeRng(62);
  const timber = surface(0x623726, 0x221720);
  const rim = surface(0xbd8456, 0x492c24);
  const shade = surface(0x233934, 0x09131c);
  const leaves = [0x325840, 0x738536, 0xd18d26, 0xa8401c, 0xffbd33].map((c, i) =>
    surface(crownTone(c, 0.1 + i / 5), 0x28191a)
  );
  const willow = bare?.withies ?? [0x526126, 0x989834, 0xedb53d].map((c) => surface(crownTone(c, 0.9), 0x301e11));
  const foliage = new THREE.IcosahedronGeometry(1, 1);
  const frond = new THREE.OctahedronGeometry(1);
  const trunk = new THREE.CylinderGeometry(0.35, 1, 1, 8);
  const grass = surface(0x858136, 0x281c12);
  const flower = surface(0xff8d81, 0x902832);
  const pad = underRoof(surface(0x42815b, 0x153728));

  // Separate tree lines fade into the haze on the far shore.
  for (let i = 0; i < 104; i++) {
    const x = (rng() - 0.5) * 144;
    const z = -56 - rng() * 19;
    const r = 2.09 + rng() * 3.41;
    if (bare) {
      if (i % 2) bare.tree(x, z, 6 + r * 1.3, r, 0);
      continue;
    }
    block(timber, x, 3, z, 0.36, 7, 0.36);
    block(leaves[i % 5], x, r + 0.77 + rng() * 3, z, r, r * 1.052, r, 0, foliage);
  }
  block(shade, 0, 0.391, -63, 151, 1.22, 17);
  block(timber, 0, 0.092, -6, 47, 0.15, 1.05);
  for (let i = -36; i <= 36; i++) block(rim, i * 0.427, 0.183, -6, 0.415, 0.098, 1.08);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const z = -11 - 1.9 * i;
      const x = s * (14 + 0.282 * i + rng() * 4.3);
      const r = 2 + rng() * 3.84;
      block(shade, x, 0.014, z, 5.3, 1.12, 4.7, 0, foliage);
      if (bare) {
        bare.tree(x, z, 7.6 + r * 1.1, r, 6);
        for (let k = 0; k < 3; k++)
          bare.bush(x - (1.1 + k * 1.3) * s, 1, z + ((k * 1.7) % 3) - 1, 0.5 + r * 0.09, r + k);
        continue;
      }
      block(timber, x, 3, z, 0.42, 6, 0.46, 0, round);
      block(leaves[i % 5], x, 5 + rng() * 4, z, r, 1.18 * r, r, 0, foliage);
      block(leaves[(i + 1) % 5], x - 2 * s, 1.63, z, 3.12, 2.43, 2.74, 0, foliage);
    }
    // Leaning willows frame the water, with tapering sprays of leaves.
    const tree = s * 8.44;
    const z = s < 0 ? -10.7 : -12.7;
    block(shade, tree, 0.082, z, 4.23, 0.92, 3.61, 0, foliage);
    block(timber, tree, 3.49, z, 0.665, 7, 0.613, 0, trunk, s * 0.165);
    for (let i = 0; i < 45; i++) {
      const x = tree + (rng() - 0.5) * 6;
      const depth = z + (rng() - 0.5) * 4.7;
      const size = 0.32 + rng() * 0.58;
      if (bare) {
        if (i % 3 === 0) bare.bush(x, 0.72, depth, size * 0.8, rng() * 6);
        continue;
      }
      block(leaves[i % 3], x, 0.64, depth, size, 0.38 + rng() * 0.55, size, 0, foliage);
    }
    bare?.crown(tree - s * 0.9, 3.9, z, 7, s, 3);
    for (let i = 0; i < 8; i++) {
      const reach = 1.153 + rng() * (s > 0 ? 1.74 : 2.63);
      const start = tree - s * 0.61;
      const depth = z + rng() * 0.68 - 0.34;
      const height = 6.43 + rng() * 3.88;
      const len = Math.hypot(reach, height - 4.6);
      block(
        timber,
        start - s * reach * 0.5,
        (height + 4.6) / 2,
        depth,
        0.18,
        len,
        0.19,
        0,
        trunk,
        s * Math.atan2(reach, height - 4.6)
      );
      const x = start - s * reach;
      if (!bare) block(willow[i % 3], x, height, depth, 2.155, 1.31, 1.86, 0, foliage);
      for (let j = 0; j < 17; j++) {
        const u = x + (rng() - 0.5) * (bare ? 2.6 : 3.78);
        const h = 1.44 + rng() * 3.74;
        const shadeIndex = Math.floor(rng() * 3);
        const lean = (rng() - 0.5) * 0.54;
        if (!bare)
          block(
            willow[shadeIndex],
            u,
            height - h * 0.152,
            depth + 0.714 + lean,
            0.51,
            0.42 + h * 0.084,
            0.72,
            0,
            foliage
          );
        for (let k = 0; k < 13; k++) {
          const v = (k + 0.5) / 13;
          const w = 0.114 - 0.061 * v;
          const turn = k % 2 === 0 ? 1 : -1;
          block(
            willow[shadeIndex],
            u + turn * w * 0.6 + lean * v * v,
            height - h * v,
            depth + 0.89,
            w,
            h * 0.086,
            w,
            0,
            frond,
            turn * 0.351 + lean * v
          );
        }
      }
    }
    for (let i = 0; i < 150; i++) {
      const x = s * (2.36 + 6.1 * rng());
      const z = -6.77 - rng() * 1.2;
      const h = 0.48 + rng() * 0.99;
      const angle = (rng() - 0.5) * 0.65;
      block(grass, x, h * 0.5, z, 0.028, h, 0.037, 0, cube, angle);
      if (i % 7 === 0)
        block(timber, x - 0.5 * h * Math.sin(angle), h * Math.cos(angle / 2), z, 0.065, 0.27, 0.065, 0, round, angle);
    }
    for (let i = 0; i < 39; i++) {
      const x = s * (2.47 + rng() * 5.98);
      const z = -7.8 - rng() * 1.82;
      const size = 0.082 + rng() * 0.197;
      block(pad, x, WATER_LEVEL + 0.014 + i * 0.0005, z, size, 0.022, size * 0.78, rng() * 3, round);
      if (i % 7 === 0)
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          block(flower, x + 0.061 * Math.cos(a), 0.222, z - 0.061 * Math.sin(a), 0.095, 0.046, 0.047, a, foliage, 0.54);
        }
    }
  }
  addTo(group);
  // Toronto turns warm colours to brick, except on what is named a plant.
  if (seasonNow()) {
    for (const part of group.children)
      if (part instanceof THREE.InstancedMesh && (part.geometry === foliage || part.geometry === frond))
        part.name = 'season-foliage';
  }
}

function fallingLeaves(group: THREE.Group, planted: boolean) {
  const rng = makeRng(621);
  const flights = Array.from({ length: 48 }, (_, i) => ({
    side: i % 2 ? 1 : -1,
    offset: rng(),
    duration: 7 + 6 * rng(),
    reach: 3.7 + rng() * 3.8,
    depth: 9.8 + rng() * 4.1,
  }));
  const leaves = new THREE.InstancedMesh(
    planted ? fallenLeaf(1).rotateX(Math.PI / 2) : new THREE.OctahedronGeometry(1),
    new THREE.MeshBasicMaterial(planted ? { map: foliageSheet().texture, ...LEAF_CUTOUT } : {}),
    flights.length
  );
  const palette = [0xffc851, 0xcc4813, 0xff9235].map((c) => new THREE.Color(c));
  leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  leaves.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 4, -12), 12);
  flights.forEach((_, i) => leaves.setColorAt(i, palette[i % 3]));
  group.add(leaves);
  const leaf = new THREE.Object3D();
  return (t: number) => {
    flights.forEach(({ side, offset, duration, reach, depth }, i) => {
      const u = (offset + t / duration) % 1;
      const spin = 31 * u + i;
      // Flutter down, then settle on the surface before sinking.
      const fall = Math.min(1, u / 0.79);
      const size = 0.068 * Math.min(1, u * 9, (1 - u) * 8);
      leaf.scale.set(size, size * (planted ? 0.9 : 0.48), size * 0.096);
      leaf.position.set(
        side * (reach - 3.46 * u) + 0.38 * Math.sin(spin),
        WATER_LEVEL + 0.04 + (1 - fall) * (7.32 + 0.65 * Math.sin(spin)),
        -depth + 0.34 * Math.cos(spin * 0.79)
      );
      leaf.rotation.set(Math.PI / 2 + (1 - fall) * Math.sin(spin * 1.27), spin * 0.32, 0.74 * Math.cos(spin), 'YXZ');
      leaf.updateMatrix();
      leaves.setMatrixAt(i, leaf.matrix);
    });
    leaves.instanceMatrix.needsUpdate = true;
  };
}

export const buildHydePark = (quality?: QualityTier) => atOnce(raiseHydePark(quality));

export function* raiseHydePark(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'hyde-park';
  group.rotation.y = -Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  bridge(group);
  yield;
  const planted = quality === 'high';
  const pictures: THREE.Texture[] = [];
  const sway = planted ? yield* woodland(group) : shore(group, pictures);
  yield;
  const { boat, row } = parkBoat(group);
  const { birds, glide } = parkSwans(group, quality);
  const drift = isTimeFor('autumn') ? fallingLeaves(group, planted) : null;
  const reflect = serpentine(group, boat, birds, quality);
  function pose(t: number) {
    row(t);
    glide(t);
    reflect(t);
    drift?.(t);
    sway?.(t);
  }
  pose(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (!reduced) pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, pictures);
    },
  };
}
