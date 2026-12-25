import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { around, type Grain, Sculpt, type Spot } from './figure-sculpt';
import { type Gesture, HEAD_Y, type Wearer } from './outfit-kit';
import { raccoonHead } from './outfits-toronto-raccoon';

const FLAT = Math.PI / 2;

/** Walls from ring to ring, square with rounded corners. */
function box(rings: readonly (readonly [y: number, half: number])[], grain: Grain) {
  const columns = grain === 'near' ? 32 : 16;
  return new Sculpt()
    .sheet(rings.length, columns, (r, c) => {
      const [y, half] = rings[r];
      const [x, z] = around([y, half, half * 0.92, half * 0.92], (c / columns) * Math.PI * 2, 0.36);
      return { x, y, z };
    })
    .finish();
}

const [FOOT, RIM] = [0.5, 1.45];
const DUCK = 0.15;
const DROP = -0.045;

/** The bin that was meant to be raccoon-proof. */
export function greenBin(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, arms, gait, paint, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { ear: [0.158, 0.05], lift: DROP, root: [0, 0.6, -0.2] });
  const green = paint(0x2e8049, { roughness: 0.42 });
  const light = paint(0x43a060, { roughness: 0.42 });
  const inside = paint(0x0f1f15, { roughness: 1 });
  const black = paint(0x17191c, { roughness: 0.5 });
  const steel = paint(0xb9c2c8, { roughness: 0.3, metalness: 0.7 });
  const peel = paint(0xf2cd3a, { roughness: 0.6, weave: 'smooth' });
  put(
    torso,
    box(
      [
        [FOOT, 0],
        [FOOT, 0.17],
        [FOOT + 0.03, 0.2],
        [1.36, 0.268],
        [1.36, 0],
      ],
      grain
    ),
    green
  );
  put(
    torso,
    box(
      [
        [1.35, 0],
        [1.35, 0.27],
        [1.36, 0.295],
        [RIM - 0.01, 0.3],
        [RIM, 0.29],
        [RIM, 0],
      ],
      grain
    ),
    light
  );
  put(
    torso,
    box(
      [
        [RIM - 0.02, 0],
        [RIM - 0.02, 0.262],
        [RIM + 0.002, 0.262],
        [RIM + 0.002, 0],
      ],
      grain
    ),
    inside
  );
  for (const x of [-0.13, 0.13])
    put(torso, new THREE.BoxGeometry(0.028, 0.66, 0.02), light, { at: [x, 0.95, -0.226], turn: [0.075, 0, 0] });
  for (const side of [-1, 1])
    put(torso, new THREE.CylinderGeometry(0.075, 0.075, 0.05, 18), black, {
      at: [side * 0.19, FOOT + 0.05, -0.2],
      turn: [0, 0, FLAT],
    });

  const sticker = paintTexture(256, 192, (ctx) => {
    ctx.fillStyle = '#f7f3e4';
    ctx.fillRect(0, 0, 256, 192);
    ctx.fillStyle = '#d23b2f';
    ctx.fillRect(0, 0, 256, 22);
    ctx.fillStyle = '#17512c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 47px Helvetica, Arial, sans-serif';
    ctx.fillText('RACCOON', 128, 78, 236);
    ctx.font = '900 70px Helvetica, Arial, sans-serif';
    ctx.fillText('PROOF', 128, 142, 236);
  });
  put(torso, new THREE.PlaneGeometry(0.34, 0.255), paint(0xffffff, { picture: sticker, roughness: 0.6 }), {
    at: [0, 1.04, 0.2445],
    turn: [-0.072, 0, 0.035],
  });
  put(torso, new THREE.CylinderGeometry(0.03, 0.03, 0.026, 16), steel, {
    at: [0, RIM - 0.04, 0.285],
    turn: [FLAT, 0, 0],
  });
  put(torso, new THREE.BoxGeometry(0.016, 0.07, 0.014), steel, { at: [0.016, RIM - 0.07, 0.296], turn: [0, 0, 0.5] });

  const lid = new THREE.Group();
  lid.position.set(0, 0.118, -0.01);
  lid.rotation.set(-0.1, 0, 0.09);
  hat.add(lid);
  put(
    lid,
    box(
      [
        [0, 0],
        [0, 0.315],
        [0.03, 0.325],
        [0.052, 0.315],
        [0.085, 0.24],
        [0.092, 0],
      ],
      grain
    ),
    light
  );
  put(lid, new THREE.BoxGeometry(0.17, 0.026, 0.05), green, { at: [0, 0.03, 0.31] });
  const skin = new Sculpt();
  const strips: readonly (readonly Spot[])[] = [
    [
      [0.1, 0.125, 0.05],
      [0.15, 0.13, 0.1],
      [0.19, 0.085, 0.17],
    ],
    [
      [0.1, 0.125, 0.05],
      [0.18, 0.125, 0.01],
      [0.26, 0.075, -0.01],
    ],
    [
      [0.1, 0.125, 0.05],
      [0.06, 0.128, 0.13],
      [0.05, 0.085, 0.22],
    ],
  ];
  for (const [a, b, c] of strips) {
    skin.bar(a, b, 0.014, 0.026, 6);
    skin.bar(b, c, 0.026, 0.004, 6);
  }
  skin.bar([0.1, 0.12, 0.05], [0.105, 0.165, 0.04], 0.014, 0.008, 6);
  put(lid, skin.finish(), peel);

  dressLegs({ thigh: paint(0x7f7a78, { weave: 'hair' }), shoe: paint(0x2b2529, { roughness: 0.7 }), flare: 0.05 });
  dressArms({ sleeve: paint(0x7f7a78, { weave: 'hair' }), hand: fur.paw, splay: 0.3, bend: 0.35, radius: 0.056 });
  arms.forEach((arm, i) => {
    arm.position.set((i ? 1 : -1) * 0.262, 1.2, 0);
  });
  Object.assign(gait, { stride: 0.32, swing: [0.45, 0.45], bounce: 0.05 });
  return (amount) => {
    head.position.y = HEAD_Y + DROP - DUCK * amount;
    lid.rotation.set(-0.1 * (1 - amount), 0, 0.09 * (1 - amount));
    arms.forEach((arm, i) => {
      arm.rotation.z = (i ? 1 : -1) * (0.3 - 0.2 * amount);
    });
    wag(amount);
  };
}
