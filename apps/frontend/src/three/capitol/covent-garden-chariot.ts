import { RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Point, StreetKit } from '../street-kit';
import { CRIMSON, GILT, SOOT } from './pieces';

const WHEEL = 0.56;
const AXLE = -0.1;
const DECK = 0.56;
const LACQUER = 0x231c1e;
const BOW = { middle: 0.05, radius: 0.6, step: 0.42 };

function wheel(kit: StreetKit, x: number) {
  kit.shape(RING, 'solid', GILT, [x, WHEEL, AXLE], [WHEEL, WHEEL, 0.9], [0, Math.PI / 2, 0]);
  kit.ball('solid', GILT, [x, WHEEL, AXLE], [0.07, 0.1, 0.1]);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 4;
    const [dy, dz] = [Math.sin(angle) * WHEEL, Math.cos(angle) * WHEEL];
    kit.rod('solid', GILT, [x, WHEEL - dy, AXLE - dz], [x, WHEEL + dy, AXLE + dz], 0.018);
  }
}

/** Faces +z. */
export function chariot(kit: StreetKit, seal: UvRect, [x, y, z]: Point, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    for (const side of [-1, 1]) {
      wheel(kit, side * 0.78);
      kit.box('solid', LACQUER, [side * 0.6, DECK, -0.17], [0.04, 0.42, 0.86]);
      kit.rod('solid', GILT, [side * 0.61, DECK + 0.74, 0.27], [side * 0.6, DECK + 0.42, -0.6], 0.022);
    }
    kit.rod('solid', SOOT, [-0.78, WHEEL, AXLE], [0.78, WHEEL, AXLE], 0.03);
    kit.box('solid', LACQUER, [0, DECK - 0.06, 0], [1.2, 0.06, 1.25]);
    kit.box('solid', CRIMSON, [0, DECK, -0.1], [1.04, 0.02, 0.9]);

    const rim: Point[] = [];
    for (let i = -2; i <= 2; i++) {
      const angle = i * BOW.step;
      const high = 1.02 - Math.abs(i) * 0.14;
      const [dx, dz] = [Math.sin(angle) * BOW.radius, BOW.middle + Math.cos(angle) * BOW.radius];
      kit.slab('solid', LACQUER, [dx, DECK + high / 2, dz], [0.5, high, 0.04], [0, angle, 0]);
      rim.push([dx, DECK + high, dz]);
    }
    rim.slice(1).forEach((to, i) => {
      kit.rod('solid', GILT, rim[i], to, 0.024);
    });
    kit.pane(seal, 0, DECK + 0.3, BOW.middle + BOW.radius + 0.03, 0.44, 0.44);

    kit.rod('solid', GILT, [0, DECK - 0.03, 0.6], [0, 0.84, 2.4], 0.03);
    kit.rod('solid', GILT, [-0.5, 0.84, 2.4], [0.5, 0.84, 2.4], 0.028);
    kit.post('solid', SOOT, [0, 0, 2.3], 0.03, 0.82);
    kit.post('solid', SOOT, [0, 0, 2.3], 0.14, 0.04);
  });
}
