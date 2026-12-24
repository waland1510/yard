import { footfall, stepLength } from '../figure-gait';
import type { Vec } from '../figure-maths';
import { mix, smooth } from '../figure-sculpt';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import { createDresser, WARDROBES } from '../street-cast';
import { DOME, lit } from '../street-kit';
import { Mannequin } from '../street-mannequin';
import { Onlookers, type Place } from '../street-onlookers';
import { type Prop, Puppets } from '../street-puppets';
import { castAs, type Stance, strike } from '../street-stance';
import type { Stage } from '../world-set';
import { RUNWAY, SEATS } from './covent-garden-runway';

const GROUND = 0.066;
const PACE = 1.2;
const STEP = stepLength(PACE);
const [START, END] = [RUNWAY.back - 0.05, RUNWAY.front + 0.55];
const WAY = END - START;
const WALK = WAY / PACE;
const POSE = 2.6;
const ROUND = 19.5;

const SPOTS: readonly Omit<Place, 'facing'>[] = [
  { x: -3.0, z: -12.5, manner: 'clap' },
  { x: 3.05, z: -12.2, manner: 'film' },
  { x: -3.15, z: -11.2, manner: 'film' },
  { x: 3.2, z: -10.95, manner: 'clap' },
  { x: 2.75, z: -9.9, child: true, manner: 'wave' },
  { x: -2.85, z: -9.95, manner: 'wave' },
];

const MODELS = [
  castAs('woman', {
    cut: 'robe',
    coat: 0xff3f94,
    trim: 0xffe27a,
    shoes: 0xffffff,
    skin: 0x8a5a3c,
    hair: 0x1c1214,
    gloves: 0xffffff,
    hat: { kind: 'brim', colour: 0xfff4f9 },
  }),
  castAs('man', {
    cut: 'tails',
    coat: 0x7fd8d0,
    legs: 0xffffff,
    shirt: 0xffffff,
    trim: 0xff5fa8,
    shoes: 0xff5fa8,
    skin: 0xe0b08e,
    hair: 0x6a3f22,
  }),
  castAs('woman', {
    cut: 'tutu',
    coat: 0xffe27a,
    trim: 0xfff0b0,
    legs: 0xe9c0a4,
    shoes: 0xff5fa8,
    skin: 0xe9c0a4,
    hair: 0xe8c070,
    hairstyle: 'long',
  }),
];

const CAMERA: Prop = {
  name: 'show-camera',
  model: () =>
    modelled((kit) => {
      kit.slab('solid', 0xffffff, [0, 0, 0], [0.17, 0.11, 0.08]);
      kit.slab('solid', 0xff5fa8, [0, 0.07, 0], [0.07, 0.04, 0.06]);
      kit.rod('solid', 0x4a3a58, [0, 0, 0.03], [0, 0, 0.17], 0.048);
      kit.ball('solid', 0xbfe8ff, [0, 0, 0.17], [0.04, 0.04, 0.02]);
    }),
};

const PHOTOGRAPHERS = [
  { x: -1.85, z: -5.95, coat: 0xb48cff, woman: true },
  { x: 2.15, z: -6.05, coat: 0x7fd8ff, woman: false },
];

/** The hem of a long dress hides most of it, but the hips do the walking. */
function strut(walked: number, poise: number, t: number): Stance {
  const cycle = walked / (STEP * 2);
  const swing = Math.sin(cycle * Math.PI * 2);
  const blow = smooth(0.35, 0.8, Math.sin(t * 2.1));
  const foot = (side: number) => {
    const fall = footfall((((cycle + (side > 0 ? 0 : 0.5)) % 1) + 1) % 1, STEP, false);
    const rest: Vec = side > 0 ? [0.05, 0.08, 0.2] : [-0.1, 0.08, -0.06];
    const at: Vec = [mix(side * 0.045, rest[0], poise), mix(fall.up, rest[1], poise), mix(fall.ahead, rest[2], poise)];
    return { at, toe: fall.tilt * (1 - poise), out: mix(0.08, side > 0 ? 0.1 : 0.6, poise) };
  };
  const arm = (side: number): Vec => [side * 0.27, 0.94, -side * 0.19 * swing];
  const [left, right] = [arm(1), arm(-1)];
  const [kiss, hip]: Vec[] = [
    [mix(0.08, 0.36, blow), mix(1.46, 1.5, blow), mix(0.2, 0.34, blow)],
    [-0.235, 1.0, 0.04],
  ];
  const between = (from: Vec, to: Vec): Vec =>
    [0, 1, 2].map((i) => mix(from[i], to[i], poise)) as [number, number, number];
  return {
    hips: [mix(0.035 * swing, -0.055, poise), -0.035 * (1 - poise) - 0.01, 0],
    pelvis: [0, -0.14 * swing * (1 - poise), mix(-0.075 * swing, 0.12, poise)],
    chest: [-0.05, 0.1 * swing * (1 - poise), mix(0.03 * swing, -0.07, poise)],
    head: [-0.08, mix(0, 0.25 * Math.sin(t * 1.3), poise), mix(0, 0.06, poise)],
    feet: [foot(1), foot(-1)],
    hands: [
      { at: between(left, kiss), curl: 0.3, pole: [1, -0.4 - 0.4 * poise, -0.6] },
      { at: between(right, hip), curl: 0.45, pole: [-1, -0.2, -0.7] },
    ],
  };
}

