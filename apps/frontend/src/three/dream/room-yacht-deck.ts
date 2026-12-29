import * as THREE from 'three';
import { seated } from '../still-figure';
import type { Spot, TubeKit } from '../tube-light';
import { block } from '../vehicle-kit';
import { CLOTH, DOLLS, doll, fairyLights, PLASTIC, plump, puffyHeart, SILVER, SUGAR, slab, tufted } from './room-kit';
import { outdoors } from './room-outdoors';
import { dreamPrints } from './room-prints';
import { cakeStand, cocktail, cushion, flamingo, handbag, heartWheel, heels, hung, posy, stool } from './room-toys';
import { YACHT } from './room-yacht-plan';

const { deck: DECK, sundeck: SUN, aft: AFT, hatch: HATCH } = YACHT;
const SHINY = { gloss: 0.75 };

export const DECK_SOLIDS = [
  block(-1.2, DECK, -3.95, -0.04, DECK + 0.9, -3.68),
  block(0.08, DECK, -3.78, 0.42, DECK + 0.5, -3.44),
  block(0.47, SUN, -1.34, 1.2, SUN + 1, 0.55),
  block(-0.14, SUN, -1.34, 0.44, SUN + 0.8, -0.98),
  block(0.2, SUN, 0.42, 0.8, SUN + 1.4, 1.1),
];

const reclined = (surface: number) =>
  seated(surface, {
    hips: surface + 0.11,
    lean: -0.78,
    nod: 0.5,
    feet: [
      [0.1, surface + 0.06, 0.86],
      [-0.09, surface + 0.08, 0.84],
    ],
    hands: [
      [0.27, surface + 0.12, 0.12],
      [-0.12, surface + 0.3, 0.14],
    ],
  });

function stern(kit: TubeKit) {
  const facing: Spot = [-0.12, 0, 0];
  kit.shape(tufted(1.08, 0.42, 0.06, [4, 1.5], 4), SUGAR.rose, [-0.62, DECK + 0.64, -3.668], CLOTH, facing);
  cushion(kit, [-1.0, DECK + 0.58, -3.57], 0.32, SUGAR.lemon, [-0.2, 0.25, 0.1]);
  cushion(kit, [-0.3, DECK + 0.58, -3.58], 0.32, SUGAR.aqua, [-0.2, -0.2, -0.12]);
  kit.shape(puffyHeart(0.34, 0.14, 16, 2), SUGAR.hot, [-0.63, DECK + 0.58, -3.56], CLOTH, [-0.22, 0, 0.05]);

  const [x, z, top] = [0.25, -3.6, DECK + 0.5];
  kit.shape(new THREE.CylinderGeometry(0.1, 0.13, 0.025, 14), SUGAR.gold, [x, DECK + 0.035, z], SILVER);
  kit.pipe(
    [
      [x, DECK, z],
      [x, top, z],
    ],
    0.02,
    SUGAR.gold,
    SILVER,
    6
  );
  kit.shape(puffyHeart(0.46, 0.03, 22, 1), SUGAR.pearl, [x, top, z], SHINY, [-Math.PI / 2, 0, Math.PI]);
  cocktail(kit, [x - 0.1, top + 0.012, z + 0.03], SUGAR.rose, SUGAR.lemon, 2.4);
  cakeStand(kit, [x + 0.07, top + 0.01, z + 0.01], true);
  flamingo(kit, [0.84, DECK + 0.65, -2.06], 0.86, 2.2);
}

function loungers(kit: TubeKit, face: 'near' | 'far') {
  const seat = SUN + 0.385;
  doll(kit, DOLLS.sunny, reclined(0.385), [0.78, SUN, -0.58], 0, face);
  for (const [x, colour] of [
    [0.78, SUGAR.hot],
    [0.15, SUGAR.aqua],
  ] as const) {
    const roll = new THREE.CapsuleGeometry(0.06, 0.34, 2, 9).rotateZ(Math.PI / 2);
    kit.shape(roll, colour, [x, seat + 0.42, -1.08], CLOTH);
    if (x < 0.5) slab(kit, [0.44, 0.012, 1.0], colour, [x, seat + 0.006, -0.05], CLOTH, 0.004);
  }
  heels(kit, [1.0, SUN + 0.01, 0.62], SUGAR.lemon, 0.4);
  handbag(kit, [0.98, SUN + 0.01, 0.84], SUGAR.aqua, -0.9, 0.9);
  const [x, z] = [-0.98, 0.72];
  kit.shape(new THREE.CylinderGeometry(0.12, 0.09, 0.2, 14), SUGAR.gold, [x, SUN + 0.5, z], SILVER);
  kit.pipe(
    [
      [x, SUN, z],
      [x, SUN + 0.42, z],
    ],
    0.016,
    SUGAR.gold,
    SILVER,
    6
  );
  for (const [dx, dz, ink] of [
    [-0.035, 0.01, SUGAR.rose],
    [0.04, -0.02, SUGAR.lemon],
  ] as const)
    kit.shape(new THREE.CylinderGeometry(0.012, 0.03, 0.24, 7), ink, [x + dx, SUN + 0.63, z + dz], SHINY, [
      dz * 6,
      0,
      -dx * 6,
    ]);
}

