import * as THREE from 'three';
import { brimGeometry, garment, pinchedCrown, sewn } from './fugitive-cloth';
import { BRIM, type Gesture, raiseHand, SLIM, type Wearer } from './outfit-kit';
import { addRaccoon, addTail, raccoonHead } from './outfits-toronto-raccoon';

type Outline = readonly (readonly [radius: number, height: number])[];

const TAN = 0xc09253;
const LEATHER = 0x5a3420;
const BRASS = { roughness: 0.35, metalness: 0.7 } as const;
const SQUASH = { size: [SLIM, 1, 0.78] } as const;
const HAT_Y = 0.074;
const BESIDE_THE_CROWN = [0.186, 0.118] as const;

/** Brown felt, with the transfer he has never handed in still in the band. */
function fedora({ grain, hat, paint, put }: Wearer) {
  const felt = paint(0x6d432d, { roughness: 0.9 });
  const ribbon = paint(0x241a1c, { roughness: 0.7 });
  put(hat, brimGeometry(0.245, 0.024, grain), felt, { at: [0, HAT_Y, 0] });
  put(hat, pinchedCrown(0.136, 0.158, grain), felt, { at: [0, HAT_Y, 0] });
  put(hat, new THREE.CylinderGeometry(0.136, 0.1385, 0.036, 30), ribbon, {
    at: [0, HAT_Y + 0.022, 0],
    size: [1, 1, 1.06],
  });
  const [paper, red] = [paint(0xfdf3d8), paint(0xd8433a)];
  const slip = { turn: [0, 0.62, -0.2] } as const;
  put(hat, new THREE.BoxGeometry(0.04, 0.075, 0.004), paper, { at: [0.09, HAT_Y + 0.052, 0.121], ...slip });
  put(hat, new THREE.BoxGeometry(0.041, 0.018, 0.006), red, { at: [0.0955, HAT_Y + 0.08, 0.119], ...slip });
}

function coat({ grain, torso, paint, put }: Wearer, outline: Outline, neck: number) {
  const cloth = paint(TAN, { roughness: 0.75, bothSides: true });
  put(torso, garment(grain, outline), cloth, SQUASH);
  put(torso, new THREE.CylinderGeometry(0.15, 0.108, 0.13, 30, 3, true, 1.1, Math.PI * 2 - 2.2), cloth, {
    at: [0, neck, -0.016],
  });
  return cloth;
}

const MAC: Outline = [
  [0.35, 0.44],
  [0.295, 0.72],
  [0.215, 1.02],
  [0.25, 1.3],
  [0.235, 1.46],
  [0.1, 1.56],
];

/** Coat, briefcase, tail. */
export function commuter(wearer: Wearer): Gesture {
  const { grain, torso, arms, paint, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { ear: BESIDE_THE_CROWN });
  fedora(wearer);
  const cloth = coat(wearer, MAC, 1.565);
  const leather = paint(LEATHER, { roughness: 0.55 });
  const brass = paint(0xd2a24c, BRASS);
  const wool = paint(0xb8382f, { roughness: 0.95 });
  const cream = paint(0xf4e8cf, { roughness: 0.95 });

  const placket = [
    [0.45, 0.02, 0.09],
    [1.0, 0.02, 0.09],
    [1.24, 0.03, 0.1],
  ] as const;
  put(torso, sewn(grain, MAC, placket, { out: 0.007 }), cloth, SQUASH);
  for (const side of [-1, 1]) {
    const span = (y: number, near: number, far: number) =>
      side > 0 ? ([y, near, far] as const) : ([y, -far, -near] as const);
    const lapel = [span(1.2, 0.04, 0.2), span(1.34, 0.2, 0.68), span(1.42, 0.28, 0.74), span(1.49, 0.34, 0.62)];
    put(torso, sewn(grain, MAC, lapel, { out: 0.014 }), cloth, SQUASH);
    put(torso, sewn(grain, MAC, [span(0.8, 0.62, 1.12), span(0.85, 0.6, 1.1)], { out: 0.012 }), cloth, SQUASH);
  }
  put(torso, new THREE.CylinderGeometry(0.225, 0.222, 0.05, 24), leather, { at: [0, 1.03, 0], size: [SLIM, 1, 0.8] });
  put(torso, new THREE.BoxGeometry(0.075, 0.06, 0.02), brass, { at: [0, 1.03, 0.18] });
  for (const y of [0.82, 0.93, 1.13]) {
    const out = 0.78 * (y < 1 ? 0.215 + (1.02 - y) * 0.27 : 0.215 + (y - 1.02) * 0.125);
    for (const x of [-0.05, 0.05]) put(torso, new THREE.SphereGeometry(0.012, 8, 6), leather, { at: [x, y, out] });
  }

  const scarf = [Math.PI / 2 - 0.12, 0, 0] as const;
  put(torso, new THREE.TorusGeometry(0.12, 0.042, 10, 28), wool, { at: [0, 1.525, 0.012], turn: scarf });
  put(torso, new THREE.TorusGeometry(0.126, 0.036, 10, 28), cream, { at: [0, 1.482, 0.022], turn: scarf });
  const hanging = { turn: [-0.05, 0, -0.06] } as const;
  put(torso, new THREE.BoxGeometry(0.095, 0.36, 0.026), wool, { at: [-0.075, 1.32, 0.212], ...hanging });
  for (const y of [1.18, 1.23])
    put(torso, new THREE.BoxGeometry(0.098, 0.022, 0.03), cream, { at: [-0.082, y, 0.216], ...hanging });

  dressLegs({ thigh: paint(0x3b3d47), shoe: paint(0x2c1a12, { roughness: 0.35 }) });
  dressArms({ sleeve: cloth, hand: fur.paw }, { sleeve: cloth, hand: fur.paw, grip: 1.55 });
  put(arms[1], new THREE.BoxGeometry(0.1, 0.28, 0.42), leather, { at: [0, -0.77, 0] });
  put(arms[1], new THREE.BoxGeometry(0.106, 0.025, 0.424), brass, { at: [0, -0.7, 0] });
  const slice = { at: [0.012, -0.615, 0.09], turn: [0.25, 0, 0] } as const;
  put(arms[1], new THREE.CylinderGeometry(0.075, 0.075, 0.014, 3), paint(0xf0b83c), {
    ...slice,
    turn: [0.25, 0, Math.PI / 2],
  });
  const tip = raiseHand(wearer);
  return (amount) => {
    tip(amount);
    wag(amount);
  };
}

