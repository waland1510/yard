import * as THREE from 'three';
import { lunetteBars, overArch, ring } from './arch-work';
import { sash } from './carved-front';
import { beam, type Hole, ledge, pierced, reveal, wallSkin } from './front-shapes';
import { type HallArt, lobby, trainHall } from './kings-cross-hall';
import type { UvRect } from './mesh-batch';
import { INDOORS, type SetKit } from './set-kit';
import { stationFlank } from './station-flank';
import { lit, type StreetKit, shade, tinted, wallUv } from './street-kit';
import { wallClock } from './wall-clock';

const ARCH = { x: 8.2, spring: 4.7, radius: 6 };
const HALF = 16;
const STOREY = 4.3;
const PARAPET = 13.2;
const STEP = 0.34;
const STEPS = 3;
const GLASS = -1;
const TOWER = { half: 1.95, out: 1 };
const DOORS = -0.5;
const SHED_WALL = ARCH.x + ARCH.radius + 0.5;

const PALETTE = {
  brick: 0xb4a284,
  shaded: 0x85775f,
  stone: 0xbdb5a4,
  iron: 0x20282e,
  paint: 0x2b3a40,
  slate: 0x3b434d,
  brass: 0xa9803c,
};
const PYRAMID = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, 0.5, 0);
const TIME = [18, 37] as const;

export interface StationArt extends HallArt {
  name: UvRect;
  dial: UvRect;
}

function greatArch(set: SetKit, side: -1 | 1) {
  const { kit, glaze } = set;
  const { spring, radius } = ARCH;
  const x = side * ARCH.x;
  const outer = radius + STEP * STEPS;
  overArch(kit, PALETTE.brick, [x, spring, 0], outer, PARAPET - spring, 30);
  for (let i = 0; i < STEPS; i++) {
    const [r, z] = [outer - STEP * (i + 1), -i * 0.3];
    const tone = tinted(0xffffff, [1.06, 0.92, 1][i]).multiply(shade(PALETTE.brick));
    ring(kit, 'wall', tone, [x, spring, z], [r, r + STEP], {
      steps: 30,
      soffit: 0.3 + (i === 2 ? 0.1 : 0),
      under: PALETTE.shaded,
    });
    for (const end of [-1, 1]) {
      kit.box('wall', tone, [x + end * (r + STEP / 2), STOREY, z - 0.2], [STEP, spring - STOREY, 0.4]);
    }
  }
  ring(kit, 'trim', PALETTE.stone, [x, spring, 0.13], [outer, outer + 0.17], { steps: 30, rim: 0.13, soffit: 0.13 });
  kit.box('trim', PALETTE.stone, [x, spring + radius + 0.62, 0.02], [0.42, 0.72, 0.42]);
  kit.sheet('trim', PALETTE.stone, [x - outer, STOREY, 0.1], [outer * 2, 0, 0], [0, 0.1, GLASS - 0.1]);
  const bar = (wide: number, deep: number) => (a: readonly [number, number], b: readonly [number, number]) => {
    const upright = a[0] === b[0];
    const [w, h] = upright ? [wide, 0] : [0, wide];
    beam(
      kit,
      'iron',
      PALETTE.iron,
      [x + a[0] - w / 2, spring + a[1] - h / 2, x + b[0] + w / 2, spring + b[1] + h / 2],
      GLASS - 0.02,
      deep
    );
  };
  const below = spring - STOREY;
  lunetteBars([radius, below], [-3.6, -1.2, 1.2, 3.6], [0], bar(0.16, 0.3));
  lunetteBars(
    [radius, below],
    [-5.4, -4.8, -4.2, -3, -2.4, -1.8, -0.6, 0, 0.6, 1.8, 2.4, 3, 4.2, 4.8, 5.4],
    [],
    bar(0.045, 0.09)
  );
  lunetteBars([radius, below], [], [1.15, 2.3, 3.45, 4.6], bar(0.07, 0.14));
  ring(kit, 'iron', PALETTE.iron, [x, spring, GLASS + 0.2], [radius - 0.14, radius + 0.02], { steps: 30, soffit: 0.2 });
  ring(kit, 'iron', PALETTE.iron, [x, spring, GLASS + 0.14], [2.32, 2.46], { steps: 18, soffit: 0.14, rim: 0.14 });
  glaze([x, STOREY, GLASS], [radius * 2, radius + below]);
}

