import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { beard as beardGeometry, bob } from './figure-heads';
import type { Grain } from './figure-sculpt';
import { brimGeometry, garment } from './fugitive-cloth';
import { addFace, addHair, type Gesture, raiseHand, SKIN, SLIM, type Wearer, wear } from './outfit-kit';

const FLAT = Math.PI / 2;
const PALE = 0xe6cdbd;
const fine = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

const SUIT = [
  [0.265, 0.74],
  [0.24, 0.92],
  [0.2, 1.08],
  [0.235, 1.3],
  [0.225, 1.44],
  [0.085, 1.55],
] as const;

function rose({ torso, paint, put, grain }: Wearer, colour: number, at: readonly [number, number, number]) {
  const petal = paint(colour, { roughness: 0.7 });
  const [x, y, z] = at;
  put(torso, new THREE.SphereGeometry(0.03, fine(grain, 12, 6), fine(grain, 8, 4)), petal, { at, size: [1, 0.9, 0.7] });
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * Math.PI * 2;
    put(torso, new THREE.SphereGeometry(0.02, 8, 5), petal, {
      at: [x + Math.cos(turn) * 0.024, y + Math.sin(turn) * 0.024, z - 0.004],
      size: [1, 1, 0.5],
    });
  }
  put(torso, new THREE.ConeGeometry(0.014, 0.05, 5), paint(0x4f7d4a), { at: [x + 0.02, y - 0.045, z - 0.006] });
}

/** Snow as everybody sees him: white from collar to shoe, and one rose. */
export function president(wearer: Wearer): Gesture {
  const { grain, torso, head, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = paint(PALE, SKIN);
  const white = paint(0xf4f1ea, { roughness: 0.7, bothSides: true });
  const waistcoat = paint(0xd9d2c4, { roughness: 0.6 });
  const blood = paint(0x8f1d22, { roughness: 0.45 });
  const snow = paint(0xf6f4ef, { roughness: 0.6, weave: 'hair' });
  put(torso, garment(grain, SUIT), white, { size: [SLIM, 1, 0.78] });
  put(torso, new THREE.BoxGeometry(0.15, 0.36, 0.02), waistcoat, { at: [0, 1.26, 0.172], turn: [-0.08, 0, 0] });
  put(torso, new THREE.BoxGeometry(0.045, 0.3, 0.012), blood, { at: [0, 1.3, 0.186], turn: [-0.08, 0, 0] });
  put(torso, new THREE.SphereGeometry(0.024, 12, 8), blood, { at: [0, 1.5, 0.11], size: [1, 1.1, 0.8] });
  rose(wearer, 0xfbfaf6, [-0.12, 1.39, 0.17]);
  addFace(wearer, skin, false);
  addHair(wearer, 0xf2f0ea);
  put(head, beardGeometry(grain), snow, { at: [0, -0.078, -0.012], size: [1.14, 1.08, 1.18] });
  dressLegs({ thigh: white, shoe: paint(0xefece4, { roughness: 0.3 }) });
  dressArms({ sleeve: white, hand: skin }, { sleeve: white, hand: skin, bend: 0.5 });
  Object.assign(gait, { stride: 0.42, swing: [0.24, 0.1], bounce: 0.02 });
  return raiseHand(wearer, [-0.12, 1.42, 0.24]);
}

/** One more white uniform in a city full of them. */
export function peacekeeper(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, knees, elbows, gait, paint, put, dressLegs, dressArms } = wearer;
  const armour = paint(0xf2f3f1, { roughness: 0.35 });
  const under = paint(0x1b1d22, { roughness: 0.85, bothSides: true });
  const visor = paint(0x14161b, { roughness: 0.12, metalness: 0.4 });
  const rounds = fine(grain, 22, 10);
  put(
    torso,
    garment(grain, [
      [0.25, 0.72],
      [0.235, 0.92],
      [0.215, 1.08],
      [0.24, 1.3],
      [0.225, 1.44],
      [0.085, 1.55],
    ]),
    under,
    { size: [SLIM, 1, 0.78] }
  );
  put(torso, new THREE.SphereGeometry(0.2, rounds, fine(grain, 14, 7)), armour, {
    at: [0, 1.27, 0.02],
    size: [1.02, 0.95, 0.86],
  });
  put(torso, new THREE.CylinderGeometry(0.2, 0.215, 0.09, rounds), armour, { at: [0, 0.99, 0], size: [SLIM, 1, 0.8] });
  for (const side of [-1, 1]) {
    put(torso, new THREE.SphereGeometry(0.085, fine(grain, 14, 8), fine(grain, 10, 5)), armour, {
      at: [side * 0.225, 1.41, 0],
      size: [1.1, 0.7, 1.1],
    });
  }
  addFace(wearer, paint(0xc9a184, SKIN), false);
  put(hat, new THREE.SphereGeometry(0.133, rounds, fine(grain, 16, 8), 0, Math.PI * 2, 0, Math.PI * 0.62), armour, {
    at: [0, 0.035, -0.006],
    size: [1, 1.12, 1.1],
  });
  put(head, new THREE.SphereGeometry(0.118, rounds, 8, -0.95, 1.9, 1.15, 0.62), visor, {
    at: [0, 0.03, 0.012],
    turn: [0, FLAT, 0],
    size: [1.08, 1.05, 1.02],
  });
  dressLegs({ thigh: under, shin: armour, shoe: paint(0x15161a, { roughness: 0.4 }), radius: 0.074, flare: 0.07 });
  for (const knee of knees) {
    put(knee, new THREE.SphereGeometry(0.058, fine(grain, 12, 7), fine(grain, 8, 5)), armour, {
      at: [0, -0.01, 0.045],
      size: [1, 1.2, 0.6],
    });
  }
  const plated = { sleeve: under, hand: paint(0x15161a, { roughness: 0.6 }), radius: 0.064 };
  dressArms(plated, { ...plated, bend: 1.25, splay: 0.12 });
  for (const elbow of elbows) {
    put(elbow, new THREE.CylinderGeometry(0.07, 0.064, 0.17, fine(grain, 14, 8)), armour, { at: [0, -0.14, 0] });
  }
  put(elbows[1], new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), visor, { at: [0, -0.3, 0.1], turn: [FLAT, 0, 0] });
  Object.assign(gait, { stride: 0.56, swing: [0.42, 0.04], bounce: 0.02 });
  return raiseHand(wearer, [-0.16, 1.8, 0.14]);
}

