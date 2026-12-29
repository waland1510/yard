import { CONE, DISC, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Ctx, Painter } from '../street-atlas';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle, Stage } from '../world-set';
import { HATCH, TRUCK } from './food-truck';
import { hangBlinds, type Parked, park } from './parked';
import { CAR_RED, DARK, rails, STEEL, shelter, streetcar } from './pieces';
import { rocco } from './rocco';
import { lamplit, ledBoard, notice } from './signs';
import { stillPerson } from './still-folk';
import { saloon } from './vehicle-art-riders';

const PAVED = 0.075;
const HAN = '"Songti TC", "Noto Serif CJK TC", "PMingLiU", serif';
const STEP = 0.16;
const VAN = { x: 5, z: -14.66, long: 3.5, tall: 3.05, wide: 1.9 };
const CAR: Parked = { kind: 'streetcar', at: [-0.65, PAVED, -22.7] };

function twice(ctx: Ctx, glow: Ctx, ink: string, by: number, draw: (layer: Ctx) => void) {
  glow.globalAlpha = by;
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer.strokeStyle = ink;
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    draw(layer);
  }
  glow.globalAlpha = 1;
}

const fascia =
  (han: string, latin: string, field: string, ink: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, w, h);
    twice(ctx, glow, ink, 0.85, (layer) => {
      layer.lineWidth = 3;
      layer.strokeRect(5, 5, w - 10, h - 10);
      layer.font = `bold ${h * 0.68}px ${HAN}`;
      layer.fillText(han, w * 0.16, h * 0.54);
      layer.font = `bold ${h * 0.56}px Georgia, "Times New Roman", serif`;
      layer.fillText(latin, w * 0.63, h * 0.55, w * 0.68);
    });
  };

const plaque: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#141a33';
  ctx.fillRect(0, 0, w, h);
  twice(ctx, glow, '#f3cd73', 0.7, (layer) => {
    layer.lineWidth = 6;
    layer.strokeRect(7, 7, w - 14, h - 14);
    layer.font = `bold ${h * 0.42}px ${HAN}`;
    Array.from('多倫多華埠').forEach((sign, i) => {
      layer.fillText(sign, w * (0.16 + i * 0.17), h * 0.37);
    });
    layer.font = `bold ${h * 0.22}px Georgia, serif`;
    layer.fillText('C H I N A T O W N', w / 2, h * 0.77, w * 0.82);
  });
};

const plate: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#1d57a8';
  ctx.fillRect(0, 0, w, h);
  twice(ctx, glow, '#ffffff', 0.3, (layer) => {
    layer.lineWidth = 2;
    layer.strokeRect(3, 3, w - 6, h - 6);
    layer.font = `bold ${h * 0.6}px "Helvetica Neue", Arial, sans-serif`;
    layer.fillText('SPADINA AVE', w / 2, h * 0.54, w * 0.88);
  });
};

const vanSide: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#f2f0e8';
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = 'rgba(120, 116, 104, 0.5)';
  glow.fillRect(0, 0, w, h);
  ctx.fillStyle = '#b3262a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [text, y, size] of [
    ['BACK IN', 0.29, 0.5],
    ['5 MINUTES', 0.74, 0.5],
  ] as const) {
    ctx.font = `800 ${h * size}px "Gill Sans", "Trebuchet MS", sans-serif`;
    ctx.fillText(text, w / 2, h * y, w * 0.92);
  }
};

