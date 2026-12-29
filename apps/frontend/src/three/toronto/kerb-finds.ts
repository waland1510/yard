import * as THREE from 'three';
import { darker, peg, WHOLE } from '../court-kit';
import { BALL, PEA } from '../goods-shapes';
import type { UvRect } from '../mesh-batch';
import { onApproach } from '../near-front';
import { pickFrom } from '../rng';
import type { Painter } from '../street-atlas';
import { bevelled, bicycle, CYCLE_PAINTS, cycleWheel, turned } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { peekingBandit, sittingBandit } from './bandit';
import { BIN_GREEN, bikeRing, greenBin, raccoon } from './pieces';

export const LABEL = [190, 150] as const;

export const noRaccoons: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#f4f1e6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#1f5a34';
  ctx.lineWidth = 5;
  ctx.strokeRect(5, 5, w - 10, h - 10);
  ctx.fillStyle = '#1f5a34';
  ctx.textAlign = 'center';
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText('ORGANICS ONLY', w / 2, 33, w - 28);
  const [x, y] = [w / 2, 91];
  ctx.fillStyle = '#6f6963';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * 23, y - 22, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y, 34, 27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b1718';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * 15, y - 2, 14, 9, side * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f4f1e6';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * 13, y - 3, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y + 14, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1b1718';
  ctx.beginPath();
  ctx.arc(x, y + 10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c4202a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(x, y, 45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 32, y - 32);
  ctx.lineTo(x + 32, y + 32);
  ctx.stroke();
};

const [WIDE, DEEP, TALL] = [0.44, 0.48, 0.8];
const RUBBER = 0x1b1c1f;
const LID = darker(BIN_GREEN, 1.18);
const INSIDE = darker(BIN_GREEN, 0.42);
const LEANS = new THREE.Matrix4().makeRotationX(-1.95);

function lid(kit: StreetKit) {
  kit.shape(bevelled(WIDE + 0.07, 0.035, DEEP + 0.07, 0.014), 'solid', LID, [0, 0.034, DEEP / 2], WHOLE);
  kit.shape(bevelled(WIDE - 0.06, 0.022, DEEP - 0.16, 0.01), 'solid', LID, [0, 0.055, DEEP / 2 - 0.05], WHOLE);
  for (const side of [-1, 1])
    kit.slab('solid', LID, [side * (WIDE / 2 + 0.024), 0.008, DEEP / 2], [0.016, 0.036, DEEP + 0.05]);
  for (const z of [-0.006, DEEP + 0.014]) kit.slab('solid', LID, [0, 0.008, z], [WIDE + 0.05, 0.036, 0.016]);
  kit.slab('solid', INSIDE, [0, 0.013, DEEP / 2], [WIDE + 0.03, 0.006, DEEP + 0.03]);
  for (const x of [-0.12, 0, 0.12]) kit.slab('solid', INSIDE, [x, 0.008, DEEP / 2], [0.012, 0.014, DEEP - 0.06]);
  const dial: Point = [0, 0.05, DEEP - 0.045];
  kit.shape(
    turned(
      'bin dial',
      [
        [0.056, 0],
        [0.056, 0.016],
        [0.046, 0.022],
        [0, 0.022],
      ],
      20
    ),
    'solid',
    0x8f979d,
    dial,
    WHOLE
  );
  kit.shape(bevelled(0.086, 0.024, 0.02, 0.005), 'solid', 0x5c6368, [0, 0.081, DEEP - 0.045], WHOLE, [0, 0.4, 0]);
}

function wheels(kit: StreetKit) {
  const back = -DEEP / 2 + 0.03;
  peg(kit, 'solid', RUBBER, [-WIDE / 2 - 0.035, 0.1, back], [WIDE / 2 + 0.035, 0.1, back], 0.012);
  for (const side of [-1, 1])
    kit.at(side * (WIDE / 2 + 0.03), 0.1, back, (side * Math.PI) / 2, () => {
      const tyre = turned(
        'bin wheel',
        [
          [0, 0.02],
          [0.035, 0.024],
          [0.045, 0.012],
          [0.066, 0.012],
          [0.074, 0.022],
          [0.096, 0.02],
          [0.1, 0.012],
          [0.1, -0.02],
        ],
        20
      );
      kit.shape(tyre, 'solid', RUBBER, [0, 0, 0], WHOLE, [Math.PI / 2, 0, 0]);
      kit.shape(BALL, 'solid', 0x7d8489, [0, 0, 0.022], [0.017, 0.017, 0.008]);
    });
}

