import * as THREE from 'three';
import { type Grain, mix, Sculpt, smooth } from './figure-sculpt';
import { garment } from './fugitive-cloth';
import { KNEE } from './fugitive-limbs';
import { type Gesture, HIP, raiseHand, SLIM, type Wearer } from './outfit-kit';
import { snowHead } from './outfits-capitol';

const FLAT = Math.PI / 2;
const fine = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

function tailPlume(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [13, 7] : [6, 5];
  return new Sculpt()
    .sheet(rows, columns, (r, c) => {
      const up = r / (rows - 1);
      const angle = (c / columns) * Math.PI * 2;
      const wide = 0.062 * Math.max(0, Math.sin(Math.PI * Math.min(1, 0.07 + up * 0.93))) ** 0.7 + 0.002;
      const bend = up * 1.9;
      return {
        x: Math.sin(angle) * wide,
        y: 0.46 * Math.sin(bend) + 0.012 * Math.cos(angle) * Math.sin(bend),
        z: -0.2 * (1 - Math.cos(bend)) - 0.012 * Math.cos(angle),
        tone: mix(0.72, 1.16, up),
      };
    })
    .finish();
}

function breastFeathers(grain: Grain) {
  const sculpt = new Sculpt();
  const [tiers, count, size] = grain === 'near' ? [6, 16, 0.046] : [4, 9, 0.075];
  for (let row = 0; row < tiers; row++) {
    const k = row / (tiers - 1);
    const wide = mix(0.27, 0.23, k) - 0.02 * Math.sin(k * Math.PI);
    for (let i = 0; i < count; i++) {
      const angle = ((i + (row % 2) / 2) / count) * Math.PI * 2;
      sculpt.ball(
        ...([Math.sin(angle) * wide * SLIM, mix(0.78, 1.36, k), Math.cos(angle) * wide * 0.86] as const),
        ...([size, size * 1.5, 0.016 + 0.014 * Math.abs(Math.sin(angle))] as const),
        fine(grain, 7, 5),
        fine(grain, 5, 3),
        0.8 + ((i * 5 + row * 3) % 4) * 0.12
      );
    }
  }
  return sculpt.finish();
}

function sleeveFeathers(grain: Grain, side: number) {
  const sculpt = new Sculpt();
  const quills = fine(grain, 5, 4);
  for (let k = 0; k < quills; k++) {
    const y = -0.035 - (k / (quills - 1)) * 0.22;
    const [columns, rows] = [fine(grain, 8, 5), fine(grain, 6, 3)];
    sculpt.ball(side * 0.035, y, -0.055, 0.02, 0.075, 0.06, columns, rows, k % 2 ? 1.1 : 0.85);
  }
  return sculpt.finish();
}

const COMB = [
  [0.085, 0.01, 0.034],
  [0.04, 0.036, 0.044],
  [-0.012, 0.044, 0.05],
  [-0.066, 0.026, 0.044],
  [-0.108, -0.012, 0.034],
] as const;

