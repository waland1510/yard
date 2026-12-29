import * as THREE from 'three';
import { smooth } from '../figure-sculpt';
import { CONE } from '../front-shapes';
import { patchMaterial } from '../material-patch';
import { modelled } from '../modelled';
import { flames as panemFire } from '../panem-fire';
import { DOME, lit, type Point } from '../street-kit';
import { hoverShip } from './hover-ship';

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

const craft = () => modelled((kit) => hoverShip(Object.assign(kit, { fine: false }), HULL));

function overTheCity(paint: THREE.MeshStandardMaterial) {
  return patchMaterial(paint, 'over-the-city', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float shining = step(1.02, max(vColor.r, max(vColor.g, vColor.b)));
      float downward = max(0., -inverseTransformDirection(normal, viewMatrix).y);
      totalEmissiveRadiance += mix(diffuseColor.rgb * vec3(.3, .21, .15) * downward, vColor.rgb, shining);`
    );
  });
}

/** Capitol hovercraft circling overhead, in one drawing call. Keep them above the rooftops. */
export function hovercraft(
  group: THREE.Group,
  patrols: readonly Patrol[],
  paint: THREE.Material = overTheCity(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 })
  )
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

/** Fire for braziers and torches, at the spots those return. One drawing call. */
export function flames(group: THREE.Group, spots: readonly THREE.Vector3[], size = 1) {
  return panemFire(
    group,
    spots.map((spot) => ({ at: [spot.x, spot.y - 0.06 * size, spot.z], size: size * 1.4 })),
    true
  );
}

export interface Beam {
  /** The lamp. Stand it off the road: the beam is narrow there but not thin. */
  at: Point;
  reach?: number;
  speed?: number;
  from?: number;
}

function soften(light: THREE.MeshBasicMaterial) {
  return patchMaterial(light, 'soft-beam', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 outOf;\nvarying vec3 along;\nvarying vec3 beamView;'
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        mat3 aim = mat3(modelViewMatrix) * mat3(instanceMatrix);
        outOf = normalize(aim * vec3(normal.x, 0., normal.z));
        along = normalize(aim[1]);
        beamView = mvPosition.xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 outOf;\nvarying vec3 along;\nvarying vec3 beamView;'
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 through = beamView - along * dot(beamView, along);
        float thick = abs(dot(normalize(outOf), through)) / max(length(through), 1e-4);
        diffuseColor.rgb *= thick * thick * thick * 1.6;`
      );
  });
}

/** Searchlights sweeping the sky from the spots given. One drawing call. */
export function searchlights(group: THREE.Group, beams: readonly Beam[], strength = 0.16) {
  const cone = new THREE.CylinderGeometry(1, 0.07, 1, 24, 12, true).translate(0, 0.5, 0);
  const { position } = cone.attributes;
  // Additive, so a beam that darkens to black along its length simply runs out.
  const fade = Float32Array.from({ length: position.count * 3 }, (_, i) => {
    const up = position.getY(Math.floor(i / 3));
    return (0.24 + 0.76 * Math.exp(-4.5 * up)) * (1 - smooth(0.2, 1, up));
  });
  cone.setAttribute('color', new THREE.BufferAttribute(fade, 3));
  const light = soften(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(0xfff2d0).multiplyScalar(strength),
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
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
