import * as THREE from 'three';
import { PIAZZA_BEAT } from '../core/piazza-waltz';
import { topHat } from './figure-hats';
import type { Vec } from './figure-maths';
import { mix, Sculpt, smooth, type Tone } from './figure-sculpt';
import type { QualityTier } from './post-processing';
import { WARDROBES } from './street-cast';
import { Mannequin } from './street-mannequin';
import { Onlookers, type Place } from './street-onlookers';
import { type Prop, Puppets } from './street-puppets';
import { castAs, type Stance, strike } from './street-stance';

const FLIGHT = 2.6;
const TAU = 2 * Math.PI;
const JUGGLER = -0.91;
const CARPET = 0.026;

/**
 * Throws alternate hands. A ball spends the last fraction of its three beats
 * in the catching hand, which dips and sweeps inwards for the next throw.
 */
function cascade(target: THREE.Vector3, beat: number) {
  const phase = beat - 3 * Math.floor(beat / 3);
  const side = Math.floor(beat / 3) % 2 ? -1 : 1;
  if (phase < FLIGHT) {
    const u = phase / FLIGHT;
    return target.set(side * (0.34 - 0.92 * u), 1.22 + 5.64 * u * (1 - u), 0.38);
  }
  const u = (phase - FLIGHT) / (3 - FLIGHT);
  return target.set(-side * (0.58 - 0.24 * u), 1.22 - 0.122 * Math.sin(Math.PI * u), 0.38);
}

const TOP_HAT: Prop = { name: 'top-hat', model: topHat };

const CARPET_ROLL: Prop = {
  name: 'show-carpet',
  model: (grain) => {
    const columns = grain === 'near' ? 72 : 32;
    const [braid, wine, field]: Tone[] = [
      [0.34, 0.2, 0.06],
      [0.05, 0.012, 0.03],
      [0.2, 0.018, 0.034],
    ];
    const rings: readonly (readonly [size: number, y: number, tone: Tone])[] = [
      [1, 0, braid],
      [1, 0.02, braid],
      [0.965, 0.024, braid],
      [0.964, 0.024, wine],
      [0.9, 0.024, wine],
      [0.899, 0.025, braid],
      [0.885, 0.025, braid],
      [0.884, CARPET, field],
      [0.45, CARPET, [0.23, 0.022, 0.04]],
      [0, CARPET, [0.17, 0.016, 0.03]],
    ];
    return new Sculpt()
      .sheet(rings.length, columns, (r, c) => {
        const [size, y, tone] = rings[r];
        const angle = (c / columns) * TAU;
        return { x: Math.sin(angle) * size * 2.36, y, z: Math.cos(angle) * size * 1.41, tone };
      })
      .finish();
  },
};

const TIPS: Prop = {
  name: 'show-tips',
  model: (grain) => {
    const sculpt = new Sculpt();
    const near = grain === 'near';
    for (let i = 0; i < (near ? 22 : 8); i++) {
      const [angle, reach] = [i * 2.4, i < 15 ? 0.016 * Math.sqrt(i) : 0.14 + 0.012 * (i % 4)];
      const spot: Vec = [Math.sin(angle) * reach, i < 15 ? 0.1 + 0.004 * (i % 3) : -0.125, Math.cos(angle) * reach];
      const tone: Tone = i % 3 ? [0.62, 0.46, 0.16] : [0.5, 0.5, 0.52];
      sculpt.block(spot, [0.026, 0.0035, 0.026], { tone, foot: 0.8, belly: 0 });
    }
    return sculpt.finish();
  },
};

const CASE: Prop = {
  name: 'show-case',
  model: (grain) => {
    const near = grain === 'near';
    const [leather, lining]: Tone[] = [
      [0.12, 0.052, 0.026],
      [0.07, 0.016, 0.03],
    ];
    const sculpt = new Sculpt()
      .block([0, 0, 0], [0.72, 0.13, 0.44], { tone: leather, belly: 0.01 })
      .block([0, 0.118, 0], [0.66, 0.014, 0.38], { tone: lining, belly: 0 })
      .bar([-0.35, 0.13, -0.22], [0.35, 0.13, -0.22], 0.012, 0.012, 5, leather)
      .block([0, 0.13, -0.29], [0.72, 0.42, 0.09], { tone: leather, belly: 0.01 });
    const stripes: Tone[] = [
      [0.62, 0.6, 0.55],
      [0.42, 0.03, 0.05],
    ];
    for (let i = 0; i < (near ? 4 : 2); i++) {
      const [x, z] = [-0.2 + i * 0.13, -0.02 + 0.03 * Math.sin(i * 5)];
      const rings = [
        [-0.25, 0.018],
        [-0.24, 0.012],
        [-0.08, 0.012],
        [0.02, 0.03],
        [0.12, 0.041],
        [0.2, 0.03],
        [0.225, 0.008],
      ] as const;
      sculpt.tube(
        rings.map(([along, wide], r) => ({
          at: [x + along * 0.2, 0.175, z + along * 0.7],
          rx: wide,
          ry: wide,
          tone: stripes[r % 2],
        })),
        near ? 9 : 5,
        'z'
      );
    }
    return sculpt.finish();
  },
};

