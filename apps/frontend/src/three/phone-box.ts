import * as THREE from 'three';
import { darker, peg, WHOLE } from './court-kit';
import { DISC, FINE_RING } from './front-shapes';
import { BALL, PEA } from './goods-shapes';
import { onApproach } from './near-front';
import { limb } from './stagecraft/bank-limb';
import { bevelled, castPhoneBox, turned } from './street-furniture';
import { lit, type Point, type Shade, type StreetKit } from './street-kit';

const [CREAM, BAKELITE, CHROME, OAK, GILT] = [0xe9dcc0, 0x1f1c1b, 0xb4b9bd, 0x7a4c2b, 0xd0a546];
const BACK = -0.385;
const HALF = 0.43;
const CORD = 0.0055;

const PEDIMENT = (() => {
  const steps = 16;
  const [half, rise] = [0.465, 0.115];
  const arch = new THREE.Shape(
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = 1 - (2 * i) / steps;
      return new THREE.Vector2(t * half, rise * (1 - t * t));
    })
  );
  return new THREE.ExtrudeGeometry(arch, {
    depth: 0.03,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 1,
  });
})();
const ARCH = new THREE.TorusGeometry(1, 0.13, 5, 14, Math.PI);

function crown(kit: StreetKit, layer: 'iron' | 'trim', metal: Shade, at: Point, size: number) {
  kit.at(...at, 0, () => {
    const scaled = (x: number, y: number, z: number): Point => [x * size, y * size, z * size];
    kit.shape(bevelled(1, 0.16, 0.16, 0.04), layer, metal, scaled(0, 0.08, 0), scaled(1, 1, 1));
    for (const [wide, tall] of [
      [0.46, 0.5],
      [0.2, 0.52],
    ])
      kit.shape(ARCH, layer, metal, scaled(0, 0.15, 0), scaled(wide, tall, 0.5));
    for (const x of [-0.4, 0, 0.4]) kit.shape(PEA, layer, metal, scaled(x, 0.26, 0.04), scaled(0.07, 0.09, 0.07));
    kit.shape(PEA, layer, metal, scaled(0, 0.72, 0), scaled(0.09, 0.09, 0.09));
    kit.slab(layer, metal, scaled(0, 0.88, 0), scaled(0.06, 0.24, 0.06));
    kit.slab(layer, metal, scaled(0, 0.9, 0), scaled(0.18, 0.06, 0.06));
  });
}

const HANDSET = limb(
  [
    [0, 0.1, 0.03, 0.015],
    [0, 0.09, 0.008, 0.015],
    [0, 0.04, -0.004, 0.0125],
    [0, -0.04, -0.004, 0.0125],
    [0, -0.09, 0.008, 0.015],
    [0, -0.1, 0.03, 0.015],
  ],
  { sides: 9, steps: 16 }
);

function handset(kit: StreetKit, at: Point, tilt: Point) {
  kit.within(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...tilt)).setPosition(...at), () => {
    kit.shape(HANDSET, 'ware', BAKELITE, [0, 0, 0], WHOLE);
    const cup = turned(
      'receiver',
      [
        [0.014, 0],
        [0.026, 0.012],
        [0.0285, 0.028],
        [0.026, 0.034],
        [0.001, 0.036],
      ],
      18
    );
    for (const y of [-0.1, 0.1]) kit.shape(cup, 'ware', BAKELITE, [0, y, 0.022], WHOLE, [Math.PI / 2, 0, 0]);
  });
}

const cord = (...points: readonly Point[]) =>
  limb(
    points.map(([x, y, z]) => [x, y, z, CORD]),
    { sides: 5, steps: 18 }
  );

const AT_REST = cord(
  [0, 1.09, -0.25],
  [-0.04, 0.985, -0.21],
  [-0.14, 0.99, -0.19],
  [-0.19, 1.11, -0.2],
  [-0.19, 1.2, -0.2]
);
const LEFT_HANGING = cord(
  [0, 1.09, -0.25],
  [-0.05, 1, -0.2],
  [-0.13, 0.965, -0.14],
  [-0.165, 0.9, -0.09],
  [-0.17, 0.8, -0.085]
);

