import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintTexture } from '../canvas-textures';
import { darker, WHOLE } from '../court-kit';
import { DISC, FINE_RING } from '../front-shapes';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';
import { bevelled, turned } from '../street-furniture';
import { BULB, lit, type Point, type StreetKit, tinted } from '../street-kit';
import { glazed } from '../wizard-lathe';
import type { Stage } from '../world-set';
import { leant } from './bank-crooked';

const GOLD = 0xe2a52e;
const GEMS = [0xff3a5c, 0x3affa0, 0x4aa8ff];

export const minted = (sides: number) => {
  const rim = Array.from({ length: sides }, (_, i) => (i / sides) * Math.PI * 2);
  const [at, tones, index]: [number[], number[], number[]] = [[0, 0.1, 0], [0.62, 0.62, 0.62], []];
  for (const [r, y, tone] of [
    [0.74, 0.1, 0.78],
    [1, 0.13, 1.25],
    [1, -0.11, 0.6],
  ])
    for (const turn of rim) {
      at.push(Math.sin(turn) * r, y, Math.cos(turn) * r);
      tones.push(tone, tone, tone);
    }
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    index.push(0, 1 + i, 1 + next);
    for (const row of [0, 1]) {
      const [here, below] = [1 + row * sides, 1 + (row + 1) * sides];
      index.push(here + i, below + i, here + next, here + next, below + i, below + next);
    }
  }
  const coin = new THREE.BufferGeometry();
  coin.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  coin.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  coin.setIndex(index);
  const flat = coin.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
};
const [COIN, FAR_COIN] = [minted(10), minted(6)];

const GEM = glazed(
  [
    [0.001, 0],
    [0.62, 0.3],
    [1, 0.62],
    [0.92, 0.72],
    [0.56, 1],
    [0, 1],
  ],
  8,
  (up, turn) => new THREE.Color().setScalar((up > 0.95 ? 1.5 : 0.55 + up * 0.5) + 0.35 * Math.cos(turn * 4 + up * 5))
);

const TILE = { pixels: 512, metres: 1.5 } as const;

function coinage(ctx: Ctx) {
  const { pixels } = TILE;
  const rng = makeRng(2207);
  ctx.fillStyle = '#3a2205';
  ctx.fillRect(0, 0, pixels, pixels);
  for (let i = 0; i < 460; i++) {
    const [x, y, r] = [rng() * pixels, rng() * pixels, 25 + rng() * 9];
    const [squash, turn, tone] = [0.5 + rng() * 0.5, rng() * Math.PI, 42 + rng() * 14];
    for (const dx of [-pixels, 0, pixels])
      for (const dy of [-pixels, 0, pixels]) {
        const [px, py] = [x + dx, y + dy];
        if (Math.max(-px, -py, px - pixels, py - pixels) > r + 8) continue;
        ctx.save();
        ctx.translate(px, py);
        const disc = (radius: number, down: number) => {
          ctx.beginPath();
          ctx.ellipse(0, down, radius, radius * squash, 0, 0, Math.PI * 2);
        };
        ctx.rotate(turn);
        ctx.fillStyle = 'rgba(28, 13, 0, 0.6)';
        disc(r + 3, 5);
        ctx.fill();
        ctx.fillStyle = `hsl(${tone - 8}, 78%, 24%)`;
        disc(r, 3);
        ctx.fill();
        const face = ctx.createLinearGradient(-r, -r * squash, r, r * squash);
        face.addColorStop(0, `hsl(${tone + 3}, 96%, 72%)`);
        face.addColorStop(1, `hsl(${tone - 5}, 82%, 40%)`);
        ctx.fillStyle = face;
        disc(r, 0);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = `hsl(${tone + 5}, 100%, 82%)`;
        disc(r - 2, 0);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(96, 52, 0, 0.7)';
        disc(r * 0.74, 0);
        ctx.stroke();
        ctx.scale(1, squash);
        ctx.fillStyle = 'rgba(112, 62, 4, 0.6)';
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const [way, out] = [(k / 10) * Math.PI * 2, r * (k % 2 ? 0.2 : 0.5)];
          ctx.lineTo(Math.sin(way) * out, -Math.cos(way) * out);
        }
        ctx.fill();
        ctx.restore();
      }
  }
}

