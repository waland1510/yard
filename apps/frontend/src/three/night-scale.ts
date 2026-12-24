import * as THREE from 'three';
import { getNode } from '../core/map-data';

export const NIGHT_HAZE = 0x2b2553;
export const CITY_HAZE_RANGE: readonly [number, number] = [26, 112];

const BOARD_CENTRE = { x: 600, y: 430 };
const BOARD_SCALE = 0.1;

export function cityPosition(nodeId: number, height = 0): THREE.Vector3 {
  const node = getNode(nodeId) ?? BOARD_CENTRE;
  return new THREE.Vector3((node.x - BOARD_CENTRE.x) * BOARD_SCALE, height, (node.y - BOARD_CENTRE.y) * BOARD_SCALE);
}

export const hazeUniforms = () => ({
  haze: { value: new THREE.Color(NIGHT_HAZE) },
  hazeRange: { value: new THREE.Vector2(...CITY_HAZE_RANGE) },
});
