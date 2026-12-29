import * as THREE from 'three';
import { POWER_LOOP } from '../core/battersea-score';
import { advancePower, BUS_DEPTH, powerClock, quayTide, tidalRiver } from './battersea-lights';
import { embankment, QUAY_GLOWS, riverBus, walkPaving } from './battersea-quay';
import { powerStation } from './battersea-station';
import { disposeLandmark } from './dispose-landmark';
import type { FloodSpec } from './flood-light';
import { atOnce } from './in-turns';
import { lampAuras } from './lamp-auras';
import { lowMoon } from './low-moon';
import { markRestless } from './mesh-flags';
import { type MonumentLook, raiseMonument } from './monument';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { StreetKit } from './street-kit';

const BRICK_FLOOD: FloodSpec = {
  from: [-0.3, -1.1, 1],
  colour: 0xffcf9c,
  strength: 8,
  lampLevel: 0.6,
  halvesAfter: 7.5,
  spacing: 2.7,
};

/** The whole of the river, so that the boat comes and goes where the haze lies on the water. */
const REACH = 168;
const HAZE = { from: 56, to: 83 } as const;

function fading(boat: THREE.Object3D): (share: number) => void {
  const paints = new Set<THREE.Material>();
  boat.traverse((part) => {
    if (part instanceof THREE.Mesh) for (const paint of [part.material].flat()) paints.add(paint);
  });
  for (const paint of paints) paint.transparent = true;
  const clear = new Map([...paints].map((paint) => [paint, paint.opacity] as const));
  return (share) => {
    boat.visible = share > 0.004;
    for (const [paint, whole] of clear) paint.opacity = whole * share;
  };
}

export const buildBattersea = (quality?: QualityTier) => atOnce(raiseBattersea(quality));

export function* raiseBattersea(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'battersea';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = powerClock();
  const look: MonumentLook = {
    quality,
    dusk: { sky: 0x8a90d8, ground: 0x8a5a70, strength: 3.6 },
    shine: 1.6,
    roof: 'metal',
  };
  const { station, title, free } = powerStation(clock, {
    ...look,
    flood: BRICK_FLOOD,
    shine: 1.7,
    wall: { kind: 'brick', seed: 1933, mortar: '#b8a895' },
  });
  const boat = riverBus(look);
  const { moon, map } = lowMoon();
  yield;
  moon.position.set(-53, 31, -89);
  const quay = new StreetKit(quality === 'high', makeRng(1929));
  embankment(quay);
  yield;
  raiseMonument(quay, group, look);
  group.add(station, boat, tidalRiver(clock, quality), moon);
  const textures = [title, map];
  if (quality === 'high') group.add(quayTide(), walkPaving());
  else {
    const halo = lampHalo();
    textures.push(halo);
    lampAuras(group, halo, QUAY_GLOWS, 4.2);
  }
  for (const name of ['turbine-projection', 'fluted-chimney'])
    for (const lit of station.getObjectsByProperty('name', name)) markRestless(lit);
  markRestless(boat);
  const intoTheHaze = fading(boat);

  function pose(seconds: number) {
    const aspect = window.innerWidth / window.innerHeight;
    // Preserve the entire river frontage on a narrow phone.
    clock.scale.value = Math.min(1, aspect * 1.156);
    station.scale.setScalar(clock.scale.value);
    const t = reduced ? 3.24 : seconds;
    advancePower(clock, t);
    const progress = THREE.MathUtils.euclideanModulo((t - 3.24) / POWER_LOOP + 0.5, 1) - 0.5;
    clock.boat.value = progress * REACH;
    boat.position.set(clock.boat.value, 0.136 + 0.034 * Math.sin(0.8 * Math.PI * t), -BUS_DEPTH);
    boat.rotation.z = 0.012 * Math.cos(Math.PI * t);
    boat.scale.setScalar(Math.min(1, 0.59 + aspect * 0.4));
    const clear = 1 - THREE.MathUtils.smoothstep(Math.abs(clock.boat.value), HAZE.from, HAZE.to);
    intoTheHaze(clear);
    clock.boatScale.value = boat.scale.x * clear;
    clock.bus.value.set(boat.position.x, BUS_DEPTH, 0, boat.scale.x * clear);
  }
  pose(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      pose(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, textures);
      free();
    },
  };
}
