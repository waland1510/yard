import * as THREE from 'three';
import { beard as beardGeometry } from './figure-heads';
import type { Grain } from './figure-sculpt';
import { garment } from './fugitive-cloth';
import { addFace, addHair, type Gesture, raiseHand, SKIN, SLIM, type Wearer } from './outfit-kit';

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

/** Whatever he puts on, the beard comes too. */
export function snowHead(wearer: Wearer, hair = true): THREE.MeshStandardMaterial {
  const { grain, head, paint, put } = wearer;
  const skin = paint(PALE, SKIN);
  addFace(wearer, skin);
  if (hair) addHair(wearer, 0xf2f0ea);
  put(head, beardGeometry(grain), paint(0xf6f4ef, { roughness: 0.6, weave: 'hair' }), {
    at: [0, -0.078, -0.012],
    size: [1.14, 1.08, 1.18],
  });
  return skin;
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
