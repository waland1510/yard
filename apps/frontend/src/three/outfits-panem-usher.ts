import * as THREE from 'three';
import { type Grain, smooth } from './figure-sculpt';
import { garment } from './fugitive-cloth';
import { KNEE } from './fugitive-limbs';
import { type Gesture, HIP, raiseHand, SLIM, type Wearer } from './outfit-kit';
import { snowHead } from './outfits-capitol';

const FLAT = Math.PI / 2;
const fine = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

/** Front-of-house, white and gold, from the laundry basket marked XXL. */
export function usher(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, elbows, knees, gait, paint, put, dressLegs, dressArms } = wearer;
  const skin = snowHead(wearer);
  const white = paint(0xf4efe4, { roughness: 0.8, bothSides: true });
  const plum = paint(0x6b2350, { roughness: 0.75, bothSides: true });
  const brass = paint(0xdaa83f, { roughness: 0.28, metalness: 0.7 });
  const fringe = paint(0xe5b84e, { roughness: 0.7 });
  const shoe = paint(0x241a20, { roughness: 0.25 });
  const card = paint(0xfff6d8, { roughness: 0.9 });
  const around = fine(grain, 28, 13);
  const bead = (size: number) => new THREE.SphereGeometry(size, fine(grain, 12, 6), fine(grain, 8, 4));
  put(
    torso,
    garment(grain, [
      [0.36, 0.42],
      [0.325, 0.72],
      [0.292, 1.02],
      [0.292, 1.26],
      [0.262, 1.43],
      [0.12, 1.55],
    ]),
    white,
    { size: [SLIM, 1, 0.84] }
  );
  put(torso, new THREE.TorusGeometry(0.362, 0.027, 7, fine(grain, 36, 18)), plum, {
    at: [0, 0.424, 0],
    turn: [FLAT, 0, 0],
    size: [SLIM, 0.84, 1],
  });
  put(torso, new THREE.TorusGeometry(0.3, 0.026, 7, around), plum, {
    at: [0, 0.95, 0.004],
    turn: [FLAT + 0.09, 0, 0],
    size: [SLIM, 0.86, 1.6],
  });
  put(torso, new THREE.BoxGeometry(0.085, 0.07, 0.02), brass, { at: [0, 0.927, 0.285] });
  put(torso, new THREE.CylinderGeometry(0.15, 0.158, 0.085, around, 1, true), plum, { at: [0, 1.56, 0.008] });
  for (let i = 0; i < 4; i++) {
    const [y, z] = [1.4 - i * 0.1, [0.232, 0.247, 0.252, 0.252][i]];
    put(torso, new THREE.BoxGeometry(0.15, 0.011, 0.01), fringe, { at: [0, y, z] });
    for (const side of [-1, 1]) put(torso, bead(0.018), brass, { at: [side * (0.088 - i * 0.008), y, z - 0.008] });
  }
  for (const [x, lean] of [
    [-0.135, 0.2],
    [-0.115, 0],
    [-0.095, -0.2],
  ]) {
    put(torso, new THREE.BoxGeometry(0.04, 0.085, 0.004), card, { at: [x, 1.165, 0.246], turn: [0, -0.35, lean] });
  }
  put(hat, new THREE.CylinderGeometry(0.146, 0.132, 0.135, around), plum, { at: [0, 0.148, -0.008] });
  put(hat, new THREE.CylinderGeometry(0.148, 0.148, 0.014, around), brass, { at: [0, 0.215, -0.008] });
  put(hat, new THREE.CylinderGeometry(0.1345, 0.134, 0.03, around), brass, { at: [0, 0.094, -0.008] });
  put(hat, bead(0.02), brass, { at: [0, 0.228, -0.008] });
  put(hat, new THREE.OctahedronGeometry(0.032), brass, { at: [0, 0.158, 0.134], size: [1, 1.2, 0.35] });
  put(head, new THREE.TorusGeometry(0.114, 0.0055, 5, fine(grain, 26, 13), Math.PI), shoe, {
    at: [0, 0.03, 0.012],
    turn: [0, 0, Math.PI],
    size: [0.98, 1.24, 1],
  });
  hat.rotation.set(0.06, 0, -0.13);

  dressLegs({ thigh: plum, shoe, radius: 0.094, flare: 0.1 });
  for (const knee of knees) {
    for (const [i, wide] of [0.088, 0.094, 0.098].entries()) {
      put(knee, new THREE.TorusGeometry(wide, 0.026, 7, around), plum, {
        at: [0, KNEE - HIP + 0.19 - i * 0.044, 0],
        turn: [FLAT + (i - 1) * 0.12, 0, 0],
      });
    }
  }
  const sleeve = { sleeve: white, hand: skin, radius: 0.09, splay: 0.16 };
  dressArms(sleeve, { ...sleeve, bend: 0.4 });
  const tassels = fine(grain, 16, 9);
  arms.forEach((arm, i) => {
    put(elbows[i], new THREE.CylinderGeometry(0.09, 0.105, 0.13, around, 1, true), plum, { at: [0, -0.24, 0] });
    put(elbows[i], new THREE.TorusGeometry(0.1, 0.009, 6, around), brass, { at: [0, -0.2, 0], turn: [FLAT, 0, 0] });
    put(arm, new THREE.CylinderGeometry(0.118, 0.13, 0.034, around), brass, { at: [0, 0.03, 0], size: [1.05, 1, 1] });
    for (let k = 0; k < tassels; k++) {
      const angle = (k / tassels) * Math.PI * 2;
      put(arm, new THREE.CylinderGeometry(0.0105, 0.006, 0.075, fine(grain, 6, 4)), fringe, {
        at: [Math.sin(angle) * 0.13, -0.016, Math.cos(angle) * 0.124],
      });
    }
  });
  Object.assign(gait, { stride: 0.42, swing: [0.4, 0.4], bounce: 0.03 });
  const salute = raiseHand(wearer, [-0.2, 1.79, 0.14]);
  return (amount) => {
    salute(Math.min(1, amount * 1.7));
    const slip = smooth(0.55, 0.95, amount);
    hat.position.set(0, -0.068 * slip, 0.012 * slip);
    hat.rotation.set(0.06 + 0.2 * slip, 0, -0.13 + 0.2 * slip);
  };
}
