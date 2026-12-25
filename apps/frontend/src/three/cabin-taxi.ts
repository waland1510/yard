import * as THREE from 'three';
import { CABBIE, DOLL_DRIVER, GLANCES, glanceAt, mirrorSheet } from './cab-mirror-art';
import { bladeAngle, Pane, type Wipers } from './cabin-glass';
import { brushedHair } from './cabin-hair';
import { type CabinInside, type CabinTrip, printed, sheetPlane } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { paintTexture } from './canvas-textures';
import { type StillLook, seated, stillFigure } from './still-figure';

interface Paintwork {
  dash: number;
  trim: number;
  lining: number | null;
  frame: number;
  wheel: number;
  bonnet: number;
  seat: number;
  wood: number;
  driver: StillLook;
}

const CLASSIC: Paintwork = {
  dash: 0x2b2622,
  trim: 0x9da0a4,
  lining: 0x8d8677,
  frame: 0x15161a,
  wheel: 0x141416,
  bonnet: 0xd9a21c,
  seat: 0x3b2a22,
  wood: 0x7a4a26,
  driver: {
    skin: 0xc98e6c,
    hair: 0x6f675b,
    hairstyle: 'crop',
    hat: { kind: 'cap', colour: 0x57503f },
    cut: 'jacket',
    coat: 0x2f3a49,
    legs: 0x2a2a30,
    shoes: 0x1a1512,
    shirt: 0xd8d2c4,
  },
};

const DREAM: Paintwork = {
  dash: 0xf08abb,
  trim: 0xf2e6ea,
  lining: null,
  frame: 0xf6dfe8,
  wheel: 0xf7f1ee,
  bonnet: 0xee6fae,
  seat: 0xf7e9ec,
  wood: 0xffd5e4,
  driver: {
    skin: 0xe9b794,
    hair: 0xd9b26a,
    hairstyle: 'none',
    cut: 'jacket',
    coat: 0xe44f97,
    legs: 0xf4eef0,
    shoes: 0xf4eef0,
    shirt: 0xfdf6f0,
  },
};

const CAPITOL: Paintwork = {
  ...CLASSIC,
  dash: 0x1a1714,
  trim: 0xe0b955,
  lining: 0x5a1a1c,
  frame: 0x100e0c,
  bonnet: 0x17150f,
  seat: 0x6a1c1e,
  wood: 0x2a1a12,
  driver: {
    ...CLASSIC.driver,
    hair: 0x2fb8ae,
    hat: { kind: 'brim', colour: 0x7a1f8a },
    coat: 0x7a1f8a,
    shirt: 0xf4f0e6,
  },
};

const PAINTWORKS: Partial<Record<string, Paintwork>> = { barbie: DREAM, 'hunger-games': CAPITOL };

const FOOT = { y: -0.37, z: -1.16, half: 0.92 };
const HEAD = { y: 0.4, z: -0.84, half: 0.78 };
const DRIVER_X = 0.43;
const WHEEL: Spot = [DRIVER_X, -0.46, -1.0];
const WHEEL_TILT = -1.05;

const FARES = ['£3.80', '£4.20', '£4.60', '£5.00', '£5.40'];
const FIRST_FARE = 0.55;
const FARE_SECONDS = 0.775;

function meterSheet() {
  return paintTexture(256, 96 * 6, (ctx) => {
    ['--.--', ...FARES].forEach((fare, i) => {
      const y = i * 96;
      ctx.fillStyle = '#120605';
      ctx.fillRect(0, y, 256, 96);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffab4a';
      ctx.font = '700 20px ui-monospace, Menlo, monospace';
      ctx.fillText(i === 0 ? 'OFF DUTY' : 'HIRED', 128, y + 17);
      ctx.fillStyle = '#ff4a35';
      ctx.font = '700 54px ui-monospace, Menlo, monospace';
      ctx.fillText(fare, 128, y + 61);
    });
  });
}

