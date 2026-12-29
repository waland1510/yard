import * as THREE from 'three';
import { createFooting, type Footing, solidBlocks } from '../three/footing';
import { createStroll } from '../three/stroll';
import type { VehicleHandle } from '../three/vehicles';

const PACE = 0.2;

export function footingAround(scene: THREE.Object3D, parked: readonly VehicleHandle[], reach: number): Footing {
  scene.updateMatrixWorld(true);
  const solids = parked.flatMap(({ group, hitMesh, entrance }) =>
    entrance?.solids ? solidBlocks(group, entrance.solids) : [hitMesh]
  );
  const hollow = parked.filter(({ entrance }) => entrance?.solids).map(({ group }) => group);
  const footing = createFooting(scene, solids, reach, hollow);
  while (!footing.ready) footing.survey(1000);
  return footing;
}

type Place = readonly [x: number, z: number, floor: number];

export function explore(footing: Footing, from: THREE.Vector3): readonly Place[] {
  const been = new Map<string, Place>();
  const next: [number, number, number][] = [[0, 0, from.y]];
  for (let step = next.pop(); step; step = next.pop()) {
    const [i, k, stood] = step;
    const key = `${i} ${k}`;
    if (been.has(key)) continue;
    const [x, z] = [from.x + i * PACE, from.z + k * PACE];
    const floor = footing.floorAt(x, z, stood);
    if (floor === null || footing.crowding(x, z, floor) > 0) continue;
    been.set(key, [x, z, floor]);
    next.push([i + 1, k, floor], [i - 1, k, floor], [i, k + 1, floor], [i, k - 1, floor]);
  }
  return [...been.values()];
}

const RISE = 0.66;
const JUMPS_UNDER = 1.82;
const FAR = 8;
const WAYS = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((k) => [i, k] as const)).filter(([i, k]) => i !== 0 || k !== 0);

/** Must hop and drop by the same rules as stroll.ts. */
export function roam(footing: Footing, from: THREE.Vector3, pace = PACE): readonly Place[] {
  const been = new Map<string, Place>();
  const tight = footing.crowding(from.x, from.z, from.y);
  const next: [i: number, k: number, floor: number, room: number][] = [[0, 0, from.y, tight]];
  const at = (i: number, k: number) => [from.x + i * pace, from.z + k * pace] as const;
  for (let step = next.pop(); step; step = next.pop()) {
    const [i, k, floor, room] = step;
    const [x, z] = at(i, k);
    const key = `${i} ${k} ${floor.toFixed(1)}`;
    const crowding = footing.crowding(x, z, floor);
    if (been.has(key) || crowding > room) continue;
    been.set(key, [x, z, floor]);
    const high = floor + THREE.MathUtils.clamp(footing.headroom(x, z, floor, true) - JUMPS_UNDER, 0, RISE);
    for (const [di, dk] of WAYS) {
      const [sx, sz] = at(i + di, k + dk);
      const beside = footing.floorAt(sx, sz, floor);
      const walks = beside !== null && footing.crowding(sx, sz, beside) <= crowding;
      if (walks) next.push([i + di, k + dk, beside, crowding]);
      for (let far = 1; !walks && far <= FAR; far++) {
        const [hx, hz] = at(i + far * di, k + far * dk);
        const up = footing.isIndoors?.(hx, hz, high) ? floor : high;
        const down = footing.floorAt(hx, hz, up, 10);
        if (down === null || footing.crowding(hx, hz, up) > crowding) break;
        if (!(footing.mayLand?.(hx, hz, down) ?? floor - down < 0.91)) break;
        next.push([i + far * di, k + far * dk, down, crowding]);
      }
    }
  }
  return [...been.values()];
}

export function wander(footing: Footing, from: THREE.Vector3): (at: THREE.Vector3, within?: number) => number | null {
  const been = explore(footing, from);
  return (at, within = 0.3) => {
    for (const [x, z, floor] of been) if (Math.hypot(x - at.x, z - at.z) < within) return floor;
    return null;
  };
}

const FRAME = 1 / 60;
const PATIENCE = 45;

function walker(footing: Footing, eye: THREE.Vector3) {
  return createStroll({
    eye,
    getFooting: () => footing,
    getState: () => 'walking',
    turnBy: () => undefined,
    isSteady: () => true,
  });
}

export function walk(footing: Footing, eye: THREE.Vector3, places: readonly THREE.Vector3[], near = 0.12) {
  const stroll = walker(footing, eye);
  try {
    for (const [index, { x, z }] of places.entries()) {
      let best = Number.POSITIVE_INFINITY;
      for (let idle = 0; best > near; idle++) {
        const away = Math.hypot(x - eye.x, z - eye.z);
        if (away < best - 0.002) idle = 0;
        best = Math.min(best, away);
        if (idle > PATIENCE) return { place: index, short: best };
        stroll.steer(Math.min(0.8, 0.2 + away), 0);
        stroll.tick(FRAME, Math.atan2(eye.x - x, eye.z - z));
      }
    }
    return null;
  } finally {
    stroll.detach();
  }
}

export function romp(footing: Footing, eye: THREE.Vector3, seconds: number, seed: number): THREE.Vector3[] {
  const stroll = walker(footing, eye);
  let state = seed * 7919 + 1;
  const chance = () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const seen: THREE.Vector3[] = [];
  let [yaw, turn, hop] = [0, 0, 0];
  for (let t = 0; t < seconds; t += FRAME) {
    if (t >= turn) {
      yaw = chance() * Math.PI * 2;
      stroll.steer(chance() < 0.5 ? 1 : 0.8, 0);
      stroll.crouch(chance() < 0.1);
      turn = t + 0.3 + chance() * 1.2;
    }
    if (t >= hop) {
      stroll.jump();
      hop = t + 0.2 + chance() * 0.8;
    }
    stroll.tick(FRAME, yaw);
    seen.push(eye.clone());
  }
  stroll.crouch(false);
  stroll.steer(0, 0);
  for (let t = 0; t < 1; t += FRAME) stroll.tick(FRAME, yaw);
  seen.push(eye.clone());
  stroll.detach();
  return seen;
}

export function shakes(footing: Footing, eye: THREE.Vector3, yaw: number): number {
  const stroll = walker(footing, eye);
  stroll.steer(1, 0);
  for (let t = 0; t < 6; t += FRAME) stroll.tick(FRAME, yaw);
  let turns = 0;
  let [wayX, wayZ] = [0, 0];
  for (let t = 0; t < 1.5; t += FRAME) {
    const { x, z } = eye;
    stroll.tick(FRAME, yaw);
    const [dx, dz] = [eye.x - x, eye.z - z];
    if (Math.hypot(dx, dz) < 0.002) continue;
    if (dx * wayX + dz * wayZ < 0) turns++;
    [wayX, wayZ] = [dx, dz];
  }
  stroll.detach();
  return turns;
}