function helm(kit: TubeKit, face: 'near' | 'far') {
  stool(kit, [0.5, SUN, 0.62], 0.62, SUGAR.hot);
  const reach = (side: number): Spot => [side * 0.17, 1.03, 0.4];
  doll(
    kit,
    DOLLS.captain,
    seated(0.6, {
      feet: [
        [0.1, 0.26, 0.28],
        [-0.1, 0.26, 0.28],
      ],
      hands: [reach(1), reach(-1)],
    }),
    [0.5, SUN, 0.62],
    0,
    face
  );
  heartWheel(kit, [0.5, SUN + 0.98, 1.03], 0.21, 0.5, SUGAR.pearl, true);
  kit.pipe(
    [
      [0.5, SUN + 0.97, 1.03],
      [0.5, SUN + 0.74, 1.16],
    ],
    0.03,
    SUGAR.gold,
    SILVER,
    7
  );
  for (const [x, ink] of [
    [0.84, SUGAR.hot],
    [0.92, SUGAR.lemon],
  ] as const) {
    kit.pipe(
      [
        [x, SUN + 0.7, 1.08],
        [x, SUN + 0.9, 1.04],
      ],
      0.009,
      SUGAR.silver,
      SILVER,
      5
    );
    kit.shape(new THREE.SphereGeometry(0.026, 8, 6), ink, [x, SUN + 0.91, 1.04], SHINY);
  }
  posy(kit, [0.08, SUN + 0.8, 1.26], SUGAR.aqua, true, 0.8);
  kit.shape(new THREE.TorusGeometry(0.15, 0.045, 8, 20), SUGAR.pearl, [0.5, SUN + 0.36, 1.045], PLASTIC);
  for (let i = 0; i < 4; i++) {
    const band = new THREE.TorusGeometry(0.15, 0.048, 8, 4, 0.5).rotateZ((i / 4) * Math.PI * 2 + 0.53);
    kit.shape(band, SUGAR.hot, [0.5, SUN + 0.36, 1.045], PLASTIC);
  }
}

function foredeck(kit: TubeKit, face: 'near' | 'far') {
  doll(kit, DOLLS.honey, reclined(0.06), [0.36, 1.07, 2.18], 0.12, face);
  for (const [x, colour] of [
    [0.36, SUGAR.lemon],
    [-0.36, SUGAR.rose],
  ] as const)
    kit.shape(plump(0.44, 0.38, 0.17, 5), colour, [x, 1.22, 1.84], CLOTH, [-0.7, 0, 0]);
  slab(kit, [0.44, 0.012, 0.9], SUGAR.lilac, [-0.36, 1.15, 2.5], CLOTH, 0.004, [-0.085, 0, 0]);
  cocktail(kit, [0.02, 1.07, 2.5], SUGAR.lemon, SUGAR.hot, 0.6);
}

function lights(kit: TubeKit) {
  const tip: Spot = [0.465, SUN + 1.86, -0.78];
  fairyLights(kit, [[0.62, 2.68, -4.0], [0.52, SUN + 1.42, -2.4], tip], 9, 0.1);
  fairyLights(
    kit,
    [
      [-1.1, SUN + 0.94, 0.94],
      [-1.1, SUN + 0.94, -0.36],
      [-1.1, SUN + 0.94, AFT + 0.1],
    ],
    6,
    0.07
  );
  fairyLights(
    kit,
    [
      [1.1, SUN + 0.94, 0.94],
      [1.1, SUN + 0.94, -0.36],
      [1.1, SUN + 0.94, AFT + 0.1],
    ],
    6,
    0.07
  );
}

const middle = (HATCH.from + AFT) / 2;

export const yachtDeck = (fine: boolean) =>
  outdoors(
    {
      key: 'yacht-deck',
      reach: 13,
      build: (kit, near) => {
        const face = near ? 'near' : 'far';
        stern(kit);
        loungers(kit, face);
        helm(kit, face);
        foredeck(kit, face);
        lights(kit);
      },
      prints: () => [
        hung('ahoy', [(HATCH.x[0] + HATCH.x[1]) / 2, SUN + 0.5, AFT + 0.015], Math.PI, 0, 1.25),
        hung('menu', [HATCH.x[0] + 0.004, DECK + 0.62, middle], Math.PI / 2, 0, 1.3),
        hung('towels', [-0.62, SUN + 0.42, AFT + 0.02], 0, 0, 0.9),
        hung('dials', [0.5, SUN + 0.765, 1.142], Math.PI, 1.22, 0.9),
        dreamPrints.printed(
          new THREE.PlaneGeometry(0.5, 0.34)
            .rotateX(-1.22)
            .rotateY(Math.PI)
            .translate(-0.2, SUN + 0.77, 1.2),
          'chart'
        ),
      ],
    },
    fine
  );
