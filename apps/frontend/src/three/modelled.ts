import type * as THREE from 'three';
import { StreetKit } from './street-kit';

/** One shape out of everything drawn on the `solid` layer, for things that move or repeat. */
export function modelled(draw: (kit: StreetKit) => void): THREE.BufferGeometry {
  const kit = new StreetKit();
  draw(kit);
  return kit.layer('solid').geometry();
}
