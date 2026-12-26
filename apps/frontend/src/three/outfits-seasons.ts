import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { type Grain, Sculpt } from './figure-sculpt';
import { onFace } from './fugitive-face';
import { addFace, type Gesture, HEAD_Y, HIP, type Wearer } from './outfit-kit';

const FLAT = Math.PI / 2;
const SIDES = [-1, 1] as const;

/** Goes down until whatever he is hiding in stands on the ground. */
export function sinking({ torso, legs }: Wearer, depth: number): Gesture {
  return (amount) => {
    torso.position.y = -depth * amount;
    for (const leg of legs) {
      leg.position.y = HIP - depth * amount;
      leg.scale.y = 1 - (depth / HIP) * amount;
    }
  };
}

type Ring = readonly [radius: number, height: number];

/** Cloth or clay turned on a wheel, with folds that grow towards the hem. */
export function turned(grain: Grain, rings: readonly Ring[], folds = 0, deep = 0) {
  const columns = grain === 'near' ? 56 : 24;
  return new Sculpt()
    .sheet(rings.length, columns, (r, c) => {
      const [radius, y] = rings[r];
      const angle = (c / columns) * Math.PI * 2;
      const fold = 1 + deep * (1 - r / (rings.length - 1)) * Math.sin(angle * folds);
      return { x: Math.sin(angle) * radius * fold, y, z: Math.cos(angle) * radius * fold };
    })
    .finish();
}

/** A ball with a window at the front for his face. */
export const hood = (radius: number, opening: number, grain: Grain) =>
  new THREE.SphereGeometry(
    radius,
    grain === 'near' ? 32 : 16,
    grain === 'near' ? 20 : 10,
    FLAT + opening,
    Math.PI * 2 - opening * 2
  );

/** Everything but the carrot is snow, and the carrot is on elastic. */
export function snowman(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const snow = paint(0xf1f5fa, { roughness: 0.95, bothSides: true, weave: 'smooth' });
  const coal = paint(0x17181b, { roughness: 0.6 });
  const felt = paint(0x1b1b20, { roughness: 0.75 });
  const wool = paint(0xc32a2c, { roughness: 0.95 });
  const carrot = paint(0xf07a1c, { roughness: 0.7, weave: 'smooth' });
  const bark = paint(0x5c3f2a, { roughness: 0.95 });
  const round = grain === 'near' ? ([36, 22] as const) : ([18, 11] as const);
  put(torso, new THREE.SphereGeometry(0.4, ...round), snow, { at: [0, 0.68, 0], size: [1, 0.92, 0.94] });
  put(torso, new THREE.SphereGeometry(0.295, ...round), snow, { at: [0, 1.2, 0], size: [1, 0.96, 0.94] });
  for (const [y, z] of [
    [1.32, 0.255],
    [1.2, 0.282],
    [1.08, 0.255],
    [0.82, 0.355],
  ])
    put(torso, new THREE.SphereGeometry(0.026, 9, 7), coal, { at: [0, y, z], size: [1.1, 0.95, 0.7] });

  addFace(wearer, skin);
  put(head, hood(0.212, 0.72, grain), snow, { at: [0, 0.012, -0.03], size: [1, 1.04, 1.06] });
  const [x, y, z] = onFace(0, -0.028, 0.012);
  put(head, new THREE.ConeGeometry(0.026, 0.17, 10), carrot, { at: [x, y, z + 0.075], turn: [FLAT + 0.08, 0, 0] });

  put(torso, new THREE.TorusGeometry(0.165, 0.05, 10, 30), wool, { at: [0, 1.475, 0.01], turn: [FLAT - 0.1, 0, 0] });
  put(torso, new THREE.BoxGeometry(0.095, 0.36, 0.03), wool, { at: [0.11, 1.28, 0.275], turn: [-0.12, 0.3, 0.12] });
  put(hat, new THREE.CylinderGeometry(0.235, 0.235, 0.02, 32), felt, { at: [0, 0.165, -0.03] });
  put(hat, new THREE.CylinderGeometry(0.15, 0.138, 0.24, 28), felt, { at: [0, 0.285, -0.03] });
  put(hat, new THREE.CylinderGeometry(0.143, 0.141, 0.045, 28), wool, { at: [0, 0.2, -0.03] });
  put(hat, new THREE.ConeGeometry(0.03, 0.1, 4), paint(0x2f7a3e), { at: [0.145, 0.225, 0.02], turn: [0, 0, 1.9] });
  put(hat, new THREE.SphereGeometry(0.015, 8, 6), wool, { at: [0.142, 0.205, 0.055] });

  dressLegs({ thigh: felt, shoe: paint(0x0b0b0d, { roughness: 0.3 }) });
  dressArms({ sleeve: bark, hand: wool, radius: 0.03, splay: 0.72, bend: 0.4 });
  const [left, right] = wearer.elbows;
  for (const elbow of [left, right])
    for (const [step, lean] of [
      [-0.08, 0.7],
      [-0.16, -0.8],
    ])
      put(elbow, new THREE.CylinderGeometry(0.004, 0.011, 0.13, 6), bark, {
        at: [Math.sin(lean) * 0.055, step, 0],
        turn: [0, 0, -lean],
      });
  Object.assign(gait, { stride: 0.3, swing: [0.2, 0.2], bounce: 0.06 });
  const sink = sinking(wearer, 0.33);
  return (amount) => {
    sink(amount);
    hat.position.y = 0.09 * amount;
    hat.rotation.z = 0.24 * amount;
  };
}

