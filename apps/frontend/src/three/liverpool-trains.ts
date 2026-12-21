import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ARRIVAL_INTERVAL, BRAKE_SECONDS, platformDistance, platformPhase } from '../core/rail-timing';
import { landmarkDetails } from './landmark-details';

// Each track fans out behind the buffers, exposing the carriage windows as the cab rolls in.
export function liverpoolTrains(group: THREE.Group) {
  const navy = new THREE.MeshStandardMaterial({ color: 0x172443 });
  const scarlet = new THREE.MeshStandardMaterial({ color: 0xb81931 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x102139, metalness: 0.26, roughness: 0.18 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf6efdf });
  const steel = new THREE.MeshStandardMaterial({ color: 0x626579, metalness: 0.52, roughness: 0.32 });
  const black = new THREE.MeshStandardMaterial({ color: 0x12121e });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xffaf09, emissive: 0x712802 });
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.94, 1.17, 0.54) });
  const arriving = new THREE.Color(6, 5.5, 3.7),
    leaving = new THREE.Color(4, 0.015, 0.009);
  const puff = new THREE.Vector2();
  const lens = new THREE.SphereGeometry(1, 12, 8);
  const body = new RoundedBoxGeometry(3.55, 3.86, 13, 3, 0.41);
  const face = new RoundedBoxGeometry(3.51, 3.63, 0.72, 3, 0.33);
  const screen = new RoundedBoxGeometry(3.08, 1.56, 0.21, 2, 0.102);
  const axle = new THREE.CylinderGeometry(0.39, 0.39, 2.99, 12).rotateZ(Math.PI / 2);
  const trains = ([-1, 1] as const).map((side) => {
    const headlight = new THREE.MeshBasicMaterial({ color: arriving });
    const line = new THREE.Group();
    line.position.set(side * 2.58, 0.92, -25.72);
    line.rotation.y = -side * 0.446;
    group.add(line);
    const rails = landmarkDetails();
    for (const x of [-0.94, 0.94]) {
      rails.block(steel, x, 0.09, -16, 0.16, 0.19, 34);
      rails.block(black, x, 0.42, 1.25, 0.15, 0.76, 0.19);
    }
    rails.block(scarlet, 0, 0.82, 1.25, 2.47, 0.18, 0.14);
    rails.block(cream, 0, 0.82, 1.34, 1.24, 0.18, 0.07);
    for (let i = 0; i < 32; i++) rails.block(black, 0, 0.02, -i, 2.6, 0.08, 0.21);
    rails.addTo(line);

    const cab = new THREE.Group();
    cab.name = side < 0 ? 'stansted-express' : 'city-train';
    line.add(cab);
    const { block, cube, addTo } = landmarkDetails();
    const paint = side < 0 ? scarlet : navy;
    for (const z of [-6.7, -20.4]) {
      block(cream, 0, 2.57, z, 1, 1, 1, 0, body);
      block(steel, 0, 4.48, z, 2.72, 0.17, 11.82);
      block(black, 0, 0.61, z, 2.74, 0.67, 12.68);
      for (const dz of [-5, -4, 4, 5]) block(black, 0, 0.44, z + dz, 1, 1, 1, 0, axle);
      for (const flank of [-1, 1]) {
        block(paint, flank * 1.774, 1.22, z, 0.046, 0.62, 12.42);
        block(glass, flank * 1.774, 2.89, z, 0.055, 1.75, 12.48);
        for (let i = -3; i <= 3; i++) {
          const x = flank * 1.815;
          if (Math.abs(i) === 2) {
            block(paint, x, 2.45, z + i * 1.71, 0.041, 3.22, 1.63);
            for (const dz of [-0.37, 0.37]) block(lit, x * 1.013, 2.98, z + i * 1.71 + dz, 0.035, 1.01, 0.48);
          } else {
            block(lit, x, 2.89, z + i * 1.71, 0.032, 1.29, 1.49);
            block(black, x * 1.014, 2.89, z + i * 1.71, 0.03, 1.29, 0.062);
          }
        }
      }
    }
    block(black, 0, 2.48, -13.55, 3.16, 3.39, 0.82);
    block(paint, 0, 2.6, -0.24, 1, 1, 1, 0, face);
    block(yellow, 0, 2.34, -0.1, 0.91, 0.92, 0.96, 0, face);
    block(black, 0, 3.99, 0.166, 1.63, 0.25, 0.088);
    for (let i = -5; i <= 5; i++) {
      block(lit, i * 0.123, 4, 0.217, 0.084, 0.096, 0.019);
    }
    block(glass, 0, 2.99, 0.27, 1, 1, 1, 0, screen);
    block(black, 0, 2.96, 0.397, 0.09, 1.58, 0.065);
    block(black, 0, 1.53, 0.26, 3.07, 0.69, 0.18);
    block(black, 0, 0.89, 0.34, 1.28, 0.53, 0.47);
    block(steel, 0, 0.84, 0.63, 0.45, 0.32, 0.19);
    for (const side of [-1, 1]) {
      block(steel, side * 0.76, 2.54, 0.398, 1.08, 0.042, 0.035, 0, cube, side * 0.25);
      block(headlight, side * 1.14, 1.53, 0.38, 0.18, 0.18, 0.081, 0, lens);
      block(lit, side * 0.79, 1.53, 0.38, 0.087, 0.087, 0.048, 0, lens);
    }
    block(headlight, 0, 4.24, 0.12, 0.114, 0.114, 0.067, 0, lens);
    addTo(cab);
    const beam = new THREE.PointLight(0xffddab, 9, 6);
    beam.position.set(0, 1.42, 1.56);
    cab.add(beam);
    const platform = side < 0 ? 0 : 1;
    return (seconds: number) => {
      const phase = platformPhase(seconds, platform);
      cab.position.z = -platformDistance(phase);
      const departing = phase > ARRIVAL_INTERVAL + BRAKE_SECONDS - 0.7;
      headlight.color.copy(departing ? leaving : arriving);
      beam.intensity = departing ? 0 : 9;
      const age = phase - BRAKE_SECONDS;
      puff.setComponent(platform, age < 0 ? 0 : Math.min(1, age * 7) * Math.exp(-age * 1.21));
    };
  });
  return {
    puff,
    tick(seconds: number) {
      for (const move of trains) move(seconds);
    },
  };
}
