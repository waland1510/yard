import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { darker, WHOLE } from '../court-kit';
import { markRestless } from '../mesh-flags';
import { makeRng } from '../rng';
import { crescent, star } from '../stagecraft/camden-market-signs';
import type { Ctx } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import { type Hulk, solidly } from '../throng';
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
  ctx.strokeStyle = ctx.fillStyle = cream;
  ctx.lineWidth = 1.5;
  for (let x = 5; x < w - 2; x += 9.4)
    for (const [edge, way] of [
      [fringe, -1],
      [h - fringe, 1],
    ]) {
      ctx.beginPath();
      ctx.arc(x, edge + way * 4.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      for (const splay of [-3.2, -1.2, 1, 3]) {
        ctx.beginPath();
        ctx.moveTo(x, edge - way * 2);
        ctx.quadraticCurveTo(x, edge + way * 8, x + splay, edge + way * (fringe - 2 - Math.abs(splay)));
        ctx.stroke();
      }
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
  for (let y = fringe; y < h - fringe; y += 2) {
    ctx.fillStyle = `rgba(${y % 4 < 2 ? '0,0,0' : '255,240,210'},${0.05 + rng() * 0.07})`;
    ctx.fillRect(0, y, w, 1);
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
  { x: -6.25, y: 1.36, z: -9.85, yaw: 0.75, tip: 0.42, dye: 2, ripple: 0.07 },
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

const [TURNS, CORE, PITCH, PILE] = [2.8, 0.035, 0.05, 0.036];
const ROLLED = CORE + PITCH * TURNS + PILE / 2;

function rolledUp(long: number, sides: number) {
  const [spots, tones, faces]: number[][] = [[], [], []];
  const quad = (corners: readonly (readonly [number, number, number])[], tone: number) => {
    const first = spots.length / 3;
    for (const corner of corners) {
      spots.push(...corner);
      tones.push(tone, tone, tone);
    }
    faces.push(first, first + 2, first + 1, first, first + 3, first + 2);
  };
  const steps = Math.round(TURNS * sides);
  const at = (i: number, out: number, z: number) => {
    const angle = -0.9 - (i / sides) * Math.PI * 2;
    const r = CORE + (PITCH * i) / sides + out * PILE;
    return [Math.cos(angle) * r, Math.sin(angle) * r, z] as const;
  };
  for (let i = 0; i < steps; i++) {
    for (const [from, to, tone] of [
      [-0.5, 0.12, 1],
      [0.12, 0.5, 0.42],
    ] as const) {
      quad([at(i, to, long / 2), at(i + 1, to, long / 2), at(i + 1, from, long / 2), at(i, from, long / 2)], tone);
      quad([at(i + 1, to, -long / 2), at(i, to, -long / 2), at(i, from, -long / 2), at(i + 1, from, -long / 2)], tone);
    }
    if (i < steps - sides) continue;
    quad([at(i, 0.5, -long / 2), at(i + 1, 0.5, -long / 2), at(i + 1, 0.5, long / 2), at(i, 0.5, long / 2)], 0.62);
  }
  quad(
    [at(steps, 0.5, -long / 2), at(steps, -0.5, -long / 2), at(steps, -0.5, long / 2), at(steps, 0.5, long / 2)],
    0.8
  );
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  made.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  made.setIndex(faces);
  made.computeVertexNormals();
  return made;
}

function rolls(kit: StreetKit) {
  const roll = rolledUp(1.24, kit.fine ? 16 : 8);
  const tie = new THREE.TorusGeometry(ROLLED + 0.004, 0.008, 4, kit.fine ? 18 : 9);
  const [low, high] = [ROLLED, ROLLED * 2.72];
  kit.at(-4.75, 0.066, -11.6, 0.35, () => {
    for (const [x, y, along, colour] of [
      [-ROLLED - 0.004, low, 0, 0x8a1f2e],
      [ROLLED + 0.004, low, 0.05, 0x1f3c78],
      [0, high, -0.04, 0x1f5a4c],
    ] as const) {
      kit.shape(roll, 'solid', darker(colour, 1.25), [x, y, along], WHOLE, [0, 0, x * 4]);
      for (const z of [-0.42, 0.42]) kit.shape(tie, 'solid', 0xe2b660, [x, y, along + z], WHOLE);
    }
  });
  roll.dispose();
  tie.dispose();
}

function inTheWay(group: THREE.Group): { hulks: Hulk[]; tried: THREE.Object3D } {
  const place = ({ x, y, z, yaw }: Omit<Berth, 'roll'>) => {
    const holder = new THREE.Object3D();
    holder.position.set(x, y, z);
    holder.rotation.y = yaw;
    group.add(holder);
    return holder;
  };
  const table = [-0.36, 0.36].flatMap((across) => [-0.68, 0, 0.68].map((along) => [across, -0.4, along] as const));
  const hulks = DISPLAY.map((berth): Hulk => {
    const holder = place(berth);
    return berth.tip > 1
      ? { of: holder, at: [-0.45, -0.15, 0.15, 0.45].map((x) => [x, -1.05, 0] as const), wide: 0.2, tall: 2.1 }
      : { of: holder, at: table, wide: 0.3, tall: 0.9 };
  });
  const tried = place(trial(0));
  hulks.push({ of: tried, at: table, wide: 0.3, tall: 1.5 });
  return { hulks, tried };
}

export function flyingCarpets({ kit, group, fine, keep, onTick }: Stage) {
  rolls(kit);
  const cloth = new THREE.MeshStandardMaterial({
    map: keep(
      paintTexture(fine ? 2048 : 1024, fine ? 1024 : 512, (ctx) => {
        if (fine) ctx.scale(2, 2);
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
  const { hulks, tried } = inTheWay(group);
  const settle = solidly(group, hulks);
  onTick((t) => {
    const { x, y, z, yaw } = trial(t);
    tried.position.set(x, y, z);
    tried.rotation.y = yaw;
    settle();
    DISPLAY.forEach((berth, i) => {
      lay(i, { ...berth, y: berth.y + bob(t, i), roll: 0.03 * Math.sin(t * 0.8 + i) }, t, berth.ripple);
    });
    lay(DISPLAY.length, trial(t), t, 0.035);
    lay(DISPLAY.length + 1, flight(t), t * 2, 0.05);
    position.needsUpdate = true;
    normal.needsUpdate = true;
  });
}