/** One petal, hollow side to the middle, standing on its foot. */
function petal(grain: Grain) {
  const [rows, columns] = grain === 'near' ? [12, 11] : [7, 6];
  const cup = new Sculpt().sheet(
    rows,
    columns,
    (r, c) => {
      const up = r / (rows - 1);
      const across = (c / (columns - 1)) * 2 - 1;
      const wide = 0.125 * Math.sin(Math.PI * (0.16 + 0.8 * up)) ** 0.8;
      const out = 0.1 * Math.sin(Math.PI * Math.min(1, up * 0.92)) - 0.06 * across * across;
      return { x: across * wide, y: up * 0.46, z: out };
    },
    false
  );
  return cup.finish();
}

/** He was told to blend in with Regent's Park. */
export function tulip(wearer: Wearer): Gesture {
  const { grain, torso, head, part, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const red = paint(0xd8263c, { roughness: 0.5, bothSides: true, weave: 'smooth' });
  const deep = paint(0xa9152f, { roughness: 0.55, bothSides: true, weave: 'smooth' });
  const green = paint(0x4d8a3c, { roughness: 0.65 });
  const leaf = paint(0x3f7a38, { roughness: 0.55, bothSides: true, weave: 'smooth' });
  const clay = paint(0xb5613c, { roughness: 0.9, weave: 'smooth' });
  const soil = paint(0x35241b, { roughness: 1 });
  put(
    torso,
    turned(grain, [
      [0, 0.5],
      [0.25, 0.5],
      [0.345, 0.93],
      [0.345, 0.94],
      [0.385, 0.94],
      [0.395, 1.05],
      [0.345, 1.05],
      [0.335, 0.98],
      [0, 0.98],
    ]),
    clay
  );
  put(torso, new THREE.SphereGeometry(0.33, 22, 8), soil, { at: [0, 0.97, 0], size: [1, 0.16, 1] });
  put(torso, new THREE.CylinderGeometry(0.1, 0.17, 0.52, 18), green, { at: [0, 1.24, 0] });
  for (const side of SIDES)
    put(torso, petal(grain), leaf, {
      at: [side * 0.17, 0.96, 0.06],
      turn: [0.1, side * 1.1, side * -0.34],
      size: [0.8, 1.25, 1],
    });

  addFace(wearer, skin);
  const bloom = part(head, [0, -0.24, 0]);
  const petals = [
    [Math.PI, 0.1, 1],
    [Math.PI - 1.05, 0.12, 1],
    [Math.PI + 1.05, 0.12, 1],
    [Math.PI - 0.52, 0.17, 0.94],
    [Math.PI + 0.52, 0.17, 0.94],
    [0.98, 0.42, 0.78],
    [-0.98, 0.42, 0.78],
    [0, 1.05, 0.56],
  ] as const;
  petals.forEach(([turn, lean, size], i) => {
    const stand = new THREE.Group();
    stand.rotation.y = turn;
    bloom.add(stand);
    put(stand, petal(grain), i > 2 && i < 5 ? deep : red, {
      at: [0, 0, 0.07],
      turn: [lean, 0, 0],
      size: [1.35, size, 1.2],
    });
  });
  put(head, new THREE.SphereGeometry(0.13, 16, 10), green, { at: [0, -0.25, 0], size: [1, 0.6, 1] });

  const label = paintTexture(192, 128, (ctx) => {
    ctx.fillStyle = '#fbf6e6';
    ctx.fillRect(0, 0, 192, 128);
    ctx.fillStyle = '#26402a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 40px Georgia, serif';
    ctx.fillText('PLEASE', 96, 44, 172);
    ctx.fillText('WATER', 96, 88, 172);
  });
  put(torso, new THREE.BoxGeometry(0.014, 0.3, 0.008), paint(0xd9c79c), {
    at: [0.13, 1.1, 0.27],
    turn: [-0.1, 0, 0.1],
  });
  put(torso, new THREE.PlaneGeometry(0.2, 0.133), paint(0xffffff, { picture: label, roughness: 0.7 }), {
    at: [0.115, 1.23, 0.272],
    turn: [-0.1, 0, 0.1],
  });

  dressLegs({ thigh: green, shoe: paint(0x2b2018, { roughness: 0.5 }) });
  dressArms({ sleeve: green, hand: leaf, radius: 0.05, splay: 0.42, bend: 0.3 });
  Object.assign(gait, { stride: 0.32, swing: [0.3, 0.3], bounce: 0.05 });
  const sink = sinking(wearer, 0.46);
  return (amount) => {
    sink(amount);
    bloom.scale.set(1 - 0.14 * amount, 1 + 0.1 * amount, 1 - 0.14 * amount);
  };
}

function waffle() {
  return paintTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#d9994a';
    ctx.fillRect(0, 0, 256, 256);
    for (const [colour, shift] of [
      ['#a8682a', 0],
      ['#efb869', 5],
    ] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = -8; i <= 16; i++) {
        ctx.moveTo(i * 32 + shift, 0);
        ctx.lineTo(i * 32 + 256 + shift, 256);
        ctx.moveTo(i * 32 + shift, 256);
        ctx.lineTo(i * 32 + 256 + shift, 0);
      }
      ctx.stroke();
    }
  });
}

