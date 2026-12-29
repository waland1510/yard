import * as THREE from 'three';
import { nameBoard } from '../name-board';
import { CABINS, calmRiver, regild } from '../stagecraft/waterloo-wheel';
import type { Restyle } from '../world-set';
import { daylight, SEASIDE } from './daylight';
import { DECK, type PierPlan, seasidePier } from './waterloo-pier';
import { carousel } from './waterloo-rides';
import { swanBoats } from './waterloo-swans';
import { sweetWheel } from './waterloo-wheel';

const PLAN: PierPlan = { carousel: [-11.2, -30.6], lighthouse: [18, -33], gate: 1.6 };
const STRIPES = [new THREE.Color(0xff6fae), new THREE.Color(0xfff6f0)];
const SPOKES = new THREE.Color(0xffc4dd);

const candy = (colour: THREE.Color, { x, y }: THREE.Vector3, glows: boolean) => {
  if (glows) colour.set(0xfff0d8).multiplyScalar(1.2);
  else if (Math.hypot(x, y) < 12.2) colour.copy(SPOKES);
  else colour.copy(STRIPES[Math.floor(((Math.atan2(y, x) / Math.PI + 1) / 2) * 48) % 2]);
};

export const waterloo: Restyle = {
  without: [...CABINS, 'river-clipper', 'evening-launch'],
  *add({ kit, atlas, group, london, fine, onTick }) {
    if (!fine) daylight(london, 'thames', SEASIDE);
    regild(london, candy, 0x2a0a18);
    onTick(calmRiver(london));
    const name = atlas.cell(
      'name',
      500,
      76,
      nameBoard({
        text: '♥ Waterloo Pier ♥',
        field: '#ff5fa8',
        ink: '#fffaf4',
        font: 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive',
        size: 0.86,
        glow: 0.5,
      })
    );
    yield;
    seasidePier(kit, name, PLAN);
    yield;
    const [x, z] = PLAN.carousel;
    onTick(carousel(group, [x, DECK, z], fine));
    onTick(sweetWheel(group, fine));
    onTick(swanBoats(group, fine ? 5 : 4, fine));
  },
};
