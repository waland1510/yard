import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { lathed } from '../lathe';
import { markRestless } from '../mesh-flags';
import { makeRng } from '../rng';
import { crescent, star } from '../stagecraft/camden-market-signs';
import type { Ctx } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const [WIDE, LONG] = [1.25, 2.1];
const [ACROSS, ALONG] = [6, 16];

const DYES = [
  ['#8a1f2e', '#e2b660', '#1f2b55', '#f0dcb0'],
  ['#1f3c78', '#e8c06a', '#7a1f38', '#efe0bc'],
  ['#1f5a4c', '#e2b660', '#6a2440', '#f0dcb0'],
  ['#5a2a78', '#ecc672', '#1c4a58', '#f3e2ba'],
] as const;

function rug(ctx: Ctx, w: number, h: number, [field, gold, border, cream]: readonly string[], seed: number) {
  const rng = makeRng(seed);
  const fringe = h * 0.055;
  ctx.fillStyle = cream;
  for (let x = 2; x < w - 2; x += 7) {
    ctx.fillRect(x, 0, 4, fringe + 4);
    ctx.fillRect(x, h - fringe - 4, 4, fringe + 4);
  }
  const frame = (inset: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.fillRect(inset, fringe + inset, w - inset * 2, h - (fringe + inset) * 2);
  };
  frame(0, gold);
  frame(7, border);
  frame(34, gold);
  frame(39, field);
  ctx.fillStyle = gold;
  for (let y = fringe + 26; y < h - fringe - 16; y += 29) for (const x of [20, w - 20]) star(ctx, x, y, 9, 4);
  for (let x = 46; x < w - 30; x += 28) for (const y of [fringe + 20, h - fringe - 20]) star(ctx, x, y, 8, 4);
  const [mx, my] = [w / 2, h / 2];
  for (const [colour, rx, ry] of [
    [gold, 0.33, 0.27],
    [border, 0.305, 0.25],
    [gold, 0.2, 0.165],
    [field, 0.18, 0.148],
  ] as const) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) {
      const angle = (i / 48) * Math.PI * 2;
      const lobe = 1 + 0.09 * Math.cos(angle * 8);
      ctx.lineTo(mx + Math.cos(angle) * w * rx * lobe, my + Math.sin(angle) * h * ry * lobe);
    }
    ctx.fill();
  }
  ctx.fillStyle = cream;
  if (seed % 2) crescent(ctx, mx, my, w * 0.1, 1);
  else star(ctx, mx, my, w * 0.13, 8);
  ctx.fillStyle = gold;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    star(ctx, mx + sx * w * 0.24, my + sy * h * 0.31, 16, 6);
    for (let i = 0; i < 9; i++)
      star(ctx, mx + sx * w * (0.06 + rng() * 0.25), my + sy * h * (0.24 + rng() * 0.13), 3 + rng() * 3, 4);
  }
}

export interface Berth {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Tips the far end up, so that the pattern shows. */
  tip: number;
  roll: number;
}

const DISPLAY: readonly (Omit<Berth, 'roll'> & { dye: number; ripple: number })[] = [
  { x: -8.75, y: 1.78, z: -12.3, yaw: 0.2, tip: 1.36, dye: 1, ripple: 0.035 },
  { x: -7.2, y: 1.9, z: -12.45, yaw: 0.1, tip: 1.36, dye: 0, ripple: 0.035 },
  { x: -5.65, y: 1.78, z: -12.3, yaw: 0, tip: 1.36, dye: 3, ripple: 0.035 },
  { x: -5.95, y: 1.36, z: -10.15, yaw: 0.75, tip: 0.42, dye: 2, ripple: 0.07 },
];

const bob = (t: number, i: number) => 0.07 * Math.sin(t * 1.1 + i * 1.9);

/** The customer who tries before buying sits here. */
export const trial = (t: number): Berth => ({
  x: -8.0,
  y: 1.12 + 0.09 * Math.sin(t * 0.9),
  z: -10.0,
  yaw: 0.85 + 0.12 * Math.sin(t * 0.5),
  tip: 0.1 + 0.05 * Math.sin(t * 0.9 + 1),
  roll: 0.05 * Math.sin(t * 0.7),
});

/** Round and round over the square, in front of the roofs and behind the lamps. */
export const flight = (t: number): Berth => {
  const a = t * 0.36 + 2.3;
  const [dx, dz] = [Math.cos(a) * 9.5, -Math.sin(a) * 2.6];
  return {
    x: Math.sin(a) * 9.5,
    y: 8.2 + 0.75 * Math.sin(a * 2),
    z: -13.6 + Math.cos(a) * 2.6,
    yaw: Math.atan2(dx, dz),
    tip: 0.12 * Math.cos(a * 2),
    roll: -0.22,
  };
};

