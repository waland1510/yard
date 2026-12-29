import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { heart, lollipop, SWEETS } from '../confections';
import { clearOut, relight, sendHome } from '../stagecraft/camden-market-tools';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { mirrorBall } from './camden-market-ball';
import { rollerRink } from './camden-market-rink';
import { SIGNS } from './camden-market-signs';
import { giantSkate } from './camden-market-skate';

const DOUGH = new THREE.TorusGeometry(0.62, 0.3, 12, 28);
const ICING = new THREE.TorusGeometry(0.62, 0.31, 10, 28);
const PASTEL_BRICK = new THREE.Color(2.7, 1.75, 2.05);

const punkAndVinyl = (x: number, y: number, z: number, part: string) =>
  (x > 7.5 && x < 13.6 && y > (part === 'set-iron' ? 3.3 : 3.95) && y < 9.9 && z > -16.6 && z < -14.2) ||
  (Math.hypot(x + 10.84, y - 6.95) < 2.95 && z > -16.62 && z < -15.2);

function doughnut(kit: StreetKit) {
  kit.at(-3.35, 4.78, -9.75, 0.16, () => {
    kit.shape(DOUGH, 'solid', 0xe9b46c, [0, 0, -0.04], [1, 1, 1]);
    kit.shape(ICING, 'solid', 0xff6fb2, [0, 0, 0.06], [1, 1, 0.95]);
    for (let i = 0; i < 34; i++) {
      const [round, tube] = [i * 2.4, -0.7 + ((i * 5) % 9) * 0.19];
      const out = 0.62 + Math.sin(tube) * 0.31;
      kit.slab(
        'trim',
        SWEETS[(i + 2) % SWEETS.length],
        [Math.cos(round) * out, Math.sin(round) * out, 0.06 + Math.cos(tube) * 0.3],
        [0.13, 0.04, 0.04],
        [0, 0, i * 1.7]
      );
    }
  });
}

function flossAndLollies(kit: StreetKit) {
  kit.at(3.55, 3.88, -9.8, 0, () => {
    kit.rod('solid', 0xfffaf2, [0, 0, 0], [0.1, 1, 0], 0.07);
    for (let i = 0; i < 16; i++) {
      const [angle, up] = [i * 2.4, i / 15];
      const r = 0.34 * Math.sin(0.5 + up * 2.2);
      kit.clump(
        'solid',
        [0xffa9d2, 0xffc4e0, 0xff93c6][i % 3],
        [0.1 + Math.cos(angle) * r, 0.62 + up * 1.05, Math.sin(angle) * r],
        [0.34, 0.27, 0.32],
        i
      );
    }
  });
  lollipop(kit, [4.75, 3.86, -9.8], 0.5, [0xff3f94, 0xffffff]);
  lollipop(kit, [5.35, 3.86, -9.85], 0.38, [0x7fd8ff, 0xffffff]);
}

export const camdenMarket: Restyle = {
  signs: SIGNS,
  atlas: [1024, 512],
  hour: 'dusk',
  paint: (colour, { name, ground, pictured }) => {
    if (/wall/.test(name)) colour.lerp(PASTEL_BRICK, 0.55);
    else if (ground && pictured) colour.multiplyScalar(1.7);
  },
  *add(stage) {
    const { kit, london, fine, quality, onTick } = stage;
    clearOut(london, punkAndVinyl);
    yield;
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('camden-stick') !== undefined);
    relight(london, ({ colour, z }) => (z < -16 && z > -31 ? 0xffd0e2 : colour));
    mirrorBall(stage);
    giantSkate(stage);
    yield;
    rollerRink(stage);
    doughnut(kit);
    flossAndLollies(kit);
    heart(kit, [0, 6.95, -15.9], 1.25, 0xff3f94);
    yield;
    if (!fine) return;
    onTick(
      bystanders(london, {
        seed: 1978,
        quality,
        wardrobe: 'barbie',
        ground: 0.069,
        people: [
          {
            at: [0, -11.75],
            yaw: 0,
            act: 'chat',
            wears: { cut: 'jacket', coat: 0xffe27a, shirt: 0xff3f94, trim: 0xff3f94 },
          },
          { at: [-4.75, -8.55], yaw: 2.2, act: 'chat', woman: true },
          { at: [4.7, -8.6], yaw: -2.2, act: 'wait' },
        ],
      })
    );
  },
};
