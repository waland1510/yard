import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { type Grain, mix, Sculpt, smooth } from './figure-sculpt';
import { garment } from './fugitive-cloth';
import { onFace } from './fugitive-face';
import { type Gesture, raiseHand, SLIM, type Wearer } from './outfit-kit';
import { snowHead } from './outfits-capitol';

const FLAT = Math.PI / 2;
const fine = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

function deckchair(): THREE.CanvasTexture {
  const texture = paintTexture(512, 64, (ctx) => {
    for (let i = 0; i < 32; i++) {
      ctx.fillStyle = i % 2 ? '#fff1dd' : '#ef6a45';
      ctx.fillRect(i * 16, 0, 16, 64);
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

const TIERS = [
  { y: -0.055, out: 0.098, rolls: 5, girth: 0.04, open: 2.1 },
  { y: 0.02, out: 0.112, rolls: 7, girth: 0.045, open: 1.6 },
  { y: 0.108, out: 0.12, rolls: 12, girth: 0.047, open: 0 },
  { y: 0.175, out: 0.115, rolls: 11, girth: 0.05, open: 0 },
  { y: 0.262, out: 0.09, rolls: 9, girth: 0.048, open: 0 },
  { y: 0.342, out: 0.062, rolls: 7, girth: 0.042, open: 0 },
];

function tieredWig(grain: Grain) {
  const sculpt = new Sculpt();
  const [columns, rows] = grain === 'near' ? [12, 8] : [6, 4];
  for (const { y, out, rolls, girth, open } of TIERS) {
    for (let i = 0; i < rolls; i++) {
      const angle = open ? mix(open, Math.PI * 2 - open, i / (rolls - 1)) : (i / rolls) * Math.PI * 2 + y * 9;
      const spot = [Math.sin(angle) * out, y, Math.cos(angle) * out - 0.02] as const;
      sculpt.ball(...spot, girth, girth * 1.02, girth, columns, rows, i % 2 ? 1.06 : 0.88);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const size = 0.04 - i * 0.004;
      sculpt.ball(side * (0.122 + i * 0.004), 0.03 - i * 0.068, -0.03, size, size, size, columns, rows, 0.9 + i * 0.07);
    }
  }
  return sculpt.finish();
}

function silkTrain(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [14, 13] : [7, 6];
  return new Sculpt()
    .sheet(
      rows,
      columns,
      (r, c) => {
        const down = 1 - r / (rows - 1);
        const across = 1 - (c / (columns - 1)) * 2;
        const pleat = Math.sin(across * 9);
        const y = mix(1, 0.022, Math.min(1, down * 1.35));
        const clear = 0.175 + 0.235 * Math.min(1, (1 - y) / 0.7) ** 0.55;
        return {
          x: across * mix(0.1, 0.36, down ** 0.8),
          y: y + 0.012 * (1 + pleat) * smooth(0.6, 1, down),
          z: -clear - 0.27 * smooth(0.62, 1, down) + 0.016 * down * pleat,
          tone: 0.94 + 0.1 * pleat,
        };
      },
      false
    )
    .finish();
}

function pleatedRuff(grain: Grain) {
  const pleats = fine(grain, 88, 44);
  return new Sculpt()
    .sheet(4, pleats, (r, c) => {
      const angle = (c / pleats) * Math.PI * 2;
      const wave = [0, 1, 0, -1][c % 4];
      const edge = r === 1 || r === 2;
      const out = edge ? 0.215 : 0.085;
      return {
        x: Math.sin(angle) * out,
        y: 1.553 + (r < 2 ? -0.011 : 0.011) + wave * (edge ? 0.021 : 0.004) - (edge ? 0.02 * Math.cos(angle) : 0),
        z: Math.cos(angle) * out,
        tone: 0.93 + wave * 0.09,
      };
    })
    .finish();
}

function foldedFan(grain: Grain) {
  const spokes = fine(grain, 22, 11);
  return new Sculpt()
    .sheet(
      2,
      spokes,
      (r, c) => {
        const spread = mix(1.15, -1.15, c / (spokes - 1));
        const out = r ? 0.2 : 0.03;
        const fold = (c % 2 ? 0.008 : -0.008) * (r ? 1 : 0.2);
        return { x: Math.sin(spread) * out, y: Math.cos(spread) * out, z: fold, tone: c % 2 ? 1 : 0.86 };
      },
      false
    )
    .finish();
}

/** Dressed for the front row, wig first. Something has moved into it. */
export function grandWig(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, elbows, gait, paint, part, put, dressLegs, dressArms } = wearer;
  snowHead(wearer, false);
  const stripes = paint(0xffffff, { picture: deckchair(), roughness: 0.5, bothSides: true });
  const silk = paint(0x16888c, { roughness: 0.35, bothSides: true });
  const lace = paint(0xfff6e6, { roughness: 0.8, bothSides: true });
  const mint = paint(0x9fe3cd, { roughness: 0.6, weave: 'hair' });
  const gold = paint(0xe3b14a, { roughness: 0.28, metalness: 0.65 });
  const straw = paint(0xb98444, { roughness: 1 });
  const down = paint(0xffcf3f, { roughness: 0.9 });
  const orange = paint(0xf07a2c, { roughness: 0.5 });
  const ink = paint(0x17141a, { roughness: 0.2 });
  const around = fine(grain, 28, 13);
  put(
    torso,
    garment(grain, [
      [0.43, 0.3],
      [0.37, 0.62],
      [0.175, 1.03],
      [0.215, 1.27],
      [0.2, 1.42],
      [0.08, 1.54],
    ]),
    stripes,
    { size: [SLIM, 1, 0.82] }
  );
  put(torso, new THREE.CylinderGeometry(0.184, 0.19, 0.075, around), silk, {
    at: [0, 1.035, 0],
    size: [SLIM, 1, 0.84],
  });
  for (const side of [-1, 1]) {
    put(torso, new THREE.SphereGeometry(0.085, around, fine(grain, 10, 6)), silk, {
      at: [side * 0.07, 1.02, -0.19],
      size: [1, 0.72, 0.55],
      turn: [0, 0, side * 0.4],
    });
  }
  put(torso, silkTrain(grain), silk);
  put(torso, pleatedRuff(grain), lace);
  put(torso, new THREE.OctahedronGeometry(0.03), gold, { at: [0, 1.44, 0.172], size: [1, 1.3, 0.6] });

  put(head, new THREE.SphereGeometry(0.0125, 10, 6), orange, {
    at: onFace(0, -0.0545, -0.004),
    size: [1.1, 0.75, 0.5],
  });
  for (const side of [-1, 1]) {
    put(head, new THREE.OctahedronGeometry(0.014), gold, { at: [side * 0.106, -0.055, 0.005] });
  }
  put(hat, tieredWig(grain), mint);
  put(hat, new THREE.TorusGeometry(0.058, 0.02, 7, fine(grain, 22, 11)), straw, {
    at: [0, 0.392, -0.02],
    turn: [FLAT + 0.1, 0, 0],
  });
  for (const at of [
    [0.1, 0.2, 0.1],
    [-0.085, 0.29, 0.085],
    [-0.13, 0.13, 0.07],
  ] as const) {
    put(hat, new THREE.OctahedronGeometry(0.02), gold, { at });
  }
  const tenant = part(hat, [0, 0.36, -0.02]);
  const [round, up] = [fine(grain, 14, 7), fine(grain, 10, 5)];
  put(tenant, new THREE.SphereGeometry(0.036, round, up), down);
  put(tenant, new THREE.SphereGeometry(0.027, round, up), down, { at: [0, 0.042, 0.008] });
  put(tenant, new THREE.ConeGeometry(0.009, 0.022, 6), orange, { at: [0, 0.04, 0.042], turn: [FLAT, 0, 0] });
  for (const side of [-1, 1]) {
    put(tenant, new THREE.SphereGeometry(0.0046, 6, 5), ink, { at: [side * 0.013, 0.049, 0.031] });
  }
  tenant.scale.setScalar(0.8);

  dressLegs({ thigh: lace, shoe: gold, radius: 0.064, flare: 0.05 });
  dressArms(
    { sleeve: silk, hand: lace, radius: 0.058 },
    { sleeve: silk, hand: lace, radius: 0.058, bend: 1.5, splay: 0.3 }
  );
  for (const elbow of elbows) {
    put(elbow, new THREE.CylinderGeometry(0.056, 0.125, 0.11, around, 1, true), lace, { at: [0, -0.075, 0] });
  }
  put(elbows[1], foldedFan(grain), stripes, { at: [0, -0.3, 0.05], turn: [1.5, 0, 0] });
  Object.assign(gait, { stride: 0.32, swing: [0.24, 0.05], bounce: 0.014 });
  const wave = raiseHand(wearer, [-0.4, 1.8, 0.12]);
  return (amount) => {
    wave(amount);
    const peep = smooth(0.35, 0.8, amount);
    tenant.position.y = 0.36 + 0.066 * peep;
    tenant.scale.setScalar(0.8 + 0.5 * peep);
    tenant.rotation.y = 0.7 * Math.sin(amount * 9) * peep;
    hat.rotation.z = 0.05 * Math.sin(amount * Math.PI * 2);
  };
}
