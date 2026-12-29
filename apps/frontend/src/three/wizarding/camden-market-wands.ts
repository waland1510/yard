import * as THREE from 'three';
import { FINE_RING } from '../front-shapes';
import { lathed } from '../lathe';
import { crest } from '../stagecraft/camden-market-signs';
import { flock } from '../stagecraft/camden-market-tools';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';

const MIDDLE: Point = [-10.84, 6.95, -16.05];
const ROUND = 2.55;
const LEAN = 0.62;
const LONG = 6.3;
const ROUNDEL = new THREE.CircleGeometry(1, 44);

const SHAFT = lathed(
  [
    [0, -0.5],
    [0.17, -0.49],
    [0.2, -0.46],
    [0.13, -0.42],
    [0.17, -0.37],
    [0.185, -0.3],
    [0.12, -0.245],
    [0.19, -0.225],
    [0.19, -0.205],
    [0.115, -0.19],
    [0.095, 0.1],
    [0.045, 0.495],
    [0, 0.5],
  ],
  12
);

const tip = (side: number): Point => [
  MIDDLE[0] + side * Math.sin(LEAN) * LONG * 0.5,
  MIDDLE[1] + Math.cos(LEAN) * LONG * 0.5,
  MIDDLE[2] + 0.42 + side * 0.12,
];

function wand(kit: StreetKit, side: -1 | 1, wood: number, rings: number) {
  const place = new THREE.Matrix4()
    .makeRotationZ(-side * LEAN)
    .setPosition(MIDDLE[0], MIDDLE[1], MIDDLE[2] + 0.42 + side * 0.12);
  kit.within(place, () => {
    kit.shape(SHAFT, 'solid', wood, [0, 0, 0], [1.25, LONG, 1.25]);
    for (const y of [-0.415, -0.24, -0.2])
      kit.shape(FINE_RING, 'trim', rings, [0, y * LONG, 0], [0.2, 0.2, 0.7], [Math.PI / 2, 0, 0]);
  });
}

/** The two wands over the shop have been duelling since it opened, and neither will give way. */
export function duellingWands({ kit, atlas, group, fine, onTick }: Stage) {
  const [x, y, z] = MIDDLE;
  const face = atlas.cell('crest', 256, 256, crest);
  kit.shape(ROUNDEL, 'solid', 0x1c1430, [x, y, z - 0.04], [ROUND + 0.1, ROUND + 0.1, 1]);
  kit.shape(ROUNDEL, 'pane', 0xffffff, [x, y, z], [ROUND, ROUND, 1], [0, 0, 0], face);
  kit.shape(FINE_RING, 'trim', 0xc99a45, [x, y, z], [ROUND + 0.04, ROUND + 0.04, 1.7]);
  for (const [dx, dy] of [
    [-0.6, 0.55],
    [0.6, 0.55],
    [0, -0.75],
  ])
    kit.rod(
      'trim',
      0x25222b,
      [x + dx * ROUND, y + dy * ROUND, z - 0.05],
      [x + dx * ROUND, y + dy * ROUND, z - 0.7],
      0.06
    );
  wand(kit, -1, 0x7a4a28, 0xd8ac58);
  wand(kit, 1, 0xc9b18a, 0x8f98b0);
  const ends = [tip(-1), tip(1)];
  ends.forEach((at, i) => {
    const colour = i ? 0xffb63e : 0x74b8ff;
    kit.light({ colour, intensity: 0.7, reach: 7, size: 0.5 }, [at[0], at[1] + 0.2, at[2] + 0.5]);
  });
  const count = fine ? 46 : 24;
  const sparks = flock(
    group,
    'wand-sparks',
    count,
    (own) => (fine ? own.ball('solid', 0xffffff, [0, 0, 0], [1, 1, 1]) : own.bud('solid', 0xffffff, [0, 0, 0], 1, 0)),
    'glow'
  );
  const [blue, gold, white] = [lit(0x5aa6ff, 2.6), lit(0xffa630, 2.4), lit(0xfff2d8, 3)];
  for (let i = 0; i < count; i++) sparks.mesh.setColorAt(i, white);
  const along = (u: number): Point => {
    const k = 4 * u * (1 - u);
    return [ends[0][0] + (ends[1][0] - ends[0][0]) * u, ends[0][1] + 0.95 * k, ends[0][2] + 0.1 + 0.24 * u];
  };
  onTick((t) => {
    const clash = 0.5 + 0.27 * Math.sin(t * 0.55 + 0.3) + 0.05 * Math.sin(t * 2.3);
    sparks.pose((each, i) => {
      if (i < 3) {
        const u = [0, 1, clash][i];
        each.position.set(...along(u));
        each.scale.setScalar((i === 2 ? 0.3 : 0.2) * (1 + 0.14 * Math.sin(t * 9 + i * 2)));
        each.rotation.set(t, t * 1.4, 0);
        return;
      }
      if (i < 3 + (count - 3) * 0.68) {
        const u = (i - 2) / ((count - 3) * 0.68 + 1);
        const [px, py, pz] = along(u);
        const shiver = 0.07 * Math.sin(i * 2.1 - t * 11 * (u < clash ? 1 : -1));
        each.position.set(px, py + shiver, pz);
        each.scale.setScalar(0.075 + 0.035 * Math.sin(i * 1.7 - t * 14));
        sparks.mesh.setColorAt(i, u < clash ? blue : gold);
        return;
      }
      const life = (t * 0.9 + i * 0.317) % 1;
      const [cx, cy, cz] = along(clash);
      const angle = i * 2.4;
      each.position.set(
        cx + Math.cos(angle) * life * 1.25,
        cy + Math.sin(angle) * life * 1.05 - life * life * 1.1,
        cz + 0.2 + life * 0.5
      );
      each.scale.setScalar(0.085 * (1 - life) + 0.004);
      sparks.mesh.setColorAt(i, i % 2 ? blue : gold);
    });
    if (sparks.mesh.instanceColor) sparks.mesh.instanceColor.needsUpdate = true;
  });
}