/** Two scoops, one flake, no idea where he went. */
export function iceCream(wearer: Wearer): Gesture {
  const { grain, torso, head, hat, gait, paint, put, skin, dressLegs, dressArms } = wearer;
  const cone = paint(0xffffff, { picture: waffle(), roughness: 0.75, weave: 'smooth' });
  const pink = paint(0xf49ab5, { roughness: 0.55, bothSides: true, weave: 'smooth' });
  const cream = paint(0xfff1d4, { roughness: 0.55, weave: 'smooth' });
  const chocolate = paint(0x4b2a1a, { roughness: 0.6, weave: 'smooth' });
  const cherry = paint(0xc4142c, { roughness: 0.2 });
  put(torso, new THREE.CylinderGeometry(0.35, 0.1, 0.86, grain === 'near' ? 36 : 18, 1), cone, { at: [0, 0.83, 0] });
  put(torso, new THREE.CylinderGeometry(0.375, 0.36, 0.09, grain === 'near' ? 36 : 18), cone, { at: [0, 1.25, 0] });
  put(torso, new THREE.SphereGeometry(0.335, 28, 16), cream, { at: [0, 1.34, 0], size: [1, 0.66, 1] });
  for (let i = 0; i < 9; i++) {
    const angle = i * 0.7 + 0.2;
    const long = 0.05 + ((i * 7) % 4) * 0.022;
    put(torso, new THREE.SphereGeometry(0.046, 10, 8), cream, {
      at: [Math.sin(angle) * 0.345, 1.27 - long * 0.5, Math.cos(angle) * 0.345],
      size: [1, 1 + long * 9, 0.7],
    });
  }

  addFace(wearer, skin);
  put(head, hood(0.225, 0.74, grain), pink, { at: [0, 0.008, -0.03], size: [1.04, 1, 1.06] });
  for (let i = 0; i < 10; i++) {
    const angle = 0.95 + (i / 9) * (Math.PI * 2 - 1.9);
    put(head, new THREE.SphereGeometry(0.062, 10, 7), pink, {
      at: [Math.sin(angle) * 0.2, -0.17 + 0.02 * (i % 2), Math.cos(angle) * 0.2 - 0.03],
    });
  }
  const colours = [0x4aa3df, 0xffd23f, 0xffffff, 0x59b86b].map((colour) => paint(colour, { roughness: 0.4 }));
  for (let i = 0; i < 26; i++) {
    const [turn, up] = [1 + ((i * 2.4) % (Math.PI * 2 - 2)), 0.25 + ((i * 0.37) % 1) * 1.05];
    const [across, high] = [Math.cos(up) * 0.236, Math.sin(up) * 0.228];
    put(head, new THREE.CapsuleGeometry(0.007, 0.022, 2, 6), colours[i % 4], {
      at: [Math.sin(turn) * across, 0.008 + high, Math.cos(turn) * across - 0.03],
      turn: [i, i * 1.7, i * 0.6],
    });
  }
  put(hat, new THREE.CylinderGeometry(0.032, 0.032, 0.3, 10), chocolate, {
    at: [0.11, 0.27, -0.06],
    turn: [0.1, 0, -0.42],
  });
  put(hat, new THREE.SphereGeometry(0.056, 16, 12), cherry, { at: [-0.02, 0.27, -0.03] });
  put(hat, new THREE.TorusGeometry(0.07, 0.005, 5, 12, 1.3), chocolate, { at: [-0.087, 0.33, -0.03] });

  dressLegs({ thigh: paint(0xf6efe0), shoe: paint(0xf49ab5, { roughness: 0.4 }) });
  dressArms({ sleeve: cream, hand: paint(0xfdfdfd), radius: 0.05, splay: 0.4, bend: 0.45 });
  Object.assign(gait, { stride: 0.34, swing: [0.4, 0.4], bounce: 0.05 });
  const sink = sinking(wearer, 0.38);
  return (amount) => {
    sink(amount);
    hat.position.y = -0.05 * amount;
    head.rotation.z = 0.12 * Math.sin(amount * Math.PI);
  };
}

