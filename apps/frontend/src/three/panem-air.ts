import * as THREE from 'three';
import { CONE, RING } from './front-shapes';
import { modelled } from './modelled';
import { DOME, type Point, type StreetKit } from './street-kit';

/** One parachute's fall, over and over. */
export interface Drop {
  x: number;
  z: number;
  top: number;
  bottom: number;
  /** From top to bottom and gone. */
  seconds: number;
  /** Where in its fall it starts, 0 to 1. */
  from?: number;
  size?: number;
}

const SILVER = 0xe3e9ec;
const PLUM = 0x23242b;
const WHITE = 0xf4f1ea;

const parachute = () =>
  modelled((kit) => {
    kit.shape(DOME, 'solid', SILVER, [0, 0.62, 0], [0.62, 0.4, 0.62]);
    for (let i = 0; i < 8; i++) {
      const turn = (i / 8) * Math.PI * 2;
      const rim: Point = [Math.cos(turn) * 0.6, 0.62, Math.sin(turn) * 0.6];
      kit.rod('solid', 0xc4ccd2, rim, [0, 0.14, 0], 0.006);
      kit.ball('solid', 0xb9c3ca, [rim[0], 0.6, rim[2]], [0.13, 0.05, 0.13]);
    }
    kit.ball('solid', 0xcfd8de, [0, 0, 0], [0.15, 0.13, 0.15]);
    kit.shape(RING, 'solid', 0xd2a03c, [0, 0.01, 0], [0.152, 0.152, 0.3], [Math.PI / 2, 0, 0]);
    kit.ball('solid', 0xd2a03c, [0, 0.13, 0], [0.035, 0.035, 0.035]);
  });

const eased = (from: number, to: number, x: number) => THREE.MathUtils.smoothstep(x, from, to);

/** Gifts from the sponsors. One drawing call, however many there are. */
export function parachutes(group: THREE.Object3D, drops: readonly Drop[]) {
  const silk = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  silk.userData.surface = 'none';
  const canopies = new THREE.InstancedMesh(parachute(), silk, drops.length);
  canopies.name = 'silver-parachutes';
  canopies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  canopies.frustumCulled = false;
  group.add(canopies);
  const one = new THREE.Object3D();
  return (t: number) => {
    drops.forEach(({ x, z, top, bottom, seconds, from = 0, size = 1 }, i) => {
      const life = (t / seconds + from) % 1;
      const fallen = Math.min(1, life / 0.9);
      const sway = Math.sin(t * 1.1 + i * 2.3) * (1 - eased(0.82, 0.9, life));
      one.position.set(x + sway * 0.45, top + (bottom - top) * fallen, z + Math.cos(t * 0.7 + i) * 0.25 * (1 - fallen));
      one.rotation.set(Math.cos(t * 0.9 + i) * 0.07, i * 1.7 + t * 0.12, sway * -0.16);
      one.scale.setScalar(size * eased(0, 0.05, life) * (1 - eased(0.95, 1, life)));
      one.updateMatrix();
      canopies.setMatrixAt(i, one.matrix);
    });
    canopies.instanceMatrix.needsUpdate = true;
  };
}

/** A round trip through the air, seen from above. A negative speed flies the other way. */
export interface BirdFlight {
  centre: Point;
  radius: number;
  /** Metres a second. */
  speed: number;
  from?: number;
  size?: number;
}

function torso(kit: StreetKit, layer: 'solid' | 'trim') {
  kit.ball(layer, PLUM, [0, 0, 0], [0.085, 0.085, 0.17]);
  kit.ball(layer, 0x3a3c46, [0, -0.03, 0.05], [0.07, 0.065, 0.12]);
  kit.ball(layer, PLUM, [0, 0.075, 0.15], [0.062, 0.062, 0.066]);
  kit.shape(CONE, layer, PLUM, [0, 0.12, 0.115], [0.026, 0.1, 0.026], [-0.75, 0, 0]);
  kit.shape(CONE, layer, 0x8d7a4a, [0, 0.07, 0.205], [0.016, 0.075, 0.016], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) kit.ball(layer, 0xf2c14a, [side * 0.045, 0.09, 0.185], [0.012, 0.012, 0.01]);
  kit.slab(layer, PLUM, [0, -0.015, -0.24], [0.1, 0.015, 0.24], [0.14, 0, 0]);
  kit.slab(layer, WHITE, [0, -0.02, -0.33], [0.085, 0.017, 0.06], [0.14, 0, 0]);
}

const wing = () =>
  modelled((kit) => {
    kit.slab('solid', PLUM, [0.17, 0, 0.01], [0.3, 0.014, 0.17], [0, 0.1, 0]);
    kit.slab('solid', WHITE, [0.22, 0.003, -0.015], [0.15, 0.014, 0.1], [0, 0.14, 0]);
    kit.slab('solid', PLUM, [0.39, 0, -0.03], [0.22, 0.012, 0.12], [0, 0.34, 0]);
  });

/** Songbirds on the wing. Two drawing calls, however many there are. */
export function songbirds(group: THREE.Object3D, flights: readonly BirdFlight[]) {
  const plumage = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  plumage.userData.surface = 'none';
  const bodies = new THREE.InstancedMesh(
    modelled((kit) => torso(kit, 'solid')),
    plumage,
    flights.length
  );
  const wings = new THREE.InstancedMesh(wing(), plumage, flights.length * 2);
  for (const flock of [bodies, wings]) {
    flock.name = 'songbirds';
    flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.frustumCulled = false;
    group.add(flock);
  }
  const bird = new THREE.Object3D();
  const pinion = new THREE.Object3D();
  bird.add(pinion);
  return (t: number) => {
    flights.forEach(({ centre: [x, y, z], radius, speed, from = 0, size = 1.7 }, i) => {
      const angle = from + (t * speed) / radius;
      const way = Math.sign(speed);
      bird.position.set(
        x + Math.cos(angle) * radius,
        y + Math.sin(t * 0.9 + from * 3) * 0.6,
        z + Math.sin(angle) * radius
      );
      bird.rotation.set(0, Math.atan2(-Math.sin(angle) * way, Math.cos(angle) * way), 0.3 * way, 'YXZ');
      bird.scale.setScalar(size);
      const glide = 0.5 + 0.5 * Math.sin(t * 0.8 + i * 1.9);
      const flap = 0.18 + Math.sin(t * 11 + i * 2.1) * 0.75 * glide;
      pinion.rotation.set(0, 0, 0);
      bird.updateMatrixWorld();
      bodies.setMatrixAt(i, bird.matrixWorld);
      for (const side of [0, 1]) {
        pinion.rotation.set(0, side * Math.PI, flap);
        pinion.updateMatrixWorld(true);
        wings.setMatrixAt(i * 2 + side, pinion.matrixWorld);
      }
    });
    bodies.instanceMatrix.needsUpdate = true;
    wings.instanceMatrix.needsUpdate = true;
  };
}
