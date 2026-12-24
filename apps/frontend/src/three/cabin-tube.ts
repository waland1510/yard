import * as THREE from 'three';
import { DOORS_SHUT, JOURNEY_TIMING } from '../core/journey-timing';
import { Pane } from './cabin-glass';
import { type CabinInside, type CabinTrip, openedPanel, printed, roundedOpening, seal } from './cabin-inside';
import { CabinKit, cabinLight } from './cabin-kit';
import { paintTexture } from './canvas-textures';
import { seated, stillFigure } from './still-figure';

const WALL = -1;
const FLOOR = -1.45;
const EDGE = -0.28;
/** Of the wall, on either side: just outside a 32:9 screen. */
const END = 2.6;

const { approachMs, rideMs } = JOURNEY_TIMING.underground;
const SHUT = (approachMs + rideMs * DOORS_SHUT) / 1000;
const CLOSING = 0.36;
const OPENING = 0.46;

const ease = (t: number) => {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

export function doorsApart(seconds: number, arrived: number | null) {
  if (arrived !== null) return ease(arrived / OPENING);
  return 1 - ease((seconds - (SHUT - CLOSING)) / CLOSING);
}

const ENAMEL = 0xc9c6b8;
const YELLOW = 0xd99a10;
const NAVY = 0x101d4a;
const STEEL = 0x9c9f9c;
const BLACK = 0x121315;

const enamel = { gloss: 0.45 } as const;
const steel = { stuff: 'metal', gloss: 0.8 } as const;
const rubber = { stuff: 'rubber', gloss: 0.35 } as const;
const cloth = { stuff: 'moquette', gloss: 0.03 } as const;

function cove(from: number, to: number) {
  const made = new THREE.PlaneGeometry(to - from, 1, 1, 14);
  const { position } = made.attributes;
  for (let i = 0; i < position.count; i++) {
    const turn = (position.getY(i) + 0.5) * (Math.PI / 2);
    position.setXYZ(i, position.getX(i), Math.sin(turn) * 0.5, (1 - Math.cos(turn)) * 0.5);
  }
  made.computeVertexNormals();
  return made.translate((from + to) / 2, 0.42, WALL + 0.05);
}

function wallTop(kit: CabinKit, from: number, to: number) {
  const [middle, width] = [(from + to) / 2, to - from];
  kit.shape(cove(from, to), 0xd8d8cf, [0, 0, 0], { gloss: 0.3 });
  kit.block([width, 0.03, 0.09], 0xb3b5b0, [middle, 0.405, WALL + 0.045], enamel, [0, 0, 0], 0.012);
  kit.block([width, 0.007, 0.012], 0x1b2a6b, [middle, 0.404, WALL + 0.092], enamel, [0, 0, 0], 0.002);
}

function grabPole(kit: CabinKit, x: number, z: number) {
  kit.pipe(
    [
      [x, -1.5, z],
      [x, 0.85, z],
    ],
    0.0165,
    YELLOW,
    { gloss: 0.78 },
    18
  );
  kit.shape(new THREE.CylinderGeometry(0.026, 0.026, 0.05, 18), STEEL, [x, 0.34, z], steel);
}

function door(kit: CabinKit) {
  const pane = [-0.15, -0.36, 0.72, 0.36] as const;
  const opening = roundedOpening(pane, 0.08);
  kit.shape(openedPanel([EDGE, -1.3, 0.85, 0.42], [opening], 0.035), ENAMEL, [0, 0, WALL - 0.035], enamel);
  kit.shape(seal(opening, 0.0095), BLACK, [0, 0, WALL], rubber);
  kit.block([0.03, 1.85, 0.05], 0x141517, [EDGE + 0.012, -0.4, WALL - 0.012], rubber, [0, 0, 0], 0.012);
  kit.block([0.012, 1.8, 0.012], STEEL, [EDGE + 0.05, -0.4, WALL + 0.004], steel, [0, 0, 0], 0.004);
  kit.block([0.8, 0.011, 0.012], STEEL, [0.285, -0.452, WALL + 0.004], steel, [0, 0, 0], 0.004);
  for (const x of [-0.13, 0.7]) {
    for (const y of [-0.41, 0.392]) {
      kit.shape(new THREE.SphereGeometry(0.0055, 8, 6), STEEL, [x, y, WALL + 0.001], steel, [0, 0, 0], [1, 1, 0.5]);
    }
  }
  kit.block([0.15, 2.2, 0.11], ENAMEL, [0.945, -0.6, WALL + 0.005], enamel, [0, 0, 0], 0.03);
  kit.block([END - 1.01, 2.2, 0.05], ENAMEL, [(END + 1.01) / 2, -0.6, WALL - 0.02], enamel, [0, 0, 0], 0.01);
  kit.shape(
    new THREE.CylinderGeometry(0.031, 0.034, 0.016, 26),
    0x2a2c2f,
    [0.945, -0.2, WALL + 0.066],
    { gloss: 0.6 },
    [Math.PI / 2, 0, 0]
  );
  kit.shape(
    new THREE.CylinderGeometry(0.021, 0.021, 0.012, 22),
    0x7b1d18,
    [0.945, -0.2, WALL + 0.076],
    { gloss: 0.7 },
    [Math.PI / 2, 0, 0]
  );
  grabPole(kit, 0.78, WALL + 0.2);
  wallTop(kit, EDGE, END);
}

function saloon(kit: CabinKit) {
  const opening = roundedOpening([-1.5, -0.14, -0.46, 0.36], 0.08);
  kit.shape(openedPanel([-END, -1.3, EDGE, 0.42], [opening], 0.05), ENAMEL, [0, 0, WALL - 0.05], enamel);
  kit.shape(seal(opening, 0.0095), BLACK, [0, 0, WALL], rubber);
  for (const x of [-1.2, -0.73]) {
    kit.block([0.45, 0.62, 0.1], NAVY, [x, -0.6, WALL + 0.055], cloth, [-0.1, 0, 0], 0.045);
    kit.block([0.45, 0.14, 0.46], NAVY, [x, -0.97, WALL + 0.29], cloth, [0.04, 0, 0], 0.05);
  }
  kit.block([1.1, 0.03, 0.07], STEEL, [-0.98, -0.262, WALL + 0.03], steel, [0, 0, 0], 0.012);
  const screen = -0.42;
  kit.pipe(
    [
      [screen, -0.72, WALL + 0.02],
      [screen, 0.1, WALL + 0.02],
      [screen, 0.2, WALL + 0.08],
      [screen, 0.22, WALL + 0.26],
      [screen, 0.2, WALL + 0.34],
    ],
    0.011,
    STEEL,
    steel
  );
  kit.block([0.014, 0.3, 0.34], ENAMEL, [screen, -0.62, WALL + 0.19], enamel, [0, 0, 0], 0.006);
  grabPole(kit, screen, WALL + 0.38);

  const { body, head } = stillFigure(
    {
      skin: 0xb98363,
      hair: 0x2a211c,
      hairstyle: 'bob',
      hat: { kind: 'brim', colour: 0x5a1f2b },
      cut: 'coat',
      coat: 0x6a3b32,
      legs: 0x2a2a33,
      shoes: 0x1c1512,
      shirt: 0xe6dfd0,
      scarf: 0x9a8a5c,
    },
    seated(0.4, { nod: 0.62, glance: -0.34 }),
    'near'
  );
  const place = new THREE.Matrix4().makeRotationY(0.1).setPosition(-0.76, FLOOR - 0.06, WALL + 0.24);
  kit.painted(body.applyMatrix4(place), { stuff: 'cloth', gloss: 0.05 });
  for (const part of head) kit.painted(part.applyMatrix4(place), { stuff: 'cloth', gloss: 0.12 });
  wallTop(kit, -END, EDGE);
}

function noticeSheet() {
  return paintTexture(512, 96, (ctx) => {
    ctx.fillStyle = '#15266f';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#f4f2ea';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 37px "Gill Sans", "Gill Sans MT", "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('Keep hats clear of the doors', 256, 50, 480);
  });
}

const HALVES = [
  { build: saloon, pane: [-1.5, -0.14, -0.46, 0.36], away: -0.95 },
  { build: door, pane: [-0.15, -0.36, 0.72, 0.36], away: 1.5 },
] as const;

/** The line map above the doors is not built here: the page draws it. */
export function tubeInside({ steady }: CabinTrip): CabinInside {
  const lamp = { reach: 1.25, colour: 0xfff0d6, power: 0.7 };
  const light = cabinLight([
    { ...lamp, at: [-0.9, 0.8, 0] },
    { ...lamp, at: [0.7, 0.8, 0] },
  ]);
  light.air.value.setRGB(0.17, 0.17, 0.165);
  light.sky.value.setRGB(0.05, 0.055, 0.06);

  const sheet = noticeSheet();
  const notice = printed(sheet, new THREE.PlaneGeometry(0.26, 0.0488), [0.52, -0.52, WALL + 0.004], [0, 0, 0], 0.62);
  notice.material.color.setScalar(notice.material.userData.shine);

  const group = new THREE.Group();
  // The eye is at the origin, so half the size looks the same and fits between the walls of a station hall.
  group.scale.setScalar(0.5);
  const halves = HALVES.map(({ build, pane: [x0, y0, x1, y1], away }) => {
    const kit = new CabinKit();
    build(kit);
    const half = new THREE.Group();
    const z = WALL - 0.02;
    const pane = new Pane(
      [
        [x0, y0, z],
        [x1, y0, z],
        [x1, y1, z],
        [x0, y1, z],
      ],
      light,
      { steady, glare: 0xb8ab90 }
    );
    half.add(...kit.raise(light), pane.mesh);
    group.add(half);
    return { half, away };
  });
  halves[1].half.add(notice.mesh);

  return {
    group,
    light,
    prints: [],
    sheets: [sheet],
    depth: 1.09,
    sealed: true,
    tick: (seconds, arrived) => {
      const apart = doorsApart(seconds, arrived);
      group.visible = apart < 1;
      for (const { half, away } of halves) half.position.x = apart * away;
    },
  };
}