const SHEET: readonly Ring[] = [
  [0.43, 0.27],
  [0.39, 0.5],
  [0.345, 0.8],
  [0.3, 1.1],
  [0.272, 1.32],
  [0.225, 1.47],
  [0.172, 1.56],
  [0.163, 1.64],
  [0.17, 1.72],
  [0.16, 1.81],
  [0.115, 1.88],
  [0.05, 1.905],
  [0, 1.908],
];

/** The hotel wants it back. */
export function bedsheet(wearer: Wearer): Gesture {
  const { grain, torso, hat, arms, elbows, gait, paint, put, dressLegs, dressArms } = wearer;
  const linen = paint(0xf0ede6, { roughness: 0.95, bothSides: true });
  const hole = paint(0x0c0c10, { roughness: 0.9 });
  const white = paint(0xe6e1d6, { roughness: 0.2 });
  const iris = paint(0x4a3524, { roughness: 0.15 });
  const felt = paint(0x1b1b20, { roughness: 0.8 });
  const blue = paint(0x5f86b8, { roughness: 0.9 });
  put(torso, turned(grain, SHEET, 9, 0.085), linen);
  const [across, down] = grain === 'near' ? [18, 12] : [8, 6];
  for (const side of SIDES) {
    put(torso, new THREE.SphereGeometry(0.05, across, down), hole, {
      at: [side * 0.066, 1.7, 0.138],
      size: [0.82, 1.2, 0.5],
    });
    put(torso, new THREE.SphereGeometry(0.021, 12, 9), white, {
      at: [side * 0.062, 1.705, 0.156],
      size: [1.15, 0.8, 0.6],
    });
    put(torso, new THREE.SphereGeometry(0.0105, 10, 7), iris, { at: [side * 0.062, 1.705, 0.167], size: [1, 1, 0.5] });
  }
  put(torso, new THREE.BoxGeometry(0.078, 0.085, 0.006), blue, { at: [0.15, 0.74, 0.335], turn: [-0.14, 0.42, 0.06] });
  const tag = paintTexture(256, 144, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#28425f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText('HOTEL', 128, 42, 232);
    ctx.font = '700 32px Georgia, serif';
    ctx.fillText('PLEASE RETURN', 128, 98, 232);
  });
  put(torso, new THREE.PlaneGeometry(0.17, 0.095), paint(0xffffff, { picture: tag, roughness: 0.8 }), {
    at: [-0.12, 0.62, 0.39],
    turn: [-0.14, -0.28, -0.05],
  });
  const top = 1.862 - HEAD_Y;
  put(hat, new THREE.CylinderGeometry(0.19, 0.19, 0.016, 30), felt, { at: [0, top, 0], turn: [-0.05, 0, 0.08] });
  put(hat, new THREE.SphereGeometry(0.128, 24, 12, 0, Math.PI * 2, 0, FLAT), felt, {
    at: [0, top, 0],
    turn: [-0.05, 0, 0.08],
  });
  put(hat, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 26), blue, { at: [0, top + 0.02, 0], turn: [-0.05, 0, 0.08] });

  dressLegs({ thigh: felt, shoe: paint(0x0b0b0d, { roughness: 0.25 }) });
  dressArms({ sleeve: linen, hand: linen, radius: 0.085, splay: 0.42, bend: 0.5 });
  Object.assign(gait, { stride: 0.36, swing: [0.12, 0.12], bounce: 0.07 });
  const rest = arms.map(({ rotation }) => rotation.x);
  return (amount) => {
    arms.forEach((arm, i) => {
      arm.rotation.x = rest[i] - 1.75 * amount;
    });
    for (const elbow of elbows) elbow.rotation.x = -0.5 + 0.2 * amount;
    torso.position.y = 0.05 * Math.sin(amount * Math.PI);
  };
}
