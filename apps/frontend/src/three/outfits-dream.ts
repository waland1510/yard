import * as THREE from 'three';
import { afro, mane } from './big-hair';
import { paintTexture } from './canvas-textures';
import { HEART, STAR } from './confections';
import { bob, tail } from './figure-heads';
import type { Grain } from './figure-sculpt';
import { brimGeometry, garment } from './fugitive-cloth';
import { onFace } from './fugitive-face';
import { KNEE } from './fugitive-limbs';
import { addFace, type Gesture, HIP, raiseHand, SKIN, SLIM, type Wearer, wear } from './outfit-kit';
import { makeRng } from './rng';

const FLAT = Math.PI / 2;
const TAN = 0xe8b892;
const fine = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

function sequins(field: string, glints: readonly string[]): THREE.CanvasTexture {
  const texture = paintTexture(512, 512, (ctx) => {
    const rng = makeRng(1959);
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 11) {
      for (let x = (y % 2) * 6; x < 512; x += 12) {
        ctx.fillStyle = glints[Math.floor(rng() ** 2 * glints.length)];
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

function lipstick({ head, paint, put }: Wearer, colour: number) {
  put(head, new THREE.SphereGeometry(0.014, 10, 6), paint(colour, { roughness: 0.3, weave: 'smooth' }), {
    at: onFace(0, -0.0545, -0.004),
    size: [1.35, 0.62, 0.5],
  });
}

/** Dazzle as everybody sees her: straight off the stage, microphone and all. */
export function stage(wearer: Wearer): Gesture {
  const { grain, torso, head, elbows, knees, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = paint(TAN, SKIN);
  const picture = sequins('#e02a86', ['#ff4fa4', '#ff7dbd', '#ff3b97', '#ffc3e0', '#ffffff']);
  const sparkle = paint(0xffffff, { picture, roughness: 0.32, metalness: 0.25, bothSides: true, weave: 'smooth' });
  const satin = paint(0xff4fa4, { roughness: 0.35, bothSides: true });
  const white = paint(0xfffafc, { roughness: 1, weave: 'smooth' });
  const gold = paint(0xf0c04a, { roughness: 0.25, metalness: 0.7 });
  const hair = paint(0xffd9ea, { roughness: 0.5, weave: 'hair' });
  const shade = paint(0x35123a, { roughness: 0.12 });
  const dark = paint(0x23232a, { roughness: 0.4 });
  put(
    torso,
    garment(grain, [
      [0.3, 0.74],
      [0.23, 0.88],
      [0.168, 1.05],
      [0.212, 1.27],
      [0.2, 1.42],
      [0.08, 1.54],
    ]),
    sparkle,
    { size: [SLIM, 1, 0.82] }
  );
  put(torso, new THREE.CylinderGeometry(0.182, 0.186, 0.06, fine(grain, 26, 12)), gold, {
    at: [0, 1.04, 0],
    size: [SLIM, 1, 0.84],
  });
  put(torso, STAR, gold, { at: [0, 1.04, 0.16], size: [0.15, 0.15, 0.15] });
  const puffs = fine(grain, 26, 14);
  for (let i = 0; i < puffs; i++) {
    const k = i / (puffs - 1);
    const angle = (k - 0.5) * 4.7 + Math.PI;
    const front = Math.abs(k - 0.5) * 2;
    put(torso, new THREE.IcosahedronGeometry(0.062, fine(grain, 1, 0)), white, {
      at: [
        Math.sin(angle) * (0.19 - front * 0.02),
        1.52 - Math.max(0, front - 0.66) * 1.15,
        Math.cos(angle) * 0.17 + 0.01 + Math.max(0, front - 0.66) * 0.06,
      ],
      turn: [i, i * 2, 0],
    });
  }
  addFace(wearer, skin, false);
  lipstick(wearer, 0xe0186f);
  for (const side of [-1, 1]) {
    put(head, STAR, gold, { at: [side * 0.04, 0.008, 0.112], turn: [0, side * 0.25, 0], size: [0.092, 0.092, 0.05] });
    put(head, STAR, shade, { at: [side * 0.04, 0.008, 0.116], turn: [0, side * 0.25, 0], size: [0.066, 0.066, 0.05] });
  }
  const big = { locks: 17, drop: 0.16, spread: 0.075, waves: 1.1, thick: 0.041, open: 0.86, seed: 77 };
  wear(wearer, head, bob(grain), hair);
  put(head, mane(grain, big), hair);

  dressLegs({ thigh: satin, shoe: gold, radius: 0.072, flare: 0.13 });
  for (const knee of knees) {
    put(knee, new THREE.TorusGeometry(0.128, 0.012, 6, fine(grain, 24, 12)), gold, {
      at: [0, KNEE - HIP + 0.13, 0],
      turn: [FLAT, 0, 0],
    });
  }
  dressArms(
    { sleeve: satin, hand: white, radius: 0.056 },
    { sleeve: satin, hand: white, radius: 0.056, bend: 2.0, splay: 0.16 }
  );
  put(elbows[1], new THREE.CylinderGeometry(0.014, 0.02, 0.17, fine(grain, 12, 7)), dark, {
    at: [0, -0.3, 0.06],
    turn: [FLAT + 0.5, 0, 0],
  });
  put(elbows[1], new THREE.SphereGeometry(0.036, fine(grain, 16, 8), fine(grain, 10, 5)), gold, {
    at: [0, -0.35, 0.15],
  });
  Object.assign(gait, { stride: 0.54, swing: [0.5, 0.05], bounce: 0.045 });
  return raiseHand(wearer, [-0.34, 1.96, 0.1]);
}

export function roller(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, legs, knees, elbows, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = paint(0xa86e4a, SKIN);
  const mint = paint(0x3fd0c0, { roughness: 0.35, bothSides: true });
  const pink = paint(0xff5fae, { roughness: 0.6, bothSides: true });
  const lemon = paint(0xffe05c, { roughness: 0.6 });
  const white = paint(0xffffff, { roughness: 0.45 });
  const hair = paint(0x2a1712, { roughness: 0.6, weave: 'hair' });
  const wheel = paint(0xff8a2b, { roughness: 0.4 });
  const around = fine(grain, 24, 12);
  put(
    torso,
    garment(grain, [
      [0.178, 0.86],
      [0.165, 1.02],
      [0.205, 1.24],
      [0.2, 1.38],
      [0.17, 1.46],
      [0.066, 1.53],
    ]),
    pink,
    { size: [SLIM, 1, 0.78] }
  );
  for (const [y, stripe] of [
    [1.16, lemon],
    [1.21, white],
    [1.26, mint],
  ] as const) {
    put(torso, new THREE.TorusGeometry(0.196, 0.018, 6, around), stripe, {
      at: [0, y, 0],
      turn: [FLAT, 0, 0],
      size: [SLIM, 0.8, 1],
    });
  }
  put(
    torso,
    garment(grain, [
      [0.21, 0.66],
      [0.195, 0.78],
      [0.176, 0.9],
    ]),
    mint,
    { size: [0.96, 1, 0.86] }
  );
  addFace(wearer, skin, false);
  lipstick(wearer, 0xd64a7a);
  put(head, afro(grain), hair);
  put(hat, new THREE.TorusGeometry(0.118, 0.016, 8, around, Math.PI), lemon, {
    at: [0, 0.08, 0.004],
    turn: [FLAT + 0.08, 0, 0],
    size: [0.98, 1.02, 1.7],
  });
  dressLegs({ thigh: skin, shoe: white, radius: 0.068, flare: 0.05 });
  legs.forEach((leg, i) => {
    put(leg, new THREE.CylinderGeometry(0.094, 0.104, 0.15, around), mint, { at: [0, -0.05, 0] });
    put(knees[i], new THREE.CylinderGeometry(0.07, 0.076, 0.17, around), lemon, { at: [0, KNEE - HIP + 0.2, 0] });
    for (const [x, z] of [
      [-0.042, -0.045],
      [0.042, -0.045],
      [-0.042, 0.115],
      [0.042, 0.115],
    ]) {
      put(knees[i], new THREE.CylinderGeometry(0.034, 0.034, 0.026, fine(grain, 14, 8)), wheel, {
        at: [x, KNEE - HIP + 0.006, z],
        turn: [0, 0, FLAT],
      });
    }
  });
  dressArms({ sleeve: skin, hand: skin, radius: 0.048, bend: 0.5, splay: 0.42 });
  for (const elbow of elbows) {
    put(elbow, new THREE.CylinderGeometry(0.052, 0.052, 0.055, fine(grain, 14, 8)), mint, { at: [0, -0.2, 0] });
  }
  Object.assign(gait, { stride: 0.72, swing: [0.7, 0.7], bounce: 0.008 });
  return raiseHand(wearer, [-0.48, 1.86, 0.1]);
}

export function astronaut(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, elbows, knees, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = paint(TAN, SKIN);
  const suit = paint(0xfff1f6, { roughness: 0.55, bothSides: true });
  const pink = paint(0xff5fae, { roughness: 0.4 });
  const silver = paint(0xd5d9e2, { roughness: 0.25, metalness: 0.75 });
  const blonde = paint(0xf6d264, { roughness: 0.5, weave: 'hair' });
  const beacon = paint(0xff7dc0, { glow: 1.8 });
  const glass = paint(0xffe3f1, { roughness: 0.05, weave: 'smooth' });
  Object.assign(glass, { transparent: true, opacity: 0.24, depthWrite: false });
  const around = fine(grain, 26, 12);
  put(
    torso,
    garment(grain, [
      [0.2, 0.7],
      [0.238, 0.84],
      [0.25, 1.06],
      [0.27, 1.3],
      [0.24, 1.45],
      [0.13, 1.54],
    ]),
    suit,
    { size: [SLIM, 1, 0.86] }
  );
  put(torso, new THREE.TorusGeometry(0.252, 0.026, 8, around), pink, {
    at: [0, 1.02, 0],
    turn: [FLAT, 0, 0],
    size: [SLIM, 0.86, 1],
  });
  put(torso, HEART, pink, { at: [0.075, 1.24, 0.222], size: [0.1, 0.1, 0.1], turn: [-0.1, 0.25, 0] });
  put(torso, new THREE.BoxGeometry(0.12, 0.08, 0.03), silver, { at: [-0.08, 1.27, 0.216], turn: [-0.1, -0.25, 0] });
  put(torso, new THREE.BoxGeometry(0.32, 0.46, 0.15), suit, { at: [0, 1.24, -0.26] });
  for (const side of [-1, 1]) {
    put(torso, new THREE.CylinderGeometry(0.055, 0.055, 0.36, fine(grain, 16, 8)), pink, {
      at: [side * 0.09, 1.24, -0.35],
    });
  }
  put(torso, new THREE.TorusGeometry(0.142, 0.026, 8, around), silver, { at: [0, 1.535, 0], turn: [FLAT, 0, 0] });

  addFace(wearer, skin, false);
  lipstick(wearer, 0xe0186f);
  put(head, tail(grain), blonde, { at: [0, -0.066, -0.004], size: [1.1, 1.05, 1.1] });
  put(head, new THREE.SphereGeometry(0.222, fine(grain, 30, 14), fine(grain, 20, 10)), glass, { at: [0, 0.03, 0] });
  put(hat, new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), silver, { at: [0.11, 0.27, -0.02], turn: [0, 0, -0.3] });
  put(hat, new THREE.SphereGeometry(0.027, fine(grain, 12, 6), fine(grain, 8, 4)), beacon, {
    at: [0.135, 0.35, -0.02],
  });

  dressLegs({ thigh: suit, shoe: pink, radius: 0.104, flare: 0.094 });
  for (const knee of knees) {
    put(knee, new THREE.TorusGeometry(0.093, 0.02, 7, around), silver, { at: [0, -0.02, 0], turn: [FLAT, 0, 0] });
    put(knee, new THREE.CylinderGeometry(0.106, 0.112, 0.1, around), pink, { at: [0, KNEE - HIP + 0.13, 0] });
  }
  dressArms({ sleeve: suit, hand: pink, radius: 0.08, bend: 0.3, splay: 0.24 });
  for (const joint of [...arms, ...elbows]) {
    put(joint, new THREE.TorusGeometry(0.08, 0.016, 7, around), silver, { at: [0, -0.05, 0], turn: [FLAT, 0, 0] });
  }
  Object.assign(gait, { stride: 0.42, swing: [0.36, 0.36], bounce: 0.11 });
  return raiseHand(wearer, [-0.42, 1.94, 0.12]);
}

export function flamingo(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, legs, knees, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = paint(0xd99a72, SKIN);
  const suit = paint(0xffffff, { picture: bathers(), roughness: 0.7, bothSides: true });
  const rubber = paint(0xff6fae, { roughness: 0.28, weave: 'smooth' });
  const white = paint(0xffffff, { roughness: 0.4, weave: 'smooth' });
  const black = paint(0x1c1820, { roughness: 0.3, weave: 'smooth' });
  const straw = paint(0xf0d79a, { roughness: 0.95, bothSides: true });
  const mint = paint(0x43cdbd, { roughness: 0.5 });
  const [around, up] = [fine(grain, 32, 16), fine(grain, 14, 7)];
  put(
    torso,
    garment(grain, [
      [0.186, 0.72],
      [0.182, 0.86],
      [0.17, 1.04],
      [0.2, 1.24],
      [0.19, 1.38],
      [0.13, 1.45],
    ]),
    suit,
    { size: [SLIM, 1, 0.8] }
  );
  put(
    torso,
    garment(grain, [
      [0.185, 1.36],
      [0.17, 1.44],
      [0.066, 1.52],
    ]),
    skin,
    { size: [SLIM, 1, 0.78] }
  );
  put(torso, new THREE.TorusGeometry(0.3, 0.095, up, around), rubber, { at: [0, 0.99, 0.01], turn: [FLAT, 0, 0] });
  const neck = new THREE.CatmullRomCurve3(
    [
      [0.02, 0.99, 0.36],
      [0.03, 1.12, 0.47],
      [0.03, 1.27, 0.43],
      [0.03, 1.38, 0.4],
      [0.03, 1.42, 0.47],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z))
  );
  put(torso, new THREE.TubeGeometry(neck, fine(grain, 22, 10), 0.044, fine(grain, 12, 7)), rubber);
  put(torso, new THREE.SphereGeometry(0.064, fine(grain, 18, 9), up), rubber, {
    at: [0.03, 1.415, 0.495],
    size: [0.9, 0.95, 1.1],
  });
  put(torso, new THREE.ConeGeometry(0.036, 0.11, fine(grain, 12, 7)), white, {
    at: [0.03, 1.39, 0.585],
    turn: [FLAT + 0.45, 0, 0],
  });
  put(torso, new THREE.ConeGeometry(0.022, 0.05, fine(grain, 10, 6)), black, {
    at: [0.03, 1.358, 0.638],
    turn: [FLAT + 0.9, 0, 0],
  });
  for (const side of [-1, 1]) {
    put(torso, new THREE.SphereGeometry(0.011, 8, 6), black, { at: [0.03 + side * 0.054, 1.43, 0.515] });
    put(torso, new THREE.SphereGeometry(0.1, fine(grain, 16, 8), up), rubber, {
      at: [side * 0.3, 1.07, -0.08],
      size: [0.4, 0.75, 1.5],
      turn: [0.3, 0, side * -0.3],
    });
  }

  addFace(wearer, skin, false);
  for (const side of [-1, 1]) {
    put(head, HEART, mint, { at: [side * 0.038, -0.034, 0.11], turn: [0, side * 0.25, 0], size: [0.078, 0.078, 0.05] });
    put(head, HEART, black, {
      at: [side * 0.038, -0.024, 0.114],
      turn: [0, side * 0.25, 0],
      size: [0.056, 0.056, 0.05],
    });
  }
  put(head, bob(grain), paint(0x8a4b2a, { roughness: 0.5, weave: 'hair' }), {
    at: [0, -0.069, -0.004],
    size: [1.12, 1.06, 1.12],
  });
  put(hat, brimGeometry(0.3, 0.04, grain), straw, { at: [0, 0.072, 0], turn: [-0.06, 0, 0.05] });
  put(hat, new THREE.SphereGeometry(0.138, around, up, 0, Math.PI * 2, 0, FLAT), straw, { at: [0, 0.076, 0] });
  put(hat, new THREE.CylinderGeometry(0.141, 0.143, 0.04, around), mint, { at: [0, 0.098, 0] });

  dressLegs({ thigh: skin, shoe: mint, radius: 0.066, flare: 0.045 });
  for (const leg of legs) {
    put(leg, new THREE.CylinderGeometry(0.088, 0.092, 0.16, fine(grain, 22, 11)), suit, { at: [0, -0.06, 0] });
  }
  for (const knee of knees) {
    put(knee, new THREE.TorusGeometry(0.05, 0.01, 6, fine(grain, 16, 8)), white, {
      at: [0, KNEE - HIP + 0.11, 0],
      turn: [FLAT, 0, 0],
    });
  }
  dressArms({ sleeve: skin, hand: skin, radius: 0.048, bend: 0.55, splay: 0.56 });
  Object.assign(gait, { stride: 0.4, swing: [0.2, 0.2], bounce: 0.05 });
  return raiseHand(wearer, [-0.27, 1.78, 0.12]);
}

function bathers(): THREE.CanvasTexture {
  const texture = paintTexture(512, 64, (ctx) => {
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = i % 2 ? '#fff7ef' : '#38c4b6';
      ctx.fillRect(i * 32, 0, 32, 64);
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}