function telephone(kit: StreetKit, leftHanging: boolean) {
  const [x, face] = [0.075, BACK + 0.2];
  kit.shape(bevelled(0.3, 0.46, 0.17, 0.02), 'ware', BAKELITE, [x, 1.29, BACK + 0.115], WHOLE);
  kit.shape(bevelled(0.315, 0.03, 0.185, 0.01), 'ware', CHROME, [x, 1.525, BACK + 0.115], WHOLE);
  for (const [i, wide] of [0.034, 0.028, 0.022].entries())
    kit.slab('ware', 0x08080a, [x + (i - 1) * 0.08, 1.541, BACK + 0.15], [wide, 0.004, 0.006]);

  kit.at(x, 1.38, face, 0, () => {
    kit.shape(FINE_RING, 'ware', CHROME, [0, 0, 0.004], [0.074, 0.074, 0.12]);
    kit.shape(DISC, 'ware', 0x34302e, [0, 0, 0.004], [0.072, 0.072, 1]);
    for (let i = 0; i < 10; i++) {
      const turn = 0.35 + (i / 12) * Math.PI * 2;
      kit.shape(DISC, 'ware', CREAM, [Math.cos(turn) * 0.05, Math.sin(turn) * 0.05, 0.0055], [0.0098, 0.0098, 1]);
    }
    kit.shape(DISC, 'ware', CREAM, [0, 0, 0.006], [0.026, 0.026, 1]);
    kit.slab('ware', CHROME, [0.052, -0.05, 0.012], [0.03, 0.005, 0.004], [0, 0, 0.8]);
  });
  for (const [dx, ring] of [
    [-0.095, CHROME],
    [0.095, 0xa8342c],
  ]) {
    kit.shape(FINE_RING, 'ware', CHROME, [x + dx, 1.235, face + 0.004], [0.026, 0.026, 0.14]);
    kit.shape(BALL, 'ware', ring, [x + dx, 1.235, face], [0.019, 0.019, 0.016]);
  }
  kit.shape(bevelled(0.12, 0.075, 0.045, 0.014), 'ware', CHROME, [x, 1.125, face], WHOLE);
  kit.shape(bevelled(0.085, 0.045, 0.02, 0.008), 'ware', 0x0b0b0c, [x, 1.128, face + 0.0145], WHOLE);

  kit.shape(bevelled(0.07, 0.1, 0.06, 0.012), 'ware', BAKELITE, [-0.19, 1.385, BACK + 0.06], WHOLE);
  for (const side of [-1, 1]) {
    peg(kit, 'ware', CHROME, [-0.19 + side * 0.022, 1.4, BACK + 0.08], [-0.19 + side * 0.022, 1.4, BACK + 0.17], 0.005);
    kit.shape(PEA, 'ware', CHROME, [-0.19 + side * 0.022, 1.405, BACK + 0.172], [0.008, 0.01, 0.008]);
  }
  if (leftHanging) {
    kit.shape(LEFT_HANGING, 'ware', 0x2b2624, [0, 0, 0], WHOLE);
    handset(kit, [-0.172, 0.7, -0.088], [0.16, 0.7, 0.1]);
    return;
  }
  kit.shape(AT_REST, 'ware', 0x2b2624, [0, 0, 0], WHOLE);
  handset(kit, [-0.19, 1.3, BACK + 0.17], [0, Math.PI, 0]);
}

function notices(kit: StreetKit) {
  for (const [i, ink] of [0x1f3f7a, 0xa8261f, 0x1d1b1a].entries()) {
    const x = (i - 1) * 0.235;
    kit.shape(bevelled(0.215, 0.27, 0.014, 0.004), 'ware', 0x4a3524, [x, 1.76, BACK + 0.034], WHOLE);
    kit.slab('ware', 0xf4ecd6, [x, 1.76, BACK + 0.041], [0.19, 0.245, 0.004]);
    kit.slab('ware', ink, [x, 1.853, BACK + 0.0435], [0.17, 0.036, 0.003]);
    for (let line = 0; line < 6; line++) {
      const wide = [0.15, 0.16, 0.11, 0.155, 0.14, 0.08][(line + i * 2) % 6];
      kit.slab('ware', 0x6a6156, [x - (0.165 - wide) / 2, 1.81 - line * 0.026, BACK + 0.0435], [wide, 0.006, 0.002]);
    }
  }
  for (const [i, colour] of [0xf2c03c, 0xf2a3b4, 0x9ed2de, 0xf6f1e4].entries()) {
    const [dx, dy, turn] = [kit.extra() * 0.02, kit.extra() * 0.02, (kit.extra() - 0.5) * 0.3];
    kit.within(
      new THREE.Matrix4().makeRotationZ(turn).setPosition(0.295 + dx, 1.52 - i * 0.082 + dy, BACK + 0.036),
      () => {
        kit.slab('ware', colour, [0, 0, 0], [0.095, 0.058, 0.002]);
        kit.slab('ware', 0x1a1a1c, [-0.012, 0.011, 0.0015], [0.052, 0.012, 0.001]);
        kit.slab('ware', darker(colour, 0.5), [0, -0.012, 0.0015], [0.07, 0.006, 0.001]);
      }
    );
  }
}

