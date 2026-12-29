import * as THREE from 'three';
import { darker, WHOLE } from '../court-kit';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { type Inlay, inlaid, ringed } from '../wizard-lathe';
import { made } from './oxford-circus-trickster';

const { smoothstep } = THREE.MathUtils;
const [PLUM, RUST, SEA, ROSE] = [0x7a3f9c, 0xe0762a, 0x2f8f7a, 0xc93348];
const [GOLD, BRIGHT, CREAM, INK] = [0xd9a53c, 0xffd36a, 0xfff1da, 0x1a1016];
const [SKIN, BLUSH] = [0xffe2c8, 0xe88a74];
const SIDE = 1.1;

const STAR = (() => {
  const outline = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const [r, a] = [i % 2 ? 0.46 : 1, (i * Math.PI) / 5];
    outline[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  return new THREE.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false });
})();

function box(kit: StreetKit, [x, y, z]: Point) {
  const half = SIDE / 2;
  kit.at(x, y, z, 0, () => {
    kit.shape(bevelled(SIDE - 0.02, 0.92, SIDE - 0.02, 0.02), 'trim', PLUM, [0, 0.52, 0], WHOLE);
    kit.slab('trim', 0x1c0d2a, [0, 0.984, 0], [SIDE - 0.14, 0.01, SIDE - 0.14]);
    for (const [up, thick] of [
      [0.09, 0.1],
      [0.985, 0.07],
    ])
      for (const side of [-1, 1]) {
        kit.shape(bevelled(SIDE + 0.08, thick, 0.09, 0.014), 'trim', GOLD, [0, up, side * (half - 0.02)], WHOLE);
        kit.shape(bevelled(0.09, thick, SIDE - 0.1, 0.014), 'trim', GOLD, [side * (half - 0.02), up, 0], WHOLE);
      }
    for (let i = 0; i < 4; i++)
      kit.at(0, 0, 0, (i * Math.PI) / 2, () => {
        kit.shape(bevelled(0.8, 0.62, 0.03, 0.012), 'trim', [SEA, RUST, ROSE, RUST][i], [0, 0.54, half], WHOLE);
        kit.shape(STAR, 'trim', BRIGHT, [0, 0.52, half + 0.01], [0.24, 0.24, 0.02]);
        kit.ball('trim', GOLD, [half - 0.03, 0.02, half - 0.03], [0.07, 0.05, 0.07]);
      });
    const lid = new THREE.Matrix4().makeRotationX(-1.42).setPosition(0, 1.02, -half + 0.02);
    kit.within(lid, () => {
      kit.shape(bevelled(SIDE + 0.06, 0.06, SIDE + 0.04, 0.018), 'trim', PLUM, [0, 0.02, half], WHOLE);
      kit.shape(bevelled(SIDE - 0.14, 0.02, SIDE - 0.16, 0.008), 'trim', ROSE, [0, -0.014, half], WHOLE);
      kit.shape(STAR, 'trim', BRIGHT, [0, -0.02, half], [0.3, 0.3, 0.012], [Math.PI / 2, 0, 0]);
    });
    for (const side of [-1, 1]) kit.slab('trim', GOLD, [side * 0.3, 1.0, -half - 0.03], [0.16, 0.12, 0.03]);
    const crank: Joint[] = [
      [half - 0.03, 0.4, 0, 0.026],
      [half + 0.09, 0.4, 0, 0.024],
      [half + 0.12, 0.42, 0.02, 0.022],
      [half + 0.12, 0.55, 0.13, 0.022],
      [half + 0.14, 0.57, 0.15, 0.022],
      [half + 0.22, 0.57, 0.15, 0.02],
    ];
    const handle = limb(crank, { sides: kit.fine ? 8 : 5, steps: kit.fine ? 14 : 7 });
    kit.shape(handle, 'trim', GOLD, [0, 0, 0], WHOLE);
    handle.dispose();
    kit.ball('trim', ROSE, [half + 0.24, 0.57, 0.15], [0.055, 0.05, 0.05]);
  });
}

