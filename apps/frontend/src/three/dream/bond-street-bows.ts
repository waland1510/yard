import { bow } from '../confections';
import { DISC } from '../front-shapes';
import { lathed } from '../lathe';
import { type Point, type StreetKit, tinted } from '../street-kit';
import { pipe } from './holborn-teapot';

const SATIN = 0xff3f97;

function gathered(sides: number) {
  const loop = lathed(
    [
      [0.1, 0],
      [0.24, 0.16],
      [0.42, 0.5],
      [0.5, 0.86],
      [0.47, 1.12],
      [0.36, 1.2],
      [0.3, 1.14],
    ],
    sides
  );
  const { position } = loop.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const pleat = 1 + 0.13 * Math.cos(Math.atan2(x, z) * 9) * Math.max(0, 1 - y);
    position.setXYZ(i, x * pleat, y, z * pleat * 0.62);
  }
  loop.computeVertexNormals();
  return loop;
}

/** The sort of bow that a whole building is done up with. The knot is at the point given. */
export function greatBow(kit: StreetKit, [x, y, z]: Point, size: number) {
  const loop = gathered(kit.fine ? 36 : 18);
  const deep = tinted(SATIN, 0.62);
  for (const side of [-1, 1]) {
    const lean = -side * (Math.PI / 2 - 0.22);
    kit.shape(loop, 'trim', SATIN, [x, y, z], [size, size, size], [0, 0, lean]);
    const [sin, cos] = [Math.sin(-lean), Math.cos(lean)];
    const at: Point = [x + sin * size * 1.15, y + cos * size * 1.15, z];
    kit.shape(DISC, 'trim', deep, at, [size * 0.31, size * 0.19, 1], [-Math.PI / 2, 0, lean]);
    const steps = kit.fine ? 9 : 5;
    const spot = (t: number, edge: number): Point => [
      x + side * size * (0.08 + 0.62 * t + 0.09 * Math.sin(t * 5)) + edge * size * (0.1 + 0.14 * t),
      y - size * (0.1 + 1.5 * t) - (t === 1 ? side * edge * size * 0.12 : 0),
      z + size * (0.12 + 0.1 * Math.sin(t * 7)),
    ];
    for (let i = 0; i < steps; i++) {
      const [a, b] = [i / steps, (i + 1) / steps];
      const [p, q, r] = [spot(b, -1), spot(b, 1), spot(a, -1)];
      const tone = tinted(SATIN, 0.84 + 0.16 * Math.cos(a * 7));
      kit.sheet('trim', tone, p, [q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]);
    }
  }
  kit.ball('trim', tinted(SATIN, 0.86), [x, y, z + size * 0.1], [size * 0.19, size * 0.23, size * 0.2]);
}

const FRONT = 11.8;

/** Satin along the cornice, caught up with a bow between every two windows. In the frame of one house. */
export function swags(kit: StreetKit, height: number, colour: number) {
  const each = FRONT / 5;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2.5) * each;
    pipe(
      kit,
      'trim',
      colour,
      [
        [x, height + 0.28, 0.5],
        [x + each * 0.25, height - 0.18, 0.66],
        [x + each * 0.5, height - 0.34, 0.7],
        [x + each * 0.75, height - 0.18, 0.66],
        [x + each, height + 0.28, 0.5],
      ],
      [0.13, 0.13],
      kit.fine ? 10 : 6
    );
    if (i && kit.fine) bow(kit, [x, height + 0.3, 0.68], 0.52, SATIN);
  }
}

export function windowBows(kit: StreetKit, storeys: readonly number[]) {
  for (const [row, y] of storeys.entries())
    for (let bay = -2; bay <= 2; bay++)
      bow(kit, [(bay * FRONT) / 5, y, row ? 0.3 : 0.76], 0.62, bay % 2 ? 0xffffff : SATIN);
}