function bin(kit: StreetKit, label: UvRect, open: boolean) {
  const [foot, wall] = [0.09, 0.024];
  const tall = TALL - foot;
  const middle = foot + tall / 2;
  for (const side of [-1, 1]) {
    kit.shape(bevelled(WIDE, tall, wall), 'solid', BIN_GREEN, [0, middle, side * (DEEP / 2 - wall / 2)], WHOLE);
    kit.shape(bevelled(wall, tall, DEEP - 0.03), 'solid', BIN_GREEN, [side * (WIDE / 2 - wall / 2), middle, 0], WHOLE);
    kit.shape(bevelled(WIDE + 0.05, 0.04, 0.034), 'solid', LID, [0, TALL - 0.03, side * (DEEP / 2 + 0.006)], WHOLE);
    kit.shape(bevelled(0.034, 0.04, DEEP + 0.03), 'solid', LID, [side * (WIDE / 2 + 0.006), TALL - 0.03, 0], WHOLE);
    kit.shape(bevelled(0.022, tall - 0.12, 0.012, 0.004), 'solid', LID, [side * 0.165, middle - 0.03, DEEP / 2], WHOLE);
    for (const z of [-0.1, 0.1])
      kit.shape(bevelled(0.012, tall - 0.12, 0.022, 0.004), 'solid', LID, [(side * WIDE) / 2, middle - 0.03, z], WHOLE);
    peg(
      kit,
      'solid',
      LID,
      [side * 0.16, TALL - 0.03, -DEEP / 2],
      [side * 0.16, TALL - 0.005, -DEEP / 2 - 0.075],
      0.013
    );
  }
  peg(kit, 'solid', RUBBER, [-0.19, TALL - 0.005, -DEEP / 2 - 0.075], [0.19, TALL - 0.005, -DEEP / 2 - 0.075], 0.016);
  kit.slab('solid', INSIDE, [0, foot + 0.02, 0], [WIDE - 0.03, 0.03, DEEP - 0.03]);
  kit.slab('solid', RUBBER, [0, foot / 2, DEEP / 2 - 0.05], [WIDE - 0.08, foot, 0.05]);
  wheels(kit);
  kit.pane(label, 0, 0.36, DEEP / 2 + 0.003, 0.24, 0.19);
  const hinge = () =>
    kit.at(0, TALL - 0.012, -DEEP / 2, 0, () => (open ? kit.within(LEANS, () => lid(kit)) : lid(kit)));
  hinge();
  if (open)
    for (const [x, y, z, r] of [
      [-0.07, 0.55, -0.06, 0.13],
      [0.08, 0.57, 0.04, 0.12],
      [-0.03, 0.53, 0.12, 0.1],
    ])
      kit.shape(BALL, 'solid', 0xd3dccb, [x, y, z], [r, r * 0.8, r]);
}

function banana(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0.004, z, x * 9, () => {
    for (let i = 0; i < 4; i++)
      kit.at(0, 0, 0, i * 1.62 + 0.2, () => {
        kit.shape(BALL, 'solid', 0xf2cf3f, [0, 0.022, 0.048], [0.014, 0.006, 0.05], [0.42, 0, 0]);
        kit.shape(BALL, 'solid', 0xe8dfae, [0, 0.0265, 0.047], [0.01, 0.004, 0.044], [0.42, 0, 0]);
      });
    kit.rod('solid', 0x6b4b1c, [0, 0.04, 0], [0.012, 0.068, 0.004], 0.0055);
  });
}

