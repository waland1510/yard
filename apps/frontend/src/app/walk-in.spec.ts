// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { installMatchMedia } from '../test/match-media';
import { walk } from '../test/on-foot';
import { atOnce } from '../three/in-turns';
import type { VehicleHandle } from '../three/vehicle-kit';
import { loadWorld } from '../three/worlds';
import { raiseStreet } from './street-works';

const WORLDS = ['classic', 'harry-potter', 'barbie', 'hunger-games', 'toronto'] as const;
const styles = { taxi: 'standard', bus: 'standard', underground: 'standard', river: 'standard' } as const;
const STOPS = [46, 115];
const EYE = 1.7;

beforeAll(async () => {
  installMatchMedia();
  installFakeCanvas();
  await Promise.all(WORLDS.map(loadWorld));
});

function street(theme: (typeof WORLDS)[number], nodeId: number) {
  const scene = new THREE.Scene();
  const raised = atOnce(raiseStreet(scene, { nodeId, theme, quality: 'low', river: true, time: null, styles }));
  const ground = raised.ground();
  while (!ground.ready) ground.survey(1000);
  return { ...raised, ground };
}

function wayInto({ group, entrance, room }: VehicleHandle, from: THREE.Vector3) {
  group.updateWorldMatrix(true, true);
  const local = group.worldToLocal(from.clone());
  room?.doors?.(1);
  entrance?.open?.(local)?.(1);
  const there = (spots: readonly THREE.Vector3[] = []) => spots.map((spot) => group.localToWorld(spot.clone()));
  const inside = there(entrance?.inside(local));
  return { way: [...there(entrance?.way(local)), ...inside.slice(0, -1)], seat: inside[inside.length - 1] };
}

describe.each(WORLDS)('getting in and out in %s', (theme) => {
  it.each(STOPS)('everyVehicle_ofStop%i_letsOneWalkInAndOutAgain', (nodeId) => {
    const { vehicles, ground } = street(theme, nodeId);
    const open = vehicles.filter(({ room, entrance }) => entrance && (room || entrance.solids));
    const troubles: string[] = [];
    for (const vehicle of open) {
      const { name, matrixWorld } = vehicle.group;
      for (const side of vehicle.kind === 'taxi' ? [-1, 1] : [0]) {
        const from = side ? new THREE.Vector3(side * 3, EYE, 0).applyMatrix4(matrixWorld) : new THREE.Vector3(0, EYE);
        const { way, seat } = wayInto(vehicle, from);
        const [start] = way;
        const eye = start.clone().setY((ground.floorAt(start.x, start.z, start.y - EYE) ?? 0) + EYE);
        const into = walk(ground, eye, way, 0.25);
        const out = walk(ground, seat, way.reverse(), 0.25);
        if (into) troubles.push(`${name} ${side} in: ${into.short.toFixed(2)} short of ${into.place}`);
        if (out) troubles.push(`${name} ${side} out: ${out.short.toFixed(2)} short of ${out.place}`);
      }
    }
    expect(troubles).toEqual([]);
  });
});