/** Off the top of the town hall. Always knows which way the wind blows. */
export function weathercock(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, elbows, knees, gait, paint, part, put, dressLegs, dressArms } = wearer;
  snowHead(wearer, false);
  const copper = paint(0xb8663a, { roughness: 0.38, metalness: 0.5, bothSides: true });
  const verdigris = paint(0x4fa793, { roughness: 0.6, metalness: 0.2, bothSides: true });
  const gold = paint(0xe0ae48, { roughness: 0.28, metalness: 0.65 });
  const red = paint(0xcf3d32, { roughness: 0.55 });
  const ink = paint(0x17141a, { roughness: 0.2 });
  const around = fine(grain, 26, 12);
  const bead = (size: number) => new THREE.SphereGeometry(size, fine(grain, 12, 6), fine(grain, 8, 5));
  put(
    torso,
    garment(grain, [
      [0.25, 0.7],
      [0.262, 0.86],
      [0.215, 1.05],
      [0.24, 1.28],
      [0.2, 1.44],
      [0.09, 1.55],
    ]),
    copper,
    { size: [SLIM, 1, 0.86] }
  );
  put(torso, breastFeathers(grain), verdigris);
  put(torso, new THREE.TorusGeometry(0.118, 0.045, 8, around), gold, { at: [0, 1.51, 0.004], turn: [FLAT, 0, 0] });

  put(head, new THREE.SphereGeometry(0.133, around, fine(grain, 14, 8), 0, Math.PI * 2, 0, 1.56), copper, {
    at: [0, 0.05, -0.014],
    size: [1.02, 1.02, 1.1],
    turn: [-0.16, 0, 0],
  });
  put(head, new THREE.CylinderGeometry(0.133, 0.142, 0.22, around, 1, true, 1.15, Math.PI * 2 - 2.3), copper, {
    at: [0, -0.035, -0.014],
  });
  put(hat, new THREE.ConeGeometry(0.036, 0.12, fine(grain, 14, 8)), gold, {
    at: [0, 0.108, 0.17],
    turn: [FLAT + 0.28, 0, 0],
    size: [1, 1, 0.75],
  });
  for (const side of [-1, 1]) {
    put(hat, bead(0.022), gold, { at: [side * 0.076, 0.122, 0.092] });
    put(hat, bead(0.012), ink, { at: [side * 0.083, 0.126, 0.108] });
    put(head, bead(0.024), red, { at: [side * 0.022, -0.125, 0.105], size: [0.8, 1.5, 0.6] });
  }
  const comb = part(hat, [0, 0.17, 0]);
  for (const [z, y, size] of COMB) put(comb, bead(size), red, { at: [0, y, z], size: [0.32, 1.35, 0.8] });

  const tail = Array.from({ length: 7 }, (_, i) => {
    const plume = part(torso, [0, 0.98, -0.19 - Math.abs(i - 3) * 0.008]);
    put(plume, tailPlume(grain), [verdigris, gold, red][Math.abs(i - 3) % 3], { size: [1.1, 1, 1] });
    return plume;
  });
  const fanOut = (open: number) =>
    tail.forEach((plume, i) => {
      const place = i - 3;
      plume.rotation.set(-0.34 + 0.5 * open - Math.abs(place) * 0.05, 0, place * mix(0.17, 0.4, open));
      plume.scale.setScalar(1 + 0.45 * open);
    });
  fanOut(0);

  dressLegs({ thigh: copper, shin: gold, shoe: gold, radius: 0.076, flare: 0.036 });
  for (const knee of knees) {
    put(knee, new THREE.TorusGeometry(0.066, 0.026, 7, around), verdigris, {
      at: [0, -0.015, 0],
      turn: [FLAT, 0, 0],
    });
    for (const side of [-1, 1]) {
      put(knee, new THREE.ConeGeometry(0.018, 0.1, fine(grain, 9, 5)), gold, {
        at: [side * 0.052, KNEE - HIP + 0.02, 0.12],
        turn: [FLAT, 0, side * -0.4],
      });
    }
  }
  dressArms({ sleeve: copper, hand: gold, radius: 0.062, bend: 0.35, splay: 0.3 });
  [...arms, ...elbows].forEach((joint, i) => put(joint, sleeveFeathers(grain, i % 2 ? 1 : -1), verdigris));
  Object.assign(gait, { stride: 0.6, swing: [0.5, 0.5], bounce: 0.055 });
  const crow = raiseHand(wearer, [-0.3, 1.8, 0.12]);
  return (amount) => {
    crow(amount);
    fanOut(smooth(0.2, 0.85, amount));
    head.rotation.y = 0.5 * Math.sin(amount * Math.PI * 2);
    comb.rotation.z = 0.24 * Math.sin(amount * Math.PI * 4);
  };
}
