import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { DOME, lit, type Point, tinted } from '../street-kit';

/** A round trip through the air, seen from above. A negative speed flies the other way. */
export interface Patrol {
  centre: Point;
  radius: number;
  /** Metres a second. */
  speed: number;
  from?: number;
  scale?: number;
}

const HULL = 0x8c9aa6;

const craft = () =>
  modelled((kit) => {
    kit.ball('solid', HULL, [0, 0, 0], [1.5, 0.62, 3.4]);
    kit.ball('solid', 0x1c2430, [0, 0.26, 2.2], [0.9, 0.36, 0.9]);
    kit.slab('solid', tinted(HULL, 0.86), [0, 0.02, -0.5], [7.6, 0.16, 2.1]);
    for (const side of [-1, 1]) {
      kit.slab('solid', tinted(HULL, 0.8), [side * 3.9, 0.3, -0.9], [0.14, 0.75, 1.5], [0, 0, side * 0.3]);
      kit.ball('solid', 0x4a525c, [side * 2.4, -0.2, -0.5], [0.52, 0.32, 0.9]);
      kit.ball('solid', lit(0x9fd8ff, 2.4), [side * 2.4, -0.5, -0.5], [0.3, 0.07, 0.5]);
      kit.ball('solid', lit(side < 0 ? 0xff4a3a : 0x6aff8a, 2.2), [side * 3.8, 0.02, -0.4], [0.08, 0.08, 0.08]);
    }
    kit.slab('solid', tinted(HULL, 0.8), [0, 0.6, -2.7], [0.14, 1, 1.1], [-0.3, 0, 0]);
    kit.ball('solid', lit(0xfff2d0, 2.2), [0, -0.5, 1.6], [0.2, 0.08, 0.2]);
  });

/** Capitol hovercraft circling overhead, in one drawing call. Keep them above the rooftops. */
export function hovercraft(
  group: THREE.Group,
  patrols: readonly Patrol[],
  paint: THREE.Material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 })
) {
  const fleet = new THREE.InstancedMesh(craft(), paint, patrols.length);
  fleet.name = 'capitol-hovercraft';
  fleet.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fleet.frustumCulled = false;
  group.add(fleet);
  const ship = new THREE.Object3D();
  return (t: number) => {
    patrols.forEach(({ centre: [x, y, z], radius, speed, from = 0, scale = 1 }, i) => {
      const angle = from + (t * speed) / radius;
      const way = Math.sign(speed);
      ship.position.set(x + Math.cos(angle) * radius, y + Math.sin(t * 0.5 + from) * 0.4, z + Math.sin(angle) * radius);
      ship.rotation.set(0, Math.atan2(-Math.sin(angle) * way, Math.cos(angle) * way), -0.14 * way, 'YXZ');
      ship.scale.setScalar(scale);
      ship.updateMatrix();
      fleet.setMatrixAt(i, ship.matrix);
    });
    fleet.instanceMatrix.needsUpdate = true;
  };
}

export interface Drop {
  x: number;
  z: number;
  /** Where it is let go. It never comes lower than a bus roof, and fades out there. */
  top: number;
  from?: number;
}

const FLOOR = 5.6;
const FALL = 0.7;

const gift = () =>
  modelled((kit) => {
    kit.shape(DOME, 'solid', 0xe6eaee, [0, 1.2, 0], [0.62, 0.44, 0.62]);
    for (let i = 0; i < 6; i++) {
      const turn = (i / 6) * Math.PI * 2;
      kit.rod('solid', 0xbfc6cc, [Math.cos(turn) * 0.6, 1.22, Math.sin(turn) * 0.6], [0, 0.3, 0], 0.008);
    }
    kit.post('solid', 0xc9d2da, [0, 0, 0], 0.14, 0.3);
    kit.ball('solid', lit(0xffb84a, 2), [0, -0.03, 0], [0.05, 0.05, 0.05]);
  });