function weave(count: number, dyes: readonly number[]) {
  const [positions, normals, uvs, order]: number[][] = [[], [], [], []];
  for (let i = 0; i < count; i++) {
    const first = positions.length / 3;
    for (let row = 0; row <= ALONG; row++)
      for (let col = 0; col <= ACROSS; col++) {
        positions.push(0, 0, 0);
        normals.push(0, 1, 0);
        uvs.push((dyes[i] + 0.004 + (col / ACROSS) * 0.992) / DYES.length, 1 - row / ALONG);
      }
    for (let row = 0; row < ALONG; row++)
      for (let col = 0; col < ACROSS; col++) {
        const a = first + row * (ACROSS + 1) + col;
        order.push(a, a + ACROSS + 1, a + 1, a + 1, a + ACROSS + 1, a + ACROSS + 2);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(order);
  return geometry;
}

function rolls(kit: StreetKit) {
  const spiral = lathed(
    [
      [0.02, 0],
      [0.17, 0],
      [0.18, 0.03],
      [0.18, 1.2],
      [0.17, 1.23],
      [0.02, 1.23],
    ],
    kit.fine ? 14 : 8
  );
  const stack = [
    [-0.2, 0.18, 0, 0x8a1f2e],
    [0.2, 0.18, 0, 0x1f3c78],
    [0, 0.5, 0, 0x1f5a4c],
  ] as const;
  kit.at(-4.75, 0.066, -11.6, 0.35, () => {
    for (const [x, y, z, colour] of stack) {
      kit.shape(spiral, 'solid', colour, [x, y, z - 0.6], [1, 1, 1], [Math.PI / 2, 0, 0]);
      for (const along of [-0.5, 0, 0.5])
        kit.shape(spiral, 'solid', 0xe2b660, [x, y, z + along], [1.03, 0.05, 1.03], [Math.PI / 2, 0, 0]);
    }
  });
  spiral.dispose();
}

export function flyingCarpets({ kit, group, fine, keep, onTick }: Stage) {
  rolls(kit);
  const cloth = new THREE.MeshStandardMaterial({
    map: keep(
      paintTexture(1024, 512, (ctx) => {
        DYES.forEach((dyes, i) => {
          ctx.save();
          ctx.translate(i * 256, 0);
          rug(ctx, 256, 512, dyes, 60 + i);
          ctx.restore();
        });
      })
    ),
    alphaTest: 0.5,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  cloth.userData.surface = 'none';
  const count = DISPLAY.length + 2;
  const mesh = new THREE.Mesh(weave(count, [...DISPLAY.map(({ dye }) => dye), 1, 0]), cloth);
  mesh.name = 'flying-carpets';
  mesh.castShadow = fine;
  mesh.frustumCulled = false;
  markRestless(mesh);
  group.add(mesh);
  const { position, normal } = mesh.geometry.attributes;
  const [turn, at, up] = [new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  const lay = (i: number, { x, y, z, yaw, tip, roll }: Berth, t: number, ripple: number) => {
    turn.setFromEuler(new THREE.Euler(tip, yaw, roll, 'YXZ'));
    let vertex = i * (ALONG + 1) * (ACROSS + 1);
    for (let row = 0; row <= ALONG; row++)
      for (let col = 0; col <= ACROSS; col++) {
        const [u, v] = [col / ACROSS - 0.5, row / ALONG - 0.5];
        const phase = v * 7.5 + t * 3.1 + i * 2 + u * 1.2;
        const reach = ripple * (0.35 + 2.6 * v * v);
        at.set(u * WIDE, reach * Math.sin(phase) + 0.35 * ripple * Math.cos(u * 6 + t * 2), v * LONG);
        up.set(0, 1, (-reach * 7.5 * Math.cos(phase)) / LONG).normalize();
        at.applyQuaternion(turn);
        up.applyQuaternion(turn);
        position.setXYZ(vertex, at.x + x, at.y + y, at.z + z);
        normal.setXYZ(vertex++, up.x, up.y, up.z);
      }
  };
  onTick((t) => {
    DISPLAY.forEach((berth, i) => {
      lay(i, { ...berth, y: berth.y + bob(t, i), roll: 0.03 * Math.sin(t * 0.8 + i) }, t, berth.ripple);
    });
    lay(DISPLAY.length, trial(t), t, 0.035);
    lay(DISPLAY.length + 1, flight(t), t * 2, 0.05);
    position.needsUpdate = true;
    normal.needsUpdate = true;
  });
}
