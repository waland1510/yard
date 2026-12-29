import { panels } from './front-doors';
import { beam, CONE, ledge } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { openSign } from './open-sign';
import { CLEAR } from './raise-set';
import { display } from './shop-goods';
import { bevelled } from './street-furniture';
import { lit, type Point, type Shade, type StreetKit, shade } from './street-kit';
import type { Goods } from './street-shops';

interface ShopBay {
  width: number;
  height: number;
  paint: Shade;
  gilt: Shade;
  board: UvRect;
  light: number;
  goods: Goods;
}

const WHOLE: Point = [1, 1, 1];
const RISER = 0.54;
const HEAD = 2.62;
const TRANSOM = 2.16;
const DEEP = 0.82;
const MOUTH = 0.84;
const DOOR = 0.48;
const BRASS = 0xb58a3c;

function showcase(kit: StreetKit, side: number, outer: number, { paint, gilt, light, goods }: ShopBay) {
  const [near, far] = [side * MOUTH, side * outer];
  const [l, r] = [Math.min(near, far), Math.max(near, far)];
  const [width, middle] = [r - l, (l + r) / 2];
  const dark = shade(paint).clone().multiplyScalar(0.55);
  kit.sheet('trim', paint, [l, 0, 0], [width, 0, 0], [0, RISER, 0]);
  panels(kit, paint, [middle, 0.13, 0], [width - 0.04, RISER - 0.17], Math.max(1, Math.round(width / 0.9)), [1]);
  beam(kit, 'trim', dark, [l, 0, r, 0.12], 0, 0.03);
  ledge(kit, paint, [middle, RISER, 0], [width, 0.07, 0.08]);

  const floor = RISER + 0.04;
  const [corner, inner] = [side * DOOR, side * (outer + 0.12)];
  const [backLeft, backRight] = [Math.min(corner, inner), Math.max(corner, inner)];
  kit.ground('ware', 0x7b5a3c, [
    [l, floor, -0.04],
    [r, floor, -0.04],
    [backRight, floor, -DEEP],
    [backLeft, floor, -DEEP],
  ]);
  kit.sheet('trim', 0x2b2620, [backLeft, HEAD, -DEEP], [backRight - backLeft, 0, 0], [0, 0, DEEP]);
  const wall = side > 0 ? ([far, floor, -DEEP] as const) : ([far, floor, 0] as const);
  kit.sheet('trim', dark, wall, [0, 0, side * DEEP], [0, HEAD - floor, 0]);
  kit.room(
    { kind: 'shop', room: [width + 1.6, 3.1, 5, floor], panes: [1, 1], light, warmth: 1, drapes: 0, stock: goods },
    [(backLeft + backRight) / 2, floor, -DEEP],
    [backRight - backLeft, HEAD - floor]
  );
  kit.at(middle, floor + 0.005, 0.06 - DEEP, 0, () =>
    display(kit, goods, { width: width - 0.14, height: HEAD - floor - 0.05, depth: DEEP - 0.16 })
  );

  for (const at of [l, r])
    beam(kit, 'trim', paint, [at === l ? l : r - 0.06, RISER, at === l ? l + 0.06 : r, HEAD], -0.08, 0.08);
  const lights = Math.max(1, Math.round(width / 1.15));
  for (let i = 1; i < lights; i++) {
    const at = l + (width * i) / lights;
    beam(kit, 'trim', paint, [at - 0.02, RISER, at + 0.02, HEAD], -0.08, 0.07);
  }
  beam(kit, 'trim', paint, [l, TRANSOM, r, TRANSOM + 0.05], -0.08, 0.08);
  beam(kit, 'trim', gilt, [l, RISER + 0.07, r, RISER + 0.085], -0.03, 0.02);
  kit.sheet(CLEAR, 0xffffff, [l, RISER, -0.05], [width, 0, 0], [0, HEAD - RISER, 0]);

  const run = side * (DOOR - MOUTH);
  const [from, across]: [Point, Point] =
    side < 0
      ? [
          [near, 0, -0.03],
          [run, 0, 0.03 - DEEP],
        ]
      : [
          [corner, 0, -DEEP],
          [-run, 0, DEEP - 0.03],
        ];
  kit.sheet('trim', dark, from, across, [0, RISER, 0], paint);
  kit.sheet(CLEAR, 0xffffff, [from[0], RISER, from[2]], across, [0, HEAD - RISER, 0]);
  if (light > 0.2) {
    for (const spread of [-0.25, 0.25]) {
      const x = middle + spread * width;
      kit.rod('iron', 0x1a1a1c, [x, HEAD, -0.36], [x, HEAD - 0.2, -0.36], 0.008);
      kit.shape(CONE, 'iron', 0x1f2f2b, [x, HEAD - 0.26, -0.36], [0.13, 0.11, 0.13]);
      kit.ball('glow', lit(0xffd9a0, 2.3 * light), [x, HEAD - 0.27, -0.36], [0.045, 0.045, 0.045]);
    }
  }
}

