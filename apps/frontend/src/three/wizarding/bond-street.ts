import * as THREE from 'three';
import { DISC, FINE_RING, RING } from '../front-shapes';
import { lathed } from '../lathe';
import { modelled } from '../modelled';
import { withoutCrystals } from '../stagecraft/bond-street-clear';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { looseHats, pointedHat } from './bond-street-hats';
import { hatBanner, jewelBanner, shopName, warning } from './bond-street-signs';
import { restlessTape } from './bond-street-tape';
import { type Dancers, waltz } from './bond-street-waltz';

const FRONTS = [
  { text: 'QUILLS', field: '#1b1d3a', x: -18.41, z: -30.17, yaw: -Math.PI / 4 },
  { text: 'CURSED JEWELS', field: '#0d3029', x: -10.07, z: -21.82, yaw: -Math.PI / 4 },
  { text: 'BOND STREET', field: '#1c1238', x: 0, z: -17.65, yaw: 0 },
  { text: 'POINTED HATS', field: '#3c0f2a', x: 10.07, z: -21.82, yaw: Math.PI / 4 },
  { text: 'BOOTS', field: '#1b2a24', x: 18.41, z: -30.17, yaw: Math.PI / 4 },
] as const;

const BUST = lathed(
  [
    [0.3, 0],
    [0.35, 0.1],
    [0.42, 0.45],
    [0.53, 0.8],
    [0.44, 0.98],
    [0.19, 1.07],
    [0.14, 1.2],
    [0.13, 1.5],
    [0, 1.52],
  ],
  16
).scale(1, 1, 0.62);

/** Stands before the left window. The bars keep the necklace in, not the thieves out. */
function cage(kit: StreetKit, notice: Parameters<StreetKit['pane']>[0]) {
  const [w, d, foot, top] = [2.7, 1.05, 0.62, 3.42];
  kit.box('solid', 0x2a1c3c, [0, 0.07, 0], [w, foot - 0.07, d]);
  kit.box('solid', 0x9a7030, [0, foot - 0.06, 0], [w + 0.12, 0.08, d + 0.12]);
  kit.box('iron', 0x1a1a20, [0, top, 0], [w + 0.1, 0.1, d + 0.1]);
  const count = kit.fine ? 13 : 8;
  for (let i = 0; i < count; i++)
    kit.rod(
      'iron',
      0x24242c,
      [(i / (count - 1) - 0.5) * w, foot, d / 2],
      [(i / (count - 1) - 0.5) * w, top, d / 2],
      0.032
    );
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const z = (i / 4 - 0.5) * d;
      kit.rod('iron', 0x24242c, [(side * w) / 2, foot, z], [(side * w) / 2, top, z], 0.032);
    }
  kit.box('iron', 0x24242c, [0, 1.42, d / 2], [w, 0.07, 0.07]);
  kit.shape(BUST, 'solid', 0x43205c, [0, foot + 0.02, -0.05], [1.12, 1.12, 1.12]);
  kit.pane(notice, 0, 2.72, d / 2 + 0.06, 2.1, 0.62);
  kit.box('solid', 0xd8a040, [1.02, 1.12, d / 2 + 0.1], [0.34, 0.34, 0.14]);
  kit.shape(kit.fine ? FINE_RING : RING, 'solid', 0xc8c8d0, [1.02, 1.48, d / 2 + 0.1], [0.12, 0.15, 0.4]);
  kit.shape(DISC, 'solid', 0x2a1408, [1.02, 1.31, d / 2 + 0.175], [0.045, 0.045, 1]);
}

function cursedNecklace(group: THREE.Group, [x, y, z]: Point) {
  const gems = new THREE.Mesh(
    modelled((kit) => {
      for (let i = -7; i <= 7; i++) {
        const t = i / 7;
        const drop = 0.52 * (1 - t * t);
        const size = 0.045 + 0.05 * (1 - Math.abs(t));
        kit.ball(
          'solid',
          i % 2 ? lit(0xfff0b0, 1.2) : lit(0x4dffa4, 1.6),
          [t * 0.33, 1.12 - drop, 0.17 + drop * 0.36],
          [size, size, size * 0.8]
        );
      }
      kit.ball('solid', lit(0x4dffa4, 2.2), [0, 0.42, 0.38], [0.14, 0.2, 0.1]);
    }),
    new THREE.MeshBasicMaterial({ vertexColors: true })
  );
  gems.name = 'cursed-necklace';
  group.add(gems);
  return (t: number) => {
    const at = t % 7;
    const leap = at > 5 ? Math.abs(Math.sin((at - 5) * Math.PI * 1.5)) * (1 - (at - 5) / 2) : 0;
    gems.position.set(x + leap * Math.sin(t * 31) * 0.05, y + leap * 0.12, z + leap * 0.12);
    gems.rotation.z = leap * Math.sin(t * 23) * 0.12;
    gems.material.color.setScalar(0.72 + 0.28 * Math.sin(t * 2.3) + leap * 0.8);
  };
}

export const bondStreet: Restyle = {
  hour: 'night',
  atlas: [1024, 512],
  without: ['boutique-name', 'boutique-banner', 'crystal-glints'],
  add: ({ kit, atlas, group, london, fine, keep, onTick }) => {
    withoutCrystals(london, 5.2);
    const [high, out] = fine ? [3.82, 0.37] : [3.94, 0.41];
    for (const [i, { text, field, x, z, yaw }] of FRONTS.entries()) {
      const middle = i === 2;
      const board = atlas.cell(text, middle ? 860 : 480, middle ? 100 : 56, shopName(text, field));
      kit.at(x, 0, z, yaw, () => kit.pane(board, 0, high, out, 8.06, 0.94));
    }
    for (const [side, painter] of [
      [-1, jewelBanner],
      [1, hatBanner],
    ] as const)
      kit.pane(atlas.cell(`banner ${side}`, 116, 240, painter), side * 11.8, 5.43, -20.08, 1.62, 3.35);

    kit.at(-3.44, 0, -16.75, 0, () => cage(kit, atlas.cell('warning', 300, 88, warning)));
    kit.light({ colour: 0x5affb0, intensity: 0.45, reach: 5, size: 0.8 }, [-3.44, 1.6, -15.9]);
    onTick(cursedNecklace(group, [-3.44, 0.76, -16.8]));

    for (const [i, [x, z]] of [
      [-5.61, -13.62],
      [5.61, -13.62],
      [-14.61, -22.62],
      [14.61, -22.62],
    ].entries()) {
      const leaning = new THREE.Matrix4().makeRotationZ(i % 2 ? 0.12 : -0.1).scale(new THREE.Vector3(0.62, 0.66, 0.62));
      kit.within(leaning.setPosition(x, 5.34, z), () =>
        pointedHat(kit, 'trim', [0x6a3fb0, 0xa32a44, 0x1f7a68, 0x3350b8][i], 0xf0c050)
      );
    }

    const pairs: Dancers[] = [
      { at: [0, 4.95, -8.4], size: 0.88, round: 13, from: 0.3 },
      { at: [3.5, 0.12, -16.35], size: 0.43, round: 7, from: 1 },
    ];
    if (fine)
      pairs.push(
        { at: [-3.4, 14.42, -19.6], size: 0.62, round: 9, from: 2 },
        { at: [3.4, 14.42, -19.6], size: 0.62, round: 8, from: 0 }
      );
    onTick(waltz(group, pairs, fine));
    onTick(restlessTape(group, keep, [0.1, 6, -8.4], [2.75, 0.75, 1.95]));
    onTick(looseHats(group, [9.4, 13.4, -19], fine ? 9 : 5));
  },
};
