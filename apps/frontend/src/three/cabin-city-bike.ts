import * as THREE from 'three';
import { donutBox, Stowaway } from './cabin-city-props';
import { type CabinInside, type CabinTrip, printed } from './cabin-inside';
import { CabinKit, cabinLight, type Spot } from './cabin-kit';
import { paintTexture } from './canvas-textures';

const TEAL = 0x1b8389;
const MUSTARD = 0xe0a22c;
const CREAM = 0xf4ead2;
const HIDE = 0x6b4128;
const MITTENS = [0xb3262a, 0x2f6f8f] as const;

const chrome = { stuff: 'metal', gloss: 0.9 } as const;
const wool = { stuff: 'cloth', gloss: 0.04 } as const;
const BARS: Spot = [0, -0.45, -0.9];
const BASKET = { y: -0.8, z: -1.34, half: 0.27, deep: 0.2, tall: 0.26 };
const RIDER: Spot = [-0.13, BASKET.y + 0.1, BASKET.z - 0.04];
const SCREEN = { x: -0.29, up: 0.075, tilt: -0.45 };
const GLANCE = { every: 3.6, from: 1.5, until: 2.7, turn: 2.8 };

function screen(hushed: boolean) {
  return paintTexture(256, 160, (ctx) => {
    ctx.fillStyle = '#0c2229';
    ctx.fillRect(0, 0, 256, 160);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#8ff0dc';
    const face = '"Gill Sans", "Trebuchet MS", "Helvetica Neue", sans-serif';
    ctx.font = `700 34px ${face}`;
    ctx.fillText('SPEED', 128, 40);
    ctx.fillStyle = '#ffcf4a';
    ctx.font = `800 66px ${face}`;
    ctx.fillText(hushed ? 'SHH' : 'BRAVE', 128, 100, 232);
  });
}

function handlebars(kit: CabinKit) {
  const [x, y, z] = BARS;
  kit.pipe(
    [
      [x, y - 0.5, z - 0.1],
      [x, y, z],
    ],
    0.021,
    TEAL,
    { gloss: 0.8 },
    16
  );
  kit.pipe(
    [
      [-0.47, y + 0.03, z + 0.24],
      [-0.43, y + 0.05, z + 0.1],
      [-0.2, y + 0.02, z - 0.005],
      [0, y, z],
      [0.2, y + 0.02, z - 0.005],
      [0.43, y + 0.05, z + 0.1],
      [0.47, y + 0.03, z + 0.24],
    ],
    0.013,
    0xc3c9cc,
    chrome,
    14
  );
  kit.block([0.07, 0.06, 0.07], 0x23292e, [x, y, z], { gloss: 0.5 }, undefined, 0.02);
  for (const side of [-1, 1]) {
    kit.pipe(
      [
        [side * 0.445, y + 0.043, z + 0.13],
        [side * 0.473, y + 0.026, z + 0.27],
      ],
      0.021,
      HIDE,
      { stuff: 'hide', gloss: 0.4 },
      14
    );
    kit.pipe(
      [
        [side * 0.4, y + 0.035, z + 0.06],
        [side * 0.43, y + 0.0, z + 0.02],
        [side * 0.455, y - 0.02, z + 0.16],
      ],
      0.007,
      0xc3c9cc,
      chrome,
      8
    );
    kit.pipe(
      [
        [side * 0.4, y + 0.02, z + 0.05],
        [side * 0.28, y - 0.08, z - 0.12],
        [side * 0.06, y - 0.2, z - 0.1],
      ],
      0.005,
      0x17191c,
      { stuff: 'rubber', gloss: 0.3 },
      6
    );
  }
  kit.block(
    [0.15, 0.1, 0.03],
    0x23292e,
    [SCREEN.x, y + SCREEN.up, z + 0.02],
    { gloss: 0.4 },
    [SCREEN.tilt, 0, 0],
    0.012
  );
}

function mitten(kit: CabinKit, side: number, colour: number) {
  const [, y, z] = BARS;
  const at: Spot = [side * 0.462, y + 0.045, z + 0.2];
  kit.shape(new THREE.SphereGeometry(1, 22, 16), colour, at, wool, [0.25, 0, side * 0.2], [0.056, 0.05, 0.078]);
  const thumb: Spot = [at[0] - side * 0.045, at[1] - 0.012, at[2] + 0.012];
  kit.shape(new THREE.SphereGeometry(1, 14, 10), colour, thumb, wool, [0.5, 0, side * 0.4], [0.021, 0.024, 0.044]);
  const cuff: Spot = [side * 0.485, y + 0.03, z + 0.29];
  kit.pipe([[at[0], at[1] - 0.004, at[2] + 0.045], cuff], 0.047, CREAM, wool, 18);
  for (const share of [0.35, 0.7])
    kit.shape(
      new THREE.TorusGeometry(0.048, 0.006, 8, 24),
      colour,
      [at[0] + (cuff[0] - at[0]) * share, at[1] + (cuff[1] - at[1]) * share, at[2] + 0.045 + 0.045 * share],
      wool,
      [0.2, 0, 0]
    );
  kit.pipe([cuff, [side * 0.62, y - 0.2, z + 0.66]], 0.062, 0x46566b, wool, 18);
}

