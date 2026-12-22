import * as THREE from 'three';
import { POWER_LOOP } from '../core/battersea-score';
import { advancePower, BUS_DEPTH, powerClock, tidalRiver } from './battersea-lights';
import { embankment, riverBus } from './battersea-quay';
import { powerStation } from './battersea-station';
import { disposeLandmark } from './dispose-landmark';

export function buildBattersea() {
  const group = new THREE.Group();
  group.name = 'battersea';
  const textures: THREE.Texture[] = [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = powerClock();
  const station = powerStation(clock, textures);
  const boat = riverBus();
  group.add(station, boat, tidalRiver(clock));
  embankment(group, textures);

  function pose(seconds: number) {
    const aspect = window.innerWidth / window.innerHeight;
    // Preserve the entire river frontage on a narrow phone.
    clock.scale.value = Math.min(1, aspect * 1.156);
    station.scale.setScalar(clock.scale.value);
    const t = reduced ? 3.24 : seconds;
    advancePower(clock, t);
    const progress = THREE.MathUtils.euclideanModulo((t - 3.24) / POWER_LOOP + 0.5, 1) - 0.5;
    clock.boat.value = progress * 84;
    boat.position.set(clock.boat.value, 0.136 + 0.034 * Math.sin(0.8 * Math.PI * t), -BUS_DEPTH);
    boat.rotation.z = 0.012 * Math.cos(Math.PI * t);
    boat.scale.setScalar(
      (1 - THREE.MathUtils.smoothstep(Math.abs(progress), 0.43, 0.499)) * Math.min(1, 0.59 + aspect * 0.4)
    );
    clock.boatScale.value = boat.scale.x;
  }
  pose(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
