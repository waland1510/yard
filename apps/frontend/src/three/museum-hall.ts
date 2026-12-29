import * as THREE from 'three';
import { ARCHIVOLT, type Hole, pierced, reveal, SPANDREL } from './front-shapes';
import type { Steps } from './in-turns';
import type { StreetKit } from './street-kit';
import { shade, tinted } from './street-kit';
import { BLUE, BUFF, colonnette, PALE, PLINTH, RUST, stripedRing, stripedSkin } from './terracotta';

type Rng = () => number;

const IRON = 0x26333a;
const GILT = 0xc9933f;
export const BAYS = 6;
export const BAY = 6.28;
export const FIRST = -6.42;
export const WALL = 11.32;
const PIER = 1.44;
const FLOOR_ABOVE = 7.1;
export const EAVES = 13.2;
export const ALCOVE = { deep: 3.5, tall: 6.6 } as const;
const LOFT = 2.6;
const RISE = 7.33;
const HALF_SPAN = 12.33;

const LOW: Hole = { x: 0, y: 0, w: 4.5, h: 6.35, arched: true };
const daylight = [tinted(0xa9c8dc, 0.62), tinted(0xd9e6ea, 0.95)] as const;

function spandrels(kit: StreetKit, hole: Hole, tone: THREE.Color) {
  const spring = hole.y + hole.h - hole.w / 2;
  kit.shape(
    SPANDREL,
    'wall',
    tone,
    [hole.x, spring, 0],
    [hole.w, hole.w, 1],
    [0, 0, 0],
    [0, spring / 2.2, hole.w / 2.2, (spring + hole.w / 2) / 2.2]
  );
}

function alcove(kit: StreetKit, side: number, rng: Rng) {
  const wall = stripedSkin(kit);
  pierced(BAY, FLOOR_ABOVE, [LOW], wall);
  spandrels(kit, LOW, shade(BUFF));
  const spring = LOW.h - LOW.w / 2;
  [
    { radius: LOW.w / 2 + 0.36, thick: 0.4, z: 0, out: 0.12, stones: 25 },
    { radius: LOW.w / 2, thick: 0.2, z: -0.3, out: 0.24, stones: 23 },
    { radius: LOW.w / 2 - 0.2, thick: 0.2, z: -0.58, out: 0.24, stones: 21 },
  ].forEach((ring, k) => {
    stripedRing(kit, { x: 0, spring, ...ring }, k % 2 ? RUST : PALE);
  });
  reveal(kit, LOW, 0.3, BUFF, PLINTH, 'solid');
  for (const side of [-1, 1]) {
    for (const [k, z] of [-0.2, -0.48].entries())
      colonnette(kit, [side * (LOW.w / 2 - 0.1 - k * 0.2), 0.5, z], spring - 0.5, 0.082, k ? RUST : PALE);
    kit.box('solid', PLINTH, [side * (LOW.w / 2 - 0.1), 0, -0.4], [0.66, 0.5, 0.86]);
    kit.at((side * BAY) / 2, 0, -2.2, -side * (Math.PI / 2), () => stripedSkin(kit, 0.72)(-1.6, 0, 1.6, ALCOVE.tall));
  }
  kit.sheet('solid', 0x4a3428, [-BAY / 2, ALCOVE.tall, -ALCOVE.deep], [BAY, 0, 0], [0, 0, 2.9]);
  kit.at(0, 0, -ALCOVE.deep, 0, () => stripedSkin(kit, 0, 0, tinted(BUFF, 0.8))(-BAY / 2, 0, BAY / 2, ALCOVE.tall));
  kit.sheet(
    'solid',
    PLINTH,
    [BAY / 2, ALCOVE.tall - 0.15, -ALCOVE.deep - 0.1],
    [-BAY, 0, 0],
    [0, FLOOR_ABOVE + 0.25 - ALCOVE.tall, ALCOVE.deep + 0.1 - LOFT]
  );
  kit.at(side * (0.74 - BAY / 2), 0, -1.98, side * (Math.PI / 2), () => {
    const niche: Hole = { x: 0, y: 0.6, w: 2.1, h: 3.7, arched: true };
    const top = niche.y + niche.h - niche.w / 2;
    const cases = {
      kind: 'shop',
      room: [2.1, 3.9, 1.5, 0.1],
      panes: [2, 4],
      light: 1,
      warmth: 1,
      drapes: 0,
      stock: 'finds',
    } as const;
    kit.room({ ...cases, bars: { colour: shade(IRON), width: 0.06 } }, [0, niche.y, 0.02], [niche.w, niche.h], rng());
    kit.shape(SPANDREL, 'wall', tinted(BUFF, 0.8), [0, top, 0.04], [niche.w + 0.04, niche.w + 0.04, 1]);
    stripedRing(kit, { x: 0, spring: top, radius: niche.w / 2 + 0.24, thick: 0.26, z: 0.02, out: 0.12, stones: 17 });
    for (const x of [-1.16, 1.16]) colonnette(kit, [x, niche.y, 0.12], top - niche.y, 0.075, RUST);
    kit.box('solid', PLINTH, [0, 0, 0.1], [2.8, 0.6, 0.36]);
  });
}

