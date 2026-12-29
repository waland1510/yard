import type * as THREE from 'three';
import { bystanders } from '../bystanders';
import { LID } from '../dream-lids';
import { DRUM, RING } from '../front-shapes';
import { CENTRE, RADIUS } from '../oxford-lights';
import type { QualityTier } from '../post-processing';
import type { StreetAtlas } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';
import { heelBoard, poster, sugarBoard } from './oxford-circus-art';
import { LONG, stiletto } from './oxford-circus-stiletto';

interface Shop {
  kit: StreetKit;
  atlas: StreetAtlas;
  group: THREE.Group;
  quality: QualityTier;
}

const [CREAM, PINK, HOT, GOLD, MINT] = [0xfff3e6, 0xffb3d3, 0xf23a92, 0xf3c14e, 0xa8e6dc];
const DOORS = { z: RADIUS - CENTRE - 1.1, half: 3.3, deep: 5.2, beam: 2.62 };
const TILE = 0.66;
const CHANDELIERS = [-1.7, 0, 1.7];

function soffit(kit: StreetKit) {
  kit.box('trim', CREAM, [0, 3.11, 0.62], [DOORS.half * 2 + 0.34, 0.05, 1.3]);
  for (let i = -2; i <= 2; i++) kit.ball('glow', lit(0xfff0dc, 2.2), [i * 1.2, 3.1, 0.5], [0.07, 0.04, 0.07]);
}

function floor(kit: StreetKit) {
  const { half, deep } = DOORS;
  kit.sheet('trim', CREAM, [-half, 0.066, -0.06], [half * 2, 0, 0], [0, 0, -deep + 0.08]);
  for (let row = 0; row < 7; row++)
    for (let i = row % 2; i < 10; i += 2)
      kit.sheet('trim', PINK, [i * TILE - half, 0.07, -0.3 - row * TILE], [TILE, 0, 0], [0, 0, -TILE]);
}

function plinth(kit: StreetKit, x: number, leather: number, drum: number) {
  const pump = stiletto({ leather, steps: 22, around: 12, bow: true });
  const size = 0.94 / LONG;
  kit.at(x, 0.07, -1.72, 0, () => {
    kit.shape(DRUM, 'trim', drum, [0, 0, 0], [0.62, 0.56, 0.62]);
    kit.shape(LID, 'trim', CREAM, [0, 0.56, 0], [0.62, 0.62, 1], [-Math.PI / 2, 0, 0]);
    kit.shape(RING, 'trim', GOLD, [0, 0.56, 0], [0.62, 0.62, 0.4], [-Math.PI / 2, 0, 0]);
    kit.shape(pump, 'trim', 0xffffff, [0, 0.57, 0.17], [size, size, size], [0, 0.5, 0]);
    kit.shape(pump, 'trim', 0xffffff, [0.06, 0.57, -0.2], [size, size, size], [0, 0.34, 0]);
  });
  pump.dispose();
}

function brackets(kit: StreetKit) {
  const leaf = (DOORS.half * 2) / 6;
  for (let i = 0; i < 6; i++)
    for (const side of [-1, 1])
      kit.slab('trim', GOLD, [(i - 2.5 + side * 0.4) * leaf, 1.06, 0.075], [leaf * 0.18, 0.055, 0.07]);
}

function till(kit: StreetKit, atlas: StreetAtlas) {
  kit.pane(
    atlas.cell('till', 420, 68, sugarBoard('Just these ten, please', '#5fc4b0', '#ffffff', true, 0.7)),
    0,
    2.3,
    -2.69,
    2.1,
    0.34
  );
  kit.at(0.62, 1.11, -3, 0, () => {
    kit.box('trim', MINT, [0, 0, 0], [0.42, 0.2, 0.36]);
    kit.slab('trim', MINT, [0, 0.27, -0.06], [0.42, 0.24, 0.12], [-0.4, 0, 0]);
    kit.slab('trim', CREAM, [0, 0.285, 0.005], [0.32, 0.14, 0.02], [-0.4, 0, 0]);
    kit.ball('trim', HOT, [0.24, 0.14, 0.08], [0.04, 0.04, 0.04]);
  });
  for (const [i, colour] of [HOT, CREAM, 0xc6b2f2].entries()) {
    kit.box('trim', colour, [-0.58, 1.11 + i * 0.15, -3.06], [0.46 - i * 0.05, 0.11, 0.3]);
    kit.box('trim', GOLD, [-0.58, 1.22 + i * 0.15, -3.06], [0.49 - i * 0.05, 0.04, 0.33]);
  }
}

