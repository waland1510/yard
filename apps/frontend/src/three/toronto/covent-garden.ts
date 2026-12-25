import * as THREE from 'three';
import { CONE } from '../front-shapes';
import { cutLetters } from '../raised-word';
import { clearOut, sendHome } from '../stagecraft/camden-market-tools';
import { type StreetKit, tinted } from '../street-kit';
import type { Restyle } from '../world-set';
import { baconStall, showpiece } from './covent-garden-bacon';
import { BRICK, plainWhite } from './pieces';
import { lamplit, notice, shopBoard } from './signs';

const STONE = 0xc9bca6;
const GABLE = { z: -19.9, half: 9.4, eaves: 11.4, top: 17.6, arch: 6.1, spring: 6.39 };

const gilded = (text: string) =>
  cutLetters({
    text,
    face: '#f0cd80',
    edge: '#5a3d16',
    font: '700 {} Georgia, "Times New Roman", serif',
    glow: 0.55,
  });

/** The brick front of the market hall, built round London's iron arch. */
function brickFront(kit: StreetKit) {
  const { z, half, eaves, top, arch, spring } = GABLE;
  const steps = kit.fine ? 32 : 18;
  const roof = (x: number) => top - (Math.abs(x) / half) * (top - eaves);
  const foot = (x: number) => (Math.abs(x) < arch ? spring + Math.sqrt(arch ** 2 - x ** 2) : 7);
  kit.at(0, 0, z, 0, () => {
    for (let i = 0; i < steps; i++) {
      const [a, b] = [i / steps, (i + 1) / steps].map((t) => (t * 2 - 1) * half);
      kit.outline('wall', BRICK, [
        [a, foot(a)],
        [b, foot(b)],
        [b, roof(b)],
        [a, roof(a)],
      ]);
    }
    const slope = Math.atan2(top - eaves, half);
    const long = Math.hypot(half, top - eaves) + 0.4;
    for (const side of [-1, 1]) {
      kit.slab(
        'trim',
        STONE,
        [(side * half) / 2, (top + eaves) / 2 + 0.12, 0],
        [long, 0.42, 0.7],
        [0, 0, -side * slope]
      );
      kit.sheet(
        'trim',
        0x4c5257,
        side < 0 ? [-half, eaves, 0] : [0, top, 0],
        [half, -side * (top - eaves), 0],
        [0, 0, -11]
      );
      kit.box('wall', tinted(BRICK, 0.92), [side * half, 7, -0.1], [1.3, 5.6, 1.1]);
      kit.box('trim', STONE, [side * half, 12.6, -0.1], [1.6, 0.3, 1.4]);
      kit.shape(CONE, 'trim', 0x4f8a78, [side * half, 12.9, -0.1], [0.9, 1.7, 0.9]);
    }
    for (let i = 0; i <= 12; i++) {
      const angle = (i / 12) * Math.PI;
      const [x, y] = [Math.cos(angle) * (arch + 0.28), spring + Math.sin(angle) * (arch + 0.28)];
      if (y > 7) kit.slab('trim', STONE, [x, y, 0.06], [0.62, 0.42, 0.2], [0, 0, angle]);
    }
  });
}

export const coventGarden: Restyle = {
  signs: {
    name: gilded('ST. LAWRENCE MARKET'),
    apples: gilded('PEAMEAL BACON'),
    flowers: gilded('MORE BACON'),
    prices: notice({ title: 'TODAY', lines: ['bacon', 'bacon', 'mustard'] }),
  },
  add: ({ kit, atlas, london }) => {
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('juggling-orb') !== undefined);
    clearOut(
      london,
      (x, y, z) => y > 0.1 && y < 3.3 && Math.abs(x) > 4.3 && Math.abs(x) < 9.7 && z > -13.6 && z < -9.3
    );
    const onTime = atlas.cell('on-time', 480, 76, shopBoard('THE BACON IS ON TIME', '#7d1f26', '#ffe6b8', 0.9));
    const bare = atlas.cell('white', 16, 16, plainWhite);
    const menu = atlas.cell('menu', 330, 62, shopBoard('PEAMEAL ON A BUN', '#7d1f26', '#ffe6b8', 0.9));
    const proof = atlas.cell(
      'proof',
      330,
      100,
      lamplit(notice({ lines: ['IT CAME WHEN', 'WE ASKED'], field: '#7d1f26', ink: '#ffe6b8' }))
    );
    brickFront(kit);
    kit.box('solid', 0x2a1416, [0, 13.2, GABLE.z + 0.05], [8.1, 1.42, 0.2]);
    kit.pane(onTime, 0, 13.28, GABLE.z + 0.17, 7.9, 1.25);
    for (const side of [-1, 1]) baconStall(kit, menu, bare, [side * 6.7, 0.07, -11.6], -side * 0.22);
    showpiece(kit, proof, [0, 0.07, -9.7]);
  },
};
