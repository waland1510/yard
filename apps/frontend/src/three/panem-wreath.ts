import * as THREE from 'three';
import { darker, peg, WHOLE } from './court-kit';
import { DISC, DRUM, FINE_RING } from './front-shapes';
import { BALL, HOOP, LEAF, SHOE } from './goods-shapes';
import type { Profile } from './lathe';
import { inParts } from './near-front';
import { BRONZE, CREAM, eagle, GOLD, GRANITE, METAL, type PanemArt, whiteRoses } from './panem-houses-parts';
import { LAUREL } from './panem-houses-shapes';
import { fireBowl } from './panem-street-pieces';
import { limb } from './stagecraft/bank-limb';
import { bevelled, turned } from './street-furniture';
import { BULB, lit, type Point, type Shade, type StreetKit, tinted } from './street-kit';

type Rng = () => number;

const tier = (r: number, foot: number, top: number): Profile => [
  [r, foot],
  [r, top - 0.035],
  [r - 0.01, top - 0.012],
  [r - 0.035, top],
  [r - 0.05, top],
  [0.001, top],
];
const TIERS = [
  ['cream', CREAM, tier(2.75, 0, 0.16)],
  ['granite', GRANITE, tier(2.35, 0.15, 0.31)],
  ['gold', GOLD, tier(2.38, 0.3, 0.335)],
  ['marble', CREAM, tier(1.95, 0.33, 0.5)],
] as const;

const LEAF_AT = [
  [0, 0.02],
  [0.16, 0.12],
  [0.4, 0.2],
  [0.66, 0.17],
  [0.87, 0.075],
  [1, 0.004],
] as const;

const GILDED = (() => {
  const points: number[] = [];
  const row = ([y, half]: readonly [number, number], side: number): Point[] => [
    [-half, y, 0],
    [-half * 0.42, y, side * half * 0.2],
    [-0.014, y, side * half * 0.17],
    [0, y, side * (half * 0.17 + 0.022 * (1 - y))],
    [0.014, y, side * half * 0.17],
    [half * 0.42, y, side * half * 0.2],
    [half, y, 0],
  ];
  for (const side of [1, -1])
    for (let i = 0; i < LEAF_AT.length - 1; i++) {
      const [low, high] = [row(LEAF_AT[i], side), row(LEAF_AT[i + 1], side)];
      for (let k = 0; k < low.length - 1; k++) {
        const [a, b, c, d] =
          side > 0 ? [low[k], low[k + 1], high[k + 1], high[k]] : [low[k + 1], low[k], high[k], high[k + 1]];
        points.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
    }
  const made = new THREE.BufferGeometry();
  made.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  made.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((points.length / 3) * 2), 2));
  made.computeVertexNormals();
  return made;
})();

const [R, MID, SPREAD] = [1.5, 2.02, 2.72];

function laurels(kit: StreetKit) {
  const near = kit.fine && kit.seenFrom() === 0;
  kit.shape(FINE_RING, METAL, BRONZE, [0, MID, 0], [R, R, near ? 0.9 : 1.6]);
  const leaves = kit.fine ? 17 : 11;
  for (const side of [-1, 1])
    for (let i = 0; i < leaves; i++) {
      const turn = -Math.PI / 2 + side * (0.2 + (i / (leaves - 1)) * SPREAD);
      const lie = turn + (side * Math.PI) / 2;
      const size = (0.86 - i * (kit.fine ? 0.013 : 0.02)) * (kit.fine ? 1 : 1.2);
      const [x, y] = [Math.cos(turn) * R, MID + Math.sin(turn) * R];
      for (const [lean, out, tone] of [
        [0.62, 0.1, 1],
        [-0.62, 0.02, 0.8],
        [0.02, 0.16, 1.12],
      ])
        kit.shape(
          near ? GILDED : LAUREL,
          METAL,
          tinted(GOLD, near ? 0.72 + tone * 0.26 : tone),
          [x, y, out],
          [size, size, size],
          [near ? -0.12 : 0, 0, lie - Math.PI / 2 + side * lean]
        );
      if (!kit.fine || i % 3 !== 1) continue;
      const berry: Point = [Math.cos(turn) * (R - 0.18), MID + Math.sin(turn) * (R - 0.18), 0.2];
      if (!near) {
        kit.ball(METAL, GOLD, berry, [0.06, 0.06, 0.06]);
        continue;
      }
      for (const [k, [dx, dy]] of [
        [0, 0],
        [0.07, 0.05],
        [-0.03, 0.09],
      ].entries()) {
        const at: Point = [berry[0] + dx, berry[1] + dy, berry[2] - k * 0.02];
        kit.shape(BALL, METAL, tinted(GOLD, 1.05 - k * 0.1), at, [0.042, 0.042, 0.042]);
        kit.rod(METAL, BRONZE, [x, y, 0.08], at, 0.008);
      }
    }
}

