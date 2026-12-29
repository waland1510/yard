import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { calmRiver, regild } from '../stagecraft/waterloo-wheel';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { balloons } from './pieces';
import { shopBoard } from './signs';
import { raze } from './tower-hill-raze';
import { fryer, gateSign, giantButter, helterSkelter, princesGates, prizes, stall, tent } from './waterloo-midway';

const [RED, YELLOW, BLUE, WHITE] = [0xd9302c, 0xffc62e, 0x2f7fc8, 0xfdf8ec];
const LAWN = 0.5;
const RIM = [RED, YELLOW, BLUE];

const hsl = { h: 0, s: 0, l: 0 };

const bulbs = (colour: THREE.Color) => {
  const strength = Math.max(colour.r, colour.g, colour.b);
  colour.getHSL(hsl, THREE.SRGBColorSpace);
  if (strength < 0.4) colour.set(0x9a8a78);
  else if (hsl.h > 0.62 && hsl.h < 0.8 && hsl.s > 0.4) colour.set(0x3f8fe0).multiplyScalar(1.3);
  else if (strength > 2) colour.set(0xe8392c).multiplyScalar(1.5);
  else colour.set(0xffd08a).multiplyScalar(1.4);
};

const carnival = (colour: THREE.Color, { x, y, z }: THREE.Vector3, glows: boolean) => {
  const wedge = Math.floor((Math.atan2(y, x) / Math.PI + 1) * 12);
  if (glows) bulbs(colour);
  else if (z < -1.5) colour.set(WHITE);
  else if (Math.hypot(x, y) > 12.2) colour.set(RIM[wedge % 3]);
  else colour.set(0xf4ead8);
};

const gatePicture: Painter = (ctx, glow, w, h) => {
  shopBoard('THE EX', '#1f4f8c', '#ffd23f', 0.9)(ctx, glow, w, h * 0.62);
  for (const layer of [ctx, glow]) layer.translate(0, h * 0.62);
  shopBoard('SUMMER ENDS HERE', '#d9302c', '#fff8e8', 0.8)(ctx, glow, w, h * 0.38);
};

function grounds(kit: StreetKit) {
  const [near, far] = [-18.6, -41.6];
  const half = (z: number) => -z - 12.2;
  const corners: Point[] = [
    [half(near), LAWN, near],
    [half(far), LAWN, far],
    [-half(far), LAWN, far],
    [-half(near), LAWN, near],
  ];
  kit.ground('solid', 0x7a6a5c, corners);
  const [a, b, c, d] = corners;
  for (const [from, to] of [
    [d, a],
    [a, b],
    [c, d],
  ])
    kit.sheet(
      'solid',
      0x4c4038,
      [from[0], -0.2, from[2]],
      [to[0] - from[0], 0, to[2] - from[2]],
      [0, 0.7, 0],
      tinted(0x6a5a4c, 1)
    );
}

function festoon(kit: StreetKit, [x0, y0, z0]: Point, [x1, y1, z1]: Point) {
  const count = kit.fine ? 16 : 8;
  for (let i = 0; i <= count; i++) {
    const share = i / count;
    const y = y0 + (y1 - y0) * share - Math.sin(share * Math.PI) * 1.1;
    kit.bud(
      'glow',
      lit(RIM[i % 3] === BLUE ? 0x8fd0ff : 0xffc870, 2.4),
      [x0 + (x1 - x0) * share, y, z0 + (z1 - z0) * share],
      0.1,
      0
    );
  }
}

export const waterloo: Restyle = {
  without: ['river-clipper', 'evening-launch'],
  atlas: [1024, 512],
  *add({ kit, atlas, group, london, quality, onTick }) {
    const wheel = london.getObjectByName('eye-rim')?.parent;
    const home = wheel?.parent;
    wheel?.removeFromParent();
    yield;
    raze(london, ({ y, z }, name) => z < -42.9 && z > -79 && y > 2.2 && name !== 'set-sky');
    yield;
    if (wheel) home?.add(wheel);
    regild(london, carnival, 0x2a1408);
    onTick(calmRiver(london));

    const name = atlas.cell('the-ex', 560, 210, gatePicture);
    const butter = atlas.cell('butter', 420, 110, shopBoard('FRIED BUTTER', '#ffc62e', '#8a2416', 0.7));
    const win = atlas.cell('win', 420, 110, shopBoard('WIN A RACCOON', '#2f7fc8', '#ffffff', 0.7));

    grounds(kit);
    gateSign(kit, name, [0, LAWN, -29], [8.2, 3.1]);
    stall(kit, { at: [-5.6, LAWN, -22.6], wide: 5, cloth: [YELLOW, WHITE], yaw: 0.25 }, () => {
      kit.pane(butter, 0, 4.3, 0.98, 5, 1.3);
      giantButter(kit, [0, 5.2, -0.5]);
      fryer(kit, 5);
    });
    stall(kit, { at: [5.3, LAWN, -22.8], wide: 5.2, cloth: [BLUE, WHITE], yaw: -0.25 }, () => {
      kit.pane(win, 0, 4.3, 0.98, 5.2, 1.36);
      prizes(kit, 5.2);
    });
    for (const [x, z, radius, height, cloth] of [
      [-17.5, -35.5, 3, 6.6, [RED, WHITE]],
      [-10.5, -36.5, 2.5, 5.4, [BLUE, WHITE]],
      [10.5, -35, 2.7, 6, [YELLOW, RED]],
      [23.5, -39, 2.8, 6.2, [BLUE, YELLOW]],
    ] as const)
      tent(kit, [x, LAWN, z], radius, height, cloth);
    helterSkelter(kit, [17.4, LAWN, -37.5], 13);
    princesGates(kit, [-23, 1.6, -49]);
    for (const side of [-1, 1]) {
      festoon(kit, [side * 4.5, 8, -29], [side * 10.5, 6, -35.5]);
      festoon(kit, [side * 10.5, 6, -35.5], [side * 23, 5.6, -40]);
      balloons(kit, [side * 8.9, LAWN, -23.2], [RED, YELLOW, BLUE, WHITE, RED], 2.6);
      yield;
    }
    onTick(
      bystanders(group, {
        seed: 1879,
        quality,
        wardrobe: 'toronto',
        ground: LAWN,
        people: [
          { at: [-4.4, -20.6], yaw: 3.4, act: 'queue' },
          { at: [-3.6, -19.7], yaw: 3.6, act: 'queue', woman: true },
          { at: [-2.4, -19.4], yaw: 4.1, act: 'queue' },
          { at: [-1.2, -19.6], yaw: 4.6, act: 'queue', woman: true },
          { at: [0.1, -19.8], yaw: 4.7, act: 'queue' },
          { at: [5, -20.6], yaw: 2.9, act: 'chat', woman: true },
          { at: [6, -20.8], yaw: 3.4, act: 'chat' },
        ],
      })
    );
  },
};