const LONG: Outline = [
  [0.335, 0.2],
  [0.3, 0.42],
  [0.33, 0.66],
  [0.275, 0.9],
  [0.3, 1.14],
  [0.25, 1.36],
  [0.235, 1.56],
  [0.1, 1.7],
];
const LIFT = 0.15;

/** One talks, one walks, and one regrets this. */
export function stacked(wearer: Wearer): Gesture {
  const { torso, arms, head, gait, paint, part, put, dressLegs, dressArms } = wearer;
  const { fur, wag } = raccoonHead(wearer, { ear: BESIDE_THE_CROWN, lift: LIFT, root: [0, 1.12, -0.17] });
  fedora(wearer);
  const cloth = coat(wearer, LONG, 1.7);
  const dark = paint(0x1d1719, { roughness: 1 });
  const brass = paint(0xd2a24c, BRASS);
  const others = [
    { y: 1.16, lean: 0.14, look: 0.42 },
    { y: 0.67, lean: -0.1, look: -0.24 },
  ].map(({ y, lean, look }) => {
    put(torso, new THREE.SphereGeometry(0.13, 20, 12), dark, { at: [0, y, 0.176], size: [1.02, 1, 0.5] });
    put(torso, new THREE.TorusGeometry(0.128, 0.02, 8, 26), cloth, { at: [0, y, 0.226], size: [1, 1, 1.2] });
    for (const side of [-1, 1])
      put(torso, new THREE.SphereGeometry(0.03, 10, 7), fur.paw, {
        at: [side * 0.095, y - 0.098, 0.254],
        size: [0.9, 1.1, 0.8],
      });
    const small = part(torso, [0, y + 0.004, 0.232]);
    small.scale.setScalar(0.7);
    addRaccoon(wearer, small, fur, { ear: [0.1, 0.112], peeping: true });
    return { small, lean, look };
  });
  for (const [y, z] of [
    [0.36, 0.25],
    [0.48, 0.244],
    [0.9, 0.225],
    [1.36, 0.202],
    [1.47, 0.196],
  ])
    put(torso, new THREE.SphereGeometry(0.02, 10, 6), brass, { at: [0, y, z], size: [1, 1, 0.5] });
  const wags = [wag, addTail(wearer, fur, [0, 0.72, -0.2], -1), addTail(wearer, fur, [0, 0.36, -0.2])];

  dressLegs({ thigh: fur.paw, shoe: paint(0x2b2529, { roughness: 0.7 }), radius: 0.06 });
  dressArms({ sleeve: cloth, hand: fur.paw, splay: 0.16 });
  for (const arm of arms) arm.position.y += 0.12;
  Object.assign(gait, { stride: 0.34, swing: [0.4, 0.4], bounce: 0.06 });
  const tip = raiseHand(wearer, [BRIM[0], BRIM[1] + LIFT - 0.12, BRIM[2]]);
  return (amount) => {
    tip(amount);
    const wobble = Math.sin(amount * Math.PI * 2) * 0.045;
    torso.rotation.z = wobble;
    head.rotation.z = -wobble * 2.5;
    for (const { small, lean, look } of others) small.rotation.set(0, look * (1 - amount), lean + wobble * 3);
    for (const each of wags) each(amount);
  };
}
