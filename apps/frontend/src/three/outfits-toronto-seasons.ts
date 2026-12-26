import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { type Grain, Sculpt } from './figure-sculpt';
import type { Gesture, Wearer } from './outfit-kit';
import { sinking, turned } from './outfits-seasons';
import { raccoonHead } from './outfits-toronto-raccoon';

const FLAT = Math.PI / 2;
const SIDES = [-1, 1] as const;

/** A quilted tube: one fat ring on top of another. */
function quilted(grain: Grain, rings: readonly (readonly [radius: number, height: number])[], fat: number) {
  const steps = grain === 'near' ? 5 : 3;
  const outline = rings.flatMap(([radius, height], i) =>
    Array.from({ length: steps }, (_, step) => {
      const angle = -FLAT + (step / (steps - (i === rings.length - 1 ? 1 : 0))) * Math.PI;
      return [radius + Math.cos(angle) * fat, height + Math.sin(angle) * fat * 1.5] as const;
    })
  );
  return turned(grain, [[0, outline[0][1]], ...outline, [0, outline[outline.length - 1][1]]]);
}

/** It is minus twenty and he has been through the whole coat rack. */
export function fourCoats(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, elbows, gait, paint, put, dressLegs, dressArms } = wearer;
  const { wag } = raccoonHead(wearer, { ear: [0.176, 0.045], root: [0, 0.62, -0.26] });
  const [red, blue, gold, plum] = [0xc8322e, 0x2f5f9e, 0xe5a92c, 0x6d3f7d].map((colour) =>
    paint(colour, { roughness: 0.55, weave: 'smooth' })
  );
  const wool = paint(0x1f5a4a, { roughness: 0.95 });
  const cream = paint(0xf4ead6, { roughness: 0.95 });
  const steel = paint(0xc2c8cc, { roughness: 0.3, metalness: 0.7 });
  put(
    torso,
    quilted(
      grain,
      [
        [0.3, 0.92],
        [0.325, 1.04],
        [0.33, 1.16],
        [0.31, 1.28],
        [0.265, 1.39],
      ],
      0.042
    ),
    red
  );
  put(torso, quilted(grain, [[0.3, 0.8]], 0.045), blue);
  put(torso, quilted(grain, [[0.285, 0.69]], 0.042), gold);
  put(torso, quilted(grain, [[0.265, 0.59]], 0.04), plum);
  for (const [i, cloth] of [red, blue, gold, plum].entries())
    put(torso, new THREE.TorusGeometry(0.205 - i * 0.021, 0.034, 9, 30), cloth, {
      at: [0, 1.445 + i * 0.027, 0.014],
      turn: [FLAT - 0.12, 0, 0],
    });
  put(torso, new THREE.BoxGeometry(0.018, 0.46, 0.02), steel, { at: [0, 1.14, 0.366], turn: [-0.03, 0, 0] });

  put(hat, new THREE.SphereGeometry(0.168, 26, 14, 0, Math.PI * 2, 0, FLAT), wool, {
    at: [0, 0.075, -0.015],
    size: [1, 1.05, 1],
  });
  put(hat, new THREE.TorusGeometry(0.163, 0.031, 10, 30), cream, { at: [0, 0.085, -0.015], turn: [FLAT, 0, 0] });
  put(hat, new THREE.IcosahedronGeometry(0.062, grain === 'near' ? 2 : 1), cream, { at: [0, 0.285, -0.015] });

  dressLegs({ thigh: plum, shoe: paint(0x2a2321, { roughness: 0.6 }), radius: 0.088, flare: 0.085 });
  dressArms({ sleeve: red, hand: wool, radius: 0.098, splay: 0.62, bend: 0.16 });
  for (const arm of arms) arm.position.x *= 1.24;
  for (const elbow of elbows)
    put(elbow, new THREE.TorusGeometry(0.06, 0.026, 8, 18), blue, { at: [0, -0.21, 0], turn: [FLAT, 0, 0] });
  for (const side of SIDES)
    put(torso, new THREE.SphereGeometry(0.115, 16, 10), red, { at: [side * 0.235, 1.35, 0], size: [1, 0.9, 0.95] });
  Object.assign(gait, { stride: 0.28, swing: [0.12, 0.12], bounce: 0.05 });
  return (amount) => {
    const waddle = Math.sin(amount * Math.PI * 3) * 0.06;
    torso.rotation.z = waddle;
    head.rotation.z = -waddle * 1.6;
    hat.position.y = 0.05 * amount;
    arms.forEach((arm, i) => {
      arm.rotation.z = (i ? 1 : -1) * (0.62 + 0.4 * amount);
    });
    wag(amount);
  };
}

