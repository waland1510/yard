import * as THREE from 'three';
import { heart } from '../confections';
import { RING } from '../front-shapes';
import { modelled } from '../modelled';
import type { Point, StreetKit } from '../street-kit';
import { bow } from './ribbon-bow';

const ROSE = new THREE.Color(0xff5aa8);
const SEAM = new THREE.Color(0xc21f70);
const GOLD = 0xf2c25c;
const WHITE = new THREE.Color(1, 1, 1);

/** A cushion of the size given, stitched crosswise. Centred on x and z, standing on y = 0. */
function quilted([w, h, d]: Point, [nx, ny, nz]: readonly [number, number, number], taper: number) {
  const diamond = nx > 30 ? 0.62 : 1.1;
  const shape = new THREE.BoxGeometry(2, 2, 2, nx, ny, nz);
  const { position } = shape.attributes;
  const color = new Float32Array(position.count * 3);
  const [spot, dye] = [new THREE.Vector3(), new THREE.Color()];
  for (let i = 0; i < position.count; i++) {
    spot.fromBufferAttribute(position, i);
    const round = (Math.abs(spot.x) ** 7 + Math.abs(spot.y) ** 7 + Math.abs(spot.z) ** 7) ** (1 / 7);
    spot.divideScalar(round);
    const up = (spot.y + 1) / 2;
    const [x, y, z] = [(spot.x * w * (1 - up * taper)) / 2, up * h, (spot.z * d * (1 - up * taper * 1.6)) / 2];
    const across = Math.abs(spot.z) > 0.85 ? x : z;
    const [a, b] = [((across + y) / diamond) * Math.PI * 0.5, ((across - y) / diamond) * Math.PI * 0.5];
    const puff = Math.min(1, Math.sqrt(Math.abs(Math.sin(a) * Math.sin(b))) * 1.25);
    const out = 0.11 * puff;
    position.setXYZ(i, x + spot.x * out, y, z + spot.z * out);
    dye
      .copy(SEAM)
      .lerp(ROSE, puff)
      .toArray(color, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(color, 3));
  shape.deleteAttribute('normal');
  shape.computeVertexNormals();
  return shape;
}

export const BAG = { width: 4.7, height: 3.3, depth: 1.7 } as const;

/** For the glossy mesh, standing on y = 0 and facing z. */
export function quiltedBag(kit: StreetKit, fine: boolean) {
  const { width, height, depth } = BAG;
  const grid = fine ? ([52, 36, 16] as const) : ([22, 16, 6] as const);
  kit.shape(quilted([width, height, depth], grid, 0.1), 'solid', WHITE, [0, 0, 0], [1, 1, 1]);
  const flap = fine ? ([48, 20, 4] as const) : ([20, 9, 2] as const);
  kit.shape(
    quilted([width * 0.95, 1.75, 0.34], flap, -0.04),
    'solid',
    0xffd9ea,
    [0, height - 1.72, depth * 0.4],
    [1, 1, 1]
  );
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2; i++)
      kit.shape(
        RING,
        'solid',
        GOLD,
        [side * width * 0.44, height - 0.2 + i * 0.22, 0],
        [0.24, 0.24, 1.6],
        [0, i * 1.57, 0]
      );
  }
  const links = fine ? 21 : 11;
  for (let i = 0; i <= links; i++) {
    const angle = Math.PI * (i / links);
    const at: Point = [-Math.cos(angle) * width * 0.44, height + 0.15 + Math.sin(angle) ** 0.8 * 3, 0];
    kit.shape(
      RING,
      'solid',
      GOLD,
      at,
      [0.21, fine ? 0.3 : 0.5, 1.7],
      [0, i % 2 ? 0.95 : -0.5, Math.PI / 2 - angle + Math.PI / 2]
    );
  }
  heart(kit, [0, height - 2.2, depth * 0.4 + 0.34], 1.05, GOLD, 'solid');
}

/** Somebody's darling. Its chin is at the origin. */
export const puppy = (fine: boolean) =>
  modelled((kit) => {
    const puff = new THREE.SphereGeometry(1, fine ? 14 : 8, fine ? 10 : 6);
    const fluff = (colour: number, at: Point, size: Point, tilt: Point = [0, 0, 0]) =>
      kit.shape(puff, 'solid', colour, at, size, tilt);
    fluff(0xfffaf2, [0, 0.62, 0], [0.72, 0.66, 0.62]);
    fluff(0xfffaf2, [0, 0.05, -0.1], [0.55, 0.5, 0.48]);
    fluff(0xfff3e4, [0, 0.42, 0.52], [0.34, 0.26, 0.3]);
    fluff(0x5a2a3c, [0, 0.54, 0.8], [0.12, 0.09, 0.08]);
    fluff(0xff7fae, [0, 0.27, 0.72], [0.09, 0.14, 0.04]);
    for (const side of [-1, 1]) {
      fluff(0x3a1c2c, [side * 0.27, 0.76, 0.54], [0.11, 0.14, 0.07]);
      fluff(0xffffff, [side * 0.25, 0.81, 0.6], [0.04, 0.05, 0.03]);
      fluff(0xffb3cf, [side * 0.44, 0.5, 0.46], [0.11, 0.07, 0.06]);
      fluff(0xf2d3b4, [side * 0.74, 0.5, 0.02], [0.2, 0.5, 0.26], [0, 0, side * 0.3]);
      fluff(0xfffaf2, [side * 0.22, 1.2, 0.04], [0.26, 0.22, 0.26]);
    }
    fluff(0xfffaf2, [0, 1.3, 0.06], [0.28, 0.24, 0.28]);
  });

export function collarBow(kit: StreetKit, at: Point) {
  bow(kit, at, 0.8, 0xff3f97);
}
