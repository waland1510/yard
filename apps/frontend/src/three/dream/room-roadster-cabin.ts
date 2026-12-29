import * as THREE from 'three';
import { atTheWheel, seated } from '../still-figure';
import type { Spot, TubeKit } from '../tube-light';
import { CLOTH, DOLLS, doll, PLASTIC, puffyHeart, rolls, SILVER, SUGAR, slab, tufted } from './room-kit';
import { outdoors } from './room-outdoors';
import { dreamPrints } from './room-prints';
import { wingMirror } from './room-roadster-body';
import { COCKPIT, ROADSTER_FLOOR as FLOOR, ROADSTER_SEAT, ROADSTER_STEERING } from './room-roadster-plan';
import { cushion, flamingo, handbag, heartShades, hung, poodle } from './room-toys';

const SEAT = FLOOR + ROADSTER_SEAT;
const SHINY = { gloss: 0.75 };
const MIRROR = { y: 1.415, z: 0.33, tilt: 0.12 };

function upholstery(kit: TubeKit, fine: boolean) {
  const flat: Spot = [-Math.PI / 2, 0, 0];
  const place = (x: number, z: number, wide: number, lean: number, buttons: number) => {
    const back = tufted(wide, 0.42, 0.05, [buttons, 3], fine ? 4 : 2);
    kit.shape(back, SUGAR.rose, [x, SEAT + 0.255, z - 0.21], CLOTH, [lean, 0, 0]);
    kit.shape(
      rolls(wide, 0.38, 0.035, buttons * 2, fine ? 3 : 2),
      SUGAR.rose,
      [x, SEAT - 0.012, z + 0.01],
      CLOTH,
      flat
    );
  };
  for (const x of [-0.34, 0.34]) place(x, -0.04, 0.45, -0.2, 3);
  place(0, -0.78, 1.12, -0.12, 7);
}

function driver(kit: TubeKit, face: 'near' | 'far') {
  const at: Spot = [-0.34, FLOOR, -0.05];
  const sitting = seated(ROADSTER_SEAT, {
    glance: 0.3,
    feet: [
      [0.1, 0.07, 0.5],
      [-0.09, 0.07, 0.52],
    ],
    hands: [
      [0.2, 0.55, 0.23],
      [-0.2, 0.55, 0.23],
    ],
  });
  const { at: wheel, ...rim } = ROADSTER_STEERING;
  const pose = atTheWheel(sitting, { at: [wheel[0] - at[0], wheel[1] - at[1], wheel[2] - at[2]], ...rim }, 0.7);
  doll(kit, DOLLS.racer, pose, at, 0, face);
  heartShades(kit, [-0.309, 1.368, 0.014], { wide: 0.0695, ears: [0.101, 0.116] }, 0.3);
}

function dashboard(kit: TubeKit, fine: boolean) {
  const top = 0.965;
  flamingo(kit, [0.1, top, 0.5], 0.17, Math.PI - 0.5);
  kit.shape(puffyHeart(0.09, 0.035, fine ? 14 : 9, 1, false), SUGAR.gold, [0.42, 0.74, 0.486], SILVER, [0, Math.PI, 0]);
  kit.box([0.42, 0.008, 0.008], SUGAR.gold, [0.42, 0.815, 0.488], SILVER);

  const console = FLOOR + 0.2;
  kit.pipe(
    [
      [0, console, 0.2],
      [0, console + 0.14, 0.24],
    ],
    0.011,
    SUGAR.silver,
    SILVER,
    6
  );
  kit.shape(puffyHeart(0.075, 0.06, fine ? 14 : 9, 2), SUGAR.hot, [0, console + 0.17, 0.245], SHINY);
  kit.shape(new THREE.CylinderGeometry(0.035, 0.028, 0.12, 10), SUGAR.pearl, [0, console + 0.06, -0.06], PLASTIC);
  kit.shape(
    new THREE.CylinderGeometry(0.0345, 0.032, 0.045, 10),
    SUGAR.hot,
    [0, console + 0.06, -0.06],
    PLASTIC,
    undefined,
    [1.04, 1, 1.04]
  );
  kit.pipe(
    [
      [0, console + 0.1, -0.06],
      [0.012, console + 0.2, -0.055],
    ],
    0.005,
    SUGAR.aqua,
    PLASTIC,
    5
  );
  for (const x of [-0.41, -0.27])
    slab(kit, [0.07, 0.1, 0.016], SUGAR.silver, [x, FLOOR + 0.09, 0.6], SILVER, 0.004, [0.5, 0, 0]);
}