/** Peak bloom, for as long as nobody asks why the tree is eating. */
export function cherryTree(wearer: Wearer): Gesture {
  const { grain, torso, head, elbows, part, gait, paint, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { root: [0, 0.68, -0.2] });
  const bark = paint(0x6b4a3a, { roughness: 1, bothSides: true });
  const ring = paint(0x4b3226, { roughness: 1 });
  const pinks = [0xf7b3cb, 0xfbd3e0, 0xf08fb2].map((colour) => paint(colour, { roughness: 0.85, weave: 'smooth' }));
  const straw = paint(0xb08a4e, { roughness: 1 });
  const robin = paint(0x7b5a44, { roughness: 0.8 });
  const breast = paint(0xe0672c, { roughness: 0.8 });
  put(
    torso,
    turned(
      grain,
      [
        [0.36, 0.3],
        [0.285, 0.42],
        [0.24, 0.62],
        [0.215, 0.95],
        [0.22, 1.25],
        [0.2, 1.42],
        [0.11, 1.52],
      ],
      7,
      0.11
    ),
    bark
  );
  put(torso, new THREE.TorusGeometry(0.052, 0.014, 8, 20), ring, { at: [0.07, 1.06, 0.212], size: [0.8, 1.2, 1] });
  put(torso, new THREE.SphereGeometry(0.046, 14, 9), ring, { at: [0.07, 1.06, 0.203], size: [0.8, 1.2, 0.35] });
  const puff = (parent: THREE.Object3D, at: readonly [number, number, number], size: number, i: number) =>
    put(parent, new THREE.IcosahedronGeometry(size, grain === 'near' ? 2 : 1), pinks[i % 3], {
      at,
      turn: [i, i * 2.1, 0],
    });
  const crown = part(head);
  for (let i = 0; i < 13; i++) {
    const angle = 0.92 + (i / 12) * (Math.PI * 2 - 1.84);
    puff(crown, [Math.sin(angle) * 0.255, 0.04 + 0.05 * Math.sin(i * 2.3), Math.cos(angle) * 0.24 - 0.05], 0.105, i);
  }
  for (let i = 0; i < 9; i++) {
    const angle = i * 0.7;
    puff(crown, [Math.sin(angle) * 0.19, 0.235 + 0.03 * (i % 2), Math.cos(angle) * 0.15 - 0.05], 0.108, i + 1);
  }
  for (const [i, x] of [-0.08, 0.07].entries()) puff(crown, [x, 0.33, -0.06], 0.105, i);
  put(crown, new THREE.TorusGeometry(0.066, 0.026, 8, 18), straw, { at: [0.015, 0.435, -0.05], turn: [FLAT, 0, 0] });
  put(crown, new THREE.SphereGeometry(0.047, 14, 10), robin, { at: [0.015, 0.475, -0.05], size: [0.9, 1, 1.15] });
  put(crown, new THREE.SphereGeometry(0.035, 12, 8), breast, { at: [0.015, 0.472, -0.018], size: [0.9, 1, 0.75] });
  put(crown, new THREE.ConeGeometry(0.01, 0.03, 6), straw, { at: [0.015, 0.492, 0.022], turn: [FLAT, 0, 0] });

  dressLegs({ thigh: ring, shoe: paint(0x3a2a20, { roughness: 0.9 }) });
  dressArms({ sleeve: bark, hand: fur.paw, radius: 0.045, splay: 0.78, bend: 0.62 });
  elbows.forEach((elbow, side) => {
    for (const [i, [x, y, z]] of [
      [0.05, -0.06, 0.03],
      [-0.055, -0.13, 0.01],
      [0.04, -0.19, -0.05],
    ].entries())
      puff(elbow, [x, y, z], 0.062, i + side);
  });
  Object.assign(gait, { stride: 0.34, swing: [0.18, 0.18], bounce: 0.05 });
  return (amount) => {
    crown.rotation.z = Math.sin(amount * Math.PI * 4) * 0.05;
    elbows.forEach((elbow) => {
      elbow.rotation.x = -0.62 - 0.7 * amount;
    });
    wag(amount);
  };
}