const SPEAKER: Prop = {
  name: 'show-speaker',
  model: (grain) => {
    const near = grain === 'near';
    const sculpt = new Sculpt()
      .block([0, 0, 0], [0.34, 0.54, 0.28], { tone: 0.035, belly: 0.015 })
      .bar([-0.09, 0.56, 0], [0.09, 0.56, 0], 0.012, 0.012, 5, 0.05);
    for (const [y, r] of [
      [0.19, 0.12],
      [0.42, 0.055],
    ]) {
      const rings = [
        [r, 0.139, 0.16],
        [r * 0.92, 0.147, 0.1],
        [r * 0.8, 0.142, 0.03],
        [r * 0.3, 0.13, 0.05],
        [0, 0.137, 0.06],
      ];
      sculpt.sheet(rings.length, near ? 16 : 8, (row, c) => {
        const [size, z, tone] = rings[row];
        const angle = (c / (near ? 16 : 8)) * TAU;
        return { x: Math.sin(angle) * size, y: y + Math.cos(angle) * size, z, tone };
      });
    }
    return sculpt.finish();
  },
};

const ENTERTAINER = castAs('man', {
  cut: 'tails',
  coat: 0x6d1420,
  legs: 0x1a1a20,
  shirt: 0xe6e0d2,
  trim: 0x1c1720,
  skin: 0xd0a07c,
  hair: 0x3a2418,
  gloves: 0xd8d2c4,
  hat: { kind: TOP_HAT, colour: 0xffffff, look: 'gloss' },
});

const DANCER = castAs('woman', {
  cut: 'tutu',
  physique: { girth: 0.88, shoulders: 0.92, hips: 1, legs: 1.04, head: 0.95 },
  coat: 0xc98a9c,
  trim: 0xe2b8c2,
  legs: 0xd9b3a2,
  shoes: 0xd79aa4,
  skin: 0x8f5f42,
  hair: 0x17110f,
  hairstyle: 'bun',
});

const SPOTS: readonly Omit<Place, 'facing'>[] = [
  { x: -2.55, z: -10.15 },
  { x: -1.75, z: -10.75, child: true, manner: 'clap' },
  { x: 0.3, z: -11.35 },
  { x: 1.65, z: -11.0, manner: 'film' },
  { x: 2.5, z: -10.2 },
  { x: -1.2, z: -11.4 },
  { x: -0.45, z: -11.15, child: true, manner: 'rest' },
  { x: 0.95, z: -11.75 },
  { x: -2.2, z: -11.25 },
  { x: 2.25, z: -11.35 },
];
const AUDIENCE = SPOTS.map((spot): Place => ({ ...spot, facing: { x: spot.x * 0.25, z: -8.3 } }));

/** The palms must follow the balls that `cascade` throws. */
function juggling(beat: number, hips: number): Stance {
  const palm = (i: number): Vec => {
    const u = (beat + i + 0.4) % 2;
    const side = i ? -1 : 1;
    const held = u < 0.4;
    const t = held ? u / 0.4 : (u - 0.4) / 1.6;
    return [
      side * (held ? 0.58 - 0.24 * t : 0.34 + 0.24 * t),
      1.187 - (held ? 0.122 : -0.02) * Math.sin(Math.PI * t),
      0.38,
    ];
  };
  const wrist = (i: number): Vec => {
    const [x, y, z] = palm(i);
    return [x * 0.86, y - 0.012, z - 0.088];
  };
  const throws = Math.cos(beat * TAU);
  const lean = Math.sin(beat * Math.PI);
  return {
    hips: [0.014 * lean + hips, -0.018 + 0.008 * throws, -0.01],
    pelvis: [0, 0, -0.03 * lean],
    chest: [-0.05 - 0.012 * throws, 0.05 * lean, 0.02 * lean],
    head: [-0.24, 0.1 * lean, 0],
    feet: [
      { at: [0.17, 0.08, 0.03], out: 0.3 },
      { at: [-0.17, 0.08, -0.02], out: 0.3 },
    ],
    hands: [
      { at: wrist(0), still: true, curl: 0.55, twist: 1.35, pole: [0.5, -0.9, -0.5] },
      { at: wrist(1), still: true, curl: 0.55, twist: 1.35, pole: [-0.5, -0.9, -0.5] },
    ],
  };
}