/** Sponsors' gifts coming down on silver parachutes, in one drawing call. */
export function sponsorGifts(group: THREE.Group, drops: readonly Drop[]) {
  const gifts = new THREE.InstancedMesh(
    gift(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide }),
    drops.length
  );
  gifts.name = 'capitol-gifts';
  gifts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  gifts.frustumCulled = false;
  group.add(gifts);
  const one = new THREE.Object3D();
  return (t: number) => {
    drops.forEach(({ x, z, top, from = 0 }, i) => {
      const fall = top - FLOOR;
      const age = ((t * FALL) / fall + from + i * 0.37) % 1;
      const sway = Math.sin(t * 0.9 + i * 2.1);
      one.position.set(x + sway * 0.5, top - age * fall, z + Math.cos(t * 0.7 + i) * 0.4);
      one.rotation.set(sway * 0.12, t * 0.2 + i, 0);
      one.scale.setScalar(Math.min(1, age * 8, (1 - age) * 8));
      one.updateMatrix();
      gifts.setMatrixAt(i, one.matrix);
    });
    gifts.instanceMatrix.needsUpdate = true;
  };
}

const TONGUE = [
  [0, 0],
  [0.3, 0.05],
  [0.42, 0.2],
  [0.4, 0.38],
  [0.28, 0.6],
  [0.14, 0.8],
  [0.04, 0.95],
  [0, 1],
] as const;
const HEAT = [new THREE.Color(0xfff0b0), new THREE.Color(0xffa530), new THREE.Color(0xff4a12)];

/** Pale at the wick and red at the tip, which is what tells a flame from a traffic cone. */
function tongue(wide: number, tall: number, lean: number, strength: number): THREE.BufferGeometry {
  const shape = new THREE.LatheGeometry(
    TONGUE.map(([r, y]) => new THREE.Vector2(r * wide, y * tall)),
    8
  );
  const { position } = shape.attributes;
  const colours = new Float32Array(position.count * 3);
  const tone = new THREE.Color();
  for (let i = 0; i < position.count; i++) {
    const up = position.getY(i) / tall;
    position.setX(i, position.getX(i) + lean * up * up);
    if (up < 0.4) tone.lerpColors(HEAT[0], HEAT[1], up / 0.4);
    else tone.lerpColors(HEAT[1], HEAT[2], (up - 0.4) / 0.6);
    tone.multiplyScalar(strength).toArray(colours, i * 3);
  }
  shape.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return shape;
}

function fire(): THREE.BufferGeometry {
  const tongues = [tongue(1, 1.25, 0.1, 1.5), tongue(0.6, 0.85, -0.22, 1.7).translate(0.12, 0, 0.1)];
  const whole = mergeGeometries(tongues);
  for (const each of tongues) each.dispose();
  return whole;
}

/** Fire for braziers and torches, at the spots those return. One drawing call. */
export function flames(group: THREE.Group, spots: readonly THREE.Vector3[], size = 1) {
  const fires = new THREE.InstancedMesh(fire(), new THREE.MeshBasicMaterial({ vertexColors: true }), spots.length);
  fires.name = 'capitol-flames';
  fires.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fires.frustumCulled = false;
  group.add(fires);
  const one = new THREE.Object3D();
  return (t: number) => {
    spots.forEach((spot, i) => {
      const lick = 0.85 + 0.2 * Math.sin(t * 9 + i * 1.7) + 0.12 * Math.sin(t * 15.3 + i * 4.1);
      one.position.copy(spot);
      one.rotation.set(0.06 * Math.sin(t * 6 + i), t * 1.4 + i * 2, 0.07 * Math.sin(t * 7.3 + i * 3));
      one.scale.set(size * (1.08 - lick * 0.1), size * lick, size * (1.08 - lick * 0.1));
      one.updateMatrix();
      fires.setMatrixAt(i, one.matrix);
    });
    fires.instanceMatrix.needsUpdate = true;
  };
}

export interface Beam {
  /** The lamp. Stand it off the road: the beam is narrow there but not thin. */
  at: Point;
  reach?: number;
  speed?: number;
  from?: number;
}