/** Nobody in this city has ever questioned a cone. */
export function trafficCone(wearer: Wearer): Gesture {
  const { grain, torso, hat, arms, gait, paint, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { ear: [0.15, 0.06], root: [0, 0.6, -0.3] });
  const orange = paint(0xf2600f, { roughness: 0.42, weave: 'smooth' });
  const band = paint(0xf3f5f6, { roughness: 0.25, glow: 0.18, glowColor: 0xffffff });
  const base = paint(0x1c1d20, { roughness: 0.8 });
  const round = grain === 'near' ? 36 : 18;
  const [FOOT, TOP, WIDE, NARROW] = [0.38, 1.53, 0.39, 0.125];
  const at = (y: number) => WIDE + ((NARROW - WIDE) * (y - FOOT)) / (TOP - FOOT);
  const slice = (from: number, to: number, out: number) =>
    new THREE.CylinderGeometry(at(to) + out, at(from) + out, to - from, round, 1, true);
  put(torso, new THREE.CylinderGeometry(NARROW, WIDE, TOP - FOOT, round), orange, { at: [0, (FOOT + TOP) / 2, 0] });
  for (const [from, to] of [
    [0.62, 0.82],
    [1.04, 1.19],
  ])
    put(torso, slice(from, to, 0.006), band, { at: [0, (from + to) / 2, 0] });
  put(torso, new THREE.BoxGeometry(0.9, 0.06, 0.9), base, { at: [0, FOOT, 0] });
  put(torso, new THREE.BoxGeometry(0.84, 0.03, 0.84), orange, { at: [0, FOOT + 0.04, 0] });
  const notice = paintTexture(256, 160, (ctx) => {
    ctx.fillStyle = '#f8c62c';
    ctx.fillRect(0, 0, 256, 160);
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#17181b';
    ctx.strokeRect(9, 9, 238, 142);
    ctx.fillStyle = '#17181b';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 40px Helvetica, Arial, sans-serif';
    ctx.fillText('BACK BY', 128, 54, 212);
    ctx.fillText('SPRING', 128, 106, 212);
  });
  put(torso, new THREE.PlaneGeometry(0.21, 0.131), paint(0xffffff, { picture: notice, roughness: 0.6 }), {
    at: [0, 0.93, at(0.93) + 0.012],
    turn: [-0.225, 0, -0.04],
  });

  put(hat, new THREE.CylinderGeometry(0.022, 0.128, 0.3, round), orange, { at: [0, 0.27, -0.01] });
  put(hat, new THREE.CylinderGeometry(0.072, 0.1, 0.07, round, 1, true), band, {
    at: [0, 0.245, -0.01],
    size: [1.04, 1, 1.04],
  });
  put(hat, new THREE.CylinderGeometry(0.175, 0.18, 0.022, 4, 1), base, {
    at: [0, 0.118, -0.01],
    turn: [0, FLAT / 2, 0],
  });

  const sleeve = paint(0x7f7a78, { weave: 'hair' });
  dressLegs({ thigh: sleeve, shoe: paint(0x2b2529, { roughness: 0.7 }), flare: 0.05 });
  dressArms({ sleeve, hand: fur.paw, splay: 0.44, bend: 0.3, radius: 0.054 });
  for (const arm of arms) arm.position.set(arm.position.x * 0.92, 1.34, 0);
  Object.assign(gait, { stride: 0.32, swing: [0.4, 0.4], bounce: 0.05 });
  const sink = sinking(wearer, 0.35);
  return (amount) => {
    sink(amount);
    arms.forEach((arm, i) => {
      arm.rotation.z = (i ? 1 : -1) * (0.44 - 0.26 * amount);
    });
    wag(amount);
  };
}

function gourd(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [20, 72] : [10, 32];
  return new Sculpt()
    .sheet(rows, columns, (r, c) => {
      const up = (r / (rows - 1)) * Math.PI - FLAT;
      const angle = (c / columns) * Math.PI * 2;
      const rib = 1 - 0.075 * Math.abs(Math.cos(angle * 4.5)) ** 5;
      const wide = 0.43 * Math.cos(up) ** 0.72 * rib;
      return { x: Math.sin(angle) * wide, y: 0.98 + Math.sin(up) * 0.37, z: Math.cos(angle) * wide };
    })
    .finish();
}

