import * as THREE from 'three';
import type { Move } from '../stagecraft/piccadilly-circus-living';
import type { ScenePart, ScentPart, ShoePart } from './piccadilly-circus-adverts';

type Mover<Name> = (name: Name, move: Move) => void;

const { smoothstep, lerp } = THREE.MathUtils;
const FLOOR = 1.9;

export function dreamHouse(move: Mover<ScenePart>) {
  return (t: number) => {
    move('sun', { turn: t * 0.12, y: 0.12 * Math.sin(t * 0.7) });
    move('cloud', { x: ((t * 0.35 + 9) % 19) - 9.5 });
    move('cloud2', { x: 9.5 - ((t * 0.24 + 3) % 19), wide: 0.7, tall: 0.7 });
    const ride = (t * 0.16 + 0.55) % 4;
    const storey = Math.floor(ride) + smoothstep(ride % 1, 0.35, 0.95);
    move('lift', { y: FLOOR * (2 - Math.abs(storey - 2)) });
    const drive = (t * 0.075 + 0.62) % 1;
    move('car', { x: lerp(-9.6, 9.6, drive), y: 0.04 * Math.abs(Math.sin(t * 7)) });
  };
}

export function pinkMist(move: Mover<ScentPart>) {
  return (t: number) => {
    const press = Math.max(0, Math.sin(t * 1.5)) ** 3;
    move('squeeze', { wide: 1 - 0.16 * press, tall: 1 + 0.1 * press });
    move('bottle', { turn: 0.03 * Math.sin(t * 1.5), tall: 1 + 0.02 * press });
    for (const [i, name] of (['puff1', 'puff2', 'puff3', 'puff4'] as const).entries()) {
      const rise = (t * 0.24 + i / 4 + 0.1) % 1;
      const size = Math.sin(rise * Math.PI) * (0.5 + rise * 0.8);
      move(name, {
        x: -rise * 4.2,
        y: rise * 2.6 + 0.4 * Math.sin(i * 2 + t),
        turn: 0.3 * Math.sin(t + i),
        wide: size,
        tall: size,
      });
    }
  };
}

export function tapping(move: Mover<ShoePart>) {
  return (t: number) => {
    move('left', { turn: 0.16 * Math.max(0, Math.sin(t * 4)) });
    move('right', { turn: 0.16 * Math.max(0, Math.sin(t * 4 + Math.PI)) });
    for (const [i, name] of (['star1', 'star2', 'star3'] as const).entries()) {
      const size = 0.35 + 0.9 * Math.max(0, Math.sin(t * 2.1 + i * 2.1));
      move(name, { turn: t * 0.6 + i, wide: size, tall: size });
    }
  };
}
