import * as THREE from 'three';
import { lathed } from './lathe';
import { MeshBatch } from './mesh-batch';
import { makeRng } from './rng';
import { type StillLook, type StillPose, seated, stillFigure } from './still-figure';
import { nameSheet, POSTER, POSTER_COUNT, posterSheet } from './tube-art';
import { lining, type Spot, TubeKit, type TubeLight, tubeLight, tubePrints } from './tube-light';
import type { TubePlan, TubeStage } from './tube-plan';

const BORE = { x: 0.24, y: 0.06, r: 1.95 };
const CAVERN = { from: 3.4, to: 11 };
const IRON = 0x3a3836;
const RUST = 0x5a3a28;
const STEEL = 0xb8babd;

const onBore = (turn: number, inset = 0): readonly [x: number, y: number] => [
  BORE.x + Math.cos(turn) * (BORE.r - inset),
  BORE.y + Math.sin(turn) * (BORE.r - inset),
];

export function cables(
  kit: TubeKit,
  [z0, z1]: readonly [number, number],
  at: (turn: number, inset: number) => readonly [number, number]
) {
  const gap = 1.9;
  const runs = [
    [0.36, 0.024, 0x191a1c],
    [0.31, 0.017, 0x5b4a3b],
    [0.26, 0.03, 0x26272a],
    [0.205, 0.015, 0x6e3324],
    [0.16, 0.021, 0x3b3f45],
    [-0.27, 0.05, 0x4c5a50],
  ] as const;
  const count = Math.round((z1 - z0) / gap);
  const step = (z1 - z0) / count;
  for (const [turn, thick, colour] of runs) {
    const points: Spot[] = [];
    for (let i = 0; i <= count * 2; i++) {
      const sag = i % 2 === 0 || thick > 0.04 ? 0 : 0.026;
      const [x, y] = at(turn, 0.07);
      points.push([x, y - sag, z0 + (i * step) / 2]);
    }
    kit.pipe(points, thick, colour, { ground: 'paint', gloss: thick > 0.04 ? 0.3 : 0.14 }, 7, 2);
  }
  for (let i = 0; i <= count; i++) {
    const [x, y] = at(0.27, 0.05);
    kit.box([0.012, 0.46, 0.035], 0x24211f, [x, y, z0 + i * step], {}, [0, 0, 0.27]);
    const [px, py] = at(-0.27, 0.05);
    kit.box([0.012, 0.15, 0.05], 0x24211f, [px, py, z0 + i * step], {}, [0, 0, -0.27]);
  }
}

function bulkheadLamp(kit: TubeKit, [x, y, z]: Spot, power: number) {
  kit.block([0.05, 0.13, 0.24], 0x2d2f31, [x + 0.045, y, z], { gloss: 0.3 }, [0, 0, 0], 0.02);
  kit.glow(new THREE.CapsuleGeometry(0.036, 0.1, 6, 12).rotateX(Math.PI / 2), 0xffd7a0, power, [x, y, z]);
  for (const dz of [-0.05, 0.05])
    kit.shape(new THREE.TorusGeometry(0.05, 0.004, 5, 14), 0x2d2f31, [x - 0.004, y, z + dz]);
}

function runningTunnel(light: TubeLight, plan: TubePlan) {
  const kit = new TubeKit();
  for (const stretch of [
    [-5, CAVERN.from],
    [CAVERN.to, plan.platform],
  ] as const) {
    kit.shape(lining(BORE.r, [-1.0, 1.25], stretch), IRON, [BORE.x, BORE.y, 0], { ground: 'lining', gloss: 0.4 });
    cables(kit, stretch, onBore);
  }
  for (const z of [CAVERN.from, CAVERN.to, plan.platform]) {
    const ring = new THREE.TorusGeometry(BORE.r - 0.02, 0.07, 8, 40, 2.3).rotateZ(-1.05);
    kit.shape(ring, 0x2b2927, [BORE.x, BORE.y, z], { gloss: 0.3 });
  }
  const [lampX, lampY] = onBore(0.5, 0.1);
  for (const z of [-3.4, 2.2, 13.2]) bulkheadLamp(kit, [lampX, lampY, z], 3.2);
  return kit.raise(light);
}