function appleCore(kit: StreetKit, x: number, z: number) {
  kit.at(x, 0.028, z, x * 5 + 1, () => {
    const core = turned(
      'apple core',
      [
        [0, -0.042],
        [0.02, -0.04],
        [0.027, -0.03],
        [0.013, -0.012],
        [0.012, 0.008],
        [0.026, 0.03],
        [0.02, 0.041],
        [0, 0.036],
      ],
      12
    );
    kit.shape(core, 'solid', 0xf0e4b8, [0, 0, 0], WHOLE, [0, 0, 1.35]);
    for (const side of [-1, 1]) kit.shape(BALL, 'solid', 0xb9262c, [side * 0.035, 0, 0], [0.011, 0.026, 0.026]);
    kit.rod('solid', 0x4a3320, [-0.04, 0.004, 0], [-0.066, 0.016, 0.004], 0.002);
  });
}

function fishBones(kit: StreetKit, x: number, z: number) {
  const bone = 0xf0eada;
  kit.at(x, 0.016, z, x * 7, () => {
    kit.rod('solid', bone, [-0.09, 0, 0], [0.075, 0, 0], 0.0042);
    for (let i = 0; i < 6; i++) {
      const long = 0.034 - Math.abs(i - 1.6) * 0.0045;
      for (const side of [-1, 1])
        kit.rod('solid', bone, [-0.055 + i * 0.021, 0, 0], [-0.043 + i * 0.021, 0.002, side * long], 0.0026);
    }
    kit.shape(BALL, 'solid', bone, [-0.11, 0.004, 0], [0.031, 0.013, 0.023]);
    kit.shape(PEA, 'solid', 0x1c181a, [-0.117, 0.0155, 0], [0.005, 0.003, 0.005]);
    for (const side of [-1, 1])
      kit.shape(PEA, 'solid', bone, [0.094, 0.002, side * 0.017], [0.026, 0.004, 0.011], [0, side * -0.55, 0]);
  });
}

function coffeeCup(kit: StreetKit, x: number, z: number) {
  const cup = turned(
    'coffee cup',
    [
      [0, 0],
      [0.028, 0],
      [0.039, 0.1],
    ],
    18
  );
  const cover = turned(
    'coffee lid',
    [
      [0.0415, 0.096],
      [0.0415, 0.106],
      [0.036, 0.11],
      [0.034, 0.116],
      [0, 0.114],
    ],
    18
  );
  kit.at(x, 0.0405, z, x * 4 + 0.6, () => {
    kit.shape(cup, 'solid', 0xb3262a, [0, 0, 0], WHOLE, [Math.PI / 2 - 0.11, 0, 0]);
    kit.shape(cover, 'solid', 0xf6f2ea, [0, 0, 0], WHOLE, [Math.PI / 2 - 0.11, 0, 0]);
  });
}

type Company = 'peeking' | 'snacking' | undefined;

function litter(kit: StreetKit, company: Company) {
  banana(kit, -0.34, 0.36);
  fishBones(kit, 0.06, 0.46);
  if (company !== 'snacking') appleCore(kit, 0.42, 0.2);
  coffeeCup(kit, 0.31, 0.56);
}

function raided(kit: StreetKit, label: UvRect, close: boolean, shine?: Parameters<typeof peekingBandit>[2]) {
  if (!close) {
    greenBin(kit, [0, 0, 0], { open: true });
    raccoon(kit, [0, 0.36, 0.02], { size: 0.86, pose: 'peeking' });
    return;
  }
  bin(kit, label, true);
  kit.at(0, TALL, 0, 0, () => peekingBandit(kit, DEEP / 2, shine));
}

export function compost(kit: StreetKit, label: UvRect, open: boolean, company?: Company) {
  onApproach(kit, (own, close) => {
    if (company === 'peeking') raided(own, label, close);
    else if (close) bin(own, label, open);
    else greenBin(own, [0, 0, 0], { open });
    if (company === 'snacking' && close) own.at(0.58, 0, 0.16, 0.35, () => sittingBandit(own, { snack: true }));
    else if (company === 'snacking') raccoon(own, [0.58, 0, 0.16], { size: 0.86, yaw: 0.35 });
    if (open && close) litter(own, company);
  });
}

const placed = ([x, y, z]: Point, size: number, yaw = 0) =>
  new THREE.Matrix4()
    .makeRotationY(yaw)
    .setPosition(x, y, z)
    .scale(new THREE.Vector3(size, size, size));

