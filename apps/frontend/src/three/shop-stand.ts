import * as THREE from 'three';
import { DISC, DRUM } from './front-shapes';
import type { Point, Shade, StreetKit } from './street-kit';

/** A display stands on y = 0 between the back of the window at z = 0 and the glass. */
export interface Stand {
  kit: StreetKit;
  rng: () => number;
  width: number;
  height: number;
  depth: number;
}

export const CLOTH = [0xa8473d, 0x355f6b, 0xc79a4a, 0x424d78, 0x6f8052, 0x7a3f58, 0xd8ccb0, 0x2e2c33];
export const [WOOD, PALE, BRASS, DARK] = [0x5d3e29, 0xe9e3d5, 0xa98948, 0x1c191b];
export const HOOP = new THREE.TorusGeometry(1, 0.1, 3, 11);

export function disc(kit: StreetKit, colour: Shade, [x, y, z]: Point, radius: number, tall: number): void {
  kit.shape(DRUM, 'ware', colour, [x, y, z], [radius, tall, radius]);
  kit.shape(DISC, 'ware', colour, [x, y + tall, z], [radius, radius, 1], [-Math.PI / 2, 0, 0]);
}

export function* along({ width, rng }: Stand, every: number, margin = 0.2): Generator<readonly [number, number]> {
  const room = width - margin * 2;
  const count = Math.max(1, Math.round(room / every));
  for (let i = 0; i < count; i++) yield [((i + 0.5) / count - 0.5) * room + (rng() - 0.5) * every * 0.12, i];
}

export function shelf({ kit, width }: Stand, y: number, z: number, deep = 0.24, colour: Shade = WOOD): void {
  kit.box('ware', colour, [0, y - 0.03, z], [width - 0.04, 0.03, deep]);
}

export function steppedStand({ kit, width, depth }: Stand, colour: Shade): void {
  kit.box('ware', colour, [0, 0, depth * 0.3], [width - 0.1, 0.34, depth * 0.5]);
}