function junction(light: TubeLight) {
  const kit = new TubeKit();
  const { from, to } = CAVERN;
  const middle = (from + to) / 2;
  const length = to - from + 5;
  const [axisX, r] = [4.3, 3.8];
  const floor = -1.62;
  kit.shape(lining(r, [-0.62, 1.4], [from - 2.5, to + 2.5]), IRON, [axisX, 0.1, 0], {
    ground: 'lining',
    gloss: 0.42,
  });
  cables(kit, [from - 2.5, to + 2.5], (turn, inset) => [
    axisX + Math.cos(turn * 0.6) * (r - inset),
    0.5 + Math.sin(turn * 0.6) * (r - inset),
  ]);
  kit.shape(new THREE.PlaneGeometry(6.6, length).rotateX(-Math.PI / 2), 0x4d463d, [5.2, floor, middle], {
    ground: 'ballast',
    gloss: 0.05,
  });
  for (const [x, wide, high] of [
    [4.62, 0.066, 0.15],
    [6.05, 0.066, 0.15],
    [5.34, 0.085, 0.11],
    [6.5, 0.085, 0.11],
  ]) {
    kit.box([wide, high, length], RUST, [x, floor + high / 2 + 0.02, middle], { gloss: 0.2 });
    kit.box([wide * 0.8, 0.012, length], STEEL, [x, floor + high + 0.024, middle], { ground: 'steel', gloss: 0.92 });
  }
  for (const [z, face] of [
    [from, 1],
    [to, -1],
  ] as const) {
    const wall = new THREE.Shape();
    wall.moveTo(1.8, -1.7);
    wall.lineTo(3.9, -1.7);
    wall.lineTo(3.9, 2.6);
    wall.lineTo(1.8, 2.6);
    kit.shape(
      new THREE.ShapeGeometry(wall),
      0x57504a,
      [0.3, 0, z + face * 0.05],
      { ground: 'render', gloss: 0.05 },
      [0, 0, 0],
      [1, 1, face]
    );
  }
  for (const z of [5.4, 9.1]) bulkheadLamp(kit, [axisX + r - 0.42, 1.24, z], 4);

  const post: Spot = [4.15, floor, 7.9];
  kit.pipe([post, [post[0], 0.62, post[2]]], 0.036, 0x4b4f52, { gloss: 0.3 }, 10);
  const turn: Spot = [0, -2.35, 0];
  kit.block([0.2, 0.46, 0.13], 0x141517, [post[0], 0.44, post[2] - 0.08], { gloss: 0.25 }, turn, 0.03);
  const ahead = (out: number, y: number): Spot => [
    post[0] + Math.sin(turn[1]) * out,
    y,
    post[2] - 0.08 + Math.cos(turn[1]) * out,
  ];
  for (const [y, colour, power] of [
    [0.54, 0xff2a18, 5],
    [0.34, 0x0d2a18, 0.35],
  ]) {
    kit.glow(new THREE.CircleGeometry(0.058, 20), colour, power, ahead(0.068, y), turn);
    const hood = new THREE.CylinderGeometry(0.07, 0.07, 0.1, 18, 1, true, 0, Math.PI)
      .rotateZ(Math.PI / 2)
      .rotateY(Math.PI / 2);
    kit.shape(hood, 0x101113, ahead(0.11, y), { gloss: 0.2 }, turn);
  }

  const { body, head } = stillFigure(
    GANGER,
    {
      ...STANDING,
      hands: [
        [0.24, 1.22, 0.34],
        [-0.25, 0.86, 0.06],
      ],
      glance: 0.2,
    },
    'near'
  );
  const place = new THREE.Matrix4().makeRotationY(-1.75).setPosition(7.05, floor, 6.5);
  for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.06 });
  const hand = new THREE.Vector3(0.24, 1.14, 0.4).applyMatrix4(place);
  kit.shape(new THREE.CylinderGeometry(0.05, 0.055, 0.05, 14), 0x2b2d30, [hand.x, hand.y - 0.09, hand.z], {
    gloss: 0.4,
  });
  kit.glow(new THREE.CylinderGeometry(0.036, 0.04, 0.1, 12), 0xfff0cc, 5, [hand.x, hand.y - 0.02, hand.z]);
  return kit.raise(light);
}

const GANGER: StillLook = {
  skin: 0xa8714f,
  hair: 0x2a211c,
  hairstyle: 'crop',
  hat: { kind: 'cap', colour: 0xe3b12c },
  cut: 'jacket',
  coat: 0xc9541a,
  legs: 0x26282d,
  shoes: 0x14110f,
  shirt: 0xd8cf5a,
  trim: 0xe8e6c8,
};

const STANDING: StillPose = {
  hips: 0.93,
  feet: [
    [0.12, 0.08, 0.05],
    [-0.12, 0.08, -0.04],
  ],
  hands: [
    [0.27, 0.8, 0.05],
    [-0.27, 0.8, 0.06],
  ],
};

