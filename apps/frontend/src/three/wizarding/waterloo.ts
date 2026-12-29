import type * as THREE from 'three';
import { broomRider, owls } from '../enchantments';
import { nameBoard } from '../name-board';
import { CABINS, calmRiver, regild } from '../stagecraft/waterloo-wheel';
import { QUAY } from '../thames';
import { pillarMount, spyglass } from '../wizard-optics';
import type { Restyle } from '../world-set';
import { lanternBoats } from './waterloo-boats';
import { orbitTracks, orrery, starMap } from './waterloo-orrery';

const brass = (colour: THREE.Color, _: THREE.Vector3, glows: boolean) => {
  const strength = Math.max(colour.r, colour.g, colour.b);
  if (glows) colour.setRGB(1.15, 0.62, 0.2);
  else colour.setRGB(strength * 0.95, strength * 0.6, strength * 0.2);
};

export const waterloo: Restyle = {
  without: [...CABINS, 'river-clipper', 'evening-launch'],
  *add({ kit, atlas, group, london, fine, onTick, keep }) {
    regild(london, brass, 0x52340f);
    onTick(calmRiver(london));
    orbitTracks(kit);
    starMap(kit);
    kit.at(0, 1.26, -QUAY - 0.05, Math.PI - 0.95, () => {
      const [, held] = spyglass(kit, { eye: [0, 0.42, -0.72], end: [0, 0.98, 0.78] });
      pillarMount(kit, [0, 0, -0.03], held, 0);
    });
    yield;
    onTick(orrery(group, fine, keep));
    yield;
    onTick(lanternBoats(group, fine ? 9 : 6, fine));
    const name = atlas.cell(
      'name',
      500,
      74,
      nameBoard({
        text: 'THE WATERLOO ORRERY',
        field: '#1c1430',
        ink: '#f6d792',
        edge: '#b98a44',
        font: '700 {} Georgia, serif',
        size: 0.56,
      })
    );
    kit.box('trim', 0x6e4a22, [-1.45, 3.42, -42.5], [13.4, 2, 0.24]);
    kit.pane(name, -1.45, 3.52, -42.36, 13, 1.8);
    onTick(
      owls(
        group,
        [
          { centre: [-19, 15, -36], radius: 8, speed: 3 },
          { centre: [17, 21, -38], radius: 8, speed: -3.4, from: 2 },
        ],
        fine
      )
    );
    onTick(broomRider(group, { centre: [4, 23, -40], radius: 17, speed: 6.5, from: 3 }, 0x4a1d2c, 0xd9a648, fine));
  },
};
