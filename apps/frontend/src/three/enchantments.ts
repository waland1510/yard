import * as THREE from 'three';
import { CONE } from './front-shapes';
import { modelled } from './modelled';
import { BULB, lit, type Point, type StreetKit } from './street-kit';

/** A round trip through the air, seen from above. A negative speed flies the other way. */
export interface Flight {
  centre: Point;
  radius: number;
  /** Metres a second. */
  speed: number;
  from?: number;
}

const FEATHER = 0xb9a58c;
const PALE = 0xf0e6d6;
const LETTER = 0xf6ecd2;

const owlBody = () =>
  modelled((kit) => {
    kit.ball('solid', FEATHER, [0, 0, 0], [0.18, 0.16, 0.29]);
    kit.ball('solid', PALE, [0, 0.07, 0.25], [0.16, 0.16, 0.13]);
    for (const side of [-1, 1]) {
      kit.ball('solid', 0xf2b134, [side * 0.065, 0.1, 0.35], [0.045, 0.045, 0.03]);
      kit.ball('solid', 0x15120f, [side * 0.065, 0.1, 0.375], [0.022, 0.022, 0.015]);
    }
    kit.shape(CONE, 'solid', 0x6d5a3c, [0, 0.05, 0.37], [0.025, 0.07, 0.025], [2, 0, 0]);
    kit.slab('solid', FEATHER, [0, 0.01, -0.36], [0.2, 0.025, 0.24], [0.1, 0, 0]);
    kit.slab('solid', LETTER, [0, -0.25, 0.06], [0.36, 0.02, 0.24], [0.2, 0, 0.1]);
    kit.ball('solid', 0xa3222c, [0, -0.235, 0.07], [0.035, 0.012, 0.035]);
  });

const owlWing = () =>
  modelled((kit) => {
    kit.slab('solid', FEATHER, [0.3, 0, 0], [0.44, 0.03, 0.3], [0, 0.12, 0]);
    kit.slab('solid', PALE, [0.62, 0, -0.03], [0.34, 0.02, 0.22], [0, 0.3, 0]);
  });

function along({ centre: [x, y, z], radius, speed, from = 0 }: Flight, t: number, holder: THREE.Object3D) {
  const angle = from + (t * speed) / radius;
  const way = Math.sign(speed);
  holder.position.set(x + Math.cos(angle) * radius, y + Math.sin(t * 0.8 + from) * 0.45, z + Math.sin(angle) * radius);
  holder.rotation.set(0, Math.atan2(-Math.sin(angle) * way, Math.cos(angle) * way), 0.22 * way, 'YXZ');
}

/** Post owls. Two drawing calls, however many there are. */
export function owls(group: THREE.Group, flights: readonly Flight[]) {
  const plumage = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const bodies = new THREE.InstancedMesh(owlBody(), plumage, flights.length);
  const wings = new THREE.InstancedMesh(owlWing(), plumage, flights.length * 2);
  for (const flock of [bodies, wings]) {
    flock.name = 'post-owls';
    flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.frustumCulled = false;
    group.add(flock);
  }
  const owl = new THREE.Object3D();
  const wing = new THREE.Object3D();
  owl.add(wing);
  return (t: number) => {
    flights.forEach((flight, i) => {
      along(flight, t, owl);
      owl.scale.setScalar(1.5);
      wing.rotation.set(0, 0, 0);
      const flap = 0.2 + Math.sin(t * 6.5 + i * 2.1) * 0.62;
      owl.updateMatrixWorld();
      bodies.setMatrixAt(i, owl.matrixWorld);
      for (const side of [0, 1]) {
        wing.rotation.set(0, side * Math.PI, flap);
        wing.updateMatrixWorld(true);
        wings.setMatrixAt(i * 2 + side, wing.matrixWorld);
      }
    });
    bodies.instanceMatrix.needsUpdate = true;
    wings.instanceMatrix.needsUpdate = true;
  };
}

/** A witch or wizard on a broom, in one drawing call. */
export function broomRider(group: THREE.Group, flight: Flight, robe: number, scarf: number) {
  const shape = modelled((kit) => {
    kit.rod('solid', 0x7a4f2e, [0, 0, 1.25], [0, 0, -0.75], 0.028);
    kit.shape(CONE, 'solid', 0xb98a4a, [0, 0, -1.5], [0.2, 0.85, 0.2], [Math.PI / 2, 0, 0]);
    kit.shape(CONE, 'solid', robe, [0, 0.02, -0.35], [0.33, 1.05, 0.36], [0.62, 0, 0]);
    kit.slab('solid', robe, [0, 0.18, -0.85], [0.62, 0.05, 1], [-0.16, 0, 0]);
    for (const side of [-1, 1]) {
      kit.rod('solid', robe, [side * 0.16, 0.66, 0.16], [side * 0.05, 0.06, 0.68], 0.06);
      kit.rod('solid', 0x2a2430, [side * 0.13, 0.05, -0.2], [side * 0.15, -0.42, -0.5], 0.06);
    }
    kit.ball('solid', 0xe2b592, [0, 0.98, 0.32], [0.13, 0.15, 0.14]);
    kit.ball('solid', scarf, [0, 0.83, 0.27], [0.15, 0.07, 0.15]);
    kit.slab('solid', scarf, [0.05, 0.84, -0.22], [0.13, 0.04, 0.85], [0.12, 0.08, 0]);
    kit.shape(CONE, 'solid', robe, [0, 1.06, 0.3], [0.3, 0.05, 0.3], [-0.15, 0, 0]);
    kit.shape(CONE, 'solid', robe, [0, 1.08, 0.3], [0.15, 0.44, 0.15], [-0.4, 0, 0]);
  });
  const rider = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })
  );
  rider.name = 'broom-rider';
  group.add(rider);
  return (t: number) => along(flight, t, rider);
}

/** Candles that hang in the air. */
export function candles(kit: StreetKit, spots: readonly Point[]) {
  for (const [x, y, z] of spots) {
    const tall = 0.3 + ((x * 7.3 + z * 3.1) % 1) * 0.12;
    kit.rod('trim', 0xf4ead0, [x, y, z], [x, y + tall, z], 0.05);
    kit.shape(BULB, 'glow', lit(0xffb84e, 3), [x, y + tall + 0.11, z], [0.045, 0.1, 0.045]);
  }
}