const CREAM = 0xe9dfc3;
const OXBLOOD = 0x6e1a17;
const BOTTLE = 0x15452f;
const FLOOR = -1.35;
const SPRING = 0.95;
const VAULT = 1.9;

function tiledWall(kit: TubeKit, { platform, wall }: TubePlan, end: number) {
  const along = [platform, end] as const;
  const glazed = { ground: 'tile', gloss: 0.7 } as const;
  const bands = [
    [FLOOR, -1.02, OXBLOOD],
    [-1.02, -0.79, CREAM],
    [-0.79, -0.715, BOTTLE],
    [-0.715, 0.77, CREAM],
    [0.77, 0.845, BOTTLE],
  ] as const;
  for (const [low, high, colour] of bands) kit.wall(wall, [low, high], along, colour, glazed);
  kit.wall(wall - 0.004, [0.845, 0.997], along, OXBLOOD, { ground: 'chequer', gloss: 0.6 });
  const arch = lining(VAULT, [0.02, 1.35], along);
  kit.shape(arch, CREAM, [wall - VAULT, SPRING, 0], glazed);
  kit.pipe(
    [
      [wall - 0.012, FLOOR + 0.02, platform],
      [wall - 0.012, FLOOR + 0.02, end],
    ],
    0.03,
    0x231612,
    { gloss: 0.4 }
  );
  kit.box([2.1, 0.08, end - platform], 0x6b665c, [wall - 1.0, FLOOR - 0.04, (end + platform) / 2], {
    ground: 'render',
    gloss: 0.1,
  });
  kit.box([0.12, 0.085, end - platform], 0xcfa02a, [wall - 1.93, FLOOR - 0.04, (end + platform) / 2], { gloss: 0.2 });
}

function hoop(inner: number, outer: number, depth: number) {
  const soft = 0.008;
  return lathed(
    [
      [inner, 0],
      [inner, depth - soft],
      [inner + soft, depth],
      [outer - soft, depth],
      [outer, depth - soft],
      [outer, 0],
    ],
    56
  ).rotateZ(Math.PI / 2);
}

const SIGN = { width: 1.42, height: 0.244, inner: 0.3, outer: 0.47, y: 0.06 } as const;

export function nameSign(kit: TubeKit, plates: MeshBatch, wall: number, z: number, floor = FLOOR) {
  const enamel = { gloss: 0.85 } as const;
  const { width, height, inner, outer } = SIGN;
  const y = SIGN.y + floor - FLOOR;
  kit.shape(
    new THREE.CylinderGeometry(inner + 0.02, inner + 0.02, 0.02, 48).rotateZ(Math.PI / 2),
    0xf4f1e6,
    [wall - 0.02, y, z],
    enamel
  );
  kit.shape(hoop(inner, outer, 0.032), 0xb01c19, [wall - 0.012, y, z], enamel);
  kit.block(
    [0.05, height + 0.03, width + 0.03],
    0x5b4228,
    [wall - 0.045, y, z],
    { ground: 'timber', gloss: 0.5 },
    [0, 0, 0],
    0.01
  );
  for (const side of [-1, 1]) {
    kit.shape(new THREE.SphereGeometry(0.011, 10, 8), 0xb99a58, [wall - 0.073, y, z + side * (width / 2 - 0.035)], {
      ground: 'steel',
      gloss: 0.9,
    });
  }
  plates.add(new THREE.PlaneGeometry(width, height), facing([wall - 0.0725, y, z]), WHITE);
}

const WHITE = new THREE.Color(1, 1, 1);
const facing = ([x, y, z]: Spot) => new THREE.Matrix4().makeRotationY(-Math.PI / 2).setPosition(x, y, z);

export function framedPoster(kit: TubeKit, sheets: MeshBatch, wall: number, z: number, which: number, floor = FLOOR) {
  const { width, height } = POSTER;
  const y = 0.075 + floor - FLOOR;
  const bronze = { gloss: 0.6 } as const;
  sheets.add(new THREE.PlaneGeometry(width, height), facing([wall - 0.022, y, z]), WHITE, [
    which / POSTER_COUNT,
    0,
    (which + 1) / POSTER_COUNT,
    1,
  ]);
  for (const side of [-1, 1]) {
    kit.block(
      [0.05, height + 0.1, 0.055],
      0x4d3a22,
      [wall - 0.03, y, z + side * (width / 2 + 0.02)],
      bronze,
      [0, 0, 0],
      0.012
    );
    kit.block(
      [0.05, 0.055, width + 0.1],
      0x4d3a22,
      [wall - 0.03, y + side * (height / 2 + 0.02), z],
      bronze,
      [0, 0, 0],
      0.012
    );
  }
}