function pirouette(turn: number): Stance {
  const up = smooth(0.1, 0.27, turn) * (1 - smooth(0.8, 0.95, turn));
  const plie =
    0.07 * smooth(0, 0.06, turn) * (1 - smooth(0.06, 0.16, turn)) + 0.05 * smooth(0.84, 0.94, turn) * (1 - up);
  const point = (from: number, to: number) => mix(from, to, up);
  const arm = (side: number) => ({
    at: [side * point(0.5, 0.1), point(1.33, 1.82), point(0.17, 0.14)] as Vec,
    curl: 0.18,
    twist: 0.7,
    pole: [side, point(-0.25, 0.1), point(-0.5, 0.2)] as Vec,
  });
  return {
    hips: [point(0.02, 0.075), point(-0.012, 0.105) - plie, 0.01],
    pelvis: [0, 0, point(0, -0.05)],
    chest: [-0.05, 0, point(0.04, 0)],
    head: [-0.1, point(0.25, 0), point(-0.1, 0)],
    feet: [
      { at: [0.075, point(0.08, 0.2), 0.01], toe: point(0, 1.32), out: point(0.5, 0.15), pole: [0.35, 0, 1] },
      {
        at: [point(-0.13, 0.0), point(0.12, 0.62), point(-0.3, 0.085)],
        toe: point(0.75, 1.15),
        out: point(0.6, -0.5),
        pole: [point(-0.5, -1), 0, point(1, 0.35)],
      },
    ],
    hands: [arm(1), arm(-1)],
  };
}

export function* piazzaShow(group: THREE.Group, glow: THREE.Texture, quality: QualityTier = 'high') {
  const stage = new THREE.Group();
  stage.position.set(0, 0.092, -8.36);
  group.add(stage);
  const puppets = new Puppets();
  const juggler = new Mannequin(puppets, ENTERTAINER);
  const ballerina = new Mannequin(puppets, DANCER);
  const audience = new Onlookers(puppets, quality === 'high' ? AUDIENCE : AUDIENCE.slice(0, 5), {
    seed: 61,
    wardrobe: WARDROBES.kensington,
  });
  const carpet = puppets.piece(CARPET_ROLL, 0xffffff);
  const takings = [puppets.piece(TOP_HAT, 0xffffff, 'gloss'), puppets.piece(TIPS, 0xffffff, 'metal')];
  const luggage = [puppets.piece(CASE, 0xffffff), puppets.piece(SPEAKER, 0xffffff)];
  yield* puppets.raiseInTurns(group, quality === 'high' ? 'near' : 'far', { mixed: true });

  const dancer = new THREE.Group();
  dancer.name = 'piazza-ballerina';
  dancer.position.x = 0.955;
  stage.add(dancer);
  const ball = new THREE.SphereGeometry(1, 16, 12);
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.7, 2.1) });
  const flare = new THREE.BufferGeometry();
  flare.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
  const shimmer = new THREE.PointsMaterial({
    map: glow,
    size: 0.42,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  shimmer.color.setRGB(0.08, 0.5, 0.86);
  const orbs = Array.from({ length: 3 }, () => {
    const orb = new THREE.Mesh(ball, lit);
    orb.name = 'juggling-orb';
    orb.scale.setScalar(0.042);
    const light = new THREE.Points(flare, shimmer);
    stage.add(orb, light);
    return { orb, light };
  });

  return (seconds: number) => {
    const beat = seconds / PIAZZA_BEAT;
    const turn = (beat % 6) / 6;
    dancer.rotation.y = 0.25 + TAU * (turn - Math.sin(turn * TAU) / TAU);
    const { x, y, z } = stage.position;
    ballerina.stand(x + dancer.position.x, y + CARPET, z, dancer.rotation.y);
    strike(ballerina, pirouette(turn));
    ballerina.darken(0, 0, 0.42, 0.42);
    juggler.stand(x + JUGGLER, y + CARPET, z, 0);
    strike(juggler, juggling(beat, 0.012 * Math.sin(seconds * 0.7)));
    juggler.darken(0, 0, 0.4, 0.36);
    orbs.forEach(({ orb, light }, i) => {
      cascade(orb.position, beat + 2 * i).x += JUGGLER;
      light.position.copy(orb.position);
    });

    puppets.frame(x, y, z, 0);
    puppets.put(carpet, 0, 0, 0);
    puppets.put(takings[0], 0, 0.322, 1.13, 1, Math.PI);
    puppets.put(takings[1], 0, 0.15, 1.13);
    puppets.put(luggage[0], -1.95, 0, -1.35, 1, 0, 0.5);
    puppets.put(luggage[1], 1.98, 0, -1.3, 1, 0, -0.35);
    audience.pose(seconds, 0.082);
    puppets.commit();
  };
}
