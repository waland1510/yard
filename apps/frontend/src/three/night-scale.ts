import * as THREE from 'three';
import { getNode } from '../core/map-data';

export const CITY_HAZE_RANGE: readonly [number, number] = [26, 112];

const BOARD_CENTRE = { x: 600, y: 430 };
const BOARD_SCALE = 0.1;

export function cityPosition(nodeId: number, height = 0): THREE.Vector3 {
  const node = getNode(nodeId) ?? BOARD_CENTRE;
  return new THREE.Vector3((node.x - BOARD_CENTRE.x) * BOARD_SCALE, height, (node.y - BOARD_CENTRE.y) * BOARD_SCALE);
}

/** Materials that fade have to call their range `hazeRange` or `tallRange`, so that `seeFurther` finds it. */
export const hazeUniforms = (haze: number, range = CITY_HAZE_RANGE) => ({
  haze: { value: new THREE.Color(haze) },
  hazeRange: { value: new THREE.Vector2(...range) },
});