function arcade(set: SetKit) {
  const { kit, glaze } = set;
  const holes: Hole[] = [-12.75, -9.75, -6.75, -3.75, 3.75, 6.75, 9.75, 12.75].map((x) => ({
    x,
    y: 0,
    w: 2.44,
    h: 3.42,
  }));
  const door: Hole = { x: 0, y: 0, w: 3, h: 3.42 };
  pierced(HALF * 2, STOREY, [...holes, door], wallSkin(kit, PALETTE.shaded, PALETTE.brick, STOREY));
  for (const hole of holes) {
    reveal(kit, hole, 0.5, PALETTE.stone);
    ledge(kit, PALETTE.stone, [hole.x, hole.h, 0], [hole.w + 0.4, 0.26, 0.07]);
    for (const end of [-1, 1]) {
      kit.box('trim', PALETTE.stone, [hole.x + end * (hole.w / 2 + 0.17), 0, 0.03], [0.34, 0.62, 0.12]);
    }
    kit.box('iron', PALETTE.paint, [hole.x, 0, -0.42], [hole.w, 0.42, 0.1]);
    sash(kit, { ...hole, y: 0.42, h: hole.h - 0.42 }, -0.46, [3, 3], PALETTE.paint);
    glaze([hole.x, 0.42, -0.45], [hole.w, hole.h - 0.42]);
  }
  for (const y of [STOREY - 0.1, STOREY + 0.06])
    ledge(kit, PALETTE.stone, [0, y, 0], [HALF * 2, 0.12, y > STOREY ? 0.22 : 0.14]);
}

function porch({ kit, glaze }: SetKit) {
  const [wide, high, back] = [2.9, 3.1, DOORS];
  for (const x of [-1.08, -0.36, 0.36, 1.08]) {
    sash(kit, { x, y: 0.08, w: 0.7, h: 2.3 }, back, [1, 1], PALETTE.paint);
    kit.box('trim', PALETTE.paint, [x, 0.08, back + 0.01], [0.7, 0.32, 0.05]);
  }
  kit.box('trim', PALETTE.paint, [0, 0, back], [wide, 0.08, 0.12]);
  sash(kit, { x: 0, y: 2.42, w: wide, h: high - 2.42 }, back, [4, 1], PALETTE.paint);
  glaze([0, 0, back], [wide, high]);
}

function cornice(kit: StreetKit) {
  for (let i = 0; kit.fine && i < 74; i++) {
    const x = -HALF + 0.22 + i * 0.427;
    if (Math.abs(x) < TOWER.half) continue;
    kit.box('wall', PALETTE.brick, [x, PARAPET - 0.98, 0.09], [0.2, 0.34, 0.18]);
  }
  ledge(kit, PALETTE.brick, [0, PARAPET - 0.64, 0], [HALF * 2, 0.14, 0.2]);
  ledge(kit, PALETTE.stone, [0, PARAPET - 0.5, 0], [HALF * 2, 0.16, 0.34]);
  ledge(kit, PALETTE.stone, [0, PARAPET - 0.34, 0], [HALF * 2, 0.1, 0.46]);
  kit.box('wall', PALETTE.shaded, [0, PARAPET - 0.24, -0.2], [HALF * 2, 0.6, 0.4]);
  ledge(kit, PALETTE.stone, [0, PARAPET + 0.36, 0], [HALF * 2, 0.12, 0.1]);
}