const TAIL = [-1, 1].map((side) =>
  limb(
    [
      [0, 0, 0, 0.03],
      [side * 0.12, -0.12, 0.05, 0.075],
      [side * 0.16, -0.3, 0.02, 0.06],
      [side * 0.26, -0.47, 0.08, 0.075],
    ],
    { sides: 8, steps: 18 }
  )
);
const LOOP = [-1, 1].map((side) =>
  limb(
    [
      [0, 0, 0, 0.03],
      [side * 0.16, 0.12, 0.05, 0.07],
      [side * 0.31, 0.05, 0.03, 0.08],
      [side * 0.18, -0.04, 0.05, 0.06],
      [0, 0, 0, 0.03],
    ],
    { sides: 8, steps: 22 }
  )
);

function bow(kit: StreetKit, at: Point, silk: Shade) {
  for (const [i, shape] of [...TAIL, ...LOOP].entries())
    kit.shape(shape, 'solid', darker(silk, i < 2 ? 0.8 : 1), at, i < 2 ? [2.1, 0.32, 0.45] : [1, 1, 0.45]);
  kit.shape(BALL, 'solid', silk, at, [0.075, 0.07, 0.06]);
}

const WING = limb(
  [
    [0, 0, 0, 0.004],
    [0.008, 0.006, 0, 0.0065],
    [0.02, 0.016, 0, 0.006],
    [0.034, 0.018, 0, 0.001],
  ],
  { sides: 6, steps: 9 }
);

function birdPin(kit: StreetKit, at: Point, yaw: number) {
  kit.at(...at, yaw, () =>
    kit.within(new THREE.Matrix4().makeRotationX(-Math.PI / 2), () => {
      kit.shape(FINE_RING, METAL, GOLD, [0, 0, 0.004], [0.042, 0.042, 0.045]);
      for (const side of [-1, 1]) kit.shape(WING, METAL, tinted(GOLD, 1.15), [0, 0, 0.007], [side, 1, 0.5]);
      kit.shape(BALL, METAL, GOLD, [0, -0.002, 0.006], [0.0065, 0.014, 0.005]);
      kit.shape(BALL, METAL, GOLD, [0.003, 0.014, 0.007], [0.0055, 0.0055, 0.005]);
      kit.shape(LEAF, METAL, GOLD, [0, -0.012, 0.006], [0.016, 0.01, 0.026], [Math.PI / 2, 0, 0]);
      kit.rod(METAL, tinted(GOLD, 0.8), [-0.05, -0.022, 0.006], [0.05, 0.012, 0.006], 0.0018);
    })
  );
}