type Size = readonly [wide: number, tall: number];
const DEEP = 0.8;
const over = (reach: number) => Math.sqrt(1 - reach ** 2) * (1 - reach * 0.55);

function mound([x, y, z]: Point, [wide, tall]: Size, [sides, rows]: readonly [number, number]) {
  const shape = new THREE.SphereGeometry(1, sides, rows, 0, Math.PI * 2, 0, Math.PI / 2);
  const { position, uv } = shape.attributes;
  const tones = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [px, py, pz] = [position.getX(i), position.getY(i), position.getZ(i)];
    const reach = Math.hypot(px, pz);
    const bump = 0.07 * Math.sin(px * 9 + pz * 4) * Math.cos(pz * 11 - px * 3);
    const up = py * (1 - reach * 0.55) + bump * py;
    position.setXYZ(i, x + px * wide, y + up * tall, z + pz * wide * DEEP);
    const slope = reach && (Math.hypot(reach * wide, (1 - up) * tall) / reach / TILE.metres) * 0.96;
    uv.setXY(i, x * 0.37 + px * slope, z * 0.61 + pz * slope * DEEP);
    tones.fill(0.62 + 0.38 * up + bump * 2.4, i * 3, i * 3 + 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(tones, 3));
  shape.computeVertexNormals();
  return shape;
}

function loose(kit: StreetKit, luck: () => number, [x, y, z]: Point, [wide, tall]: Size, coins: number) {
  for (let i = 0; i < coins; i++) {
    const [angle, share, tilt, tone] = [luck() * Math.PI * 2, luck(), luck() - 0.5, luck()];
    const astray = i % 5 === 2;
    const reach = astray ? 1.02 + share * 0.24 : Math.sqrt(share) * 0.97;
    const at: Point = [
      x + Math.sin(angle) * reach * wide,
      astray ? y + 0.013 : y + over(reach) * tall + 0.035,
      z + Math.cos(angle) * reach * wide * DEEP,
    ];
    if (i % 11 === 5 && !astray)
      kit.shape(GEM, 'glow', lit(GEMS[i % 3], 1.15), at, [0.075, 0.085, 0.075], [tilt * 1.4, angle, tilt]);
    else
      kit.shape(
        kit.fine && y < 5 ? COIN : FAR_COIN,
        'trim',
        tinted(GOLD, 0.95 + tone * 0.5),
        at,
        [0.105, 0.105, 0.105],
        astray ? [0, angle, 0] : [tilt * 1.1 + 0.2, angle, tilt * 0.7]
      );
    if (kit.fine && i % 7 === 0)
      kit.shape(BULB, 'glow', lit(0xffe08a, 1.8), [at[0], at[1] + 0.05, at[2]], [0.012, 0.045, 0.012]);
  }
}

const CUP = [
  [0, 0],
  [0.17, 0],
  [0.175, 0.02],
  [0.09, 0.05],
  [0.035, 0.09],
  [0.034, 0.17],
  [0.062, 0.2],
  [0.034, 0.235],
  [0.045, 0.27],
  [0.14, 0.32],
  [0.185, 0.42],
  [0.2, 0.56],
  [0.212, 0.575],
  [0.196, 0.58],
  [0.172, 0.43],
  [0.12, 0.35],
  [0, 0.33],
] as const;