export function bench(kit: TubeKit, wall: number, z: number, floor = FLOOR) {
  const oak = { ground: 'timber', gloss: 0.45 } as const;
  for (let i = 0; i < 3; i++)
    kit.block([0.11, 0.035, 1.9], 0x7d5230, [wall - 0.2 - i * 0.125, floor + 0.44, z], oak, [0, 0, 0], 0.012);
  for (let i = 0; i < 3; i++)
    kit.block([0.03, 0.09, 1.9], 0x7d5230, [wall - 0.1, floor + 0.6 + i * 0.125, z], oak, [0, 0, 0.12], 0.012);
  for (const side of [-0.85, 0, 0.85]) {
    kit.block([0.42, 0.045, 0.05], 0x23252a, [wall - 0.3, floor + 0.4, z + side], { gloss: 0.4 }, [0, 0, 0], 0.01);
    kit.block([0.05, 0.42, 0.05], 0x23252a, [wall - 0.46, floor + 0.2, z + side], { gloss: 0.4 }, [0, 0, 0], 0.01);
  }
}

export interface Waiting {
  look: StillLook;
  pose: StillPose;
  out: number;
  from: number;
  turn: number;
  up?: number;
}

export const WAITING: readonly Waiting[] = [
  {
    look: {
      skin: 0xe0ac86,
      hair: 0x5b3a22,
      hairstyle: 'bun',
      cut: 'dress',
      coat: 0x2f5a55,
      legs: 0x3a2a26,
      shoes: 0x2a1712,
      shirt: 0xf0e8d8,
      hat: { kind: 'brim', colour: 0x24413e },
    },
    pose: {
      ...STANDING,
      hands: [
        [0.13, 1.02, 0.2],
        [-0.14, 1.04, 0.21],
      ],
      glance: 0.35,
    },
    out: 0.95,
    from: 1.5,
    turn: 0.3,
  },
  {
    look: {
      skin: 0x8a5a3c,
      hair: 0x1c1613,
      hairstyle: 'crop',
      cut: 'coat',
      coat: 0x7a6a4c,
      legs: 0x2c2d33,
      shoes: 0x17120f,
      shirt: 0xe9e2d2,
      scarf: 0x7d2320,
    },
    pose: {
      ...STANDING,
      hands: [
        [0.2, 1.16, 0.3],
        [-0.2, 1.17, 0.3],
      ],
      nod: 0.4,
    },
    out: 1.25,
    from: -3.7,
    turn: -0.4,
  },
  {
    look: {
      skin: 0xd9a27c,
      hair: 0x8a8378,
      hairstyle: 'crop',
      cut: 'jacket',
      coat: 0x34405a,
      legs: 0x3a3834,
      shoes: 0x1c1512,
      shirt: 0xe9e2d2,
      hat: { kind: 'cap', colour: 0x5a4c38 },
      beard: true,
    },
    pose: seated(0.46, { nod: 0.12, glance: 0.5 }),
    out: 0.42,
    from: -7.6,
    turn: 0.1,
    up: 0.02,
  },
  {
    look: {
      skin: 0xc58a64,
      hair: 0x2b1d16,
      hairstyle: 'curls',
      cut: 'coat',
      coat: 0x8c2f3f,
      legs: 0x1f2026,
      shoes: 0x1c1512,
      shirt: 0xf0e8d8,
    },
    pose: seated(0.46, { nod: 0.05, glance: -0.45 }),
    out: 0.42,
    from: -6.95,
    turn: -0.1,
    up: 0.02,
  },
  {
    look: {
      skin: 0xe2b08c,
      hair: 0x9a6a34,
      hairstyle: 'long',
      cut: 'jacket',
      coat: 0xb98a3c,
      legs: 0x2f3b55,
      shoes: 0x3a2a20,
      shirt: 0xf4eee0,
    },
    pose: {
      ...STANDING,
      hands: [
        [0.27, 0.82, 0.02],
        [-0.22, 1.12, 0.26],
      ],
      glance: -0.3,
    },
    out: 1.1,
    from: -12.1,
    turn: 0.5,
  },
];

