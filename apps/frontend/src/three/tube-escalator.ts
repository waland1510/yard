import * as THREE from 'three';
import { lathed } from './lathe';
import { MeshBatch } from './mesh-batch';
import { type StillLook, stillFigure } from './still-figure';
import { directionSheet, POSTER_COUNT, posterSheet } from './tube-art';
import { lining, type Spot, TubeKit, tubeLight, tubePrints } from './tube-light';
import type { TubeStage } from './tube-plan';

const RISE = 0.2;
const TREAD = 0.4;
const RADIUS = 2.55;
const AXIS = -0.42;
const STEP_Y = -1.62;

const BRONZE = 0x5a4630;
const CREAM = 0xe6dcc0;
const BOTTLE = 0x15452f;

const RIDERS: readonly { look: StillLook; at: Spot; hand: number }[] = [
  {
    look: {
      skin: 0x9a6648,
      hair: 0x1d1714,
      hairstyle: 'crop',
      cut: 'coat',
      coat: 0x49443c,
      legs: 0x26272c,
      shoes: 0x14110f,
      shirt: 0xe9e2d2,
      hat: { kind: 'bowler', colour: 0x17171a },
    },
    at: [0.27, 0, 7],
    hand: 1,
  },
  {
    look: {
      skin: 0xe0ac86,
      hair: 0x6e4526,
      hairstyle: 'bob',
      cut: 'coat',
      coat: 0x8a2f35,
      legs: 0x2a2126,
      shoes: 0x2a1712,
      shirt: 0xf0e8d8,
    },
    at: [0.24, 0, 14],
    hand: 1,
  },
];