/** He ate the inside himself. */
export function pumpkin(wearer: Wearer): Gesture {
  const { grain, torso, hat, arms, gait, paint, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { ear: [0.162, 0.05], lift: -0.085, root: [0, 0.76, -0.34] });
  const skin = paint(0xe8761a, { roughness: 0.5, weave: 'smooth' });
  const stalk = paint(0x5e7a34, { roughness: 0.85 });
  const leaf = paint(0x4c7a30, { roughness: 0.7, bothSides: true, weave: 'smooth' });
  const candle = paint(0xffc24a, { glow: 1.5, glowColor: 0xffa62b, bothSides: true });
  put(torso, gourd(grain), skin);
  put(torso, new THREE.TorusGeometry(0.15, 0.036, 9, 26), leaf, { at: [0, 1.395, 0], turn: [FLAT, 0, 0] });
  for (let i = 0; i < 7; i++) {
    const angle = i * 0.9;
    put(torso, new THREE.ConeGeometry(0.066, 0.17, 4), leaf, {
      at: [Math.sin(angle) * 0.215, 1.36, Math.cos(angle) * 0.215],
      turn: [Math.cos(angle) * 1.95, 0, -Math.sin(angle) * 1.95],
      size: [1, 1, 0.5],
    });
  }
  const carve = (points: readonly (readonly [number, number])[]) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const cut = new THREE.ShapeGeometry(shape);
    const at = cut.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      const [x, y] = [at.getX(i), at.getY(i)];
      const wide = 0.43 * Math.cos(Math.asin((y - 0.98) / 0.37)) ** 0.72;
      at.setZ(i, Math.sqrt(Math.max(0, wide * wide - x * x)) + 0.012);
    }
    cut.computeVertexNormals();
    put(torso, cut, candle);
  };
  for (const side of SIDES)
    carve([
      [side * 0.075, 1.045],
      [side * 0.19, 1.075],
      [side * 0.125, 1.16],
    ]);
  carve([
    [-0.03, 0.975],
    [0.03, 0.975],
    [0, 1.025],
  ]);
  const lip = (x: number) => 0.925 - 0.055 * Math.cos((x * Math.PI) / 0.44);
  const gape = (x: number) => 0.078 * Math.sqrt(Math.max(0, Math.cos((x * Math.PI) / 0.44)));
  for (let i = 0; i < 11; i++) {
    const [from, to] = [-0.22 + i * 0.04, -0.18 + i * 0.04];
    const [above, below] = [i === 3 || i === 7 ? 0.032 : 0, i === 5 ? 0.034 : 0];
    carve([
      [from, lip(from) - gape(from) + below],
      [to, lip(to) - gape(to) + below],
      [to, lip(to) - above],
      [from, lip(from) - above],
    ]);
  }

  put(hat, new THREE.SphereGeometry(0.15, 22, 10, 0, Math.PI * 2, 0, 1.25), skin, {
    at: [0, 0.085, -0.01],
    size: [1, 0.62, 1],
  });
  put(hat, new THREE.CylinderGeometry(0.02, 0.036, 0.13, 8), stalk, {
    at: [0.012, 0.225, -0.01],
    turn: [0.1, 0, -0.22],
  });
  put(hat, new THREE.SphereGeometry(0.075, 12, 6), leaf, {
    at: [0.09, 0.178, 0.03],
    turn: [0.2, 0.3, -0.35],
    size: [1.1, 0.14, 0.7],
  });
  put(hat, new THREE.TorusGeometry(0.036, 0.006, 6, 16, 4.6), stalk, { at: [-0.075, 0.2, 0.03], turn: [0.5, 0.6, 0] });

  const sleeve = paint(0x3f5f2c, { roughness: 0.9 });
  dressLegs({ thigh: sleeve, shoe: paint(0x2b2529, { roughness: 0.7 }) });
  dressArms({ sleeve, hand: fur.paw, radius: 0.052, splay: 0.62, bend: 0.4 });
  for (const arm of arms) arm.position.set(arm.position.x * 1.12, 1.29, 0);
  Object.assign(gait, { stride: 0.3, swing: [0.35, 0.35], bounce: 0.06 });
  const sink = sinking(wearer, 0.5);
  return (amount) => {
    sink(amount);
    candle.emissiveIntensity = 1.5 + 1.2 * amount;
    wag(amount);
  };
}