/** Searchlights sweeping the sky from the spots given. One drawing call. */
export function searchlights(group: THREE.Group, beams: readonly Beam[], strength = 0.16) {
  const cone = new THREE.ConeGeometry(1, 1, 12, 1, true).rotateX(Math.PI).translate(0, 0.5, 0);
  const { position } = cone.attributes;
  // Additive, so a beam that darkens to black along its length simply runs out.
  const fade = Float32Array.from({ length: position.count * 3 }, (_, i) => 1 - position.getY(Math.floor(i / 3)));
  cone.setAttribute('color', new THREE.BufferAttribute(fade, 3));
  const light = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0xfff2d0).multiplyScalar(strength),
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const shafts = new THREE.InstancedMesh(cone, light, beams.length);
  shafts.name = 'capitol-searchlights';
  shafts.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shafts.frustumCulled = false;
  shafts.renderOrder = 4;
  group.add(shafts);
  const one = new THREE.Object3D();
  return (t: number) => {
    beams.forEach(({ at, reach = 70, speed = 0.22, from = 0 }, i) => {
      one.position.set(...at);
      one.rotation.set(0.38 * Math.sin(t * speed + from + i), 0, 0.42 * Math.sin(t * speed * 0.8 + from * 2 + i * 1.9));
      one.scale.set(reach * 0.05, reach, reach * 0.05);
      one.updateMatrix();
      shafts.setMatrixAt(i, one.matrix);
    });
    shafts.instanceMatrix.needsUpdate = true;
  };
}

const jayBody = () =>
  modelled((kit) => {
    kit.ball('solid', 0x1d1f26, [0, 0, 0], [0.07, 0.065, 0.15]);
    kit.ball('solid', 0x23262e, [0, 0.03, 0.14], [0.055, 0.055, 0.06]);
    kit.shape(CONE, 'solid', 0x3a3a3f, [0, 0.03, 0.19], [0.014, 0.05, 0.014], [Math.PI / 2, 0, 0]);
    kit.slab('solid', 0x1d1f26, [0, 0.005, -0.22], [0.07, 0.012, 0.2]);
    kit.slab('solid', 0xf4f2ea, [0, 0.004, -0.3], [0.075, 0.013, 0.05]);
  });

const jayWing = () =>
  modelled((kit) => {
    kit.slab('solid', 0x1d1f26, [0.13, 0, 0], [0.22, 0.012, 0.13], [0, 0.15, 0]);
    kit.slab('solid', 0xf4f2ea, [0.2, 0.001, -0.005], [0.07, 0.013, 0.1], [0, 0.15, 0]);
    kit.slab('solid', 0x1d1f26, [0.29, 0, -0.02], [0.14, 0.01, 0.09], [0, 0.35, 0]);
  });

/** Black songbirds with white on their wings, in two drawing calls. */
export function songbirds(group: THREE.Group, flights: readonly Patrol[]) {
  const plumage = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const bodies = new THREE.InstancedMesh(jayBody(), plumage, flights.length);
  const wings = new THREE.InstancedMesh(jayWing(), plumage, flights.length * 2);
  for (const flock of [bodies, wings]) {
    flock.name = 'capitol-songbirds';
    flock.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.frustumCulled = false;
    group.add(flock);
  }
  const bird = new THREE.Object3D();
  const wing = new THREE.Object3D();
  bird.add(wing);
  return (t: number) => {
    flights.forEach(({ centre: [x, y, z], radius, speed, from = 0, scale = 1.6 }, i) => {
      const angle = from + (t * speed) / radius;
      const way = Math.sign(speed);
      bird.position.set(x + Math.cos(angle) * radius, y + Math.sin(t * 1.1 + from) * 0.5, z + Math.sin(angle) * radius);
      bird.rotation.set(0, Math.atan2(-Math.sin(angle) * way, Math.cos(angle) * way), 0.2 * way, 'YXZ');
      bird.scale.setScalar(scale);
      wing.rotation.set(0, 0, 0);
      bird.updateMatrixWorld();
      bodies.setMatrixAt(i, bird.matrixWorld);
      const flap = 0.15 + Math.sin(t * 11 + i * 2.3) * 0.7;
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