function circuits(): THREE.CanvasTexture {
  const texture = paintTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#3d1c5c';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#9b6fd0';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const y = 14 + i * 28;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(60 + ((i * 53) % 120), y);
      ctx.lineTo(90 + ((i * 53) % 120), y + 14);
      ctx.lineTo(256, y + 14);
      ctx.stroke();
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** He only pressed the button. The beard took longer than the arena. */
export function gamemaker(wearer: Wearer): Gesture {
  const { grain, torso, head, elbows, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = paint(0xd9b092, SKIN);
  const robe = paint(0xffffff, { picture: circuits(), roughness: 0.6, bothSides: true });
  const collar = paint(0x1c1226, { roughness: 0.5, bothSides: true });
  const ink = paint(0x121014, { roughness: 0.5, weave: 'hair' });
  const screen = paint(0x0d1a20, { roughness: 0.2, glow: 0.9, glowColor: 0x5ee0ff });
  put(
    torso,
    garment(grain, [
      [0.36, 0.3],
      [0.29, 0.62],
      [0.2, 1.04],
      [0.235, 1.3],
      [0.22, 1.44],
      [0.085, 1.55],
    ]),
    robe,
    { size: [SLIM, 1, 0.8] }
  );
  put(
    torso,
    new THREE.CylinderGeometry(0.15, 0.1, 0.14, fine(grain, 20, 10), 1, true, 0.6, Math.PI * 2 - 1.2),
    collar,
    {
      at: [0, 1.6, -0.01],
    }
  );
  addFace(wearer, skin, false);
  addHair(wearer, 0x121014);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      put(head, new THREE.TorusGeometry(0.03 + i * 0.008, 0.0055, 5, fine(grain, 14, 8), 2.2), ink, {
        at: [side * (0.03 + i * 0.012), -0.085 + i * 0.012, 0.085 - i * 0.008],
        turn: [0, side * 0.5, side > 0 ? -0.5 : Math.PI - 1.7],
      });
    }
  }
  dressLegs({ thigh: collar, shoe: paint(0x0c0b0e, { roughness: 0.2 }) });
  dressArms(
    { sleeve: robe, hand: skin, radius: 0.07 },
    { sleeve: robe, hand: skin, radius: 0.07, bend: 1.35, splay: 0.14 }
  );
  put(elbows[1], new THREE.BoxGeometry(0.21, 0.014, 0.15), screen, { at: [0, -0.27, 0.11], turn: [0.4, 0, 0] });
  Object.assign(gait, { stride: 0.44, swing: [0.3, 0.03] });
  return raiseHand(wearer, [-0.02, 1.2, 0.3]);
}

