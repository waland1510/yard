import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { HEART } from '../confections';
import type { Restyle, Stage } from '../world-set';
import { rosyStone } from './daylight';
import { bow } from './ribbon-bow';
import { penguins, ribbons, tutu } from './somerset-house-dancers';
import { snowGlobe } from './somerset-house-globe';
import { plaque } from './somerset-house-sign';

const NEEDLES = new THREE.Color(3.4, 1, 2.2);
const PINE = new THREE.Color(0xff8fc2);
const BOARDS = 14.1;
const hsl = { h: 0, s: 0, l: 0 };
const FIR = { z: -28.42, high: 12.7, wide: 4.3, front: -24.55 };
const BOWS: readonly (readonly [turn: number, up: number])[] = [
  [-0.62, 0.16],
  [0.02, 0.2],
  [0.66, 0.14],
  [-0.4, 0.36],
  [0.42, 0.39],
  [-0.05, 0.53],
  [0.5, 0.62],
  [-0.45, 0.68],
];

function dressFir({ kit }: Stage) {
  for (const [turn, up] of BOWS) {
    const r = FIR.wide * (1 - up) ** 0.9 + 0.1;
    const z = Math.min(FIR.front, FIR.z + r * Math.cos(turn) + 0.25);
    kit.at(r * Math.sin(turn) * 1.05, up * FIR.high, z, turn * 0.6, () =>
      bow(kit, [0, 0, 0], 1.35 - up * 0.5, 0xfff2f7)
    );
  }
}

export const somersetHouse: Restyle = {
  paint: (colour, part) => {
    if (part.name === 'grove-leaves') colour.lerp(NEEDLES, 0.86);
    else {
      const { h, s, l } = colour.getHSL(hsl, THREE.SRGBColorSpace);
      if (h > 0.2 && h < 0.5 && s > 0.12) colour.copy(PINE).multiplyScalar(0.55 + l * 0.9);
    }
    rosyStone(colour, part);
  },
  hour: 'dusk',
  add: (stage) => {
    const { kit, london, keep } = stage;
    snowGlobe(stage);
    ribbons(stage);
    tutu(stage);
    penguins(stage);
    dressFir(stage);

    const sign = keep(paintTexture(1024, 144, (ctx) => plaque(ctx, null, 1024, 144)));
    london.traverse((part) => {
      if (part.name !== 'rink-sign' || !(part instanceof THREE.Mesh)) return;
      part.material.map = sign;
      part.position.x = Math.sign(part.position.x) * BOARDS;
    });
    for (const side of [-1, 1])
      for (const end of [-1, 1])
        kit.shape(HEART, 'trim', 0xffb83c, [side * BOARDS + end * 3.15, 0.62, -24.5], [0.62, 0.62, 0.7]);
  },
};