function plainTruck(kit: StreetKit) {
  const { long, tall, wide } = VAN;
  const face = wide / 2;
  kit.box('solid', 0xf2f0e8, [0.45, 0.38, 0], [long - 0.9, tall - 0.38, wide]);
  kit.box('solid', 0xf2f0e8, [-long / 2 + 0.35, 0.38, 0], [1.2, 0.86, wide - 0.06]);
  kit.slab('solid', 0x24323c, [-long / 2 + 0.72, 1.58, 0], [0.1, 0.92, wide - 0.2], [0, 0, -0.5]);
  kit.slab('solid', 0xf2f0e8, [-long / 2 + 1.05, 2.02, 0], [0.8, 0.1, wide - 0.04]);
  kit.slab('solid', 0x24323c, [-long / 2 + 1.02, 1.62, face - 0.04], [0.62, 0.6, 0.04]);
  kit.box('solid', DARK, [0, 0.26, 0], [long + 0.1, 0.2, wide + 0.02]);
  for (const wheel of [-1.15, 1.2]) {
    kit.shape(DISC, 'solid', DARK, [wheel, 0.36, face + 0.03], [0.36, 0.36, 1]);
    kit.shape(DISC, 'solid', STEEL, [wheel, 0.36, face + 0.04], [0.18, 0.18, 1]);
  }
}

/** Parked with its blinkers on, which makes it legal. Its nose is towards -x. */
function shutTruck(kit: StreetKit, words: UvRect) {
  const { nose, tail, half, tall } = TRUCK;
  kit.at(VAN.x, PAVED, VAN.z, 0, () => {
    if (!kit.fine) plainTruck(kit);
    kit.pane(words, HATCH.x, HATCH.y - 0.45, HATCH.proud, 2, 0.9);
    for (const face of kit.fine ? [-1, 1] : [1]) {
      const amber = lit(0xff9a1c, 2.2);
      const blinks = kit.fine ? 'beat' : 'glow';
      kit.slab(blinks, amber, [nose, 0.64, face * (half - 0.12)], [0.08, 0.11, 0.17]);
      kit.slab(blinks, amber, [tail + 0.02, 0.84, face * (half - 0.12)], [0.05, 0.13, 0.12]);
    }
    for (let i = 0; i < 5; i++)
      kit.slab(
        'solid',
        0xffd94a,
        [-1.26 + (i % 2) * 0.012, 1.66 + (i % 3) * 0.035, 0.66 - i * 0.15],
        [0.012, 0.21, 0.13],
        [(i % 3) * 0.09 - 0.09, 0, -0.24]
      );
  });
  rocco(kit, [VAN.x + 0.55, PAVED + tall, VAN.z + 0.35], { size: 1.25, yaw: 0.1 });
}

/** Standing on its fold, plump side to the street. */
function dumpling(kit: StreetKit, [x, y, z]: Point, size: number) {
  const dough = 0xf3dcae;
  kit.ball('solid', dough, [x, y + size * 0.5, z + size * 0.1], [size, size * 0.52, size * 0.42]);
  for (let i = 0; i < 9; i++) {
    const u = (i / 8) * 2 - 1;
    kit.slab(
      'solid',
      tinted(dough, i % 2 ? 0.74 : 1.12),
      [x + u * size * 1.02, y + size * (1.12 - 0.62 * u * u), z],
      [size * 0.24, size * 0.36, size * 0.2],
      [0, 0, -u * 0.9]
    );
  }
}

/** Clear of the lion's band and audience on one side and of the passers-by on the other. */
const POLES = { x: 5.6, z: -8.3 } as const;

/** The avenue's red poles each carry something different at the top. */
function redPole(kit: StreetKit, [x, y, z]: Point, tall: number) {
  kit.post('solid', 0x8f1c20, [x, y, z], 0.27, 0.5);
  kit.post('solid', CAR_RED, [x, y, z], 0.13, tall);
  for (const up of [0.36, 0.72])
    kit.shape(RING, 'solid', 0xe9b23c, [x, y + tall * up, z], [0.17, 0.17, 0.6], [Math.PI / 2, 0, 0]);
  kit.shape(CONE, 'solid', CAR_RED, [x, y + tall, z], [0.62, -0.4, 0.62]);
  kit.shape(DISC, 'solid', 0xe9b23c, [x, y + tall, z], [0.62, 0.62, 1], [-Math.PI / 2, 0, 0]);
  return y + tall;
}

