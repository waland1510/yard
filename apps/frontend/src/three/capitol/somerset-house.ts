import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { CONE } from '../front-shapes';
import { ICE_LEVEL } from '../ice-skaters';
import type { UvRect } from '../mesh-batch';
import { RINK } from '../somerset-ice';
import { flock } from '../stagecraft/camden-market-tools';
import type { Ctx } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';
import { gather, Throng } from '../throng';
import type { Restyle, Stage } from '../world-set';
import { emblem } from './emblem';
import { brazier, capitolArt, mastScreen, SOOT, STEEL, scoresPicture, standard, target, weaponRack } from './pieces';
import { flames, hovercraft } from './sky';

const SKATERS = [
  'life-skater',
  'life-jacket',
  'life-parka',
  'life-oddments',
  'life-head',
  'life-shade',
  'skate-blades',
  'mittens',
];
const FLOOR = ICE_LEVEL + 0.004;
const [LEFT, RIGHT] = [-RINK.width / 2, RINK.width / 2];
const [BACK, FRONT] = [RINK.middle - RINK.depth / 2, RINK.middle + RINK.depth / 2];
const LINE = lit(0x9fd8ff, 0.9);
const SCORES: readonly (readonly [string, number])[] = [
  ['DISTRICT 1', 10],
  ['DISTRICT 2', 10],
  ['DISTRICT 4', 8],
  ['DISTRICT 7', 6],
  ['DISTRICT 11', 9],
  ['DISTRICT 12', 11],
];
const BUTTS = [-13.2, -9.6, -6];
const GANTRY = { x: 9.4, z: -18.6, wide: 6.4, high: 3.7 };
const BAGS = 3;

function plaque(ctx: Ctx) {
  const [w, h] = [1024, 144];
  ctx.fillStyle = '#7d1a1a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#f4dc9a';
  ctx.lineWidth = h * 0.05;
  ctx.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h * 0.84);
  for (const x of [h * 0.6, w - h * 0.6]) emblem(ctx, x, h / 2, h * 0.3, '#f4dc9a');
  ctx.fillStyle = '#f4dc9a';
  ctx.font = `700 ${h * 0.56}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRAINING CENTRE', w / 2, h * 0.54, w * 0.72);
}

function trainingFloor(kit: StreetKit, seal: UvRect) {
  kit.floor('solid', 0x262c36, LEFT, BACK, RIGHT, FRONT, FLOOR);
  for (const x of [...BUTTS.map((butt) => butt - 1.8), BUTTS[2] + 1.8])
    kit.floor('glow', LINE, x - 0.04, -18.6, x + 0.04, -7.6, FLOOR + 0.006);
  kit.floor('glow', LINE, BUTTS[0] - 1.8, -7.68, BUTTS[2] + 1.8, -7.6, FLOOR + 0.006);
  kit.floor('solid', 0x39424f, -3.6, -16.6, 3.6, -9.4, FLOOR + 0.004);
  kit.sheet('pane', 0xffffff, [-2.4, FLOOR + 0.01, -10.6], [4.8, 0, 0], [0, 0, -4.8], 0xffffff, seal);
}

function strawMan(kit: StreetKit, [x, y, z]: Point, yaw: number) {
  kit.at(x, y, z, yaw, () => {
    kit.post('solid', SOOT, [0, 0, 0], 0.28, 0.08);
    kit.post('solid', 0x6b4a2c, [0, 0.08, 0], 0.045, 1.5);
    kit.shape(CONE, 'solid', 0xcaa45a, [0, 1.48, 0], [0.3, 0.86, 0.22], [Math.PI, 0, 0]);
    kit.rod('solid', 0x6b4a2c, [-0.62, 1.38, 0], [0.62, 1.38, 0], 0.04);
    kit.ball('solid', 0xcaa45a, [0, 1.72, 0], [0.17, 0.2, 0.17]);
    kit.slab('solid', 0xa3231f, [0, 1.18, 0.2], [0.2, 0.2, 0.02]);
  });
}

function sandbags({ kit, group, onTick }: Stage) {
  const { x, z, wide, high } = GANTRY;
  for (const side of [-1, 1]) {
    kit.post('solid', SOOT, [x + (side * wide) / 2, FLOOR, z], 0.09, high);
    kit.box('solid', STEEL, [x + (side * wide) / 2, FLOOR, z], [0.5, 0.12, 0.9]);
  }
  kit.rod('solid', SOOT, [x - wide / 2 - 0.2, FLOOR + high, z], [x + wide / 2 + 0.2, FLOOR + high, z], 0.08);
  const bags = flock(group, 'training-sandbags', BAGS, (bag) => {
    bag.rod('solid', 0x3a3d44, [0, 0, 0], [0, -1.35, 0], 0.018);
    bag.post('solid', 0x8a5a36, [0, -2.55, 0], 0.26, 1.2);
    bag.ball('solid', 0x7a4e2e, [0, -2.55, 0], [0.26, 0.14, 0.26]);
    bag.post('solid', 0xa3231f, [0, -1.95, 0], 0.265, 0.1);
  });
  const swung = new Throng();
  gather(group, swung);
  onTick((t) => {
    bags.pose((bag, i) => {
      bag.position.set(x + (i - 1) * 1.9, FLOOR + high, z);
      bag.rotation.x = 0.3 * Math.sin(t * 1.7 + i * 2.1) * (i === 1 ? 1.3 : 0.7);
      swung.stands(bag.position.x, FLOOR + high - 2.7, z - 2 * Math.sin(bag.rotation.x), 0.27, 1.4);
    });
    swung.settle();
  });
}

export const somersetHouse: Restyle = {
  without: [...SKATERS, 'somerset-snow', 'courtyard-ice', 'tree-baubles', 'star-glow'],
  atlas: [1024, 512],
  add: (stage) => {
    const { kit, atlas, group, london, keep, onTick } = stage;
    const art = capitolArt(atlas);
    trainingFloor(kit, art.seal);

    for (const x of BUTTS) target(kit, [x, FLOOR, -19.6]);
    weaponRack(kit, [8.4, FLOOR, -11.4], -0.64);
    weaponRack(kit, [12.6, FLOOR, -13.6], -0.75);
    strawMan(kit, [-8.6, FLOOR, -10.8], 0.6);
    strawMan(kit, [-11.2, FLOOR, -12.4], 0.75);
    sandbags(stage);

    const scores = atlas.cell('training-scores', 600, 340, scoresPicture(SCORES));
    mastScreen(kit, scores, [0, FLOOR, BACK + 1.1], [9, 5.1], 3.1);
    for (const side of [-1, 1]) {
      standard(kit, art.banner, [side * 5.1, FLOOR, BACK + 0.9], 7, side > 0 ? 0 : Math.PI);
      standard(kit, art.banner, [side * 16.4, FLOOR, FRONT - 1.2], 6, side > 0 ? Math.PI : 0);
    }
    const fires = [-1, 1].flatMap((side) => [
      brazier(kit, [side * 13.4, FLOOR, FRONT - 1.3]),
      brazier(kit, [side * 15.9, FLOOR, BACK + 1.2]),
    ]);

    const sign = keep(paintTexture(1024, 144, plaque));
    london.traverse((part) => {
      if (part.name === 'rink-sign' && part instanceof THREE.Mesh) part.material.map = sign;
    });

    onTick(flames(group, fires));
    onTick(hovercraft(group, [{ centre: [0, 24, -20], radius: 30, speed: 8, from: 14 }]));
  },
};