export function victorsWreath(kit: StreetKit, art: PanemArt, rng: Rng) {
  const sides = kit.fine ? 48 : 14;
  for (const [name, colour, profile] of TIERS)
    kit.shape(turned(`victor ${name}`, profile, sides), colour === GOLD ? METAL : 'trim', colour, [0, 0, 0], WHOLE);
  if (kit.fine) inParts(kit, 2, laurels);
  else laurels(kit);
  if (kit.fine) kit.shape(bevelled(1.5, 0.3, 0.5, 0.02), 'trim', GRANITE, [0, 0.65, 0.05], WHOLE);
  else kit.box('trim', GRANITE, [0, 0.5, 0.05], [1.5, 0.3, 0.5]);
  kit.pane(art.plates.photo, 0, 0.53, 0.315, 1.4, 0.24);
  for (const side of [-1, 1]) {
    kit.box('trim', GRANITE, [side * 2.05, 0.33, 0.1], [0.5, 0.72, 0.5]);
    kit.box(METAL, GOLD, [side * 2.05, 1.05, 0.1], [0.56, 0.06, 0.56]);
    fireBowl(kit, art, [side * 2.05, 1.11, 0.1], 0.36);
    whiteRoses({ kit, art, rng }, [side * 1.2, 0.58, 0.35], [0.5, 0.16, 0.2], 9, 0.34);
  }
  if (!kit.fine) return;
  eagle(kit, [0, 3.72, 0.02], 0.7);
  kit.stall((near) => {
    if (near.seenFrom() > 0) return;
    bow(near, [0, 0.98, 0.26], 0xa3161f);
    birdPin(near, [0.58, 0.8, 0.13], 0.5);
    for (const side of [-1, 1])
      near.at(side * 0.13, 0.5, 0.95, Math.PI - side * 0.16, () =>
        near.shape(SHOE.sole, METAL, GOLD, [0, 0, 0], [1.25, 0.6, 1.25])
      );
  });
}

const LENS: Profile = [
  [0.075, 0],
  [0.075, 0.05],
  [0.062, 0.055],
  [0.062, 0.12],
  [0.07, 0.125],
  [0.09, 0.2],
  [0.084, 0.2],
  [0.055, 0.125],
];

export function filmCamera(kit: StreetKit) {
  const head = 1.42;
  if (!kit.fine) {
    for (let i = 0; i < 3; i++)
      kit.rod('trim', GRANITE, [Math.sin(i * 2.094) * 0.42, 0, Math.cos(i * 2.094) * 0.42], [0, head, 0], 0.035);
    kit.box('trim', GRANITE, [0, head, 0], [0.26, 0.3, 0.46]);
    return;
  }
  for (let i = 0; i < 3; i++) {
    const [dx, dz] = [Math.sin(i * 2.094), Math.cos(i * 2.094)];
    peg(kit, METAL, 0x2c2d33, [dx * 0.24, 0.6, dz * 0.24], [dx * 0.04, head - 0.06, dz * 0.04], 0.021);
    peg(kit, METAL, GOLD, [dx * 0.44, 0.02, dz * 0.44], [dx * 0.22, 0.66, dz * 0.22], 0.014);
    kit.shape(BALL, METAL, 0x1c1b1e, [dx * 0.44, 0.022, dz * 0.44], [0.034, 0.022, 0.034]);
    kit.rod(METAL, BRONZE, [dx * 0.29, 0.46, dz * 0.29], [0, 0.52, 0], 0.008);
  }
  peg(kit, METAL, GOLD, [0, 0.5, 0], [0, head, 0], 0.018);
  peg(kit, METAL, 0x2c2d33, [0, head - 0.05, 0], [0, head + 0.03, 0], 0.062);
  kit.within(new THREE.Matrix4().makeRotationX(-0.1).setPosition(0, head + 0.17, 0), () => {
    kit.shape(bevelled(0.22, 0.27, 0.42, 0.03), METAL, 0x1c1d22, [0, 0, -0.02], WHOLE);
    for (const y of [-0.115, 0.115]) kit.shape(bevelled(0.232, 0.016, 0.4, 0.005), METAL, GOLD, [0, y, -0.02], WHOLE);
    const forward: Point = [Math.PI / 2, 0, 0];
    kit.shape(turned('film lens', LENS, 24), METAL, 0x24252b, [0, 0.01, 0.18], WHOLE, forward);
    kit.shape(DISC, METAL, 0x3a5a86, [0, 0.01, 0.312], [0.058, 0.058, 1]);
    kit.shape(BALL, METAL, 0x6f93c4, [0, 0.01, 0.305], [0.04, 0.04, 0.014]);
    kit.shape(FINE_RING, METAL, GOLD, [0, 0.01, 0.245], [0.068, 0.068, 0.12]);
    for (const [z, r] of [
      [0.08, 0.13],
      [-0.17, 0.11],
    ]) {
      kit.shape(DRUM, METAL, 0x24252b, [-0.028, 0.13 + r, z], [r, 0.056, r], [0, 0, -Math.PI / 2]);
      for (const side of [-1, 1]) {
        kit.shape(DISC, METAL, 0x2c2d33, [side * 0.028, 0.13 + r, z], [r, r, 1], [0, (side * Math.PI) / 2, 0]);
        kit.shape(FINE_RING, METAL, GOLD, [side * 0.029, 0.13 + r, z], [r * 0.94, r * 0.94, 0.06], [0, Math.PI / 2, 0]);
        kit.shape(BALL, METAL, GOLD, [side * 0.03, 0.13 + r, z], [0.012, 0.02, 0.02]);
      }
    }
    kit.shape(bevelled(0.06, 0.06, 0.13, 0.012), METAL, 0x24252b, [0.13, 0.05, -0.2], WHOLE);
    kit.shape(BULB, 'beat', lit(0xff3a2c, 2.4), [0, 0.1, 0.2], [0.014, 0.014, 0.014]);
    for (const side of [-1, 1])
      kit.shape(HOOP, METAL, BRONZE, [side * 0.118, -0.02, -0.02], [0.05, 0.05, 0.06], [0, Math.PI / 2, 0]);
  });
}