function platform(light: TubeLight, plan: TubePlan, destination: string) {
  const { wall, stop, signs } = plan;
  const end = stop + 12;
  const kit = new TubeKit();
  const [plates, sheets] = [new MeshBatch(), new MeshBatch()];
  tiledWall(kit, plan, end);

  const portal = new THREE.Shape();
  portal.moveTo(1.7, FLOOR);
  portal.lineTo(wall + 0.1, FLOOR);
  portal.lineTo(wall + 0.1, 2.6);
  portal.lineTo(1.7, 2.6);
  kit.shape(new THREE.ShapeGeometry(portal), CREAM, [0, 0, plan.platform + 0.1], { ground: 'tile', gloss: 0.7 });

  const count = Math.floor((stop - plan.platform) / signs);
  const rng = makeRng(0x7be);
  let which = Math.floor(rng() * POSTER_COUNT);
  for (let i = -2; i <= count; i++) {
    const z = stop - i * signs;
    nameSign(kit, plates, wall, z);
    if (i === count) break;
    for (const dz of i === 1 ? [0] : [-0.62, 0.62]) {
      framedPoster(kit, sheets, wall, z - signs / 2 + dz, which % POSTER_COUNT);
      which++;
    }
  }
  bench(kit, wall, stop - 1.5 * signs);
  for (const { look, pose, out, from, turn, up = 0 } of WAITING) {
    const { body, head } = stillFigure(look, pose, 'near');
    const place = new THREE.Matrix4()
      .makeRotationY(-Math.PI / 2 + turn)
      .setPosition(wall - out, FLOOR + up, stop + from);
    for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.06 });
  }
  const bag: Spot = [wall - 1.15, FLOOR + 0.21, stop + 2.02];
  kit.block([0.2, 0.4, 0.58], 0x6a3f22, bag, { ground: 'timber', gloss: 0.35 }, [0, 0.12, 0], 0.035);
  for (const dz of [-0.17, 0.17])
    kit.block([0.212, 0.41, 0.035], 0x3b2415, [bag[0], bag[1], bag[2] + dz], { gloss: 0.4 }, [0, 0.12, 0], 0.006);

  const prints = [
    tubePrints(nameSheet(destination), plates.geometry(), light, 0.85),
    tubePrints(posterSheet(), sheets.geometry(), light, 0.3),
  ];
  return [...kit.raise(light), ...prints];
}

export function buildTubeLine(plan: TubePlan, destination: string): TubeStage {
  const [lampX, lampY] = onBore(0.5, 0.1);
  const bulkhead = { colour: 0xffcf96, power: 2.4, reach: 1.25 };
  const lights = [
    tubeLight(
      [
        { ...bulkhead, at: [lampX, lampY], gap: 5.6, first: 2.2, span: [-3.4, 2.2] },
        { ...bulkhead, at: [lampX, lampY], gap: 90, first: 13.2, span: [13.2, 13.2] },
        {
          at: [2.6, 1.3],
          gap: 0,
          first: 0,
          span: [plan.platform + 1, plan.stop],
          colour: 0xffe9c4,
          power: 0.8,
          reach: 1.1,
        },
      ],
      0x1c1b1b,
      [BORE.x, BORE.y, BORE.r],
      0.6
    ),
    tubeLight(
      [
        { at: [7.6, 1.2], gap: 3.7, first: 5.4, span: [5.4, 9.1], colour: 0xffcf96, power: 3, reach: 2.6 },
        { at: [3.95, 0.52], gap: 90, first: 7.7, span: [7.7, 7.7], colour: 0xff3018, power: 1.5, reach: 0.5 },
        { at: [6.75, -0.5], gap: 90, first: 6.4, span: [6.4, 6.4], colour: 0xffe6b8, power: 1.6, reach: 0.55 },
      ],
      0x191919,
      [4.3, 0.1, 3.8],
      0.12
    ),
    tubeLight(
      [
        {
          at: [2.05, 1.75],
          gap: 2.4,
          first: plan.stop - 1.2,
          span: [plan.platform + 0.8, plan.stop + 12],
          colour: 0xffe8c0,
          power: 1.7,
          reach: 2,
        },
        {
          at: [1.2, 1.5],
          gap: 0,
          first: 0,
          span: [plan.platform, plan.stop + 12],
          colour: 0xffe2b4,
          power: 0.55,
          reach: 1.8,
        },
      ],
      0x37342e,
      [plan.wall - VAULT, SPRING, VAULT]
    ),
  ];
  const group = new THREE.Group();
  group.add(...runningTunnel(lights[0], plan), ...junction(lights[1]), ...platform(lights[2], plan, destination));
  return {
    group,
    see: (eye, rush) => {
      for (const light of lights) {
        light.eye.value.copy(eye);
        light.rush.value = rush;
      }
    },
  };
}