const PRINTS = [
  poster('shoes', ['One shoe', 'CAN CHANGE A LIFE'], '#f23a92', '#e0237c'),
  poster('handbags', ['Fits it all', 'EXCEPT YOUR KEYS'], '#5fc4b0', '#1f8f7a'),
  poster('shoes', ['Left or right?', 'TAKE THEM BOTH'], '#8f6fd0', '#6a49b4'),
  poster('handbags', ['Hold this', 'FOR EVER AND EVER'], '#ff8fbe', '#c4407f'),
];

/** Hung in the gilt frames of the theatre that stands here in London; see oxford-hall.ts. */
const FRAMES: readonly { at: Point; yaw: number; print: number; size?: readonly [number, number] }[] = [-1, 1].flatMap(
  (side) => {
    const [yaw, first] = [(-side * Math.PI) / 2, side < 0 ? 0 : 1];
    return [
      { at: [side * 3.044, 0.79, 0.52], yaw, print: first, size: [1.02, 1.52] },
      { at: [side * 3.045, 1.17, -1.5], yaw, print: 2 + first },
      { at: [side * 3.045, 1.17, -3.4], yaw, print: 1 - first },
      { at: [side * 1.34, 1.17, 0.055 - DOORS.deep], yaw: 0, print: 3 - first },
    ];
  }
);

function boards(kit: StreetKit, atlas: StreetAtlas) {
  const prints = PRINTS.map((print, i) => atlas.cell(`poster-${i}`, 240, 368, print));
  for (const { at, yaw, print, size: [w, h] = [0.74, 1.1] } of FRAMES)
    kit.at(...at, yaw, () => kit.pane(prints[print], 0, 0, 0, w, h));
  const cry = sugarBoard('Every pair needs a good home', '#fff3e6', '#e0237c', true, 0.72);
  kit.pane(atlas.cell('beam', 900, 58, cry), 0, DOORS.beam + 0.035, 0.06, 6.12, 0.394);
  const wing = atlas.cell('wing', 330, 186, heelBoard);
  for (const side of [-1, 1])
    kit.at(side * 3.62, 0, 1.45, side * 0.23, () =>
      kit.at(side * 0.045, 0, 0.5, (side * Math.PI) / 2, () => kit.pane(wing, 0, 3.1, 0, 2.3, 1.3))
    );
}

export function shoeSaloon({ kit, atlas, group, quality }: Shop) {
  kit.at(0, 0, DOORS.z, 0, () => {
    soffit(kit);
    floor(kit);
    boards(kit, atlas);
    till(kit, atlas);
    brackets(kit);
    plinth(kit, -2, 0xff3d97, 0x5fc4b0);
    plinth(kit, 2, 0x35b8a6, 0xff8fbe);
    for (const x of CHANDELIERS) {
      kit.shape(RING, 'trim', GOLD, [x, 2.46, -2.1], [0.2, 0.2, 0.24], [Math.PI / 2, 0, 0]);
      for (const turn of [0, Math.PI / 2]) kit.slab('trim', GOLD, [x, 2.46, -2.1], [0.4, 0.02, 0.03], [0, turn, 0]);
      kit.ball('trim', GOLD, [x, 2.53, -2.1], [0.05, 0.08, 0.05]);
    }
  });
  return bystanders(group, {
    seed: 67,
    quality,
    wardrobe: 'barbie',
    ground: 0.07,
    people: [{ at: [0.2, DOORS.z - 3.86], yaw: 0, woman: true, wears: { hat: undefined, bag: undefined } }],
  });
}
