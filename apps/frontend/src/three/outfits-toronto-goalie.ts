import * as THREE from 'three';
import { type Grain, Sculpt, type Spot } from './figure-sculpt';
import { garment, sewn } from './fugitive-cloth';
import { KNEE } from './fugitive-limbs';
import { type Gesture, HIP, raiseHand, SLIM, type Wearer } from './outfit-kit';
import { raccoonHead } from './outfits-toronto-raccoon';

const TEAL = 0x1d7f7c;
const ORANGE = 0xf08a2c;
const CREAM = 0xf6eeda;
const FLAT = Math.PI / 2;

const JERSEY = [
  [0.3, 0.76],
  [0.315, 0.92],
  [0.3, 1.1],
  [0.305, 1.3],
  [0.265, 1.45],
  [0.1, 1.56],
] as const;

const block = (at: Spot, size: Spot) => new Sculpt().block(at, size, { belly: 0.03, foot: 0.9 }).finish();

function ring(y: number, height: number, grain: Grain) {
  const rows = [
    [y, -Math.PI, Math.PI],
    [y + height, -Math.PI, Math.PI],
  ] as const;
  return sewn(grain, JERSEY, rows, { out: 0.007, columns: 60 });
}

function mask({ grain, hat, paint, put }: Wearer) {
  const shell = paint(CREAM, { roughness: 0.3, bothSides: true });
  const steel = paint(0xaeb8c0, { roughness: 0.3, metalness: 0.7 });
  const black = paint(0x1d1a1e, { roughness: 0.4 });
  const pushedUp = new THREE.Group();
  pushedUp.position.set(0, 0.112, 0.005);
  pushedUp.rotation.x = -0.92;
  hat.add(pushedUp);
  const [round, tall] = grain === 'near' ? [36, 18] : [18, 9];
  const gap = 1.8;
  const [from, length] = [FLAT + gap / 2, Math.PI * 2 - gap];
  put(pushedUp, new THREE.SphereGeometry(0.158, round, tall, from, length, 0.05, 2), shell);
  put(pushedUp, new THREE.SphereGeometry(0.158, round, 4, 0, Math.PI * 2, 0, 0.62), shell);
  put(pushedUp, new THREE.SphereGeometry(0.1605, round, 4, from, 0.62, 1.05, 0.55), black);
  put(pushedUp, new THREE.SphereGeometry(0.1605, round, 4, from + length - 0.62, 0.62, 1.05, 0.55), black);
  const wire = grain === 'near' ? 6 : 4;
  for (const y of [-0.055, -0.018, 0.02, 0.058]) {
    const reach = Math.sqrt(0.166 ** 2 - y ** 2);
    put(pushedUp, new THREE.TorusGeometry(reach, 0.0045, wire, 14, gap + 0.1), steel, {
      at: [0, y, 0],
      turn: [FLAT, 0, FLAT - gap / 2 - 0.05],
    });
  }
  for (const turn of [-0.56, -0.19, 0.19, 0.56])
    put(pushedUp, new THREE.TorusGeometry(0.166, 0.0045, wire, 12, 1.25), steel, {
      turn: [0, turn - FLAT, -0.5],
    });
}

/** A practice goalie, on the way home from practice. The mask goes on over the mask. */
export function goalie(wearer: Wearer): Gesture {
  const { grain, torso, legs, knees, elbows, gait, paint, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { ear: [0.17, 0.066] });
  mask(wearer);
  const teal = paint(TEAL, { bothSides: true });
  const orange = paint(ORANGE);
  const cream = paint(CREAM, { roughness: 0.6 });
  const wood = paint(0xe2bd83, { roughness: 0.6, weave: 'smooth' });
  const tape = paint(0x24262b);
  const squash = { size: [SLIM, 1, 0.8] } as const;
  put(torso, garment(grain, JERSEY), teal, squash);
  put(torso, ring(0.84, 0.055, grain), cream, squash);
  put(torso, ring(0.915, 0.03, grain), orange, squash);
  put(torso, new THREE.TorusGeometry(0.108, 0.026, 8, 26), cream, { at: [0, 1.54, 0], turn: [FLAT, 0, 0] });
  for (const back of [-1, 1])
    for (const side of [-1, 1])
      put(torso, new THREE.TorusGeometry(0.056, 0.016, 8, 22), cream, {
        at: [side * 0.072, 1.2, back * 0.238],
        size: [0.82, 1.4, 0.7],
        turn: [0, side * back * 0.14, 0],
      });

  dressLegs({ thigh: teal, shoe: paint(0x24262b, { roughness: 0.4 }), radius: 0.075 });
  legs.forEach((leg, i) => {
    const out = (i ? 1 : -1) * 0.022;
    const ankle = KNEE - HIP;
    put(leg, block([out, -0.3, 0.075], [0.19, 0.2, 0.1]), cream);
    put(knees[i], block([out, ankle + 0.035, 0.115], [0.212, 0.47, 0.115]), cream);
    for (const [y, paintOf] of [
      [0.1, orange],
      [0.155, teal],
      [0.33, teal],
    ] as const)
      put(knees[i], block([out, ankle + y, 0.118], [0.22, 0.036, 0.119]), paintOf);
    put(knees[i], block([out, ankle + 0.4, 0.13], [0.15, 0.06, 0.105]), orange);
  });

  dressArms(
    { sleeve: teal, hand: fur.paw, radius: 0.085, splay: 0.2 },
    { sleeve: teal, hand: fur.paw, radius: 0.085, splay: 0.16, bend: 1.9, grip: 1.5 }
  );
  const [catcher, blocker] = elbows;
  put(catcher, new Sculpt().ball(-0.02, -0.33, 0.02, 0.052, 0.12, 0.12, 14, 9).finish(), cream);
  put(catcher, new Sculpt().ball(0.012, -0.335, 0.03, 0.045, 0.085, 0.08, 12, 8).finish(), tape);
  put(catcher, new THREE.TorusGeometry(0.11, 0.02, 8, 20), orange, {
    at: [-0.012, -0.335, 0.025],
    turn: [0, FLAT, 0],
  });
  put(blocker, block([0.055, -0.38, 0.005], [0.05, 0.3, 0.2]), cream);
  put(blocker, block([0.064, -0.34, 0.005], [0.05, 0.05, 0.204]), orange);

  const sculpt = new Sculpt();
  sculpt.bar([0.232, 0.98, 0.44], [0.285, 1.68, -0.17], 0.014, 0.014, 6);
  put(torso, sculpt.finish(), wood);
  const over = new THREE.Group();
  over.position.set(0.285, 1.68, -0.17);
  over.rotation.set(-0.72, 0, -0.06);
  torso.add(over);
  put(over, new THREE.BoxGeometry(0.085, 0.46, 0.026), wood, { at: [0, 0.23, 0] });
  put(over, new THREE.BoxGeometry(0.4, 0.095, 0.026), wood, { at: [-0.16, 0.48, 0], turn: [0, 0, 0.2] });
  put(over, new THREE.BoxGeometry(0.19, 0.099, 0.032), tape, { at: [-0.24, 0.496, 0], turn: [0, 0, 0.2] });

  Object.assign(gait, { stride: 0.34, swing: [0.3, 0], bounce: 0.05 });
  const tap = raiseHand(wearer, [-0.24, 1.86, 0.2]);
  return (amount) => {
    tap(amount);
    wag(amount);
  };
}
