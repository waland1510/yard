import type { LampMark } from '../lamp-light';
import type { UvRect } from '../mesh-batch';
import { clearOut } from '../stagecraft/camden-market-tools';
import type { Painter } from '../street-atlas';
import { DOME, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { colonnade } from './kings-cross-front';
import { lobby } from './lobbies';
import { barrel, barricade, cone, hoarding, SAFETY, STEEL, scaffold } from './pieces';
import { rocco } from './rocco';
import { ledBoard, notice } from './signs';

const PAVED = 0.06;
const POST = { x: -1.35, z: -12.6 };
const BOARD = { y: 4.7, z: -23.95, size: [9.6, 4.3] } as const;

const DELAYS = [
  ['TRAIN', 'STATUS'],
  ['OSHAWA', 'DELAYED'],
  ['HAMILTON', 'DELAYED'],
  ['BARRIE', 'DELAYED'],
  ['THIS SIGN', 'DELAYED'],
] as const;

const ARROW = [
  [0, 0],
  [0.1, 0.36],
  [0.1, 0.13],
  [0.2, 0.13],
  [0.2, -0.13],
  [0.1, -0.13],
  [0.1, -0.36],
] as const;

const carved: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#b9b4a6';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${h * 0.8}px Georgia, "Times New Roman", serif`;
  for (const [shift, ink] of [
    [2, '#efe9da'],
    [0, '#3a362e'],
  ] as const) {
    ctx.fillStyle = ink;
    ctx.fillText('U N I O N    S T A T I O N', w / 2 + shift, h * 0.55 + shift, w * 0.96);
  }
};

/** Orange, with the arrow drawn large, since the words are the same on both sides. */
const detour =
  (lines: readonly string[], way: -1 | 0 | 1 = 0): Painter =>
  (ctx, glow, w, h) => {
    const each = h / lines.length;
    const tip = way < 0 ? w * 0.05 : w * 0.95;
    for (const [layer, field, ink] of [
      [ctx, '#f58220', '#17130f'],
      [glow, '#7a3a08', '#000000'],
    ] as const) {
      layer.fillStyle = field;
      layer.fillRect(0, 0, w, h);
      layer.fillStyle = ink;
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `800 ${each * 0.66}px "Gill Sans", "Trebuchet MS", sans-serif`;
      lines.forEach((line, i) => {
        layer.fillText(line, w / 2 - way * w * 0.12, each * (i + 0.54), w * (way ? 0.64 : 0.92));
      });
      if (!way) continue;
      layer.beginPath();
      for (const [back, up] of ARROW) layer.lineTo(tip - way * back * w, h * (0.5 + up));
      layer.fill();
    }
  };

const front = (x: number, y: number, z: number) => {
  if (Math.abs(x) < 15.4 && y < 4.75 && z > -27.4 && z < -23.4) return true;
  if (Math.abs(x) > 2.7 || z < -34 || z > -23.4) return false;
  return y > 13.3 || (y > 4.3 && (z > -27.9 || z < -28.1));
};

function signpost(kit: StreetKit, signs: readonly UvRect[]) {
  const { x, z } = POST;
  kit.post('solid', STEEL, [x, PAVED, z], 0.05, 3.2);
  signs.forEach((sign, i) => {
    const y = 2.7 - i * 0.56;
    kit.at(x, y, z + 0.09, (i % 2 ? -1 : 1) * 0.07, () => {
      kit.slab('solid', 0x17130f, [0, 0.24, -0.02], [2.16, 0.54, 0.03]);
      kit.pane(sign, 0, 0, 0, 2.1, 0.48);
    });
  });
}

export const kingsCross: Restyle = {
  without: ['grove-leaves', 'grove-wood', 'wet-square'],
  atlas: [1024, 512],
  signs: { name: carved, departures: ledBoard(DELAYS.slice(1)) },
  add: ({ kit, atlas, london, fine }) => {
    clearOut(london, front);
    const marks: LampMark[] = london.userData.lamps ?? [];
    for (const mark of marks) if (mark.y > 13) mark.intensity *= 0.35;
    const name = atlas.cell('union', 1000, 92, carved);
    const board = atlas.cell('delays', 560, 240, ledBoard(DELAYS));
    const wall = atlas.cell('wall', 420, 160, notice({ lines: ['TEMPORARY WALL', 'SINCE 2010'], field: '#f2f0e8' }));
    const signs = [
      atlas.cell('left', 240, 55, detour(['TRAINS'], -1)),
      atlas.cell('right', 240, 55, detour(['TRAINS'], 1)),
      atlas.cell('back', 240, 55, detour(['TURN BACK'])),
      atlas.cell('ahead', 240, 55, detour(['KEEP GOING'])),
    ];
    const door = atlas.cell('door', 200, 78, detour(['ENTRANCE IS', 'NOW THE EXIT']));
    colonnade(kit, name, atlas.cell('hall', 250, 80, lobby));

    const { y, z, size } = BOARD;
    kit.slab('solid', 0x15181b, [0, y + size[1] / 2, z - 0.14], [size[0] + 0.3, size[1] + 0.3, 0.24]);
    kit.pane(board, 0, y, z, ...size);
    for (const side of [-1, 1]) kit.rod('solid', STEEL, [side * 4.4, y, z - 0.1], [side * 4.4, 9.7, z - 0.1], 0.05);

    hoarding(kit, [-8.5, PAVED, -23.2], 7.6, 3.9);
    kit.pane(wall, -9.2, 1.95, -23.1, 4.6, 1.75);
    scaffold(kit, [7.8, PAVED, -23.35], [6.5, 11.2, 1.04]);
    kit.slab('solid', 0x17130f, [8.6, 7.3, -22.23], [5, 2, 0.04]);
    for (const face of [0, Math.PI]) kit.at(8.6, 6.36, -22.23, face, () => kit.pane(door, 0, 0, 0.03, 4.85, 1.88));

    signpost(kit, signs);
    for (const [cx, cz] of [
      [-2.6, -12.1],
      [-0.2, -11.7],
      [2.6, -13.2],
      [3.4, -13.9],
      [-3.6, -13.6],
    ])
      cone(kit, [cx, PAVED, cz], 1.15);
    for (const x of [-5, 5.2]) barrel(kit, [x, PAVED, -22.4]);
    barricade(kit, [1.7, PAVED, -13.8], 1.9, -0.15);
    rocco(kit, [0.75, PAVED, -12.1], { size: 1.35, yaw: -0.15 });
    kit.shape(DOME, 'solid', SAFETY, [0.74, PAVED + 0.98, -12.02], [0.27, 0.2, 0.27]);
    kit.box('solid', SAFETY, [0.72, PAVED + 0.96, -11.86], [0.4, 0.035, 0.34]);
    if (!fine) return;
    for (let i = 0; i < 3; i++) cone(kit, [-4 - i * 1.6, PAVED, -22.6]);
  },
};
