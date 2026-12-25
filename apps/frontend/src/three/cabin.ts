import * as THREE from 'three';
import { boatInside } from './cabin-boat';
import { busInside } from './cabin-bus';
import { cityBikeInside } from './cabin-city-bike';
import type { CabinInside, CabinTrip } from './cabin-inside';
import { chariotInside } from './cabin-panem-chariot';
import { saloonInside } from './cabin-panem-saloon';
import { skimmerInside } from './cabin-panem-skimmer';
import { streetcarInside } from './cabin-streetcar';
import { subwayInside } from './cabin-subway';
import { taxiInside } from './cabin-taxi';
import { tubeInside } from './cabin-tube';
import { markRestless } from './mesh-flags';
import { vehicleNight } from './vehicle-kit';

export interface Cabin {
  /** `out` runs from 0 in the seat to 1 away from it. */
  follow: (camera: THREE.Camera, seconds: number, out?: number) => void;
  dim: (dark: number) => void;
  /** Call it once the new street is up: it reads the scene's lights. */
  arrive: (seconds: number) => void;
  dispose: () => void;
}

const INSIDES: Partial<Record<string, (trip: CabinTrip) => CabinInside>> = {
  'classic taxi': taxiInside,
  'classic bus': busInside,
  'classic underground': tubeInside,
  'classic river': boatInside,
  'harry-potter bus': busInside,
  'barbie taxi': taxiInside,
  'barbie bus': busInside,
  'barbie river': boatInside,
  'hunger-games taxi': chariotInside,
  'hunger-games bus': skimmerInside,
  'hunger-games underground': saloonInside,
  'hunger-games river': boatInside,
  'toronto taxi': cityBikeInside,
  'toronto bus': streetcarInside,
  'toronto underground': subwayInside,
  'toronto river': boatInside,
};

const LAMP_GAP = 13;
const LAMP_LIGHT = new THREE.Color(1, 0.7, 0.4);
const LEAN_BACK = 1.15;

function outside(scene: THREE.Scene) {
  const day = new THREE.Color(0);
  for (const child of scene.children) {
    if (child instanceof THREE.HemisphereLight) day.add(child.color.clone().multiplyScalar(child.intensity / Math.PI));
    else if (child instanceof THREE.DirectionalLight) {
      day.add(child.color.clone().multiplyScalar((child.intensity * 0.3) / Math.PI));
    }
  }
  return day;
}

export function createCabin(scene: THREE.Scene, trip: CabinTrip): Cabin | null {
  const build = INSIDES[`${trip.theme} ${trip.kind}`];
  if (!build) return null;
  const inside = build(trip);
  const { group, light, prints } = inside;
  group.name = 'cabin';
  markRestless(group);
  scene.add(group);

  const before = new THREE.Vector3();
  const step = new THREE.Vector3();
  const nudge = new THREE.Vector3();
  const [roll, rollSeconds] = inside.roll ?? [0.0022, 2.7];
  let travelled = 0;
  let started = false;
  let arrivedAt: number | null = null;

  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(inside.depth * 5, inside.depth * 4),
    new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, depthWrite: false, fog: false })
  );
  veil.position.z = -inside.depth;
  veil.renderOrder = 15;
  veil.visible = false;
  group.add(veil);

  const day = outside(scene);
  const next = day.clone();
  function relight(share: number) {
    if (inside.sealed) return;
    const now = day.lerp(next, share);
    light.sky.value.copy(now).multiplyScalar(2.1);
    light.road.value.copy(now).multiplyScalar(0.6);
    light.air.value.copy(now).multiplyScalar(0.56);
    const { r, g, b } = now;
    const level = (r * 0.3 + g * 0.6 + b * 0.1) * 1.1 + 0.07;
    for (const material of prints) material.color.setScalar(level * material.userData.shine);
  }
  relight(1);
  // Drawn once out of sight, so that nothing has to be compiled in the middle of the ride.
  group.position.y = -900;

  return {
    dim: (dark) => {
      veil.visible = dark > 0;
      veil.material.opacity = dark;
    },
    arrive: (seconds) => {
      arrivedAt = seconds;
      started = false;
      next.copy(outside(scene));
    },
    follow: (camera, seconds, out = 0) => {
      const arrived = arrivedAt === null ? null : seconds - arrivedAt;
      inside.tick(seconds, arrived);
      if (arrived !== null && arrived < 0.8) relight(0.16);
      group.quaternion.copy(camera.quaternion);
      const sway = trip.steady ? 0 : 1;
      nudge.set(
        Math.sin(seconds * 3.1) * 0.0035 * sway,
        Math.sin(seconds * 6.7 + 1) * 0.0025 * sway,
        out * out * Math.min(LEAN_BACK, inside.depth * 0.42)
      );
      group.position.copy(camera.position).add(nudge.applyQuaternion(camera.quaternion).multiplyScalar(group.scale.x));
      group.rotateZ(Math.sin((seconds / rollSeconds) * Math.PI * 2) * roll * sway);
      step.copy(camera.position).sub(before);
      if (started) travelled += Math.hypot(step.x, step.z);
      before.copy(camera.position);
      started = true;
      const along = travelled / LAMP_GAP;
      const side = Math.floor(along) % 2 === 0 ? 1 : -1;
      light.passAt.value.set(side * 2.3, 1.7, -5 + (along % 1) * 9);
      light.passHue.value.copy(LAMP_LIGHT).multiplyScalar(sway * vehicleNight.value * 0.55);
    },
    dispose: () => {
      scene.remove(group);
      for (const sheet of inside.sheets) sheet.dispose();
      group.traverse((part) => {
        if (!(part instanceof THREE.Mesh)) return;
        part.geometry.dispose();
        part.material.dispose();
      });
    },
  };
}