function chair(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    for (const [px, pz] of [
      [-0.32, -0.3],
      [0.32, -0.3],
      [-0.32, 0.3],
      [0.32, 0.3],
    ])
      kit.slab('solid', 0xe9b23c, [px, 0.3, pz], [0.09, 0.6, 0.09]);
    kit.slab('solid', 0xe9b23c, [0, 0.62, 0], [0.8, 0.1, 0.76]);
    kit.slab('solid', 0xe9b23c, [0, 1.2, -0.34], [0.8, 1.1, 0.08]);
  });
  rocco(kit, [x, y + 0.66, z + 0.04], { size: 1.35, yaw });
}

function platform(stage: Pick<Stage, 'kit' | 'glaze' | 'atlas'>, [x, y, z]: Point) {
  const { kit, atlas } = stage;
  const waiting = atlas.cell('waiting', 400, 138, ledBoard(['510 SPADINA', 'ANY MINUTE NOW']));
  const patience = atlas.cell(
    'patience',
    110,
    206,
    lamplit(notice({ lines: ['STAND', 'BACK', 'STAND', 'BY'], field: '#7a1a10', ink: '#ffe2a0' }))
  );
  const [wide, long] = [2.3, 10.4];
  kit.box('solid', 0x9da3a4, [x, y, z], [wide, STEP, long], 0xb4b9b9);
  kit.box('solid', 0xf0b93a, [x - wide / 2 + 0.14, y + STEP, z], [0.22, 0.012, long]);
  shelter(stage, [x - 0.1, y + STEP, z - 0.4], patience, -Math.PI / 2);
  const front = z + long / 2 - 0.3;
  for (const side of [-1, 1]) kit.box('solid', DARK, [x + side * 1.02, y + STEP, front], [0.09, 3.36, 0.09]);
  kit.box('solid', DARK, [x, y + STEP + 2.42, front], [2.6, 0.94, 0.14]);
  for (const face of [0, Math.PI])
    kit.at(x, y + STEP + 2.46, front, face, () => kit.pane(waiting, 0, 0, 0.075, 2.5, 0.86));
  if (!kit.fine) return;
  stillPerson(kit, 'veteran', 'sitting', { at: [x + 0.62, y + STEP, z - 0.9], yaw: -Math.PI / 2, seat: 0.49 });
  stillPerson(kit, 'commuter', 'reading', { at: [x - 0.35, y + STEP, front - 1.5], yaw: -1.2 });
}

export const chinatown: Restyle = {
  atlas: [1024, 512],
  signs: {
    plaque,
    plate,
    'sign 點心': fascia('點心', 'DUMPLINGS FIRST', '#8f0d1a', '#f6d179'),
    'sign 燒臘': fascia('甜品', 'THEN DESSERT', '#7a1a10', '#ffe2a0'),
  },
  *add(stage) {
    const { kit, atlas, fine, group } = stage;
    shutTruck(kit, atlas.cell('van', 380, 170, vanSide));
    const [middle, , at] = CAR.at;
    const nose = at + 4.4;
    kit.at(middle, PAVED + 0.02, 0, 0, () => rails(kit, 0, -44, nose + 2.6, 0));
    if (fine) {
      yield* park(group, [{ kind: 'food-truck', at: [VAN.x, PAVED, VAN.z] }, CAR]);
      hangBlinds(kit, atlas.cell('blind', 256, 48, ledBoard(['510 SPADINA'])), CAR);
    } else streetcar(kit, CAR.at, 0, { aboard: atlas.cell('saloon', 380, 50, saloon) }, 8.4);
    platform(stage, [middle + 2.6, PAVED, nose - 4.6]);

    const { x, z } = POLES;
    const top = redPole(kit, [-x, PAVED, z], 5.2);
    chair(kit, [-x, top, z], 0.45);
    redPole(kit, [x, PAVED, z], 5.2);
    dumpling(kit, [x, top + 0.05, z], 0.85);
  },
};
