import * as THREE from 'three';
import { petals } from '../dream/holborn-drift';
import { isTimeFor, seasonNow } from '../foliage-season';
import { gateName } from '../stagecraft/regents-park-gate';
import type { Restyle } from '../world-set';
import { capybara } from './capybara';
import { postedSign } from './pieces';
import { rocco } from './rocco';
import { notice, shopBoard } from './signs';

const PAVEMENT = 0.07;
const hsl = { h: 0, s: 0, l: 0 };

function blossom(colour: THREE.Color, strength: number) {
  colour.getHSL(hsl, THREE.SRGBColorSpace);
  if (hsl.h > 0.16 && hsl.h < 0.8) return;
  colour.setHSL(0.92, 0.7, 0.76 + hsl.l * 0.2, THREE.SRGBColorSpace).multiplyScalar(strength);
}

/** The plain tier's crowns are nameless repeats of one shape. */
function plainBlossom(london: THREE.Group) {
  const colour = new THREE.Color();
  london.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh) || !part.instanceColor) return;
    if (!(part.geometry instanceof THREE.DodecahedronGeometry)) return;
    for (let i = 0; i < part.count; i++) {
      part.getColorAt(i, colour);
      blossom(colour, 1.1);
      part.setColorAt(i, colour);
    }
  });
}

export const regentsPark: Restyle = {
  without: ['park-name'],
  atlas: [1024, 512],
  paint: (colour, { name, ground }) => {
    if (name === 'grove-leaves' && !ground && !seasonNow()) blossom(colour, 1.9);
  },
  add: ({ kit, atlas, group, london, fine, onTick }) => {
    if (!fine && !seasonNow()) plainBlossom(london);
    gateName(kit, atlas.cell('name', 1010, 124, shopBoard('H I G H   P A R K', '#1c4a35', '#ffeec4', 0.4)));
    const bloom = atlas.cell(
      'bloom',
      420,
      240,
      notice({ title: 'PEAK BLOOM', lines: ['WAS', 'YESTERDAY'], band: '#d2447a', ink: '#3a1626' })
    );
    const wanted = atlas.cell(
      'wanted',
      360,
      240,
      notice({ title: 'ESCAPED', lines: ['2 CAPYBARAS', 'NO HURRY'], band: '#1f5d42' })
    );
    postedSign(kit, bloom, [-2.55, PAVEMENT, -8.5], [2.2, 1.26], 0.95, 0.2);
    postedSign(kit, wanted, [5.15, PAVEMENT, -9.1], [1.65, 1.1], 1.05, -0.2);

    capybara(kit, [1.35, PAVEMENT, -8.7], 1.35, -1.1, { twig: true, look: 0.35 });
    capybara(kit, [2.95, PAVEMENT, -9.2], 1.2, -1.35, { look: -0.3, stride: -0.06 });
    rocco(kit, [-6.15, 0.62, -7.95], { size: 1.05, yaw: 0.45 });
    if (isTimeFor('spring'))
      onTick(petals(group, { seed: 416, count: fine ? 90 : 36, centre: [0, 0.1, -12], size: [20, 9, 11] }));
  },
};
