import * as THREE from 'three';
import type { Spot } from '../tube-light';
import { Dealer, pile } from './room-library-books';
import { CUPS, cup } from './room-library-cups';
import { CAB_NOSE, cabWalls, level } from './room-library-decks';
import { type Alcove, COPPER, HONEY, LACQUER, TONES } from './room-library-kit';
import { driver } from './room-library-people';
import { CORNER, DECKS, DRIVER, WALL } from './room-library-plan';
import { quads } from './room-nook';

const { floor: FLOOR } = DECKS[0];
const WHEEL: Spot = [DRIVER.x, 1.3, DRIVER.z + 0.47];
const TILT = -0.72;
const DASH = { y: 1.28, deep: 0.27 };

function steering(den: Alcove) {
  const here = den.tilted(WHEEL, [TILT, 0, 0]);
  const [sides, reach] = [den.fine ? 12 : 8, 0.19];
  here.shape(new THREE.TorusGeometry(reach, 0.014, 3, sides), TONES.oak, undefined, HONEY);
  const spokes = [0.5, 2.64, 4.71].map((turn): Spot[] => {
    const [x, y] = [Math.cos(turn), Math.sin(turn)];
    return [
      [y * 0.012, -x * 0.012, 0],
      [x * reach + y * 0.007, y * reach - x * 0.007, 0],
      [x * reach - y * 0.007, y * reach + x * 0.007, 0],
      [-y * 0.012, x * 0.012, 0],
    ];
  });
  here.shape(quads(spokes), TONES.copper, undefined, COPPER);
  here.ball(TONES.copper, [0, 0, 0.008], [0.034, 0.034, 0.016], COPPER, undefined, 5);
  den.pipe([WHEEL, [WHEEL[0], 0.62, CAB_NOSE - 0.2]], 0.024, TONES.shade, LACQUER, 5, 1);
}

export function cab(den: Alcove) {
  cabWalls(den);
  const { x, z, seat } = DRIVER;
  den.box([0.46, 0.1, 0.44], TONES.leather, [x, FLOOR + seat - 0.05, z + 0.02], { gloss: 0.35 });
  den.board([0.36, seat - 0.1, 0.34], TONES.shade, [x, FLOOR + (seat - 0.1) / 2, z + 0.02], LACQUER, 'tu');
  den.box([0.46, 0.62, 0.07], TONES.leather, [x, FLOOR + seat + 0.29, z - 0.21], { gloss: 0.35 }, [-0.09, 0, 0]);
  den.pipe(
    [
      [x - 0.21, FLOOR + seat + 0.62, z - 0.25],
      [x + 0.21, FLOOR + seat + 0.62, z - 0.25],
    ],
    0.014,
    TONES.copper,
    COPPER,
    4,
    1
  );
  const [edge, bend, half] = [CAB_NOSE - DASH.deep, CAB_NOSE - CORNER, WALL - 0.01];
  const top = DASH.y + 0.025;
  const lip = (y: number): [Spot, Spot] => [
    [half, y, edge],
    [-half, y, edge],
  ];
  const [under, over] = [lip(DASH.y - 0.025), lip(top)];
  const boards = [
    level([half, edge], [half, bend], top),
    level([half, bend], [half - CORNER, CAB_NOSE], top),
    [...under, over[1], over[0]],
  ];
  den.shape(quads(boards), TONES.honey, undefined, HONEY);
  den.board(
    [WALL * 2 - 0.02, 0.24, 0.03],
    TONES.moss,
    [0, DASH.y - 0.14, CAB_NOSE - DASH.deep + 0.03],
    LACQUER,
    'tulrf'
  );
  for (const [i, dial] of [-0.17, 0.17].entries()) {
    const at: Spot = [x + dial, top + 0.045, CAB_NOSE - 0.1];
    den.shape(new THREE.CylinderGeometry(0.05, 0.05, 0.04, den.fine ? 8 : 6), TONES.copper, at, COPPER, [1.2, 0, 0]);
    const lit = new THREE.CircleGeometry(0.041, den.fine ? 8 : 6).rotateX(-0.37).rotateY(Math.PI);
    den.glow(lit, i ? 0xffc873 : 0x9fd8a8, 0.85, [at[0], at[1] + 0.0085, at[2] - 0.0205]);
  }
  cup(den, [x - 0.4, top, CAB_NOSE - 0.15], CUPS[2], 2.6);
  pile(den.at([x + 0.47, top, CAB_NOSE - 0.24], Math.PI - 0.2), new Dealer(14), [0, 0, 0], 2, 3);
  steering(den);
  driver(den, WHEEL);
}
