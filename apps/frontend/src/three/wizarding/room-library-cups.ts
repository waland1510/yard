import * as THREE from 'three';
import { lathed } from '../lathe';
import type { Spot } from '../tube-light';
import { type Alcove, CHINA } from './room-library-kit';

export const CUPS = [
  { size: 1, colour: 0x8f7ab3, inside: 0xf2ead8, plump: 0.2 },
  { size: 0.82, colour: 0xe9dcc0, inside: 0xe9dcc0, plump: 0.6 },
  { size: 1.16, colour: 0x3f6138, inside: 0xe6cf8e, plump: 0 },
  { size: 0.9, colour: 0xc8932f, inside: 0xf4ead2, plump: 0.9 },
  { size: 1.06, colour: 0x9c4426, inside: 0xf2dfc0, plump: 0.4 },
] as const;

export function cup(den: Alcove, at: Spot, { size, colour, inside, plump }: (typeof CUPS)[number], turn: number) {
  const here = den.at(at, turn, size);
  const sides = den.fine ? 8 : 5;
  const belly = 0.03 + plump * 0.008;
  here.shape(
    lathed(
      [
        [0.02, 0],
        [belly, 0.018],
        [0.035 - plump * 0.002, 0.066],
      ],
      sides
    ),
    colour,
    undefined,
    CHINA
  );
  here.shape(
    lathed(
      [
        [0.035 - plump * 0.002, 0.066],
        [0.029, 0.05],
      ],
      sides
    ),
    inside,
    undefined,
    CHINA
  );
  here.shape(new THREE.CircleGeometry(0.029, sides), 0x9a5a1e, [0, 0.053, 0], { gloss: 0.7 }, [-Math.PI / 2, 0, 0]);
  here.pipe(
    [
      [belly, 0.052, 0],
      [belly + 0.022, 0.048, 0],
      [belly + 0.02, 0.024, 0],
      [belly - 0.002, 0.016, 0],
    ],
    0.0042,
    colour,
    CHINA,
    3,
    1
  );
  here.shape(
    lathed(
      [
        [0, 0.004],
        [0.058, 0.01],
      ],
      sides
    ),
    inside,
    [0, -0.002, 0],
    CHINA
  );
}