function goblet(kit: StreetKit, [x, y, z]: Point, lean: number) {
  kit.within(new THREE.Matrix4().makeRotationZ(lean).setPosition(x, y, z), () => {
    kit.shape(turned('bank goblet', CUP, kit.fine ? 14 : 7), 'trim', GOLD, [0, 0, 0], WHOLE);
    if (!kit.fine) return;
    for (let k = 0; k < 6; k++) {
      const turn = (k / 6) * Math.PI * 2;
      kit.shape(
        BULB,
        'glow',
        lit(GEMS[k % 3], 0.9),
        [Math.sin(turn) * 0.19, 0.47, Math.cos(turn) * 0.19],
        [0.024, 0.032, 0.024]
      );
    }
  });
}

const [CHEST_WOOD, IRON] = [0x6b4228, 0x3a3540];

const VAULTED = (() => {
  const [steps, inner] = [8, 0.86];
  const arc = (r: number) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const turn = (i / steps) * Math.PI;
      return new THREE.Vector2(-Math.cos(turn) * r, Math.sin(turn) * r * 0.82);
    });
  const profile = new THREE.Shape([...arc(1), ...arc(inner).reverse()]);
  return new THREE.ExtrudeGeometry(profile, { depth: 1, bevelEnabled: false })
    .rotateY(Math.PI / 2)
    .translate(-0.5, 0, 0);
})();
const LID_END = new THREE.ShapeGeometry(new THREE.Shape().absellipse(0, 0, 1, 0.82, 0, Math.PI, false, 0), 8);

function chest(kit: StreetKit, x: number, z: number, yaw: number) {
  const [w, h, d] = [1.3, 0.62, 0.78];
  kit.at(x, 0.02, z, yaw, () => {
    if (kit.fine) {
      for (let i = 0; i < 4; i++)
        kit.shape(
          bevelled(w, h / 4 - 0.006, d, 0.012),
          'trim',
          darker(CHEST_WOOD, 0.82 + (i % 2) * 0.16),
          [0, (i + 0.5) * (h / 4), 0],
          WHOLE
        );
    } else kit.box('trim', CHEST_WOOD, [0, 0, 0], [w, h, d]);
    for (const at of [-0.6, 0, 0.6]) kit.box('trim', IRON, [at, 0, 0], [0.09, h + 0.025, d + 0.05]);
    if (kit.fine)
      for (const at of [-0.6, 0.6])
        for (const y of [0.1, 0.32, 0.53]) kit.ball('trim', 0x6a6672, [at, y, d / 2 + 0.03], [0.02, 0.02, 0.014]);
    kit.box('trim', GOLD, [0, 0.36, d / 2], [0.2, 0.24, 0.05]);
    kit.shape(DISC, 'trim', 0x1c1208, [0, 0.5, d / 2 + 0.052], [0.022, 0.03, 1]);
    kit.shape(FINE_RING, 'trim', GOLD, [0, 0.37, d / 2 + 0.05], [0.055, 0.06, 0.12]);
    kit.within(new THREE.Matrix4().makeRotationX(-1.12).setPosition(0, h + 0.03, -d / 2), () => {
      const middle: Point = [0, 0, d / 2];
      kit.shape(VAULTED, 'trim', CHEST_WOOD, middle, [w, d / 2, d / 2]);
      for (const at of [-0.6, 0, 0.6])
        kit.shape(VAULTED, 'trim', IRON, [at, 0, d / 2], [0.09, d / 2 + 0.022, d / 2 + 0.022]);
      for (const side of [-1, 1])
        for (const face of [-1, 1])
          kit.shape(
            LID_END,
            'trim',
            darker(CHEST_WOOD, 0.8),
            [side * (w / 2 - 0.03), 0, d / 2],
            [d / 2, d / 2, 1],
            [0, face * (Math.PI / 2), 0]
          );
    });
  });
}

const LANDINGS = [
  { x: -8.1, z: -22.6, size: [1.7, 1.5] },
  { x: 8.1, z: -22.6, size: [1.9, 1.75] },
] as const;