function entrance(kit: StreetKit, { paint, gilt, light, goods }: ShopBay) {
  const dark = shade(paint).clone().multiplyScalar(0.5);
  kit.at(0, 0, -DEEP, 0, () => {
    kit.box('solid', 0xa79f90, [0, 0, DEEP / 2 + 0.05], [MOUTH * 2 - 0.02, 0.1, DEEP + 0.1]);
    kit.sheet('trim', 0x211d1a, [-MOUTH, HEAD, 0], [MOUTH * 2, 0, 0], [0, 0, DEEP]);
    beam(kit, 'trim', paint, [-DOOR, 0.1, -DOOR + 0.06, HEAD], 0, 0.08);
    beam(kit, 'trim', paint, [DOOR - 0.06, 0.1, DOOR, HEAD], 0, 0.08);
    beam(kit, 'trim', paint, [-DOOR, TRANSOM, DOOR, TRANSOM + 0.07], 0, 0.08);
    const luck = kit.extra();
    const pane = (sill: number, z: number, size: readonly [number, number]) =>
      kit.room(
        { kind: 'shop', room: [3, 3.1, 5, sill], panes: [1, 1], light, warmth: 1, drapes: 0, stock: goods },
        [0, sill, z],
        size,
        luck
      );
    pane(TRANSOM + 0.07, 0.01, [DOOR * 2 - 0.1, HEAD - TRANSOM - 0.07]);
    pane(0.86, 0.015, [0.62, 1.16]);
    kit.sheet('trim', dark, [-DOOR + 0.06, 0.1, 0.01], [DOOR * 2 - 0.12, 0, 0], [0, 0.76, 0]);
    panels(kit, paint, [0, 0.16, 0.02], [0.7, 0.66], 1, [1]);
    for (const x of [-1, 1])
      beam(kit, 'trim', paint, [x * 0.365 - 0.055, 0.1, x * 0.365 + 0.055, TRANSOM], 0.01, 0.045);
    for (const y of [0.1, 0.8, 2.02]) beam(kit, 'trim', paint, [-0.36, y, 0.36, y + 0.13], 0.01, 0.045);
    kit.rod('iron', BRASS, [0.36, 0.95, 0.11], [0.36, 1.3, 0.11], 0.014);
    kit.shape(bevelled(0.62, 0.1, 0.012, 0.004), 'iron', BRASS, [0, 0.21, 0.062], WHOLE);
    openSign(kit);
    beam(kit, 'trim', gilt, [-0.3, 0.945, 0.3, 0.957], 0.02, 0.02);
  });
}

export function shopBay(kit: StreetKit, bay: ShopBay) {
  const { width, height, paint, gilt, board } = bay;
  const outer = width / 2 - 0.34;
  showcase(kit, -1, outer, bay);
  showcase(kit, 1, outer, bay);
  entrance(kit, bay);
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.17);
    beam(kit, 'trim', paint, [x - 0.17, 0, x + 0.17, HEAD + 0.1], 0, 0.1);
    beam(kit, 'trim', paint, [x - 0.19, 0, x + 0.19, 0.3], 0, 0.14);
    kit.shape(bevelled(1, 1, 0.03, 0.01), 'trim', paint, [x, 1.45, 0.105], [0.2, 2, 1]);
    beam(kit, 'trim', paint, [x - 0.19, HEAD - 0.06, x + 0.19, HEAD + 0.03], 0, 0.14);
    kit.shape(bevelled(0.27, 0.5, 0.2, 0.03), 'trim', paint, [x, HEAD + 0.32, 0.12], WHOLE, [0.12, 0, 0]);
    kit.shape(bevelled(0.31, 0.07, 0.3, 0.015), 'trim', paint, [x, HEAD + 0.6, 0.14], WHOLE);
    kit.ball('trim', gilt, [x, HEAD + 0.3, 0.235], [0.05, 0.05, 0.02]);
  }
  beam(kit, 'trim', paint, [-width / 2, HEAD, width / 2, height - 0.1], 0, 0.08);
  const tall = height - 0.16 - HEAD - 0.08;
  kit.pane(board, 0, HEAD + 0.07, 0.105, width - 0.74, tall);
  beam(kit, 'trim', paint, [0.35 - width / 2, HEAD + 0.035, width / 2 - 0.35, HEAD + 0.075], 0.08, 0.05);
  ledge(kit, paint, [0, height - 0.13, 0], [width + 0.04, 0.07, 0.22]);
  ledge(kit, paint, [0, height - 0.06, 0], [width + 0.1, 0.09, 0.32]);
}