function mirror(kit: TubeKit) {
  const { y, z, tilt } = MIRROR;
  slab(kit, [0.22, 0.066, 0.022], SUGAR.hot, [0, y, z], SHINY, 0.01, [tilt, 0, 0]);
  kit.pipe(
    [
      [0, y + 0.02, z + 0.01],
      [0, y + 0.055, 0.39],
    ],
    0.008,
    SUGAR.silver,
    SILVER,
    5
  );
  for (const [x, drop, turn, colour] of [
    [-0.03, 0.17, 0.5, SUGAR.hot],
    [0.045, 0.2, -0.35, SUGAR.pearl],
  ] as const) {
    const at: Spot = [x, y - drop, z];
    kit.pipe([[x * 0.4, y - 0.03, z], at], 0.0025, SUGAR.pearl, CLOTH, 3);
    slab(kit, [0.062, 0.062, 0.062], colour, at, CLOTH, 0.012, [0, turn, 0]);
    const dot = colour === SUGAR.hot ? SUGAR.pearl : SUGAR.hot;
    for (let face = 0; face < 4; face++) {
      const facing = turn + (face * Math.PI) / 2;
      for (const [u, v] of face % 2
        ? [[0, 0]]
        : [
            [-0.014, -0.014],
            [0.014, 0.014],
          ]) {
        const spot: Spot = [
          at[0] + Math.sin(facing) * 0.0325 + Math.cos(facing) * u,
          at[1] + v,
          at[2] + Math.cos(facing) * 0.0325 - Math.sin(facing) * u,
        ];
        kit.shape(new THREE.CircleGeometry(0.008, 6), dot, spot, PLASTIC, [0, facing, 0]);
      }
    }
  }
}

function backSeat(kit: TubeKit) {
  poodle(kit, [-0.33, SEAT + 0.02, -0.8], 1.05, 0.15);
  handbag(kit, [0, SEAT + 0.02, -0.84], SUGAR.lemon, 0.2, 0.85);
  cushion(kit, [0.02, SEAT + 0.24, -0.93], 0.27, SUGAR.aqua, [-0.2, 0.1, 0.35]);
}

export const roadsterCabin = (fine: boolean) =>
  outdoors(
    {
      key: 'roadster',
      reach: 11,
      build: (kit, near) => {
        upholstery(kit, near);
        driver(kit, near ? 'near' : 'far');
        dashboard(kit, near);
        mirror(kit);
        backSeat(kit);
      },
      prints: () => {
        const mat = (wide: number, deep: number, x: number, z: number) =>
          dreamPrints.printed(
            new THREE.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2).translate(x, FLOOR + 0.004, z),
            'gingham'
          );
        const face = 0.489;
        return [
          hung('dials', [-0.34, 0.8, face], Math.PI, 0, 0.7),
          hung('radio', [0.06, 0.8, face], Math.PI, 0, 0.95),
          hung('tiara', [0.42, 0.865, face], Math.PI, 0, 0.56),
          hung('behind', [0, MIRROR.y + 0.0015, MIRROR.z - 0.0125], Math.PI, -MIRROR.tilt),
          ...([-1, 1] as const).map((side) => {
            const { x, y, z } = wingMirror(side).head;
            return dreamPrints
              .printed(new THREE.PlaneGeometry(0.094, 0.05), 'wing', side > 0 ? [0, 0, 1, 1] : [1, 0, 0, 1])
              .rotateY(Math.PI)
              .translate(x - side * 0.008, y, z - 0.0302);
          }),
          mat(0.5, 0.42, 0.36, 0.36),
          mat(0.6, 0.26, 0.3, (COCKPIT.rear + 0.2) / 2),
        ];
      },
    },
    fine
  );
