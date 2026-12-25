import * as THREE from 'three';
import { type Grain, Sculpt, smooth } from './figure-sculpt';
import { garment } from './fugitive-cloth';
import { type Gesture, raiseHand, SLIM, type Wearer } from './outfit-kit';
import { snowHead } from './outfits-capitol';

const FLAT = Math.PI / 2;
const fine = (grain: Grain, near: number, far: number) => (grain === 'near' ? near : far);

const FLAME = [
  [0, 0.1],
  [0.18, 0.7],
  [0.36, 1],
  [0.58, 0.74],
  [0.8, 0.32],
  [1, 0.02],
] as const;

const flame = (grain: Grain) =>
  new Sculpt()
    .tube(
      FLAME.map(([up, wide]) => ({ at: [0, up * 0.105, 0] as const, rx: 0.023 * wide, ry: 0.023 * wide })),
      fine(grain, 10, 5)
    )
    .finish();

/** The table centrepiece, out for a walk. Three candles, and one of them is always first to give up. */
export function candelabra(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, elbows, gait, paint, part, put, dressLegs, dressArms } = wearer;
  snowHead(wearer);
  const velvet = paint(0x0f5a5c, { roughness: 0.75, bothSides: true });
  const satin = paint(0xf3e6cb, { roughness: 0.4, bothSides: true });
  const brass = paint(0xd6a240, { roughness: 0.26, metalness: 0.7 });
  const wax = paint(0xf8f0dc, { roughness: 0.5, weave: 'smooth' });
  const fire = paint(0xff8a2a, { glow: 0.95, glowColor: 0xff6a10, weave: 'smooth' });
  const heart = paint(0xffe27a, { glow: 1.3, glowColor: 0xffcf4a, weave: 'smooth' });
  const around = fine(grain, 26, 12);
  put(
    torso,
    garment(grain, [
      [0.3, 0.52],
      [0.255, 0.78],
      [0.19, 1.04],
      [0.232, 1.28],
      [0.215, 1.44],
      [0.08, 1.55],
    ]),
    velvet,
    { size: [SLIM, 1, 0.8] }
  );
  put(
    torso,
    garment(grain, [
      [0.16, 1.0],
      [0.172, 1.2],
      [0.15, 1.4],
      [0.07, 1.52],
    ]),
    satin,
    { at: [0, 0, 0.034], size: [0.8, 1, 0.94] }
  );
  for (const [y, wide] of [
    [0.54, 0.3],
    [0.62, 0.288],
    [1.04, 0.194],
  ]) {
    put(torso, new THREE.TorusGeometry(wide, 0.012, 7, fine(grain, 34, 16)), brass, {
      at: [0, y, 0],
      turn: [FLAT, 0, 0],
      size: [SLIM, 0.8, 1],
    });
  }
  for (let i = 0; i < 4; i++) {
    put(torso, new THREE.SphereGeometry(0.013, fine(grain, 10, 6), fine(grain, 7, 4)), brass, {
      at: [0, 1.08 + i * 0.085, 0.196 - Math.max(0, i - 1) * 0.004],
    });
  }
  put(torso, new THREE.TorusGeometry(0.1, 0.034, 8, around), satin, { at: [0, 1.545, 0.01], turn: [FLAT, 0, 0] });
  put(torso, new THREE.ConeGeometry(0.055, 0.13, fine(grain, 9, 6)), satin, {
    at: [0, 1.46, 0.165],
    turn: [0.12, 0, 0],
  });

  put(hat, new THREE.CylinderGeometry(0.15, 0.115, 0.035, around), brass, { at: [0, 0.125, -0.006] });
  put(hat, new THREE.CylinderGeometry(0.017, 0.03, 0.16, fine(grain, 14, 8)), brass, { at: [0, 0.215, -0.006] });
  put(hat, new THREE.SphereGeometry(0.034, around, fine(grain, 12, 6)), brass, { at: [0, 0.23, -0.006] });
  for (const side of [-1, 1]) {
    const bough = [
      [0, 0.225],
      [side * 0.07, 0.185],
      [side * 0.15, 0.2],
      [side * 0.17, 0.27],
    ].map(([x, y]) => new THREE.Vector3(x, y, -0.006));
    put(
      hat,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bough), fine(grain, 18, 8), 0.0115, fine(grain, 8, 5)),
      brass
    );
  }
  const candle = (x: number, y: number, tall: number) => {
    const z = -0.006;
    put(hat, new THREE.CylinderGeometry(0.04, 0.026, 0.02, fine(grain, 18, 9)), brass, { at: [x, y, z] });
    put(hat, new THREE.CylinderGeometry(0.0205, 0.022, tall, fine(grain, 14, 8)), wax, { at: [x, y + tall / 2, z] });
    put(hat, new THREE.SphereGeometry(0.009, fine(grain, 8, 5), fine(grain, 6, 4)), wax, {
      at: [x + 0.018, y + tall * 0.72, z + 0.01],
      size: [1, 2.6, 1],
    });
    const lit = part(hat, [x, y + tall, z]);
    put(lit, flame(grain), fire);
    put(lit, flame(grain), heart, { at: [0, 0.006, 0.012], size: [0.5, 0.52, 0.6] });
    return lit;
  };
  const flames = [candle(0, 0.3, 0.1), candle(-0.17, 0.28, 0.075), candle(0.17, 0.28, 0.075)];
  for (const arm of arms) {
    put(arm, new THREE.SphereGeometry(0.098, around, fine(grain, 10, 5), 0, Math.PI * 2, 0, FLAT), brass, {
      at: [0, -0.006, 0],
      size: [1, 0.55, 1],
    });
  }

  dressLegs({ thigh: satin, shoe: brass, radius: 0.07, flare: 0.055 });
  dressArms(
    { sleeve: velvet, hand: satin, radius: 0.064 },
    { sleeve: velvet, hand: satin, radius: 0.064, bend: 1.35, splay: 0.26 }
  );
  for (const elbow of elbows) {
    put(elbow, new THREE.CylinderGeometry(0.066, 0.085, 0.06, around), satin, { at: [0, -0.2, 0] });
  }
  put(elbows[1], new THREE.CylinderGeometry(0.008, 0.008, 0.4, 7), brass, { at: [0, -0.29, 0.1], turn: [FLAT, 0, 0] });
  put(elbows[1], new THREE.ConeGeometry(0.036, 0.07, fine(grain, 16, 8)), brass, { at: [0, -0.265, 0.3] });
  Object.assign(gait, { stride: 0.4, swing: [0.26, 0.04], bounce: 0.016 });
  const greet = raiseHand(wearer, [-0.32, 1.84, 0.12]);
  return (amount) => {
    greet(amount);
    head.rotation.x = 0.16 * Math.sin(amount * Math.PI);
    flames.forEach((lit, i) => {
      const flicker = Math.sin(amount * 21 + i * 2.1) - Math.sin(i * 2.1);
      const tall = i === 2 ? 1 - 0.72 * smooth(0.55, 1, amount) : 1 + amount * (0.85 + 0.14 * flicker);
      lit.scale.set(1 + 0.3 * amount, tall, 1 + 0.3 * amount);
      lit.rotation.z = 0.12 * amount * flicker;
    });
  };
}