function gallery(kit: StreetKit) {
  kit.at(0, FLOOR_ABOVE, 0, 0, () => {
    kit.box('solid', tinted(PALE, 0.94), [0, -0.12, 0.05], [BAY, 0.2, 0.42]);
    kit.box('solid', RUST, [0, 0.08, 0.02], [BAY, 0.1, 0.3]);
    kit.box('solid', tinted(BUFF, 0.62), [0, 0.18, -0.12], [BAY, 0.72, 0.2]);
    kit.box('solid', PALE, [0, 0.9, 0], [BAY, 0.15, 0.36]);
    for (let i = 0; i < 12; i++) {
      const x = ((i + 0.5) / 12 - 0.5) * (BAY - PIER);
      kit.post('solid', i % 2 ? PALE : RUST, [x - 0.2, 0.18, 0.02], 0.045, 0.5);
      kit.shape(ARCHIVOLT, 'solid', PALE, [x, 0.62, -0.01], [0.3, 0.36, 0.08]);
    }
    const holes = [-1, 1].map((side): Hole => ({ x: side * 1.16, y: 1.05, w: 1.94, h: 3.5, arched: true }));
    const height = EAVES - FLOOR_ABOVE;
    const wall = stripedSkin(kit, 0, FLOOR_ABOVE);
    pierced(BAY, height, holes, (x0, y0, x1, y1) => {
      if (y1 > 1.05) wall(x0, Math.max(y0, 1.05), x1, y1);
    });
    for (const hole of holes) {
      const spring = hole.y + hole.h - hole.w / 2;
      spandrels(kit, hole, shade(BUFF));
      stripedRing(kit, { x: hole.x, spring, radius: 1.17, thick: 0.23, z: 0, out: 0.1, stones: 17 });
      stripedRing(kit, { x: hole.x, spring, radius: 0.97, thick: 0.14, z: -0.3, out: 0.26, stones: 15 }, RUST);
      reveal(kit, hole, 0.3, BUFF, PALE, 'solid');
      for (const side of [-1, 1]) colonnette(kit, [hole.x + side * 0.88, hole.y, -0.18], spring - hole.y, 0.07);
    }
    kit.sheet('solid', tinted(BUFF, 0.45), [-BAY / 2, height, -LOFT], [BAY, 0, 0], [0, 0, LOFT], tinted(BUFF, 0.6));
    kit.at(0, 0, -LOFT, 0, () => {
      kit.sheet('solid', tinted(BUFF, 0.5), [-BAY / 2, 0, 0], [BAY, 0, 0], [0, height, 0], tinted(BUFF, 0.72));
      for (const x of [-1.5, 1.5]) {
        kit.sheet('glow', daylight[0], [x - 0.85, 1.5, 0.03], [1.7, 0, 0], [0, 3, 0], daylight[1]);
        for (const dx of [-0.85, -0.28, 0.28, 0.85]) kit.box('iron', IRON, [x + dx, 1.5, 0.06], [0.07, 3, 0.07]);
        for (const y of [1.5, 2.6, 3.7]) kit.box('iron', IRON, [x, y, 0.06], [1.76, 0.06, 0.07]);
        kit.shape(SPANDREL, 'solid', tinted(BUFF, 0.6), [x, 3.62, 0.1], [1.78, 1.78, 1]);
      }
    });
    kit.box('solid', PALE, [0, height - 0.16, 0.08], [BAY, 0.18, 0.5]);
    kit.box('solid', BLUE, [0, height - 0.34, 0.03], [BAY, 0.18, 0.3]);
    for (let i = 0; i < 14; i++)
      kit.box('solid', RUST, [((i + 0.5) / 14 - 0.5) * BAY, height - 0.52, 0.06], [0.2, 0.2, 0.22]);
  });
}

