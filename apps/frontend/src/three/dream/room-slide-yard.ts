import * as THREE from 'three';
import type { Spot, TubeKit } from '../tube-light';
import { DOLLS, doll, fairyLights, PLASTIC, puffyHeart, SILVER, SUGAR, slab } from './room-kit';
import { outdoors } from './room-outdoors';
import {
  BOARDS,
  DEEP,
  FLOWERS,
  girth,
  LOLLIPOPS,
  MAT,
  NEXT,
  POSTS,
  ROPE,
  RULE,
  SHOES,
  TOWER,
  WIDE,
  YARD_WALL,
} from './room-slide-plan';
import { flamingo, heels, hung, posy } from './room-toys';

const SHINY = { gloss: 0.75 };
function lollipop(kit: TubeKit, [x, z]: readonly [number, number], tall: number, colour: number, fine: boolean) {
  const [reach, y] = [0.23 + tall * 0.05, BOARDS + tall];
  kit.pipe(
    [
      [x, BOARDS, z],
      [x, y - reach, z],
    ],
    0.026,
    SUGAR.pearl,
    PLASTIC,
    fine ? 7 : 4
  );
  const disc = new THREE.CylinderGeometry(reach, reach, 0.07, fine ? 26 : 12);
  const facing: Spot = [Math.PI / 2, 0, -0.9];
  kit.shape(disc, colour, [x, y, z], SHINY, facing);
  if (!fine) return;
  const tilt = new THREE.Euler(...facing);
  const swirl = Array.from({ length: 30 }, (_, i): Spot => {
    const [turn, out] = [i * 0.52, (i / 29) * (reach - 0.015)];
    const at = new THREE.Vector3(Math.cos(turn) * out, 0.036, Math.sin(turn) * out).applyEuler(tilt);
    return [x + at.x, y + at.y, z + at.z];
  });
  kit.pipe(swirl, 0.017, SUGAR.pearl, SHINY, 4);
  const bow = new THREE.Vector3(0, 0.05, 0).applyEuler(tilt);
  kit.shape(puffyHeart(0.14, 0.06, 12, 1), SUGAR.hot, [x + bow.x, y - reach - 0.02, z + bow.z], SHINY, [0, 0.67, 0]);
}

function rule(kit: TubeKit, fine: boolean) {
  const { x, z, turn, high } = RULE;
  slab(kit, [0.46, high, 0.05], SUGAR.hot, [x, BOARDS + high / 2, z], PLASTIC, 0.02, [0, turn, 0]);
  slab(kit, [0.5, 0.05, 0.3], SUGAR.pearl, [x, BOARDS + 0.025, z], PLASTIC, 0.015, [0, turn, 0]);
  kit.shape(puffyHeart(0.42, 0.12, fine ? 20 : 12), SUGAR.hot, [x, BOARDS + high + 0.16, z], SHINY, [0, turn, 0]);
}

function queue(kit: TubeKit, fine: boolean) {
  const { x, from, to, high } = ROPE;
  for (const z of [from, to]) {
    kit.shape(new THREE.CylinderGeometry(0.1, 0.12, 0.03, fine ? 14 : 8), SUGAR.gold, [x, BOARDS + 0.015, z], SILVER);
    kit.shape(
      new THREE.CylinderGeometry(0.02, 0.02, high - 0.1, 8),
      SUGAR.gold,
      [x, BOARDS + (high - 0.1) / 2, z],
      SILVER
    );
    kit.shape(new THREE.SphereGeometry(0.042, 10, 7), SUGAR.gold, [x, BOARDS + high - 0.08, z], SILVER);
  }
  const rope = Array.from({ length: 9 }, (_, i): Spot => {
    const share = i / 8;
    return [x, BOARDS + high - 0.16 - 0.22 * Math.sin(share * Math.PI), from + (to - from) * share];
  });
  kit.pipe(rope, 0.028, SUGAR.hot, { gloss: 0.15 }, fine ? 7 : 4);

  const wait = {
    hips: 0.94,
    lean: 0.03,
    glance: -0.15,
    feet: [
      [0.1, 0.08, 0.03],
      [-0.1, 0.08, -0.02],
    ],
    hands: [
      [0.3, 0.92, 0.14],
      [-0.3, 0.9, 0.16],
    ],
  } as const;
  doll(kit, DOLLS.racer, wait, [NEXT.x, BOARDS, NEXT.z], NEXT.turn, fine ? 'near' : 'far');
  flamingo(kit, [NEXT.x, BOARDS + 0.76, NEXT.z], 0.98, NEXT.turn);
}