const SILK = (() => {
  const dome = new THREE.SphereGeometry(1, 20, 7, 0, Math.PI * 2, 0, Math.PI * 0.46);
  const { position } = dome.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const out = Math.hypot(x, z);
    const pucker = 1 - 0.13 * out * (0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 10));
    position.setXYZ(i, x * pucker, y * (1 - 0.1 * out), z * pucker);
  }
  dome.computeVertexNormals();
  return dome;
})();
const TIN: Profile = [
  [0.001, 0],
  [0.075, 0.002],
  [0.085, 0.02],
  [0.085, 0.1],
  [0.09, 0.105],
  [0.09, 0.118],
  [0.07, 0.14],
  [0.02, 0.152],
  [0.022, 0.17],
  [0.001, 0.178],
];

export function silverParachute(kit: StreetKit) {
  if (!kit.fine) return;
  const [silver, hub]: [Shade, Point] = [0xc8d2da, [0, 0.13, 0]];
  kit.shape(turned('sponsor tin', TIN, 22), METAL, silver, [0, 0, 0], WHOLE);
  kit.shape(FINE_RING, METAL, GOLD, [0, 0.06, 0], [0.086, 0.086, 0.08], [Math.PI / 2, 0, 0]);
  const lie = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.12, 0.3, 0)).setPosition(-0.14, 0.2, -0.62);
  kit.within(lie, () => {
    kit.shape(SILK, 'solid', silver, [0, 0, 0], [0.42, 0.34, 0.42]);
    kit.shape(SILK, 'solid', darker(silver, 0.55), [0, 0, 0], [-0.412, 0.332, 0.412]);
  });
  for (let i = 0; i < 10; i++) {
    const turn = (i / 10) * Math.PI * 2;
    const rim = new THREE.Vector3(Math.cos(turn) * 0.4, 0.03, Math.sin(turn) * 0.4).applyMatrix4(lie);
    kit.rod('solid', 0xe9eef0, hub, [rim.x, Math.max(0.01, rim.y), rim.z], 0.0025);
  }
}