/** Dressed for the Capitol, which is to say for no weather at all. */
export function stylist(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, knees, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = paint(0xf0d9cc, { ...SKIN, roughness: 0.4 });
  const teal = paint(0x1fa39a, { roughness: 0.35, bothSides: true });
  const magenta = paint(0xc2379a, { roughness: 0.4, bothSides: true });
  const gold = paint(0xe7c15a, { roughness: 0.25, metalness: 0.7 });
  const wig = paint(0x2e7fd0, { roughness: 0.4, weave: 'hair' });
  put(
    torso,
    garment(grain, [
      [0.4, 0.5],
      [0.3, 0.74],
      [0.17, 1.05],
      [0.22, 1.28],
      [0.2, 1.42],
      [0.08, 1.54],
    ]),
    teal,
    { size: [SLIM, 1, 0.82] }
  );
  put(torso, new THREE.CylinderGeometry(0.178, 0.184, 0.07, fine(grain, 26, 12)), gold, {
    at: [0, 1.05, 0],
    size: [SLIM, 1, 0.84],
  });
  const frills = fine(grain, 18, 9);
  for (let i = 0; i < frills; i++) {
    const turn = (i / frills) * Math.PI * 2;
    put(torso, new THREE.ConeGeometry(0.06, 0.2, 4), magenta, {
      at: [Math.sin(turn) * 0.13, 1.56, Math.cos(turn) * 0.11],
      turn: [Math.cos(turn) * 1.25, 0, -Math.sin(turn) * 1.25],
    });
  }
  addFace(wearer, skin, false);
  wear(wearer, head, bob(grain), wig);
  for (const [y, size] of [
    [0.16, 0.11],
    [0.28, 0.085],
    [0.37, 0.055],
  ]) {
    put(hat, new THREE.SphereGeometry(size, fine(grain, 16, 8), fine(grain, 12, 6)), wig, { at: [0, y, -0.01] });
  }
  put(hat, brimGeometry(0.2, 0.02, grain), gold, { at: [0.07, 0.3, 0.02], turn: [0.3, 0, -0.7], size: [0.6, 1, 0.6] });
  for (const side of [-1, 1]) {
    put(head, new THREE.ConeGeometry(0.008, 0.05, 4), gold, {
      at: [side * 0.045, 0.03, 0.118],
      turn: [0.3, 0, side * -1.1],
    });
  }
  dressLegs({ thigh: magenta, shoe: gold, radius: 0.07, flare: 0.058 });
  for (const knee of knees) {
    put(knee, new THREE.TorusGeometry(0.066, 0.01, 6, fine(grain, 18, 9)), gold, {
      at: [0, -0.2, 0],
      turn: [FLAT, 0, 0],
    });
  }
  dressArms(
    { sleeve: teal, hand: skin, radius: 0.058 },
    { sleeve: teal, hand: skin, radius: 0.058, bend: 1.7, splay: 0.3 }
  );
  Object.assign(gait, { stride: 0.5, swing: [0.46, 0.05], bounce: 0.045 });
  return raiseHand(wearer, [-0.3, 1.9, 0.1]);
}

/** Won once, long ago, and still wearing it. */
export function victor(wearer: Wearer): Gesture {
  const { grain, torso, hat, elbows, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const black = paint(0x17161a, { roughness: 0.75, bothSides: true });
  const ember = paint(0xd9541e, { roughness: 0.5, glow: 0.35, glowColor: 0xff7a1a, bothSides: true });
  const gold = paint(0xf0c04a, { roughness: 0.22, metalness: 0.8 });
  const leaf = paint(0xd9ae3c, { roughness: 0.3, metalness: 0.7, bothSides: true });
  put(torso, garment(grain, SUIT), black, { size: [SLIM, 1, 0.78] });
  put(
    torso,
    garment(grain, [
      [0.42, 0.34],
      [0.3, 0.9],
      [0.25, 1.36],
      [0.13, 1.53],
    ]),
    ember,
    { at: [0, 0, -0.07], size: [0.9, 1, 0.5] }
  );
  put(torso, new THREE.TorusGeometry(0.03, 0.007, 6, fine(grain, 16, 8)), gold, { at: [0.1, 1.38, 0.168] });
  addFace(wearer, skin, false);
  addHair(wearer, 0x3a2a20);
  const leaves = fine(grain, 16, 8);
  for (let i = 0; i < leaves; i++) {
    const turn = (i / leaves) * Math.PI * 2;
    put(hat, new THREE.ConeGeometry(0.02, 0.08, 4), leaf, {
      at: [Math.sin(turn) * 0.128, 0.1, Math.cos(turn) * 0.132 - 0.006],
      turn: [0.2, turn, 0.9],
      size: [1, 1, 0.4],
    });
  }
  put(hat, new THREE.TorusGeometry(0.128, 0.008, 6, fine(grain, 28, 14)), gold, {
    at: [0, 0.092, -0.006],
    turn: [FLAT, 0, 0],
  });
  dressLegs({ thigh: black, shoe: paint(0x0b0b0d, { roughness: 0.2 }) });
  dressArms({ sleeve: black, hand: skin }, { sleeve: black, hand: skin, bend: 1.5, splay: 0.2 });
  put(elbows[1], new THREE.CylinderGeometry(0.05, 0.03, 0.13, fine(grain, 14, 8)), gold, { at: [0, -0.34, 0.06] });
  put(elbows[1], new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), gold, { at: [0, -0.24, 0.06] });
  Object.assign(gait, { stride: 0.5, swing: [0.36, 0.05] });
  return raiseHand(wearer, [-0.2, 1.86, 0.12]);
}
