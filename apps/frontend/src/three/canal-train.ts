import * as THREE from 'three';
import { landmarkDetails } from './landmark-details';

export function canalTrain(fine: boolean): THREE.Group[] {
  const carriage = new THREE.Group();
  carriage.name = 'canal-carriage';
  carriage.visible = false;
  const { block, addTo } = landmarkDetails();
  const paint = (color: number) =>
    fine
      ? new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.15 })
      : new THREE.MeshBasicMaterial({ color });
  const light = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const body = paint(fine ? 0xc3c6c8 : 0xb6b8cf);
  const stripe = paint(fine ? 0xb8501f : 0xff6d16);
  const dark = paint(fine ? 0x23272f : 0x242344);
  const under = paint(0x19152c);
  const door = paint(fine ? 0x3c6f82 : 0x68baca);
  const seats = fine ? light(1.5, 1.2, 0.84) : light(2.7, 0.85, 0.16);
  const lobby = fine ? light(1.8, 1.5, 1.1) : light(4.5, 2.21, 0.52);

  block(body, 0, 8.58, -37.4, 11.12, 2.85, 2.31);
  block(dark, 0, 9.01, -37.4, 11.16, 1.37, 2.35);
  block(stripe, 0, 8.13, -37.4, 11.2, 0.28, 2.37);
  block(under, 0, 10.02, -37.4, 10.95, 0.19, 2.27);
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.18;
    const doors = Math.abs(i) === 3;
    if (doors) block(door, x, 8.61, -36.19, 1.11, 2.53, 0.09);
    block(doors ? lobby : seats, x, 8.99, -36.12, 0.91, 1.02, 0.06);
    if (doors) block(dark, x, 8.64, -36.08, 0.072, 2.54, 0.06);
  }
  addTo(carriage);
  return [carriage, carriage.clone(), carriage.clone()];
}
