import * as THREE from 'three';
import { owls } from '../enchantments';
import { around, awning, curvedSign } from '../stagecraft/oxford-circus-corner';
import { paintedFront } from '../stagecraft/oxford-circus-facade';
import { relit } from '../stagecraft/piccadilly-circus-plan';
import { lit, type StreetKit } from '../street-kit';
import { cask } from '../wizard-props';
import type { Restyle } from '../world-set';
import { BACKS, jokeBoard, jokersBoard, WINDOWS } from './oxford-circus-art';
import { fireworks, sparkle } from './oxford-circus-fireworks';
import { jackInTheBox } from './oxford-circus-jack';
import { showOff } from './oxford-circus-show';
import { trickster } from './oxford-circus-trickster';
import { HARLEQUIN, rocket, showcase } from './oxford-circus-window';

const [PLUM, SEA, CREAM] = [0x5b2b78, 0x2f8f7a, 0xf6e3b8];
const SEAT = { y: 12.95, z: -16.8, size: 0.71 };
/** Where the pavement is narrow, a deeper case stands in the way of the walkers. */
const BAYS = [
  { deep: 0.52, goods: [0, 1] },
  { deep: 0.42, goods: [2, 2] },
  { deep: 0.2, goods: [0, 0] },
] as const;

/** A cask of rockets that nobody has told not to go off. */
function rocketCask(kit: StreetKit, x: number, z: number) {
  cask(kit, [x, 0.06, z], 1.15, 0x8a5a34);
  for (let i = 0; i < 9; i++) {
    const [a, r] = [i * 2.4, 0.1 + (i % 3) * 0.11];
    const [dx, dz] = [Math.cos(a) * r, Math.sin(a) * r];
    const tall = 0.52 + (i % 3) * 0.05;
    rocket(kit, [x + dx, 0.9, z + dz], [dx * 0.9, 1, dz * 0.9], [0.62 + (i % 4) * 0.13, tall], HARLEQUIN[i % 4]);
  }
}

const PENNANT = new THREE.BufferGeometry().setAttribute(
  'position',
  new THREE.Float32BufferAttribute([-1, 0, 0, 0, -1, 0, 1, 0, 0, 1, 0, 0, 0, -1, 0, -1, 0, 0], 3)
);
PENNANT.computeVertexNormals();

function bunting(kit: StreetKit) {
  const [swags, flags] = [7, kit.fine ? 9 : 4];
  for (let s = 0; s < swags; s++)
    for (let i = 0; i < flags; i++) {
      const t = (i + 0.5) / flags;
      const y = 12.3 - Math.sin(t * Math.PI) * 0.75;
      around(kit, ((s + t) / swags - 0.5) * 1.5, 1, () =>
        kit.shape(PENNANT, 'trim', HARLEQUIN[(s + i) % 4], [0, y, 0], [0.24, 0.62, 1])
      );
    }
}

export const oxfordCircus: Restyle = {
  paint: (colour, { glows }) => {
    const pink = colour.r > colour.g * 6;
    const blue = colour.b > colour.g * 1.2 && colour.b > colour.r;
    if (glows && (pink || blue)) colour.copy(lit(0xffb04a, 2.4));
  },
  without: [
    'oxford-painted-front',
    'oxford-ribbon',
    'oxford-searchlight',
    'neon-reflection',
    'oxford-shop-name',
    'oxford-marquee',
    'cross-traffic',
    'cross-traffic-lamps',
  ],
  atlas: [1624, 660],
  *add(stage) {
    const { kit, atlas, group, london, fine, onTick, keep } = stage;
    relit(london, [0xffb45e, 0xff9a48]);
    if (!fine)
      keep(
        paintedFront(group, {
          stone: '#6a5b66',
          shade: '#3f3444',
          frame: '#2a1c22',
          glass: ['#ffd488', '#e08a3c'],
          door: '#4a2420',
        })
      );
    curvedSign(kit, atlas.cell('name', 1600, 208, jokersBoard), { out: 0.3, span: 1.5, y: 4.98, height: 2.98 });
    curvedSign(kit, atlas.cell('marquee', 720, 92, jokeBoard('JOKES · TRICKS · REGRETS', '#5a1a26', 0.62)), {
      out: 1.7,
      span: 0.448,
      y: 3.2,
      height: 0.95,
    });
    yield;
    const names = [
      atlas.cell('left', 400, 72, jokeBoard('FIZZBANGS', '#5b2b78', 0.7)),
      atlas.cell('right', 400, 72, jokeBoard('FALSE NOSES', '#1f6a5a', 0.7)),
    ];
    const windows = (fine ? BACKS : WINDOWS).map((paint, i) => atlas.cell(`window-${i}`, 260, 300, paint));
    yield;
    for (const [i, side] of [-1, 1].entries()) {
      curvedSign(kit, names[i], { out: 0.24, span: 0.34, at: side * 0.51, y: 3.4, height: 0.92 });
      awning(kit, {
        from: side * 0.51 - 0.27,
        to: side * 0.51 + 0.27,
        y: 3.32,
        drop: 0.62,
        out: 1.35,
        stripes: fine ? 14 : 8,
        colours: [side < 0 ? PLUM : SEA, CREAM],
      });
      for (let bay = 0; bay < 3; bay++) {
        const { deep, goods } = BAYS[bay];
        const [at, kind] = [side * (0.208 + bay * 0.117) * (Math.PI / 2), goods[i]];
        if (fine) showcase(stage, { at, deep, kind, paint: side < 0 ? PLUM : SEA }, windows);
        else around(kit, at, 0.13, () => kit.pane(windows[kind], 0, 0.5, 0, 2.3, 2.66));
      }
      yield;
    }
    bunting(kit);
    kit.at(0, SEAT.y, SEAT.z, 0, () =>
      kit.within(new THREE.Matrix4().makeScale(SEAT.size, SEAT.size, SEAT.size), () => trickster(kit))
    );
    yield;
    onTick(showOff(group, fine, SEAT));
    onTick(fireworks(group, keep(sparkle()), [new THREE.Vector3(-11, 20.8, -25), new THREE.Vector3(11, 20.8, -25)]));
    onTick(jackInTheBox(group, kit, [4.45, 0.06, -16.75]));
    rocketCask(kit, -4.5, -16.8);
    kit.light({ colour: 0xffc27a, intensity: 1.5, reach: 12, size: 1.4 }, [0, 17, -13.5]);
    onTick(
      owls(
        group,
        [
          { centre: [0, 15.5, -20], radius: 13, speed: 3.6, from: 1 },
          { centre: [4, 10.6, -18], radius: 9.5, speed: -3, from: 4 },
        ],
        fine
      )
    );
  },
};