function endPiers(kit: StreetKit) {
  for (const side of [-1, 1]) {
    const x = side * (HALF - 0.1);
    kit.box('wall', PALETTE.brick, [x, 0, 0.1], [1.35, PARAPET + 0.5, 0.9]);
    kit.box('trim', PALETTE.stone, [x, 0, 0.12], [1.5, 0.7, 1]);
    if (kit.fine) kit.box('wall', PALETTE.shaded, [side * SHED_WALL, 0, -0.7], [0.4, STOREY, 0.9]);
    for (const [y, w] of [
      [STOREY, 1.55],
      [PARAPET - 0.5, 1.6],
      [PARAPET + 0.5, 1.75],
    ])
      kit.slab('trim', PALETTE.stone, [x, y + 0.1, 0.12], [w, 0.2, w - 0.45]);
    kit.shape(PYRAMID, 'trim', PALETTE.stone, [x, PARAPET + 0.7, 0.12], [1.5, 0.55, 1.1]);
  }
}

function clockTower(set: SetKit, art: StationArt) {
  const { kit } = set;
  const { half, out } = TOWER;
  const [shaft, stage, top] = [12.1, 13, 17.5];
  const y = stage + 1.95;
  kit.shape(PYRAMID, 'solid', PALETTE.slate, [0, top + 0.26, -0.95], [half * 2 + 0.7, 2.1, 4.6]);
  kit.slab('solid', PALETTE.slate, [0, top + 0.24, -0.95], [half * 2 + 0.7, 0.04, 4.6]);
  if (!kit.fine) {
    kit.box('wall', PALETTE.brick, [0, 0, -1.5], [half * 2, top, 5]);
    for (const x of [-1.06, 0, 1.06]) {
      kit.sheet('glow', lit(0xffa24c, 0.75), [x - 0.2, 5.6, out + 0.02], [0.4, 0, 0], [0, 5.4, 0], lit(0xff8a3a, 0.2));
    }
    for (const [level, over] of [
      [STOREY + 0.45, 0.2],
      [shaft, 0.24],
      [stage - 0.18, 0.5],
      [top, 0.9],
    ])
      kit.slab('trim', PALETTE.stone, [0, level + 0.12, out - 0.1], [half * 2 + over, 0.24, 0.6]);
    wallClock(kit, [0, y, out + 0.02], 1.43, { dial: art.dial, time: TIME, rim: PALETTE.stone });
    kit.sheet('glow', lit(0xffc07c, 0.5), [-1.45, 0, out + 0.02], [2.9, 0, 0], [0, 3, 0], lit(0xffce94, 0.95));
    for (const x of [-1.45, -0.73, 0, 0.73, 1.45]) kit.box('iron', PALETTE.paint, [x, 0, out + 0.04], [0.1, 3, 0.1]);
    kit.box('iron', PALETTE.paint, [0, 2.4, out + 0.04], [2.9, 0.1, 0.12]);
    return;
  }
  const [core, hollow] = [3.5, 0.5];
  kit.box('wall', PALETTE.shaded, [0, core, hollow - 2], [half * 2 - 0.04, top - core, 4]);
  for (const [from, to, back] of [
    [0, core, 0],
    [core, top, hollow],
  ]) {
    const [deep, tall] = [out - back, to - from];
    const [foot, head] = [PALETTE.shaded, from ? PALETTE.shaded : PALETTE.brick];
    kit.sheet('wall', foot, [half, from, out], [0, 0, -deep], [0, tall, 0], head, wallUv(half, from, half + deep, to));
    kit.sheet(
      'wall',
      foot,
      [-half, from, back],
      [0, 0, deep],
      [0, tall, 0],
      head,
      wallUv(-half - deep, from, -half, to)
    );
  }
  kit.at(0, 0, out, 0, () => {
    const skin = (from: number, height: number, holes: readonly Hole[]) =>
      kit.at(0, from, 0, 0, () => pierced(half * 2, height, holes, wallSkin(kit, PALETTE.brick)));
    const doorway: Hole = { x: 0, y: 0, w: 2.9, h: 3.1 };
    skin(0, STOREY + 0.6, [doorway]);
    reveal(kit, doorway, 0.5, PALETTE.stone);
    porch(set);
    const slots: Hole[] = [-1.06, 0, 1.06].map((x) => ({ x, y: 0.75, w: 0.62, h: 5.7, arched: true }));
    skin(STOREY + 0.6, shaft - STOREY - 0.6, slots);
    kit.at(0, STOREY + 0.6, 0, 0, () => {
      for (const slot of slots) {
        overArch(kit, PALETTE.brick, [slot.x, slot.y + slot.h - slot.w / 2, 0], slot.w / 2, slot.w / 2, 8);
        reveal(kit, slot, 0.42, PALETTE.stone);
        const warm = [lit(0xffa85c, 0.36), lit(0xb0643a, 0.03)];
        kit.sheet(INDOORS, warm[0], [slot.x - 0.31, slot.y, -0.44], [0.62, 0, 0], [0, slot.h, 0], warm[1]);
        for (let i = 1; i < 12; i++) {
          kit.slab('iron', PALETTE.iron, [slot.x, slot.y + i * 0.47, -0.36], [0.62, 0.05, 0.12], [0.5, 0, 0]);
        }
        kit.box('iron', PALETTE.iron, [slot.x, slot.y, -0.3], [0.05, slot.h, 0.06]);
        ledge(kit, PALETTE.stone, [slot.x, slot.y - 0.12, 0], [0.86, 0.12, 0.14]);
      }
    });
    for (const x of [-half + 0.17, half - 0.17])
      kit.box('wall', PALETTE.brick, [x, STOREY + 0.6, 0.06], [0.34, shaft - STOREY - 0.6, 0.12]);
    ledge(kit, PALETTE.stone, [0, STOREY + 0.45, 0], [half * 2 + 0.2, 0.2, 0.2]);
    ledge(kit, PALETTE.stone, [0, shaft, 0], [half * 2 + 0.24, 0.16, 0.2]);
    skin(shaft, top - shaft, []);
    for (let i = 0; i < 9; i++)
      kit.box('trim', PALETTE.stone, [(i - 4) * 0.45, stage - 0.52, 0.12], [0.18, 0.34, 0.24]);
    ledge(kit, PALETTE.stone, [0, stage - 0.18, 0], [half * 2 + 0.5, 0.18, 0.42]);
    for (const x of [-half + 0.24, half - 0.24]) {
      kit.box('wall', PALETTE.brick, [x, stage, 0.08], [0.48, top - stage - 0.4, 0.16]);
      kit.box('trim', PALETTE.stone, [x, top - 0.62, 0.1], [0.6, 0.22, 0.26]);
    }
    wallClock(kit, [0, y, 0.03], 1.43, { dial: art.dial, time: TIME, rim: PALETTE.stone });
    ledge(kit, PALETTE.stone, [0, top - 0.3, 0], [half * 2 + 0.3, 0.14, 0.24]);
    for (let i = 0; i < 9; i++) kit.box('trim', PALETTE.stone, [(i - 4) * 0.45, top - 0.16, 0.16], [0.2, 0.18, 0.32]);
    ledge(kit, PALETTE.stone, [0, top + 0.02, 0], [half * 2 + 0.9, 0.24, 0.56]);
  });
  kit.rod('iron', PALETTE.iron, [0, top + 2.2, -0.95], [0, top + 3.9, -0.95], 0.045);
  kit.ball('iron', PALETTE.brass, [0, top + 2.55, -0.95], [0.16, 0.16, 0.16]);
  kit.rod('iron', PALETTE.iron, [-0.5, top + 3.2, -0.95], [0.5, top + 3.2, -0.95], 0.025);
  kit.slab('iron', PALETTE.brass, [0.28, top + 3.62, -0.95], [0.62, 0.2, 0.03]);
}