/** Gold under the dragon, and what has slid off the roof so far. */
export function hoard({ kit, group, keep, fine }: Stage) {
  const luck = fine ? kit.extra : makeRng(17);
  const near = fine ? ([22, 8] as const) : ([11, 4] as const);
  const mounds: THREE.BufferGeometry[] = [];
  const heap = (at: Point, size: Size, coins: number, grain = near) => {
    mounds.push(mound(at, size, grain));
    loose(kit, luck, at, size, fine ? coins : Math.round(coins / 4));
  };
  for (const [x, y, wide, tall] of [
    [-1.75, 15.4, 1.2, 0.75],
    [1.65, 15.4, 1, 0.65],
  ]) {
    const { x: at, y: up, z } = leant(x, y, -24.5);
    heap([at, up, z], [wide, tall], 22, [11, 4]);
  }
  for (const { x, z, size } of LANDINGS) heap([x, 0.02, z], size, 58);
  heap([10.4, 0.02, -23.4], [1.1, 0.8], 20);
  heap([6.4, 0.02, -20.3], [0.6, 0.3], 10, [11, 4]);
  chest(kit, 9.9, -22, -0.35);
  mounds.push(mound([9.9, 0.54, -22], [0.56, 0.4], [14, 4]));
  loose(kit, luck, [9.9, 0.54, -22], [0.45, 0.36], fine ? 9 : 3);
  goblet(kit, [7.4, 1.42, -21.9], 0.45);
  goblet(kit, [-8.4, 1.18, -21.8], -0.5);
  const map = keep(paintTexture(TILE.pixels, TILE.pixels, coinage));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const gold = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: map,
    bumpScale: 2.4,
    metalness: 0.35,
    roughness: 0.4,
  });
  gold.userData.surface = 'none';
  const heaps = new THREE.Mesh(mergeGeometries(mounds), gold);
  for (const each of mounds) each.dispose();
  heaps.name = 'gold-heaps';
  heaps.receiveShadow = true;
  group.add(heaps);
}

/** Coins that slide down the gable and drop on the heaps. One drawing call. */
export function goldSlide(group: THREE.Group, fine: boolean) {
  const count = fine ? 90 : 30;
  const coins = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.17, 0.17, 0.045, fine ? 10 : 6),
    new THREE.MeshStandardMaterial({ color: 0xffc24a, metalness: 0.35, roughness: 0.3, emissive: 0x8a4a08 }),
    count
  );
  coins.name = 'gold-slide';
  coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coins.frustumCulled = false;
  group.add(coins);
  const rng = makeRng(493);
  const lots = Array.from({ length: count }, (_, i) => ({
    side: i % 2,
    from: rng(),
    pace: 0.8 + rng() * 0.4,
    off: rng() - 0.5,
  }));
  const coin = new THREE.Object3D();
  const [SLIDE, DROP] = [0.62, 1.55];
  return (t: number) => {
    lots.forEach(({ side, from, pace, off }, i) => {
      const { x: landing, z: out, size } = LANDINGS[side];
      const way = Math.sign(landing);
      const share = (from + (t * pace) / 5.2) % 1;
      const roof = leant(way * 7.35, 13.62, -24.1);
      if (share < SLIDE) {
        const down = (share / SLIDE) ** 1.5;
        coin.position.copy(leant(way * (1.2 + down * 6.15), 15.84 - down * 2.2, -24.1 + off * 0.5));
        coin.position.y += Math.abs(Math.sin(share * 60 + i)) * 0.12;
      } else {
        const fall = (share - SLIDE) / (1 - SLIDE);
        const drop = Math.min(1, (fall * DROP) ** 2);
        coin.position.set(
          roof.x + (landing + off * 1.6 - roof.x) * Math.min(1, fall * DROP),
          roof.y + (size[1] * 0.9 - roof.y) * drop,
          roof.z + (out + off * 0.6 - roof.z) * Math.min(1, fall * DROP)
        );
      }
      coin.rotation.set(share * 40 + i, i * 1.3, share * 27);
      coin.updateMatrix();
      coins.setMatrixAt(i, coin.matrix);
    });
    coins.instanceMatrix.needsUpdate = true;
  };
}