function shoes(kit: TubeKit, fine: boolean) {
  const { x, z, long, deep } = SHOES;
  for (const y of [0.16, 0.5]) slab(kit, [deep, 0.035, long], SUGAR.pearl, [x, BOARDS + y, z], PLASTIC, 0.01);
  for (const side of [1, -1])
    slab(kit, [deep, 0.56, 0.035], SUGAR.aqua, [x, BOARDS + 0.28, z + (side * long) / 2], PLASTIC, 0.012);
  const pairs = [SUGAR.hot, SUGAR.lemon, SUGAR.lilac, SUGAR.pearl, SUGAR.rose, SUGAR.aqua];
  for (const [i, colour] of pairs.slice(0, fine ? 6 : 3).entries()) {
    const at: Spot = [x - 0.02, BOARDS + (i < 3 ? 0.52 : 0.18), z - 0.35 + 0.35 * (i % 3)];
    heels(kit, at, colour, -Math.PI / 2 + 0.2 * Math.sin(i * 2.4));
  }
}

/** They must hang over the heads of those who slide down, and under the turn above. */
function lights(kit: TubeKit) {
  const [aside, front, back] = [WIDE / 2 - YARD_WALL.thick / 2, -0.15, YARD_WALL.thick / 2 - DEEP];
  const knob = YARD_WALL.high + 0.55;
  for (const [side, high] of [
    [1, 2.6],
    [-1, 3.3],
  ]) {
    const reach = girth(high);
    const tower: Spot = [side * Math.sin(1.9) * reach, high, TOWER.z + Math.cos(1.9) * reach];
    fairyLights(
      kit,
      [
        [side * POSTS.x, 3.5, POSTS.z],
        [side * aside, knob, front],
      ],
      9,
      0.2,
      2
    );
    fairyLights(kit, [tower, [side * aside, knob, back]], 11, 0.2, 2);
  }
}

export const slideYard = (fine: boolean) =>
  outdoors(
    {
      key: 'dream-slide-yard',
      reach: 14,
      build: (kit) => {
        rule(kit, fine);
        queue(kit, fine);
        shoes(kit, fine);
        for (const [i, { x, z, tall }] of LOLLIPOPS.entries())
          lollipop(kit, [x, z], tall, [SUGAR.hot, SUGAR.aqua, SUGAR.lemon][i], fine);
        for (const side of [1, -1])
          posy(kit, [side * FLOWERS.x, BOARDS, FLOWERS.z], side > 0 ? SUGAR.hot : SUGAR.rose, fine, 2.6);
        slab(
          kit,
          [MAT.wide + 0.02, 0.035, MAT.deep + 0.02],
          SUGAR.pearl,
          [MAT.x, BOARDS + 0.05, MAT.z],
          PLASTIC,
          0.012
        );
        if (fine) lights(kit);
      },
      prints: () => {
        const mat = hung('tada', [0, 0, 0]);
        mat
          .rotateX(-Math.PI / 2)
          .rotateY(Math.PI)
          .translate(MAT.x, MAT.top + 0.006, MAT.z - 0.06);
        const { x, z, turn } = RULE;
        return [
          mat,
          hung('fabulous', [x + 0.028 * Math.sin(turn), BOARDS + 0.78, z + 0.028 * Math.cos(turn)], turn),
          hung('again', [0, 3.1, POSTS.z - 0.052], Math.PI),
          hung('shoes', [WIDE / 2 - YARD_WALL.thick - 0.012, 1.25, SHOES.z], -Math.PI / 2),
        ];
      },
    },
    fine
  );
