import * as THREE from 'three';
import { ledge } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { BANK } from './mile-end-canal';
import { bevelled } from './street-furniture';
import { lit, type Point, type StreetKit, tinted, wallUv } from './street-kit';

const HALF = 9;
const SPRING = 1.16;
const RISE = 3.52;
const DECK = 6.7;
const PARAPET = 7.72;
const DEEP = 5;
const STONE = 0xa99e8b;
const RED = 0x8a4a36;
const WHOLE: Point = [1, 1, 1];

const onArch = (angle: number, out = 0): readonly [number, number] => [
  (BANK + out) * Math.cos(angle),
  SPRING + (RISE + out) * Math.sin(angle),
];

function face(): THREE.BufferGeometry {
  const wall = new THREE.Shape();
  wall.moveTo(-HALF, 0);
  wall.lineTo(-BANK, 0);
  wall.absellipse(0, SPRING, BANK, RISE, Math.PI, 0, true, 0);
  wall.lineTo(BANK, 0);
  wall.lineTo(HALF, 0);
  wall.lineTo(HALF, PARAPET);
  wall.lineTo(-HALF, PARAPET);
  wall.closePath();
  return new THREE.ShapeGeometry(wall, 30);
}

function ring(kit: StreetKit) {
  const rng = kit.extra;
  const count = 58;
  for (const [out, tall, proud, stone] of [
    [0.17, 0.3, 0.07, false],
    [0.5, 0.3, 0.05, false],
    [0.74, 0.14, 0.15, true],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const angle = ((i + 0.5) / count) * Math.PI;
      const [x, y] = onArch(angle, out);
      const [ax, ay] = onArch(angle - Math.PI / count / 2, out);
      const [bx, by] = onArch(angle + Math.PI / count / 2, out);
      const run = Math.hypot(bx - ax, by - ay);
      const tone = stone ? tinted(STONE, 0.85 + rng() * 0.2) : tinted(RED, 0.72 + rng() * 0.5);
      const turn = Math.atan2(by - ay, bx - ax);
      if (stone) {
        kit.slab('trim', tone, [x, y, proud / 2], [run + 0.02, tall, proud], [0, 0, turn]);
        continue;
      }
      const bricks = Math.max(1, Math.round(run / 0.11));
      for (let k = 0; k < bricks; k++) {
        const at = (k + 0.5) / bricks - 0.5;
        kit.slab(
          'solid',
          tinted(RED, 0.68 + rng() * 0.52),
          [x + Math.cos(turn) * run * at, y + Math.sin(turn) * run * at, proud / 2],
          [run / bricks - 0.012, tall, proud],
          [0, 0, turn]
        );
      }
    }
  }
  kit.shape(bevelled(0.62, 1.05, 0.3, 0.03), 'trim', STONE, [0, SPRING + RISE + 0.46, 0.12], WHOLE);
  kit.shape(bevelled(0.42, 0.72, 0.06, 0.02), 'trim', tinted(STONE, 1.1), [0, SPRING + RISE + 0.48, 0.28], WHOLE);
}

export function canalBridge(kit: StreetKit, brick: number, name: UvRect) {
  const rng = kit.extra;
  const front = face();
  kit.shape(front, 'wall', brick, [0, 0, 0], WHOLE, [0, 0, 0], wallUv(0, 0, 1, 1));
  front.dispose();
  const steps = 26;
  let walked = 0;
  for (let i = 0; i < steps; i++) {
    const [ax, ay] = onArch((i / steps) * Math.PI);
    const [bx, by] = onArch(((i + 1) / steps) * Math.PI);
    const run = Math.hypot(bx - ax, by - ay);
    const damp = tinted(brick, 0.5 + 0.3 * Math.sin((i / steps) * Math.PI));
    kit.sheet(
      'wall',
      damp,
      [ax, ay, -DEEP],
      [0, 0, DEEP],
      [bx - ax, by - ay, 0],
      damp,
      wallUv(0, walked, DEEP, walked + run)
    );
    walked += run;
  }
  for (const side of [-1, 1])
    kit.sheet(
      'wall',
      tinted(brick, 0.45),
      [side * BANK, 0, side > 0 ? -DEEP : 0],
      [0, 0, side * DEEP],
      [0, SPRING, 0],
      tinted(brick, 0.55),
      wallUv(0, 0, DEEP, SPRING)
    );
  ring(kit);
  ledge(kit, STONE, [0, DECK - 1.02, 0], [HALF * 2, 0.16, 0.12]);
  ledge(kit, tinted(STONE, 0.9), [0, DECK - 0.1, 0], [HALF * 2, 0.12, 0.1]);
  for (const x of [-7.1, -3.55, 3.55, 7.1]) {
    kit.box('wall', brick, [x, DECK - 0.86, 0.06], [0.72, PARAPET - DECK + 0.86, 0.14]);
    kit.shape(bevelled(0.92, 0.2, 0.62, 0.03), 'trim', STONE, [x, PARAPET + 0.2, -0.08], WHOLE);
  }
  const count = 14;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * HALF * 2;
    const size: Point = [(HALF * 2) / count - 0.02, 0.17, 0.52];
    kit.shape(bevelled(1, 1, 1, 0.03), 'trim', tinted(STONE, 0.82 + rng() * 0.28), [x, PARAPET + 0.08, -0.08], size);
  }
  kit.box('wall', brick, [0, DECK, -DEEP + 0.2], [HALF * 2, PARAPET - DECK, 0.4]);
  kit.shape(bevelled(5.5, 0.72, 0.06, 0.02), 'iron', 0x17191c, [0, DECK - 0.48, 0.04], WHOLE);
  kit.pane(name, 0, DECK - 0.78, 0.075, 5.3, 0.6);
  kit.shape(bevelled(0.36, 0.12, 0.2, 0.02), 'iron', 0x17191c, [0, SPRING + RISE - 0.04, -1.6], WHOLE);
  kit.slab('glow', lit(0xffd09a, 2), [0, SPRING + RISE - 0.12, -1.6], [0.28, 0.06, 0.14]);
  kit.light({ colour: 0xffb56a, intensity: 0.8, reach: 9, size: 0.7 }, [0, SPRING + RISE - 0.5, -1.6]);
}