function canopy(set: SetKit, art: StationArt) {
  const { kit } = set;
  const [y, out, half] = [3.72, 3.1, 15];
  kit.box('iron', PALETTE.iron, [0, y, out], [half * 2, 0.24, 0.12]);
  kit.box('iron', PALETTE.iron, [0, y + 0.24, out + 0.02], [half * 2, 0.05, 0.22]);
  kit.box('glow', lit(0xffc07a, 1.5), [0, y - 0.04, out + 0.03], [half * 2, 0.05, 0.06]);
  kit.slab('trim', 0x4a545c, [0, y + 0.18, out / 2], [half * 2, 0.03, out]);
  if (kit.fine) {
    for (let i = -15; i <= 15; i++) {
      kit.box('iron', PALETTE.iron, [i, y, out / 2], [i % 2 ? 0.05 : 0.09, 0.14, out]);
    }
    for (const z of [0.7, 1.5, 2.3]) kit.box('iron', PALETTE.iron, [0, y + 0.06, z], [half * 2, 0.07, 0.05]);
    for (let i = -7; i <= 7; i++) {
      kit.slab('glow', lit(0xffd8a0, 2.6), [i * 2, y - 0.03, 1.9], [0.22, 0.03, 0.22]);
      kit.box('iron', PALETTE.iron, [i * 2, y - 0.02, 1.9], [0.32, 0.12, 0.32]);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (2.4 + 4 * i);
      kit.box('iron', PALETTE.iron, [x, 0, out - 0.3], [0.3, 0.36, 0.3]);
      kit.post('iron', PALETTE.iron, [x, 0.36, out - 0.3], 0.075, y - 0.36);
      if (!kit.fine) continue;
      kit.box('iron', PALETTE.iron, [x, y - 0.42, out - 0.3], [0.2, 0.1, 0.2]);
      for (const lean of [-1, 1]) {
        ring(kit, 'iron', PALETTE.iron, [x + lean * 0.72, y - 0.74, out - 0.28], [0.68, 0.74], {
          from: lean > 0 ? Math.PI / 2 : 0,
          to: lean > 0 ? Math.PI : Math.PI / 2,
          steps: 6,
          soffit: 0.05,
          rim: 0.05,
        });
      }
    }
  }
  kit.box('iron', PALETTE.iron, [0, y - 0.62, out + 0.12], [13.4, 1.6, 0.2]);
  kit.pane(art.name, 0, y - 0.55, out + 0.23, 13.1, 1.46);
  for (const [at, w, h] of [
    [y - 0.6, 13.3, 0.05],
    [y + 0.9, 13.3, 0.05],
  ])
    kit.box('iron', PALETTE.brass, [0, at, out + 0.24], [w, h, 0.04]);
}

