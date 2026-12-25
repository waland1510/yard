import { nameBoard } from '../name-board';
import { lit, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { banner, brazier, CRIMSON, capitolArt, GILT, lampCarriage, MARBLE, roseUrn } from './pieces';
import { flames, hovercraft, searchlights } from './sky';

const FRIEZE = { y: 7.42, z: -29.38 };
const BAYS = [-6.39, -3.27, 3.27, 6.39];
const STEPS = { foot: -24.95, low: 0.2, top: -29.45, high: 1.68 };
const ROOF_LAMPS = [
  [-8.4, 12.9, -34],
  [8.4, 12.9, -34],
] as const;
const YARD_LAMPS = [
  [-7.6, 0.06, -21.2],
  [7.6, 0.06, -21.2],
] as const;

function carpet(kit: StreetKit) {
  const { foot, low, top, high } = STEPS;
  for (const [x, wide, colour, lift] of [
    [0, 2.6, CRIMSON, 0],
    [-1.2, 0.12, GILT, 0.01],
    [1.2, 0.12, GILT, 0.01],
  ] as const) {
    const left = x - wide / 2;
    kit.sheet('solid', colour, [left, 0.075 + lift, foot + 1.4], [wide, 0, 0], [0, low - 0.075, -1.4]);
    kit.sheet('solid', colour, [left, low + lift, foot], [wide, 0, 0], [0, high - low, top - foot]);
    kit.sheet('solid', colour, [left, high + lift, top], [wide, 0, 0], [0, 0, -2.85]);
  }
}

export const stPauls: Restyle = {
  add: ({ kit, atlas, group, onTick }) => {
    const { banner: cloth } = capitolArt(atlas);
    const name = atlas.cell(
      'name',
      1000,
      54,
      nameBoard({
        text: 'THE  GREAT  DOME  OF  THE  CAPITOL',
        field: '#7d1a1a',
        ink: '#f4dc9a',
        font: '700 {} Georgia, serif',
        size: 0.8,
        glow: 0.5,
      })
    );
    kit.pane(name, 0, FRIEZE.y - 0.34, FRIEZE.z, 12.6, 0.68);

    for (const x of BAYS) banner(kit, cloth, [x, 6.86, -29.82], [1.42, 3.7]);
    banner(kit, cloth, [0, 11.0, -29.95], [1.7, 3.0]);
    carpet(kit);

    const fires = [brazier(kit, [-3.5, 0.06, -23.4], 1.45), brazier(kit, [3.5, 0.06, -23.4], 1.45)];
    for (const side of [-1, 1]) {
      kit.box('solid', MARBLE, [side * 9.6, 0, -26.5], [1.1, 1.2, 1.1]);
      kit.box('solid', GILT, [side * 9.6, 1.2, -26.5], [1.2, 0.06, 1.2]);
      fires.push(brazier(kit, [side * 9.6, 1.26, -26.5], 1.1));
      roseUrn(kit, [side * 1.95, 0.06, -23.9], 1.1);
    }
    onTick(flames(group, fires, 1.5));

    for (const spot of YARD_LAMPS) lampCarriage(kit, spot);
    for (const [x, y, z] of ROOF_LAMPS) kit.ball('glow', lit(0xfff2d0, 1.8), [x, y, z], [0.3, 0.3, 0.3]);
    onTick(
      searchlights(group, [
        { at: [YARD_LAMPS[0][0], 0.98, YARD_LAMPS[0][2]], reach: 80, speed: 0.2 },
        { at: [YARD_LAMPS[1][0], 0.98, YARD_LAMPS[1][2]], reach: 80, speed: 0.24, from: 2.4 },
        { at: ROOF_LAMPS[0], reach: 64, speed: 0.17, from: 1.1 },
        { at: ROOF_LAMPS[1], reach: 64, speed: 0.21, from: 3.7 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 36, -43], radius: 21, speed: 6, from: 14.7 }]));
  },
};