function shelf(kit: StreetKit) {
  kit.shape(bevelled(0.74, 0.028, 0.235, 0.007), 'ware', OAK, [0, 0.935, BACK + 0.125], WHOLE);
  for (const x of [-0.3, 0.3])
    kit.shape(bevelled(0.024, 0.15, 0.19, 0.006), 'ware', darker(OAK, 0.8), [x, 0.85, BACK + 0.105], WHOLE);
  const volumes = [0xd98a9c, 0xe6d8a8, 0x7fa88a, 0x6f8fb4];
  for (const [i, cover] of volumes.entries()) {
    const x = -0.17 + i * 0.062;
    kit.shape(bevelled(0.05, 0.27, 0.19, 0.008), 'ware', cover, [x, 0.782, BACK + 0.11], WHOLE);
    kit.slab('ware', 0xf6f0df, [x, 0.84, BACK + 0.206], [0.036, 0.09, 0.002]);
  }
  kit.at(0.16, 0.949, BACK + 0.14, 0.12, () => {
    for (const side of [-1, 1]) {
      kit.shape(bevelled(0.15, 0.014, 0.19, 0.005), 'ware', 0xf0e6cc, [side * 0.075, 0.01, 0], WHOLE, [
        0,
        0,
        side * 0.06,
      ]);
      for (let line = 0; line < 7; line++)
        kit.slab(
          'ware',
          0x8a8072,
          [side * 0.075, 0.0185, -0.07 + line * 0.022],
          [0.12, 0.002, 0.005],
          [0, 0, side * 0.06]
        );
    }
  });
}

const HOOK = limb(
  [
    [0, 0.7, 0, 0.009],
    [0, 0.8, 0, 0.01],
    [0.03, 0.85, 0, 0.011],
    [0.075, 0.835, 0, 0.011],
    [0.085, 0.785, 0, 0.009],
  ],
  { sides: 8, steps: 16 }
);

function umbrella(kit: StreetKit) {
  const furled = turned(
    'furled umbrella',
    [
      [0.001, 0],
      [0.005, 0.01],
      [0.007, 0.07],
      [0.024, 0.1],
      [0.034, 0.34],
      [0.037, 0.56],
      [0.022, 0.63],
      [0.01, 0.66],
      [0.0085, 0.72],
    ],
    12
  );
  kit.within(
    new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.12, 0.6, 0.1)).setPosition(-0.24, 0.1, -0.2),
    () => {
      kit.shape(furled, 'ware', 0x272b38, [0, 0, 0], WHOLE);
      kit.shape(HOOK, 'ware', 0x8a5a34, [0, 0, 0], WHOLE);
      kit.shape(FINE_RING, 'ware', GILT, [0, 0.69, 0], [0.011, 0.011, 0.05], [Math.PI / 2, 0, 0]);
    }
  );
}

function inside(kit: StreetKit, night: boolean, leftHanging: boolean) {
  kit.slab('ware', 0x57504a, [0, 0.096, 0], [0.8, 0.014, 0.8]);
  kit.slab('ware', CREAM, [0, 2.045, 0], [0.8, 0.02, 0.8]);
  kit.slab('ware', CREAM, [0, 1.07, BACK], [0.78, 1.94, 0.014]);
  kit.shape(bevelled(0.72, 1.02, 0.02, 0.006), 'ware', 0x3a2c22, [0, 1.42, BACK + 0.016], WHOLE);
  const lamp = turned(
    'booth lamp',
    [
      [0.001, -0.055],
      [0.05, -0.048],
      [0.085, -0.022],
      [0.092, 0],
    ],
    20
  );
  kit.shape(lamp, 'glow', lit(0xffe3ac, night ? 1.7 : 1), [0, 2.03, 0], WHOLE);
  kit.shape(FINE_RING, 'ware', CHROME, [0, 2.03, 0], [0.095, 0.095, 0.1], [Math.PI / 2, 0, 0]);
  telephone(kit, leftHanging);
  notices(kit);
  shelf(kit);
  if (leftHanging) umbrella(kit);
}

function close(kit: StreetKit, shine: number, leftHanging: boolean) {
  castPhoneBox(kit, 0, 0, shine, true);
  inside(kit, shine > 1, leftHanging);
  for (let side = 0; side < 4; side++)
    kit.at(0, 0, 0, (side * Math.PI) / 2, () => {
      kit.shape(PEDIMENT, 'iron', 0xb3191b, [0, 2.355, HALF + 0.015], WHOLE);
      crown(kit, 'iron', GILT, [0, 2.375, HALF + 0.056], 0.085);
      if (side !== 2) kit.sheet('glass', 0xffffff, [-0.33, 0.45, HALF - 0.022], [0.66, 0, 0], [0, 1.55, 0]);
    });
  for (const y of [0.6, 1.24, 1.88])
    kit.shape(bevelled(0.02, 0.09, 0.022, 0.005), 'iron', 0x8f7434, [-0.39, y, HALF + 0.022], WHOLE);
}

export function phoneBoxWithin(kit: StreetKit, x: number, z: number, shine: number) {
  kit.at(x, 0, z, 0, () => {
    const leftHanging = kit.extra() < 0.45;
    onApproach(kit, (own, near) => (near ? close(own, shine, leftHanging) : castPhoneBox(own, 0, 0, shine)));
  });
}