function ruff(inner: number, outer: number, pleats: number, high: number) {
  const [spots, faces]: number[][] = [[], []];
  const count = pleats * 2;
  for (const side of [1, -1]) {
    const first = spots.length / 3;
    for (let i = 0; i <= count; i++) {
      const [a, up] = [(i / count) * Math.PI * 2, i % 2 ? high : -high];
      spots.push(Math.sin(a) * inner, up * 0.3 + side * 0.002, Math.cos(a) * inner);
      spots.push(Math.sin(a) * outer, up - 0.04 + side * 0.002, Math.cos(a) * outer);
      if (i === count) continue;
      const [p, q, r, s] = [first + i * 2, first + i * 2 + 1, first + i * 2 + 2, first + i * 2 + 3];
      if (side > 0) faces.push(p, q, r, r, q, s);
      else faces.push(p, r, q, r, s, q);
    }
  }
  const cloth = new THREE.BufferGeometry();
  cloth.setAttribute('position', new THREE.Float32BufferAttribute(spots, 3));
  cloth.setIndex(faces);
  const creased = cloth.toNonIndexed();
  creased.computeVertexNormals();
  return creased;
}

const HEAD: readonly Inlay[] = [
  [0.13, 0.0, SKIN],
  [0.14, 0.1, SKIN],
  [0.23, 0.16, SKIN],
  [0.32, 0.28, SKIN],
  [0.36, 0.44, SKIN],
  [0.35, 0.6, SKIN],
  [0.28, 0.76, SKIN],
  [0.15, 0.87, SKIN],
  [0, 0.9, SKIN],
];
const BELL: readonly Inlay[] = [
  [0, -0.07, INK],
  [0.02, -0.068, INK],
  [0.05, -0.05, GOLD],
  [0.066, -0.012, GOLD],
  [0.07, 0, BRIGHT],
  [0.066, 0.012, GOLD],
  [0.045, 0.05, BRIGHT],
  [0, 0.066, GOLD],
];

