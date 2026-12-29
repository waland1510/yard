import * as THREE from 'three';
import { robin } from './court-finds';
import { darker, WHOLE } from './court-kit';
import { seasonNow } from './foliage-season';
import { onApproach } from './near-front';
import { signMark } from './street-decals';
import { BOX_BODY, BOX_FOOT, bevelled, castPillarBox, turned } from './street-furniture';
import type { Point, StreetKit } from './street-kit';

const RED = 0xb01c1e;
const ROUND = 0.236;

const bent = (radius: number, height: number, half: number, steps = 14) =>
  new THREE.CylinderGeometry(radius, radius, height, steps, 1, true, -half, half * 2);
const rounded = (profile: readonly (readonly [number, number])[], half: number) =>
  new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    18,
    -half,
    half * 2
  );

const SLOT = bent(0.2385, 0.036, 0.52);
const HOOD = rounded(
  [
    [0.236, -0.004],
    [0.272, -0.022],
    [0.277, -0.016],
    [0.262, 0.012],
    [0.236, 0.03],
  ],
  0.6
);
const SILL = rounded(
  [
    [0.236, -0.026],
    [0.25, -0.012],
    [0.251, 0],
    [0.236, 0.004],
  ],
  0.56
);
const DOOR = { half: 0.64, from: 0.33, to: 1.06 };
const SEAM = rounded(
  [
    [0.2362, -0.003],
    [0.2378, 0],
    [0.2362, 0.003],
  ],
  DOOR.half
);

const onRound = (angle: number, y: number, out = 0): Point => [
  Math.sin(angle) * (ROUND + out),
  y,
  Math.cos(angle) * (ROUND + out),
];

type Stroke = readonly [x0: number, y0: number, x1: number, y1: number];
const CIPHER: readonly (readonly [middle: number, foot: number, tall: number, strokes: readonly Stroke[]])[] = [
  [
    -0.062,
    0.6,
    0.085,
    [
      [-0.3, 0, -0.3, 1],
      [-0.3, 1, 0.3, 1],
      [-0.3, 0.52, 0.18, 0.52],
      [-0.3, 0, 0.3, 0],
    ],
  ],
  [
    0.062,
    0.6,
    0.085,
    [
      [-0.3, 0, -0.3, 1],
      [-0.3, 1, 0.12, 1],
      [0.12, 1, 0.3, 0.86],
      [0.3, 0.86, 0.3, 0.64],
      [0.3, 0.64, 0.12, 0.5],
      [0.12, 0.5, -0.3, 0.5],
      [0.02, 0.5, 0.32, 0],
    ],
  ],
  [
    0,
    0.565,
    0.05,
    [
      [-0.2, 0, -0.2, 1],
      [0.2, 0, 0.2, 1],
      [-0.4, 0, 0.4, 0],
      [-0.4, 1, 0.4, 1],
    ],
  ],
];

const CROWN: readonly Stroke[] = [
  [-0.5, 0, 0.5, 0],
  [-0.5, 0.16, 0.5, 0.16],
  [-0.5, 0.16, -0.56, 0.5],
  [-0.56, 0.5, -0.36, 0.74],
  [-0.36, 0.74, 0, 0.66],
  [0, 0.66, 0.36, 0.74],
  [0.36, 0.74, 0.56, 0.5],
  [0.56, 0.5, 0.5, 0.16],
  [0, 0.16, 0, 0.66],
  [0, 0.72, 0, 1.05],
  [-0.14, 0.9, 0.14, 0.9],
];

function stroke(kit: StreetKit, [x0, y0, x1, y1]: Stroke, [middle, foot, size]: Point, half: number) {
  const long = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [(-(y1 - y0) / long) * half, ((x1 - x0) / long) * half];
  const on = (x: number, y: number) => new THREE.Vector3(...onRound((middle + x) / ROUND, foot + y, 0.0022));
  const from = on(x0 * size - nx, y0 * size - ny);
  const along = on(x1 * size - nx, y1 * size - ny).sub(from);
  const up = on(x0 * size + nx, y0 * size + ny).sub(from);
  kit.sheet('iron', darker(RED, 1.5), from.toArray(), along.toArray(), up.toArray());
}