export function raidedBin(kit: StreetKit, label: UvRect, at: Point, { yaw = 0, size = 1 } = {}) {
  kit.within(placed(at, size, yaw), () => {
    raided(kit, label, kit.fine, { eyes: 'solid', glint: 'solid' });
    if (kit.fine) litter(kit, 'peeking');
  });
}

export function hungBin(kit: StreetKit, label: UvRect, at: Point, size: number) {
  kit.within(placed(at, size), () => onApproach(kit, (own, close) => raided(own, label, close)));
}

const RINGED = new THREE.TorusGeometry(0.235, 0.019, 8, 36);
const CAST = 0x8b949a;

function ringStand(kit: StreetKit) {
  const post = turned(
    'ring post',
    [
      [0.056, 0],
      [0.056, 0.022],
      [0.036, 0.042],
      [0.033, 0.06],
      [0.033, 0.87],
      [0.043, 0.88],
      [0.043, 0.9],
      [0.033, 0.915],
      [0.024, 0.94],
      [0, 0.95],
    ],
    16
  );
  kit.shape(post, 'iron', 0x3b4248, [0, 0, 0], WHOLE);
  kit.shape(RINGED, 'iron', CAST, [0, 0.62, 0], [1, 1, 0.8]);
  for (const side of [-1, 1]) kit.shape(BALL, 'iron', CAST, [0, 0.62 + side * 0.235, 0], [0.044, 0.026, 0.042]);
}

function lock(kit: StreetKit, x: number, z: number) {
  const bow = new THREE.TorusGeometry(0.05, 0.0075, 6, 14, Math.PI);
  kit.at(x, 0.5, z, Math.PI / 2, () => {
    kit.shape(bow, 'iron', 0x232528, [0, 0.07, 0], WHOLE);
    for (const side of [-1, 1]) kit.rod('iron', 0x232528, [side * 0.05, 0, 0], [side * 0.05, 0.072, 0], 0.0075);
    peg(kit, 'iron', 0xd9a441, [-0.07, 0, 0], [0.07, 0, 0], 0.014);
  });
  bow.dispose();
}

const STANDS = [-1.32, 0, 1.32];
const TYRE = new THREE.TorusGeometry(0.325, 0.02, 3, 14);

function bicycleAfar(kit: StreetKit, paint: number) {
  for (const x of [-0.51, 0.52]) kit.shape(TYRE, 'solid', RUBBER, [x, 0.34, 0], WHOLE);
  for (const [from, to] of [
    [-0.51, 0.34, -0.23, 0.76],
    [-0.23, 0.76, 0.35, 0.82],
    [-0.08, 0.3, 0.37, 0.76],
    [0.33, 0.98, 0.52, 0.34],
  ].map(([x0, y0, x1, y1]): [Point, Point] => [
    [x0, y0, 0],
    [x1, y1, 0],
  ]))
    kit.rod('solid', paint, from, to, 0.016);
  kit.slab('solid', RUBBER, [-0.25, 0.9, 0], [0.26, 0.05, 0.12]);
  kit.rod('solid', RUBBER, [0.36, 0.98, -0.25], [0.36, 0.98, 0.25], 0.012);
}

export function ringStands(kit: StreetKit) {
  const bikes = [-1, 1]
    .filter(() => kit.extra() < 0.7)
    .map((side) => ({ x: side * STANDS[2], side, paint: pickFrom(kit.extra, CYCLE_PAINTS) }));
  onApproach(kit, (own, close) => {
    for (const x of STANDS)
      if (close) own.at(x, 0, 0, 0, () => ringStand(own));
      else bikeRing(own, [x, 0, 0]);
    if (!own.fine) return;
    for (const { x, side, paint } of bikes) {
      own.at(x + 0.08, 0.005, side * 0.1, side > 0 ? 0 : Math.PI, () =>
        close ? bicycle(own, paint) : bicycleAfar(own, paint)
      );
      if (close) lock(own, x + 0.2, side * 0.05);
    }
    if (!close) return;
    own.at(0.24, 0.005, 0.045, 0, () => cycleWheel(own, 0));
    lock(own, 0.16, 0.02);
  });
}