function plateSheet() {
  return paintTexture(384, 160, (ctx) => {
    ctx.fillStyle = '#e9e3d0';
    ctx.fillRect(0, 0, 384, 160);
    ctx.strokeStyle = '#2a3a55';
    ctx.lineWidth = 5;
    ctx.strokeRect(9, 9, 366, 142);
    ctx.fillStyle = '#1f2a3d';
    ctx.textBaseline = 'middle';
    ctx.font = '800 76px Georgia, serif';
    ctx.fillText('163', 26, 84);
    ctx.font = '600 23px "Gill Sans", "Helvetica Neue", Arial, sans-serif';
    ['Licensed to carry', 'four passengers', 'and one secret'].forEach((line, i) => {
      ctx.fillText(line, 172, 48 + i * 34);
    });
    for (const [x, y] of [
      [20, 20],
      [364, 20],
      [20, 140],
      [364, 140],
    ]) {
      ctx.fillStyle = '#8c8a82';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function dashboard() {
  const profile = new THREE.Shape();
  profile.moveTo(1.24, -0.42);
  profile.lineTo(1.2, -0.375);
  profile.quadraticCurveTo(1.05, -0.33, 0.93, -0.335);
  profile.quadraticCurveTo(0.885, -0.338, 0.885, -0.37);
  profile.quadraticCurveTo(0.89, -0.4, 0.93, -0.405);
  profile.lineTo(0.96, -0.56);
  profile.quadraticCurveTo(0.96, -0.6, 0.93, -0.62);
  profile.lineTo(1.02, -0.86);
  profile.lineTo(1.24, -0.86);
  const made = new THREE.ExtrudeGeometry(profile, { depth: 2, bevelEnabled: false, curveSegments: 10 });
  return made.translate(0, 0, -1).rotateY(Math.PI / 2);
}

function bodywork(kit: CabinKit, paint: Paintwork, doll: boolean) {
  const { frame, trim } = paint;
  const soft = { stuff: 'hide', gloss: 0.3 } as const;
  const steel = { stuff: 'metal', gloss: 0.8 } as const;
  for (const side of [-1, 1]) {
    const foot: Spot = [side * FOOT.half, FOOT.y, FOOT.z];
    const head: Spot = [side * HEAD.half, HEAD.y, HEAD.z];
    kit.pipe([foot, head], 0.046, frame, soft, 12);
    kit.pipe(
      [
        [foot[0] - side * 0.05, foot[1], foot[2] + 0.012],
        [head[0] - side * 0.05, head[1], head[2] + 0.012],
      ],
      0.011,
      0x0b0b0d,
      { stuff: 'rubber', gloss: 0.25 },
      6
    );
    kit.pipe(
      [
        [side * 0.96, -0.36, -1.12],
        [side * 0.98, -0.35, -0.4],
        [side * 0.98, -0.35, 0.5],
      ],
      0.05,
      paint.dash,
      soft
    );
    kit.block([0.05, 0.6, 1.8], paint.dash, [side * 1.0, -0.68, -0.3], soft);
    kit.pipe(
      [
        [side * 0.8, 0.41, -0.82],
        [side * 0.86, 0.4, -0.3],
        [side * 0.86, 0.4, 0.5],
      ],
      0.036,
      frame,
      soft
    );
    kit.pipe(
      [
        [side * 0.97, -0.33, -0.5],
        [side * 0.88, 0.4, -0.42],
      ],
      0.022,
      frame,
      soft
    );
  }
  kit.pipe(
    [
      [-HEAD.half, HEAD.y, HEAD.z],
      [0, HEAD.y + 0.035, HEAD.z - 0.02],
      [HEAD.half, HEAD.y, HEAD.z],
    ],
    0.04,
    frame,
    soft,
    12
  );
  kit.shape(dashboard(), paint.dash, [0, 0, 0], { stuff: 'hide', gloss: 0.42 });
  kit.pipe(
    [
      [-0.96, FOOT.y + 0.012, FOOT.z - 0.01],
      [0, FOOT.y + 0.03, FOOT.z - 0.05],
      [0.96, FOOT.y + 0.012, FOOT.z - 0.01],
    ],
    0.014,
    0x0b0b0d,
    { stuff: 'rubber', gloss: 0.25 },
    6
  );
  kit.block([1.84, 0.075, 0.012], paint.wood, [0, -0.475, -0.935], { stuff: 'wood', gloss: 0.6 }, [-0.19, 0, 0]);
  for (const y of [-0.43, -0.522]) kit.block([1.86, 0.007, 0.01], trim, [0, y, -0.928 + (y + 0.43) * 0.2], steel);
  for (const x of [-0.13, 0.13]) {
    kit.block([0.13, 0.05, 0.02], 0x0d0d0f, [x - 0.06, -0.378, -0.892], { gloss: 0.2 }, [-0.1, 0, 0]);
    for (let i = 0; i < 5; i++) {
      kit.block([0.118, 0.004, 0.018], trim, [x - 0.06, -0.396 + i * 0.0095, -0.884], steel, [0.5, 0, 0], 0.001);
    }
  }
  kit.block([0.3, 0.085, 0.02], paint.dash, [-0.55, -0.58, -0.955], { stuff: 'hide', gloss: 0.4 }, [-0.1, 0, 0]);
  kit.block([0.05, 0.012, 0.018], trim, [-0.55, -0.55, -0.94], steel);
  if (paint.lining !== null) {
    const roof = new THREE.PlaneGeometry(1.7, 1.6, 10, 8);
    const { position } = roof.attributes;
    for (let i = 0; i < position.count; i++) {
      const [x, y] = [position.getX(i), position.getY(i)];
      position.setZ(i, 0.055 * (1 - (x / 0.85) ** 2) - 0.07 * THREE.MathUtils.smoothstep(-y, 0.35, 0.8));
    }
    roof.computeVertexNormals();
    kit.shape(roof, paint.lining, [0, 0.425, -0.02], { stuff: 'cloth', gloss: 0.05 }, [Math.PI / 2, 0, 0], [1, 1, -1]);
    for (const x of [-0.4, 0.4]) {
      kit.block(
        [0.46, 0.022, 0.15],
        paint.lining,
        [x, 0.375, -0.75],
        { stuff: 'hide', gloss: 0.12 },
        [0.32, 0, 0],
        0.01
      );
      kit.pipe(
        [
          [x - 0.21, 0.398, -0.812],
          [x + 0.21, 0.398, -0.812],
        ],
        0.006,
        trim,
        steel,
        6
      );
    }
  }
  const bonnet = new THREE.CylinderGeometry(1.35, 1.5, 1.35, 24, 1, true, -0.52, 1.04);
  bonnet.rotateX(-Math.PI / 2);
  bonnet.rotateY(Math.PI);
  kit.shape(bonnet, paint.bonnet, [0, -1.79, -2.0], { gloss: 0.5 });
  kit.block([0.05, 0.022, 1.3], paint.bonnet, [0, -0.375, -2.0], { gloss: 0.5 }, [0.09, 0, 0]);
  if (!doll) kit.shape(new THREE.SphereGeometry(0.024, 12, 8), trim, [0, -0.36, -2.6], steel);
}

function controls(kit: CabinKit, paint: Paintwork) {
  const steel = { stuff: 'metal', gloss: 0.85 } as const;
  const [x, y, z] = WHEEL;
  kit.shape(new THREE.TorusGeometry(0.195, 0.0135, 10, 40), paint.wheel, WHEEL, { gloss: 0.5 }, [
    WHEEL_TILT + 1.35,
    0,
    0,
  ]);
  for (const turn of [0, 2.2, -2.2]) {
    const [dx, dy] = [Math.sin(turn) * 0.19, -Math.cos(turn) * 0.19];
    kit.pipe(
      [
        [x, y, z - 0.03],
        [x + dx, y + dy * Math.cos(0.3), z + dy * Math.sin(0.3)],
      ],
      0.01,
      paint.trim,
      steel,
      8
    );
  }
  kit.shape(
    new THREE.SphereGeometry(0.045, 16, 10),
    paint.wheel,
    [x, y, z - 0.028],
    { gloss: 0.6 },
    [0, 0, 0],
    [1, 1, 0.5]
  );
  kit.pipe(
    [
      [x, y, z - 0.03],
      [x, y - 0.05, z - 0.16],
    ],
    0.026,
    paint.frame,
    { gloss: 0.3 }
  );
  kit.block([0.42, 0.13, 0.1], paint.dash, [x, -0.375, -1.0], { stuff: 'hide', gloss: 0.4 }, [-0.2, 0, 0], 0.04);
  for (const dx of [-0.115, 0, 0.115]) {
    const size = dx === 0 ? 0.052 : 0.038;
    kit.shape(new THREE.CylinderGeometry(size, size, 0.02, 22), 0x0a0a0b, [x + dx, -0.372, -0.945], { gloss: 0.7 }, [
      Math.PI / 2 - 0.2,
      0,
      0,
    ]);
    kit.shape(new THREE.TorusGeometry(size, 0.005, 6, 26), paint.trim, [x + dx, -0.37, -0.934], steel, [-0.2, 0, 0]);
    kit.glow(
      new THREE.TorusGeometry(size * 0.72, 0.0016, 4, 22, 4.4),
      0xffb35c,
      0.9,
      [x + dx, -0.3695, -0.932],
      [-0.2, 0, -0.65]
    );
    kit.glow(
      new THREE.PlaneGeometry(0.0028, size * 1.1),
      0xff5a35,
      1.1,
      [x + dx, -0.366, -0.931],
      [-0.2, 0, 0.7 - dx * 6]
    );
  }
  for (const [i, dx] of [0.02, 0.075, 0.13].entries()) {
    kit.shape(
      new THREE.CylinderGeometry(0.016, 0.019, 0.022, 14),
      0x111113,
      [-0.02 + dx, -0.476, -0.922],
      { gloss: 0.6 },
      [Math.PI / 2 - 0.19, 0, 0]
    );
    kit.block([0.003, 0.014, 0.004], 0xe9e4d6, [-0.02 + dx, -0.47, -0.91], {}, [-0.19, 0, i * 0.7 - 0.6], 0.001);
  }
}

function clutter(kit: CabinKit) {
  const paper = { stuff: 'paint', gloss: 0.02 } as const;
  for (let i = 0; i < 4; i++) {
    kit.block(
      [0.27 - i * 0.006, 0.006, 0.12],
      i % 2 ? 0xcfc8b6 : 0xddd6c4,
      [-0.62 + i * 0.004, -0.325 + i * 0.0065, -1.02],
      paper,
      [0.02, 0.24, 0],
      0.003
    );
  }
  kit.shape(new THREE.CylinderGeometry(0.033, 0.027, 0.095, 20, 1, true), 0xe9e2d2, [0.13, -0.285, -1.0], {
    gloss: 0.15,
  });
  kit.shape(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 20), 0x2d2622, [0.13, -0.234, -1.0], { gloss: 0.4 });
  kit.shape(new THREE.CylinderGeometry(0.0325, 0.029, 0.045, 20, 1, true), 0x8c5a34, [0.13, -0.284, -1.0], {
    stuff: 'cloth',
  });
}

function driver(kit: CabinKit, { driver: look, seat }: Paintwork) {
  const floor = -1.28;
  const local = ([x, y, z]: Spot) => [-(x - DRIVER_X), y - floor, -(z + 0.74)] as const;
  const { body, head } = stillFigure(
    look,
    seated(0.26, {
      lean: 0.06,
      glance: 0.05,
      hands: [
        local([DRIVER_X - 0.17, WHEEL[1] + 0.075, WHEEL[2] + 0.02]),
        local([DRIVER_X + 0.17, WHEEL[1] + 0.06, WHEEL[2] + 0.02]),
      ],
      curl: 1.7,
    }),
    'near'
  );
  const place = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(DRIVER_X, floor, -0.74);
  kit.painted(body.applyMatrix4(place), { stuff: 'cloth', gloss: 0.06 });
  for (const part of head) kit.painted(part.applyMatrix4(place), { stuff: 'cloth', gloss: 0.12 });
  if (look.hairstyle === 'none') {
    kit.painted(brushedHair(0.39).translate(DRIVER_X - 0.012, 0, -0.745), { stuff: 'cloth', gloss: 0.5 });
  }
  kit.block([0.5, 0.5, 0.11], seat, [DRIVER_X, -0.83, -0.56], { stuff: 'hide', gloss: 0.4 }, [0.12, 0, 0], 0.05);
}

const WIPERS: Wipers = {
  pivots: [
    [-0.46, -0.02],
    [0.2, -0.02],
  ],
  length: 0.72,
  from: -1.28,
  to: 1.08,
  seconds: 0.9,
};

export function taxiInside({ theme, hushed, raining, steady }: CabinTrip): CabinInside {
  const doll = theme === 'barbie';
  const paint = PAINTWORKS[theme] ?? CLASSIC;
  const light = cabinLight([
    { at: [DRIVER_X, -0.3, -0.86], reach: 0.22, colour: 0xffb060, power: doll ? 0.1 : 0.34 },
    { at: [-0.36, -0.25, -0.8], reach: 0.16, colour: 0xff5a3a, power: doll ? 0 : 0.2 },
    { at: [0, 0.36, 0.1], reach: 0.7, colour: 0xffd9a8, power: 0.16 },
  ]);
  const group = new THREE.Group();
  const kit = new CabinKit();
  bodywork(kit, paint, doll);
  controls(kit, paint);
  driver(kit, paint);
  if (!doll) clutter(kit);
  const frame: Spot = [0, 0.292, -0.665];
  kit.block(
    [0.336, 0.128, 0.03],
    doll ? 0xf3a5c8 : 0x111215,
    [frame[0], frame[1], frame[2] - 0.012],
    { gloss: 0.6 },
    [0.16, 0, 0],
    0.014
  );
  kit.pipe(
    [
      [0, 0.35, -0.68],
      [0, 0.42, -0.76],
    ],
    0.012,
    paint.trim,
    { stuff: 'metal', gloss: 0.8 }
  );
  if (!doll) kit.block([0.215, 0.115, 0.07], 0x141518, [-0.36, -0.278, -0.93], { gloss: 0.4 }, [-0.08, 0.1, 0], 0.012);
  group.add(...kit.raise(light));

  const sheets = [mirrorSheet(doll ? DOLL_DRIVER : CABBIE)];
  const eyes = printed(sheets[0], new THREE.PlaneGeometry(0.31, 0.102), frame, [0.16, 0, 0], 1.15);
  eyes.mesh.position.z += 0.006;
  group.add(eyes.mesh);
  const prints = [eyes];

  let meter: THREE.Mesh | null = null;
  const arrow = new THREE.Mesh(
    new THREE.CircleGeometry(0.0125, 3),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0x3dff74).multiplyScalar(2.2), fog: false })
  );
  if (!doll) {
    const [fares, plate] = [meterSheet(), plateSheet()];
    sheets.push(fares, plate);
    meter = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, 0.0713),
      new THREE.MeshBasicMaterial({ map: fares, fog: false, color: new THREE.Color(1.5, 1.5, 1.5) })
    );
    meter.position.set(-0.3565, -0.276, -0.8935);
    meter.rotation.set(-0.08, 0.1, 0);
    const licence = printed(
      plate,
      new THREE.PlaneGeometry(0.2, 0.0833),
      [-0.17, -0.565, -0.93],
      [-0.18, 0, -0.02],
      0.9
    );
    prints.push(licence);
    group.add(meter, licence.mesh);
    if (!hushed) {
      arrow.position.set(DRIVER_X - 0.24, -0.352, -0.93);
      group.add(arrow);
    }
  }

  const pane = new Pane(
    [
      [-FOOT.half, FOOT.y, FOOT.z],
      [FOOT.half, FOOT.y, FOOT.z],
      [HEAD.half, HEAD.y, HEAD.z],
      [-HEAD.half, HEAD.y, HEAD.z],
    ],
    light,
    { raining, steady, wipers: raining && !steady ? WIPERS : undefined }
  );
  group.add(pane.mesh);

  const blades = new CabinKit();
  blades.block([0.011, 0.6, 0.012], 0x0a0a0b, [0, 0.42, 0], { stuff: 'rubber', gloss: 0.4 }, [0, 0, 0], 0.004);
  blades.pipe(
    [
      [0, 0, 0],
      [0, 0.42, 0.012],
    ],
    0.006,
    0x15161a,
    { stuff: 'metal', gloss: 0.7 },
    6
  );
  const [blade] = blades.raise(light);
  const slope = Math.atan2(HEAD.z - FOOT.z, HEAD.y - FOOT.y);
  const arms = WIPERS.pivots.map(([x, y]) => {
    const hinge = new THREE.Group();
    hinge.position.set(x, FOOT.y + y + 0.02, FOOT.z - 0.02);
    hinge.rotation.x = slope;
    const arm = blade.clone();
    hinge.add(arm);
    group.add(hinge);
    return arm;
  });

  return {
    group,
    light,
    prints: prints.map(({ material }) => material),
    sheets,
    depth: 2.8,
    tick: (seconds) => {
      pane.tick(seconds);
      const angle = raining && !steady ? bladeAngle(WIPERS, seconds) : WIPERS.from - 0.2;
      for (const arm of arms) arm.rotation.z = -angle;
      sheetPlane(eyes.mesh, GLANCES.indexOf(steady ? 'ahead' : glanceAt(seconds)), GLANCES.length);
      if (meter) {
        const fare = Math.min(FARES.length - 1, Math.max(0, Math.floor((seconds - FIRST_FARE) / FARE_SECONDS)));
        sheetPlane(meter, hushed ? 0 : fare + 1, FARES.length + 1);
      }
      arrow.visible = seconds % 0.72 < 0.36;
    },
  };
}