function kneeling(t: number): Stance {
  return {
    hips: [0, -0.43, -0.08],
    pelvis: [0.12, 0, 0],
    chest: [0.12, 0.04 * Math.sin(t * 0.7), 0.05 * Math.sin(t * 0.9)],
    head: [-0.16, 0, 0.08],
    feet: [
      { at: [0.15, 0.08, 0.3], out: 0.2 },
      { at: [-0.13, 0.12, -0.42], toe: 1.05, pole: [-0.25, -0.6, 1] },
    ],
    hands: [
      { at: [0.09, 1.42, 0.3], curl: 0.8, pole: [0.9, -0.8, 0] },
      { at: [-0.1, 1.43, 0.27], curl: 0.8, pole: [-0.9, -0.8, 0] },
    ],
  };
}

function seated(t: number, i: number): Stance {
  const look = 0.34 * Math.sin(t * 0.45 + i);
  return {
    hips: [0, -0.4, -0.02],
    pelvis: [-0.02, 0, 0],
    chest: [0.02, look * 0.25, 0],
    head: [-0.06, look, 0.04 * Math.sin(t + i)],
    feet: [
      { at: [0.08, 0.08, 0.42], out: 0.1 },
      { at: [i % 2 ? 0.02 : -0.08, 0.08, i % 2 ? 0.5 : 0.38], out: 0.1 },
    ],
    hands: [
      { at: [0.1, 0.58, 0.3], still: true, curl: 0.5 },
      { at: [-0.07, 0.6, 0.32], still: true, curl: 0.5 },
    ],
  };
}

const FLASH: Prop = {
  name: 'show-flash',
  model: () =>
    modelled((kit) => {
      kit.shape(DOME, 'solid', lit(0xffffff, 3), [0, 0, 0], [0.09, 0.09, 0.09]);
      for (let i = 0; i < 4; i++)
        kit.slab('solid', lit(0xffffff, 3), [0, 0, 0], [i % 2 ? 0.5 : 0.9, 0.016, 0.016], [0, 0, (i * Math.PI) / 4]);
    }),
};

export function fashionShow({ london, fine, onTick }: Stage) {
  const puppets = new Puppets();
  const wardrobe = WARDROBES.barbie;
  const dresser = createDresser(makeRng(1959), wardrobe);
  const plain = { umbrella: undefined, bag: undefined, phone: false, scarf: undefined } as const;
  const models = MODELS.slice(0, fine ? 3 : 2).map((outfit) => new Mannequin(puppets, outfit));
  const press = PHOTOGRAPHERS.slice(0, fine ? 2 : 1).map(({ coat, woman, ...at }) => ({
    ...at,
    figure: new Mannequin(
      puppets,
      dresser.dress({ ...plain, cut: 'jacket', coat, legs: 0xffffff, hat: { kind: 'cap', colour: 0xff5fa8 } }, woman)
    ),
    camera: puppets.piece(CAMERA, 0xffffff, 'gloss'),
    flash: puppets.piece(FLASH, 0xffffff, 'glow'),
  }));
  const row = (fine ? SEATS : []).map(([x, z], i) => ({
    x,
    z,
    figure: new Mannequin(puppets, dresser.dress({ ...plain, cut: i % 3 === 1 ? 'jacket' : 'dress' }, i % 3 !== 1)),
  }));
  const crowd = new Onlookers(
    puppets,
    SPOTS.slice(0, fine ? 6 : 4).map((spot): Place => ({ ...spot, facing: { x: 0, z: spot.z + 1.6 } })),
    { seed: 59, wardrobe }
  );
  puppets.raise(london, fine ? 'near' : 'far', { mixed: true });

  onTick((t) => {
    models.forEach((figure, i) => {
      const u = (((t + 6.4 + (i * ROUND) / models.length) % ROUND) + ROUND) % ROUND;
      const out = Math.min(1, u / WALK);
      const back = Math.min(1, Math.max(0, (u - WALK - POSE) / WALK));
      const walked = (out + back) * WAY;
      const poise = smooth(WALK - 0.35, WALK + 0.25, u) * (1 - smooth(WALK + POSE - 0.55, WALK + POSE + 0.1, u));
      const round = smooth(WALK + POSE - 0.7, WALK + POSE + 0.35, u);
      const x = mix(-0.42, 0.42, smooth(WALK - 1.2, WALK + POSE + 1.4, u));
      if (u > WALK * 2 + POSE) figure.stand(x, RUNWAY.top, START - 0.1, 0);
      else figure.stand(x, RUNWAY.top + 0.004, START + (out - back) * WAY, round * Math.PI);
      strike(figure, strut(walked, poise, t));
      figure.darken(0, 0, 0.36, 0.36);
    });
    press.forEach(({ figure, camera, flash, x, z }, i) => {
      figure.stand(x, GROUND, z, Math.atan2(-x, RUNWAY.front - z));
      strike(figure, kneeling(t + i * 3));
      const [cx, cy, cz] = figure.rig.onChest(0, 1.5, 0.36);
      puppets.put(camera, cx, cy, cz, 1, -0.16);
      const since = (t * 0.62 + i * 0.47 + 0.2) % 1;
      const size = since < 0.075 && t > 0 ? 1.5 - since * 9 : 0;
      puppets.put(flash, cx, cy + 0.1, cz + 0.08, size);
      figure.darken(0, -0.05, 0.4, 0.46);
    });
    row.forEach(({ figure, x, z }, i) => {
      figure.stand(x, GROUND, z, -Math.sign(x) * (Math.PI / 2));
      strike(figure, seated(t, i));
      figure.darken(0, 0.05, 0.36, 0.42);
    });
    crowd.pose(t, GROUND);
    puppets.commit();
  });
}
