import * as THREE from 'three';
import type { Move } from '../stagecraft/piccadilly-circus-living';
import type { OmenPart } from './piccadilly-circus-omen';
import type { PortraitPart } from './piccadilly-circus-portrait';

type Mover<Name> = (name: Name, move: Move) => void;

const { smoothstep, lerp } = THREE.MathUtils;
const during = (t: number, from: number, to: number) => t >= from && t < to;
const shown = (yes: boolean): Move => (yes ? {} : { wide: 0 });

/** She has a great deal to say. He wakes once a round, agrees, and nods off again. */
export function quarrel(move: Mover<PortraitPart>) {
  return (t: number) => {
    const at = (t + 1) % 26;
    const talking = during(at, 3, 8) || during(at, 11, 16.4);
    const cross = during(at, 14, 17);
    const her = { turn: 0.03 * Math.sin(t * 0.9) + (talking ? 0.045 * Math.sin(t * 6.1) : 0) + (cross ? -0.09 : 0) };
    const glance = talking || cross ? 0.09 : 0.075 * Math.sin(t * 0.55);
    move('ladyHead', her);
    move('ladyEyes', { ...her, x: glance });
    move('ladyLids', { ...her, ...shown(at % 4.3 < 0.16) });
    move('ladyMouth', { ...her, ...shown(talking && Math.sin(t * 13) + Math.sin(t * 7.7) > -0.2) });

    const awake = smoothstep(at, 16.2, 16.5) * (1 - smoothstep(at, 21, 23));
    const breath = Math.sin(t * 1.7);
    const him = { turn: lerp(-0.2 + 0.03 * breath, 0.04 * Math.sin(t * 5), awake), y: 0.1 * awake };
    move('lordHead', him);
    move('lordEyes', { ...him, x: -0.08 + 0.1 * Math.sin(t * 2.3) });
    move('lordLids', { ...him, ...shown(awake < 0.8 || during(at, 18.6, 18.8)) });
    move('moustache', { ...him, y: him.y + 0.05 * (1 - awake) * (breath + 1) });
    move('lordBody', { tall: 1 + 0.012 * breath });
    for (const [i, name] of (['snore1', 'snore2', 'snore3'] as const).entries()) {
      const rise = (t * 0.22 + i / 3 + 0.2) % 1;
      const size = (1 - awake) * Math.sin(rise * Math.PI) * (0.6 + rise * 0.8);
      move(name, {
        x: -rise * 1.5 + 0.2 * Math.sin(t + i * 2),
        y: rise * 2.2,
        turn: 0.2 * Math.sin(t * 1.3 + i),
        wide: size,
        tall: size,
      });
    }
    move('puffin', { turn: Math.round(Math.sin(t * 0.9)) * 0.09, wide: Math.sin(t * 0.31) > -0.2 ? 1 : -1 });
  };
}

/** Mr X tips his hat to the reader and leaves the photograph, with the law close behind. */
export function chase(move: Mover<OmenPart>) {
  return (t: number) => {
    const at = (t + 4.4) % 18;
    const walk = at < 6 ? lerp(-6.2, 0, smoothstep(at, 0, 3.4)) : lerp(0, 6.6, smoothstep(at, 6, 8));
    const hop = Math.abs(Math.sin(t * (at < 6 ? 5 : 11))) * (during(at, 3.4, 6) ? 0 : 0.12);
    const tip = Math.sin(smoothstep(at, 3.8, 5.6) * Math.PI);
    move('thief', { x: walk, y: hop, turn: at > 6 ? -0.12 : 0 });
    move('hat', { x: walk + tip * 0.42, y: hop + tip * 0.55, turn: -tip * 0.5 });
    move('constable', {
      x: lerp(-7, 7, smoothstep(at, 7, 11)),
      y: Math.abs(Math.sin(t * 9)) * 0.14,
      turn: -0.1 + 0.05 * Math.sin(t * 9),
    });
    if (during(at, 12, 18)) {
      const peep = Math.sin(smoothstep(at, 12.4, 16.8) * Math.PI);
      move('hat', { x: 2.6, y: lerp(-3.3, -2, peep), turn: 0.1 * Math.sin(t * 3) });
      move('thief', { x: 2.6, y: lerp(-3.9, -2.6, peep) });
    }
    move('vanished', shown(at < 9));
    move('everywhere', shown(at >= 9));
    const flicker = 0.92 + 0.08 * Math.sin(t * 17) * Math.sin(t * 5);
    move('lamp', { wide: flicker, tall: flicker });
  };
}

export function catNaps(move: Mover<OmenPart>) {
  return (t: number) => {
    move('tail', { turn: 0.3 * Math.sin(t * 1.6) });
    move('cat', { tall: 1 + 0.02 * Math.sin(t * 1.8) });
    move('eyes', shown((t + 2) % 11 < 3));
  };
}