export function stationHouse(set: SetKit, inside: SetKit, z: number, art: StationArt) {
  const { kit } = set;
  const edge = ARCH.radius + STEP * STEPS;
  if (kit.fine)
    inside.kit.at(0, 0, z, 0, () => {
      for (const side of [-1, 1] as const) trainHall(inside, { ...ARCH, x: side * ARCH.x, side, art });
      inside.kit.at(0, 0, TOWER.out, 0, () => lobby(inside.kit, art, DOORS));
    });
  kit.at(0, 0, z, 0, () => {
    if (kit.fine) {
      const skin = wallSkin(kit, PALETTE.brick);
      skin(-ARCH.x + edge, STOREY, ARCH.x - edge, PARAPET);
      for (const side of [-1, 1] as const) {
        greatArch(set, side);
        const [from, to] = [ARCH.x + edge, HALF];
        skin(side < 0 ? -to : from, STOREY, side < 0 ? -from : to, PARAPET);
        const { brick, stone, iron } = PALETTE;
        stationFlank(kit, { from: [side * (HALF - 0.1), -0.3], side, length: 18, height: 9.6, brick, stone, iron });
      }
      arcade(set);
    } else {
      kit.box('wall', PALETTE.brick, [0, 0, -4.05], [HALF * 2, PARAPET, 8]);
      for (const side of [-1, 1]) {
        ring(kit, 'trim', PALETTE.stone, [side * ARCH.x, ARCH.spring, 0.1], [6.5, 6.7], { rim: 0.1 });
      }
    }
    cornice(kit);
    endPiers(kit);
    clockTower(set, art);
    canopy(set, art);
    for (const side of [-1, 1]) {
      kit.light({ colour: 0xffd2a0, intensity: 4.4, reach: 19, size: 1.2, key: true }, [
        side * ARCH.x,
        STOREY + 0.6,
        4.6,
      ]);
      kit.light({ colour: 0xffb573, intensity: 0.6, reach: 11, size: 2.5 }, [side * 5, 3.3, 2.2]);
    }
    kit.light({ colour: 0xffd2a0, intensity: 2.4, reach: 12, size: 1.2, key: true }, [0, PARAPET + 0.6, 4.4]);
  });
}