function pier(kit: StreetKit, lit: boolean) {
  const [wide, out] = [PIER, 0.62];
  kit.box('solid', PLINTH, [0, 0, 0], [wide + 0.4, 0.62, (out + 0.24) * 2]);
  kit.box('solid', PALE, [0, 0.62, 0], [wide + 0.26, 0.14, (out + 0.15) * 2]);
  const front = stripedSkin(kit, out);
  front(-wide / 2 + 0.16, 0.76, wide / 2 - 0.16, EAVES);
  for (const side of [-1, 1]) {
    kit.at((side * wide) / 2, 0, 0, (side * Math.PI) / 2, () => stripedSkin(kit, -0.02)(-out, 0.76, out - 0.14, EAVES));
    for (const [y, height] of [
      [0.76, 3.32],
      [4.3, 2.6],
      [7.35, 3.4],
      [10.98, 2.02],
    ])
      colonnette(kit, [side * (wide / 2 - 0.07), y, out - 0.07], height, 0.1);
  }
  for (const y of [4.08, 6.94, 10.75, EAVES - 0.2]) {
    kit.slab('solid', PALE, [0, y + 0.12, 0], [wide + 0.3, 0.22, (out + 0.16) * 2]);
    kit.slab('solid', RUST, [0, y - 0.04, 0], [wide + 0.16, 0.12, (out + 0.09) * 2]);
  }
  kit.slab('iron', IRON, [0, 3.08, out + 0.02], [0.15, 0.66, 0.05]);
  kit.rod('iron', IRON, [0, 3.3, out], [0, 3.3, out + 0.66], 0.032);
  kit.rod('iron', IRON, [0, 2.84, out], [0, 2.98, out + 0.3], 0.024);
  kit.rod('iron', IRON, [0, 2.98, out + 0.3], [0, 3.29, out + 0.48], 0.024);
  kit.post('solid', GILT, [0, 3.28, out + 0.62], 0.07, 0.1);
  kit.ball('glow', tinted(0xffcf8c, 1.7), [0, 3.56, out + 0.62], [0.17, 0.2, 0.17]);
  if (lit) kit.light({ colour: 0xffb866, intensity: 0.34, reach: 8, size: 0.7 }, [0, 3.56, out + 0.62]);
}

const blossom = (rng: Rng) => [0xb4523c, 0xd9a848, 0xe4dcc4, 0x7a5a86][Math.floor(rng() * 4)];

