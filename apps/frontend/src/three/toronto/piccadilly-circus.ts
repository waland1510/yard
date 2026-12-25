import type { UvRect } from '../mesh-batch';
import { FACETS } from '../stagecraft/piccadilly-circus-plan';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { excuses, film, holiday, perfume, phonePlan, squareName, upright, wait } from './piccadilly-circus-adverts';
import { pizzaSlice, uprightRaccoon } from './piccadilly-circus-statue';
import { DARK, STEEL, screen } from './pieces';

const OUT = 0.62;
const STATUE = { y: 4.28, z: -15.3, size: 2.5 };
const GILT = { fur: 0xe0a64a, dark: 0x33200c, pale: 0xffe6ae };

/** A steel frame standing on the roof, with a screen for its whole front. */
function signTower(kit: StreetKit, picture: UvRect, x: number) {
  const [w, foot, tall] = [3.7, 20, 7.6];
  const top = foot + tall;
  kit.at(x, 0, -26.8, x < 0 ? 0.3 : -0.3, () => {
    for (const px of [-w / 2, w / 2])
      for (const pz of [-2.4, 0]) kit.box('solid', STEEL, [px, 16, pz - 0.4], [0.2, top - 15.6, 0.2]);
    for (const y of [foot, foot + tall / 2])
      for (const side of [-1, 1])
        kit.rod('solid', STEEL, [(side * w) / 2, y, -2.8], [(side * w) / 2, y + tall / 2, -0.4], 0.07);
    screen(kit, picture, [0, foot, 0], [w - 0.2, tall]);
    kit.rod('solid', STEEL, [0, top, -0.4], [0, top + 0.8, -0.4], 0.04);
    kit.ball('pulse', 0xff5a4a, [0, top + 0.8, -0.4], [0.14, 0.14, 0.14]);
  });
}

export const piccadillyCircus: Restyle = {
  without: ['piccadilly-screen', 'winged-archer'],
  atlas: [1024, 1024],
  add: ({ kit, atlas, group, fine, onTick, keep }) => {
    const name = atlas.cell('name', 640, 212, squareName);
    const scent = atlas.cell('perfume', 340, 270, perfume);
    const tall = atlas.cell('wait', 364, 416, wait);
    const late = atlas.cell('late', 150, 326, upright('LATE', '#e4372c', '#ff9a1f'));
    const sorry = atlas.cell('sorry', 150, 326, upright('SORRY', '#12806c', '#1fb5a0'));
    const sequel = atlas.cell('film', 302, 240, film);
    const plan = atlas.cell('plan', 400, 218, phonePlan);
    const beach = atlas.cell('beach', 400, 218, holiday);

    for (const { side, x, z, yaw, middle } of FACETS)
      kit.at(x, 0, z, yaw, () => {
        kit.slab('solid', DARK, [middle, 10.4, 0.36], [side ? 10.3 : 16.6, 11.9, 0.1]);
        if (side > 0) screen(kit, tall, [middle, 4.7, OUT], [9.9, 11.3]);
        else if (side) {
          screen(kit, plan, [middle, 10.65, OUT], [9.9, 5.4]);
          screen(kit, beach, [middle, 4.7, OUT], [9.9, 5.4]);
        } else {
          screen(kit, name, [0, 10.65, OUT], [16.3, 5.4]);
          screen(kit, scent, [-4.75, 4.7, OUT], [6.8, 5.4]);
          screen(kit, sequel, [4.75, 4.7, OUT], [6.8, 5.4]);
        }
      });
    const roof = fine ? 17 : 16.55;
    kit.box('solid', DARK, [0, roof, -23.5], [15.4, 1.9, 0.3]);
    onTick(excuses(group, [0, roof + 0.15, -23.32], [15, 1.6], keep));
    signTower(kit, late, -12.6);
    signTower(kit, sorry, 12.6);
    const { y, z, size } = STATUE;
    uprightRaccoon(kit, [0, y, z], {
      size,
      coat: GILT,
      paws: [
        [-0.34, 0.98, 0.08],
        [0.2, 0.36, 0.17],
      ],
    });
    pizzaSlice(kit, [-0.34 * size, y + size, z + 0.08 * size], 0.9);
  },
};