/** Z runs down the slope and Y stands square to it; the caller tips the group by the same `slope`. */
export function buildEscalator(slope: number, length: number): TubeStage {
  const light = tubeLight(
    [
      { at: [0.92, -0.18], gap: 2.1, first: 1.2, span: [-0.9, length], colour: 0xffd9a2, power: 1.9, reach: 1.15 },
      { at: [-0.92, -0.18], gap: 2.1, first: 1.2, span: [-0.9, length], colour: 0xffd9a2, power: 1.9, reach: 1.15 },
      { at: [0, 1.5], gap: 0, first: 0, span: [length - 1, length + 5], colour: 0xffeccb, power: 1.3, reach: 2.2 },
    ],
    0x3a342b,
    [0, AXIS, RADIUS]
  );
  const kit = new TubeKit();
  const arch = (low: number, high: number) => lining(RADIUS, [low, high], [-1.5, length], 48).translate(0, AXIS, 0);
  const glazed = { ground: 'tile', gloss: 0.62 } as const;
  kit.shape(arch(-0.45, 0.62), CREAM, [0, 0, 0], glazed);
  kit.shape(arch(0.62, 0.68), BOTTLE, [0, 0, 0], glazed);
  kit.shape(arch(0.68, Math.PI - 0.68), 0xd8cfb8, [0, 0, 0], { ground: 'render', gloss: 0.1 });
  kit.shape(arch(Math.PI - 0.68, Math.PI - 0.62), BOTTLE, [0, 0, 0], glazed);
  kit.shape(arch(Math.PI - 0.62, Math.PI + 0.45), CREAM, [0, 0, 0], glazed);
  for (let z = 0.6; z < length; z += 3.15) {
    kit.shape(
      new THREE.TorusGeometry(RADIUS - 0.02, 0.05, 8, 48, Math.PI + 0.7).rotateZ(-0.35),
      0xb9ae93,
      [0, AXIS, z],
      { gloss: 0.35 }
    );
  }

  const steps = Math.ceil((length + 1.5) / Math.hypot(RISE, TREAD));
  const [cos, sin] = [Math.cos(slope), Math.sin(slope)];
  for (let i = 0; i < steps; i++) {
    const z = -1.2 + i * Math.hypot(RISE, TREAD);
    const tilt: Spot = [-slope, 0, 0];
    for (const x of [0, -1.72]) {
      kit.box([1.02, 0.03, TREAD], 0xa4a7ab, [x, STEP_Y + 0.02, z], { ground: 'tread', gloss: 0.5 }, tilt);
      kit.box(
        [1.02, RISE, 0.02],
        0x74777c,
        [x, STEP_Y + 0.02 + cos * (RISE / 2) + sin * 0.2, z - cos * 0.2 + sin * (RISE / 2)],
        { ground: 'tread', gloss: 0.4 },
        tilt
      );
      kit.box([1.02, 0.034, 0.03], 0xc79a22, [x, STEP_Y + 0.0205 - sin * 0.185, z + cos * 0.185], { gloss: 0.3 }, tilt);
    }
  }

  const middle = length / 2 - 0.75;
  const full = length + 1.5;
  for (const x of [0.86, -0.86, -2.58]) {
    const inner = Math.sign(x + 0.001);
    const wide = 0.62;
    kit.block([wide, 0.05, full], BRONZE, [x, -0.72, middle], { ground: 'timber', gloss: 0.7 }, [0, 0, 0], 0.02);
    for (const side of [-1, 1]) {
      kit.box([0.03, 0.86, full], 0x7a4f2a, [x + side * (wide / 2 - 0.01), -1.18, middle], {
        ground: 'timber',
        gloss: 0.62,
      });
      kit.box([0.045, 0.025, full], 0xa98d58, [x + side * (wide / 2 - 0.01), -1.52, middle], {
        ground: 'steel',
        gloss: 0.8,
      });
      kit.box([0.05, 0.03, full], 0xa98d58, [x + side * (wide / 2 - 0.03), -0.7, middle], {
        ground: 'steel',
        gloss: 0.8,
      });
      kit.block(
        [0.095, 0.05, full],
        0x131314,
        [x + side * (wide / 2 - 0.03), -0.655, middle],
        { gloss: 0.55 },
        [0, 0, 0],
        0.024
      );
    }
    if (inner === 0 || x < -2) continue;
    for (let z = -0.9; z < length; z += 2.1) {
      kit.shape(new THREE.CylinderGeometry(0.022, 0.04, 0.36, 12), 0xa98d58, [x, -0.52, z], {
        ground: 'steel',
        gloss: 0.85,
      });
      kit.shape(new THREE.CylinderGeometry(0.075, 0.055, 0.035, 20), 0xa98d58, [x, -0.33, z], {
        ground: 'steel',
        gloss: 0.85,
      });
      const cup = lathed(
        [
          [0.05, -0.06],
          [0.085, 0.0],
          [0.105, 0.08],
          [0.098, 0.13],
        ],
        22
      );
      kit.glow(cup, 0xffd59a, 1.35, [x, -0.25, z]);
      kit.glow(new THREE.CircleGeometry(0.096, 20).rotateX(-Math.PI / 2), 0xfff1d2, 2.4, [x, -0.13, z]);
    }
  }

  for (const { look, at, hand } of RIDERS) {
    const { body, head } = stillFigure(
      look,
      {
        hips: 0.93,
        feet: [
          [0.11, 0.08, 0.02],
          [-0.11, 0.08, -0.02],
        ],
        hands: [
          [0.33, hand, 0.12],
          [-0.25, 0.8, 0.05],
        ],
      },
      'near'
    );
    const place = new THREE.Matrix4().makeRotationX(-slope).setPosition(at[0], STEP_Y + 0.03, at[2]);
    for (const part of [body, ...head]) kit.painted(part.applyMatrix4(place), { ground: 'cloth', gloss: 0.06 });
  }

  const sheets = new MeshBatch();
  const white = new THREE.Color(1, 1, 1);
  const [wide, tall] = [0.46, 0.667];
  for (const side of [-1, 1]) {
    for (let i = 0; i * 1.05 < length - 1.5; i++) {
      const turn = 0.16;
      const [x, y, z]: Spot = [
        side * (RADIUS - 0.05) * Math.cos(turn),
        AXIS + (RADIUS - 0.05) * Math.sin(turn),
        0.9 + i * 1.05,
      ];
      const hang = new THREE.Matrix4()
        .makeRotationFromEuler(new THREE.Euler(0, 0, side * turn))
        .multiply(new THREE.Matrix4().makeRotationY((-side * Math.PI) / 2))
        .setPosition(x, y, z);
      const which = (i * 2 + (side > 0 ? 0 : 3)) % POSTER_COUNT;
      sheets.add(new THREE.PlaneGeometry(wide, tall), hang, white, [
        which / POSTER_COUNT,
        0,
        (which + 1) / POSTER_COUNT,
        1,
      ]);
      const back = new THREE.BoxGeometry(0.022, tall + 0.05, wide + 0.05);
      kit.shape(back, 0xa98d58, [x + side * 0.014, y, z], { ground: 'steel', gloss: 0.7 }, [0, 0, side * turn]);
    }
  }

  const landing = new THREE.Group();
  const foot = new TubeKit();
  foot.shape(new THREE.PlaneGeometry(5.6, 5), CREAM, [0, 0.2, 3.1], glazed, [0, Math.PI, 0]);
  foot.shape(new THREE.PlaneGeometry(5.6, 0.34), 0x6e1a17, [0, -1.0, 3.09], glazed, [0, Math.PI, 0]);
  foot.shape(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), 0x8d8574, [0, -1.62, 1.5], {
    ground: 'render',
    gloss: 0.4,
  });
  foot.block([1.9, 0.36, 0.05], 0x5b4228, [0, 0.28, 3.05], { ground: 'timber', gloss: 0.5 }, [0, 0, 0], 0.012);
  const plate = new MeshBatch();
  plate.add(
    new THREE.PlaneGeometry(1.82, 0.313),
    new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0.28, 3.02),
    white
  );
  const hall = tubeLight(
    [{ at: [0, 1.7], gap: 0, first: 0, span: [-1, 2.2], colour: 0xffeccb, power: 1.7, reach: 2.4 }],
    0x3a352c,
    [0, 9, 1]
  );
  landing.add(...foot.raise(hall), tubePrints(directionSheet(), plate.geometry(), hall, 0.8));
  landing.rotation.x = -slope;
  landing.position.set(0, 0, length - 4.6);

  const group = new THREE.Group();
  group.add(...kit.raise(light), tubePrints(posterSheet(), sheets.geometry(), light, 0.35), landing);
  return {
    group,
    see: (eye, rush) => {
      light.eye.value.copy(eye);
      light.rush.value = rush;
      hall.eye.value.copy(eye).setZ(eye.z - landing.position.z);
    },
  };
}