function basket(kit: CabinKit) {
  const { y, z, half, deep, tall } = BASKET;
  kit.block([half * 1.8, 0.016, deep * 1.8], 0x8a6420, [0, y, z], { stuff: 'planks', gloss: 0.2 });
  const spot = (turn: number, up: number): Spot => {
    const flare = 0.86 + 0.14 * up;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const [sx, sz] = [Math.sign(c) * Math.abs(c) ** 0.5, Math.sign(s) * Math.abs(s) ** 0.5];
    return [sx * half * flare, y + up * tall, z + sz * deep * flare];
  };
  const around = 48;
  for (let row = 0; row <= 5; row++) {
    const ring = Array.from({ length: around + 1 }, (_, i) => {
      const [px, py, pz] = spot((i / around) * Math.PI * 2, row / 5);
      const weave = row === 5 ? 0 : 0.006 * ((i + row) % 2 ? 1 : -1);
      return [px * (1 + weave), py, pz + (pz - z) * weave] as Spot;
    });
    kit.pipe(ring, row === 5 ? 0.013 : 0.0085, row % 2 ? MUSTARD : 0xc98a24, { stuff: 'wood', gloss: 0.4 }, 6);
  }
  for (let i = 0; i < 28; i++) {
    const turn = (i / 28) * Math.PI * 2;
    kit.pipe([spot(turn, 0), spot(turn, 1)], 0.0055, 0xb67d20, { stuff: 'wood', gloss: 0.4 }, 5);
  }
}

function bell(kit: CabinKit) {
  kit.shape(new THREE.SphereGeometry(0.036, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9b04c, [0, 0, 0], chrome);
  kit.shape(new THREE.TorusGeometry(0.036, 0.004, 8, 24), 0xc3c9cc, [0, 0, 0], chrome, [Math.PI / 2, 0, 0]);
  kit.shape(new THREE.SphereGeometry(0.008, 10, 8), 0xc3c9cc, [0, 0.037, 0], chrome);
}

const RINGS_AT = 0.9;

export function cityBikeInside({ hushed, steady }: CabinTrip): CabinInside {
  const light = cabinLight([{ at: [0, BARS[1] + 0.16, BARS[2] + 0.1], reach: 0.3, colour: 0x8ff0dc, power: 0.12 }], 1);
  const group = new THREE.Group();
  const front = new THREE.Group();
  const kit = new CabinKit();
  handlebars(kit);
  basket(kit);
  for (const [i, side] of [-1, 1].entries()) mitten(kit, side, MITTENS[i]);
  front.add(...kit.raise(light));

  const ringer = new CabinKit();
  bell(ringer);
  const chime = new THREE.Group();
  chime.position.set(0.27, BARS[1] + 0.045, BARS[2] + 0.02);
  chime.add(...ringer.raise(light));
  front.add(chime);

  const treats = new CabinKit();
  donutBox(treats, [0, 0, 0]);
  const box = new THREE.Group();
  box.position.set(0.12, BASKET.y + 0.21, BASKET.z + 0.04);
  box.rotation.x = 0.38;
  box.add(...treats.raise(light));
  front.add(box);

  const stowaway = new Stowaway(light, RIDER);
  front.add(stowaway.group);

  const sheet = screen(hushed);
  const readout = printed(
    sheet,
    new THREE.PlaneGeometry(0.128, 0.08),
    [SCREEN.x, BARS[1] + SCREEN.up + 0.0075, BARS[2] + 0.0355],
    [SCREEN.tilt, 0, 0],
    1.25
  );
  front.add(readout.mesh);
  group.add(front);

  return {
    group,
    light,
    prints: [readout.material],
    sheets: [sheet],
    depth: 1.5,
    roll: [0.016, 1.5],
    tick: (seconds) => {
      const t = steady ? 2.2 : seconds;
      front.rotation.y = steady ? 0 : Math.sin(t * 2.3) * 0.035;
      const round = t % GLANCE.every;
      const caught =
        THREE.MathUtils.smoothstep(round, GLANCE.from, GLANCE.from + 0.25) *
        (1 - THREE.MathUtils.smoothstep(round, GLANCE.until, GLANCE.until + 0.35));
      stowaway.head.rotation.set(0.1 * (1 - caught), Math.sin(t * 1.25) * 0.5 * (1 - caught) - GLANCE.turn * caught, 0);
      const grab = Math.max(0, Math.sin(t * 2.1)) ** 0.6 * (1 - caught);
      stowaway.arm.rotation.set(0.35 + grab * 0.55, -0.5 - grab * 0.25, 0);
      const rung = t - RINGS_AT;
      chime.rotation.z = !steady && rung > 0 && rung < 0.7 ? Math.sin(rung * 70) * 0.16 * (1 - rung / 0.7) : 0;
    },
  };
}
