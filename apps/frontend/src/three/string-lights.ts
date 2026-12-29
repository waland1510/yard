import * as THREE from 'three';
import { cord } from './cord';
import { BULB, type Layer, type Point, type Shade, type StreetKit } from './street-kit';

const GLOBE = new THREE.SphereGeometry(1, 10, 7);
const [RUBBER, CORD] = [0x161d1a, 0x1a2420];
/** An octahedron has to be this much wider to give as much light as a globe. */
const AS_WIDE = 1.25;

interface Lamp {
  colour: Shade;
  layer?: Layer;
  /** How far it hangs under the wire. */
  drop?: number;
  size?: number;
}

/** One lamp on a string of lights: a globe in its holder from close by, a spark from afar. */
export function stringLamp(
  kit: StreetKit,
  close: boolean,
  [x, y, z]: Point,
  { colour, layer = 'glow', drop = 0, size = 0.064 }: Lamp
): void {
  const top = y - drop;
  if (drop) cord(kit, CORD, [x, y, z], [x, top, z], 0.005);
  if (!close) {
    const wide = size * AS_WIDE;
    kit.shape(BULB, layer, colour, [x, top - wide, z], [wide, wide, wide]);
    return;
  }
  kit.rod('trim', RUBBER, [x, top + 0.014, z], [x, top - 0.05, z], 0.021);
  kit.shape(GLOBE, layer, colour, [x, top - 0.04 - size, z], [size, size * 1.1, size]);
}