function paintedPanels(kit: StreetKit, rng: Rng) {
  const slope = Math.atan2(RISE, HALF_SPAN);
  const long = Math.hypot(RISE, HALF_SPAN);
  const cell = BAY / 4;
  kit.at(HALF_SPAN, EAVES, 0, 0, () => {
    kit.within(
      new THREE.Matrix4().makeRotationZ(-slope).multiply(new THREE.Matrix4().makeRotationY(-Math.PI / 2)),
      () => {
        for (let row = 0; row < 3; row++) {
          const y = 0.2 + row * 1.42;
          for (let i = 0; i < 4; i++) {
            const x = (i - 1.5) * cell;
            const ground = row === 1 ? 0xcfc09a : 0x7e8f77;
            kit.sheet('solid', ground, [x - cell / 2, 0, y], [cell, 0, 0], [0, 0, 1.4], tinted(ground, 0.9));
            const leaf = tinted(row === 1 ? 0x55683f : 0xd6c391, 0.86 + rng() * 0.2);
            kit.slab('solid', leaf, [x, -0.02, y + 0.7], [0.05, 0.02, 0.95]);
            for (let j = 0; j < 6; j++) {
              const side = j % 2 ? 1 : -1;
              kit.slab(
                'solid',
                leaf,
                [x + side * 0.24, -0.02, y + 0.36 + j * 0.13],
                [0.4, 0.02, 0.14],
                [0, side * -0.62, 0]
              );
            }
            kit.slab('solid', blossom(rng), [x, -0.03, y + 1.12], [0.24, 0.02, 0.24], [0, 0.78, 0]);
          }
        }
        for (let i = 0; i <= 4; i++) kit.slab('solid', GILT, [(i - 2) * cell, -0.05, 2.3], [0.07, 0.07, 4.4]);
        for (let row = 0; row <= 3; row++) kit.slab('solid', GILT, [0, -0.05, 0.18 + row * 1.42], [BAY, 0.07, 0.07]);
        for (let i = 0; i <= 5; i++)
          kit.slab('iron', IRON, [0, -0.04, 4.5 + (i * (long - 4.6)) / 5], [BAY, 0.08, 0.06]);
        for (let i = 0; i < 6; i++)
          kit.slab('iron', IRON, [(i - 2.5) * (BAY / 6), -0.02, (long + 4.5) / 2], [0.045, 0.06, long - 4.5]);
      }
    );
  });
}

function truss(kit: StreetKit) {
  for (const side of [-1, 1]) {
    const slope = Math.atan2(RISE, HALF_SPAN);
    kit.slab(
      'iron',
      IRON,
      [(side * HALF_SPAN) / 2, EAVES + RISE / 2, 0],
      [Math.hypot(RISE, HALF_SPAN), 0.34, 0.2],
      [0, 0, -side * slope]
    );
  }
  const steps = 28;
  const spot = (i: number, reach: number): [number, number, number] => {
    const angle = (i / steps) * Math.PI;
    return [Math.cos(angle) * (11.5 + reach), 11.4 + Math.sin(angle) * (7.9 + reach), 0];
  };
  for (let i = 0; i < steps; i++) {
    const [a, b, c] = [spot(i, 0), spot(i + 1, 0), spot(i + 1, 0.55)];
    kit.rod('iron', IRON, a, b, 0.075);
    kit.rod('iron', IRON, spot(i, 0.55), c, 0.05);
    kit.rod('iron', IRON, i % 2 ? a : b, i % 2 ? c : spot(i, 0.55), 0.028);
  }
}

export function* museumHall(kit: StreetKit, rng: Rng): Steps<void> {
  for (const side of [-1, 1]) {
    kit.at(side * WALL, 0, FIRST, (-side * Math.PI) / 2, () => {
      for (let i = 0; i <= BAYS; i++) {
        kit.at(-side * i * BAY, 0, 0, 0, () => pier(kit, i < 5));
        if (i === BAYS) continue;
        kit.at(-side * (i + 0.5) * BAY, 0, 0, 0, () => {
          alcove(kit, side, rng);
          gallery(kit);
        });
      }
    });
    yield;
  }
  for (let i = 0; i <= BAYS; i++) kit.at(0, 0, FIRST - i * BAY, 0, () => truss(kit));
  for (let i = 0; i < BAYS; i++) {
    kit.at(0, 0, FIRST - (i + 0.5) * BAY, 0, () => paintedPanels(kit, rng));
    kit.at(0, 0, FIRST - (i + 0.5) * BAY, Math.PI, () => paintedPanels(kit, rng));
  }
  kit.slab('iron', IRON, [0, EAVES + RISE, FIRST - (BAYS * BAY) / 2], [0.3, 0.3, BAYS * BAY]);
}