function cipher(kit: StreetKit) {
  for (const [middle, foot, tall, strokes] of CIPHER)
    for (const line of strokes) stroke(kit, line, [middle, foot, tall], 0.0052);
  for (const line of CROWN) stroke(kit, line, [0, 0.715, 0.066], 0.004);
}

function close(kit: StreetKit, letter: boolean, guest: boolean) {
  kit.shape(turned('box foot', BOX_FOOT, 40, true), 'iron', 0x202126, [0, 0, 0], WHOLE);
  kit.shape(turned('box body', BOX_BODY, 40), 'iron', RED, [0, 0, 0], WHOLE);
  const beads = 48;
  for (let i = 0; i < beads; i++) {
    const turn = (i / beads) * Math.PI * 2;
    const [x, z] = [Math.sin(turn) * 0.276, Math.cos(turn) * 0.276];
    kit.shape(bevelled(0.021, 0.04, 0.012, 0.005), 'iron', RED, [x, 1.318, z], WHOLE, [0, turn, 0]);
  }

  kit.shape(HOOD, 'iron', RED, [0, 1.18, 0], WHOLE);
  kit.shape(SLOT, 'iron', 0x070707, [0, 1.153, 0], WHOLE);
  kit.shape(SILL, 'iron', RED, [0, 1.134, 0], WHOLE);

  const groove = 0x4e0c0e;
  for (const y of [DOOR.from, DOOR.to]) kit.shape(SEAM, 'iron', groove, [0, y, 0], WHOLE);
  for (const side of [-1, 1])
    kit.rod(
      'iron',
      groove,
      onRound(side * DOOR.half, DOOR.from, -0.001),
      onRound(side * DOOR.half, DOOR.to, -0.001),
      0.0028
    );
  for (const y of [0.44, 0.95])
    kit.shape(
      turned(
        'box hinge',
        [
          [0.001, 0],
          [0.011, 0.004],
          [0.011, 0.076],
          [0.001, 0.08],
        ],
        10
      ),
      'iron',
      RED,
      onRound(-DOOR.half - 0.04, y),
      WHOLE
    );
  kit.shape(bevelled(0.034, 0.055, 0.014, 0.005), 'iron', 0xb59a4e, onRound(0.5, 0.72, 0.002), WHOLE, [0, 0.5, 0]);
  kit.slab('iron', 0x120d06, onRound(0.5, 0.712, 0.0095), [0.005, 0.016, 0.002], [0, 0.5, 0]);

  kit.shape(bevelled(0.172, 0.192, 0.018, 0.006), 'iron', darker(RED, 0.8), [0, 0.932, 0.236], WHOLE);
  signMark(kit, 'plate', [0, 0.932, 0.2462], [0.152, 0.172]);
  cipher(kit);

  if (letter)
    kit.within(
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.62, 0.1, 0.05)).setPosition(0.025, 1.146, 0.262),
      () => {
        kit.shape(bevelled(0.165, 0.004, 0.11, 0.0015), 'iron', 0xf3ead6, [0, 0, 0], WHOLE);
        kit.slab('iron', 0xa8322e, [0.06, 0.0028, 0.03], [0.022, 0.001, 0.026]);
        for (let i = 0; i < 3; i++)
          kit.slab('iron', 0x4a4a58, [-0.02 - i * 0.006, 0.0028, 0.005 + i * 0.013], [0.07 - i * 0.012, 0.001, 0.003]);
      }
    );
  if (guest) robin(kit, [0.05, 1.462, 0.07], 0.35);
}

export function royalPillarBox(kit: StreetKit, x: number, z: number) {
  const luck = kit.extra();
  const cold = seasonNow()?.season === 'winter';
  kit.at(x, 0, z, 0, () =>
    onApproach(kit, (own, near) => (near ? close(own, luck < 0.4, cold && luck > 0.3) : castPillarBox(own, 0, 0)))
  );
}