function jester(kit: StreetKit) {
  const near = kit.fine;
  const cast = (colour: number, joints: readonly Joint[], sides = near ? 9 : 5) => {
    const shape = limb(joints, { sides, steps: near ? joints.length * 3 : joints.length + 1 });
    kit.shape(shape, 'solid', colour, [0, 0, 0], WHOLE);
    shape.dispose();
  };
  for (const [colour, out, up, wide] of [
    [RUST, 0.5, 0.05, 0.075],
    [CREAM, 0.42, 0.12, 0.06],
  ] as const) {
    const collar = ruff(0.14, out, near ? 15 : 8, wide);
    kit.shape(collar, 'solid', colour, [0, up, 0], WHOLE);
    collar.dispose();
  }
  const [skull, bell] = [inlaid(HEAD, near ? 20 : 8), inlaid(BELL, near ? 12 : 6)];
  kit.shape(skull, 'solid', 0xffffff, [0, 0.1, 0], [1, 1, 0.94]);
  cast(ROSE, [
    [0, 0.6, 0.31, 0.05],
    [0, 0.56, 0.42, 0.05],
    [0, 0.575, 0.52, 0.055],
    [0, 0.63, 0.58, 0.035],
    [0, 0.65, 0.59, 0.004],
  ]);
  cast(0x6a1420, [
    [-0.21, 0.5, 0.25, 0.008],
    [-0.14, 0.41, 0.295, 0.028],
    [0, 0.365, 0.318, 0.042],
    [0.14, 0.41, 0.295, 0.028],
    [0.21, 0.5, 0.25, 0.008],
  ]);
  if (near)
    for (let i = -3; i <= 3; i++)
      kit.slab(
        'solid',
        CREAM,
        [i * 0.043, 0.392 + i * i * 0.0075, 0.35 - i * i * 0.0055],
        [0.038, 0.046, 0.018],
        [0.1, i * 0.12, i * 0.09]
      );
  for (const side of [-1, 1]) {
    kit.ball('solid', BLUSH, [side * 0.21, 0.52, 0.235], [0.075, 0.06, 0.045]);
    kit.ball('solid', 0xffffff, [side * 0.115, 0.7, 0.275], [0.07, 0.085, 0.045]);
    kit.ball('solid', SEA, [side * 0.105, 0.69, 0.308], [0.036, 0.046, 0.02]);
    kit.ball('solid', INK, [side * 0.102, 0.69, 0.322], [0.017, 0.024, 0.012]);
    kit.ball('solid', PLUM, [side * 0.118, 0.735, 0.27], [0.078, 0.062, 0.05]);
    kit.ball('solid', SKIN, [side * 0.35, 0.62, -0.01], [0.04, 0.075, 0.05]);
    cast(
      INK,
      [
        [side * 0.04, 0.8, 0.29, 0.008],
        [side * 0.12, 0.86, 0.27, 0.018],
        [side * 0.2, 0.83, 0.21, 0.006],
      ],
      5
    );
  }
  cast(
    GOLD,
    Array.from({ length: near ? 17 : 9 }, (_, i, all = near ? 16 : 8) => {
      const a = (i / all) * Math.PI * 2;
      return [Math.sin(a) * 0.325, 0.86 - Math.cos(a) * 0.02, Math.cos(a) * 0.3, 0.032] as const;
    }),
    6
  );
  const horns: readonly (readonly [colour: number, joints: readonly Joint[]])[] = [
    [
      PLUM,
      [
        [-0.09, 0.84, 0, 0.23],
        [-0.17, 1.04, 0, 0.18],
        [-0.36, 1.16, 0.01, 0.11],
        [-0.54, 1.04, 0.03, 0.06],
        [-0.58, 0.88, 0.05, 0.02],
      ],
    ],
    [
      SEA,
      [
        [0.09, 0.84, 0, 0.23],
        [0.17, 1.04, 0, 0.18],
        [0.36, 1.18, 0.01, 0.11],
        [0.53, 1.09, 0.04, 0.06],
        [0.59, 0.94, 0.06, 0.02],
      ],
    ],
    [
      RUST,
      [
        [0, 0.84, -0.08, 0.23],
        [0, 1.06, -0.15, 0.18],
        [0.01, 1.2, -0.32, 0.11],
        [0.03, 1.1, -0.5, 0.06],
        [0.04, 0.94, -0.56, 0.02],
      ],
    ],
  ];
  for (const [colour, joints] of horns) {
    cast(colour, joints, near ? 12 : 6);
    const [x, y, z] = joints[joints.length - 1];
    kit.shape(bell, 'solid', 0xffffff, [x, y - 0.06, z], WHOLE);
  }
  for (const shape of [skull, bell]) shape.dispose();
}

const coil = (kit: StreetKit) => {
  const [turns, each] = kit.fine ? [8, 9] : [5, 6];
  const joints = Array.from({ length: turns * each + 1 }, (_, i) => {
    const a = (i / each) * Math.PI * 2;
    return [Math.sin(a) * 0.22, i / (turns * each), Math.cos(a) * 0.22, 0.026] as const;
  });
  const wire = ringed(joints, [GOLD, darker(GOLD, 0.86).getHex(), BRIGHT], {
    rings: joints.length - 1,
    sides: kit.fine ? 6 : 4,
  });
  kit.shape(wire, 'solid', 0xffffff, [0, 0, 0], WHOLE);
  wire.dispose();
};

export function jackInTheBox(group: THREE.Group, kit: StreetKit, at: Point) {
  const [x, y, z] = at;
  box(kit, at);
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  paint.userData.surface = 'none';
  const [spring, head] = [coil, jester].map((draw) => new THREE.Mesh(made(kit.fine, draw), paint));
  for (const part of [spring, head]) {
    part.name = 'jack-in-the-box';
    group.add(part);
  }
  return (time: number) => {
    const age = (time + 1.2) % 5.5;
    const sway = Math.exp(-age * 0.9) * Math.sin(age * 11);
    const long = (0.9 + 0.35 * sway) * smoothstep(age, 0, 0.12) * (1 - smoothstep(age, 4.6, 5.3)) + 0.04;
    spring.position.set(x, y + 0.94, z);
    spring.scale.set(1, long, 1);
    head.position.set(x, y + 0.94 + long, z);
    head.rotation.set(0, 0.2 * Math.sin(age * 2.1), 0.3 * sway);
    head.visible = long > 0.2;
    spring.visible = long > 0.08;
  };
}
