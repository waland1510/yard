// @vitest-environment jsdom
import * as THREE from 'three';
import { landmarkScene, WATERLOO } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { disposeLandmark } from './dispose-landmark';
import { GATE_ROOM } from './street-cordon';
import { BANK_DEPTH, QUAY, thames } from './thames';
import { SEATS_ALONG } from './thames-walk';
import { buildWaterloo } from './waterloo';

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const context: unknown = new Proxy(
    {},
    {
      get: (_, name) => {
        if (name === 'measureText') return () => ({ width: 220 });
        if (name === 'createLinearGradient' || name === 'createRadialGradient') return gradient;
        return draw;
      },
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_waterloo_isFoundAtItsStop', () => {
  expect(landmarkScene(WATERLOO)).toBe('waterloo');
});

it('waterloo_benches_leaveRoomForTheGatesOfTheClosedRoad', () => {
  const [corner, half] = [QUAY / Math.SQRT2, 0.9];
  for (const along of SEATS_ALONG)
    expect(corner + along + half < GATE_ROOM.from || corner + along - half > GATE_ROOM.to).toBe(true);
});

it.each([false, true])('waterloo_reducedMotion_%s_controlsWheelBoatsAndWater', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildWaterloo();
  const wheel = scene.group.getObjectByName('eye-rim') as THREE.Group;
  const pods = scene.group.getObjectByName('capsules') as THREE.InstancedMesh;
  const surface = scene.group.getObjectByName('thames') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const boats = ['river-clipper', 'evening-launch'].map((name) => scene.group.getObjectByName(name) as THREE.Group);
  const start = boats.map((boat) => boat.position.clone());
  const before = new THREE.Matrix4();
  const after = new THREE.Matrix4();
  expect(pods.count).toBe(32);
  pods.getMatrixAt(0, before);
  const release = vi.spyOn(surface.material, 'dispose');
  const releasePods = vi.spyOn(pods.geometry, 'dispose');
  scene.tick(14);
  pods.getMatrixAt(0, after);
  expect(after.equals(before)).toBe(reduced);
  expect(after.clone().setPosition(0, 0, 0)).toEqual(before.clone().setPosition(0, 0, 0));
  expect(wheel.rotation.z === 0).toBe(reduced);
  expect(surface.material.uniforms.time.value).toBe(reduced ? 0 : 14);
  for (const [i, boat] of boats.entries()) {
    expect(boat.position.equals(start[i])).toBe(reduced);
    const track = surface.material.uniforms[i === 0 ? 'ferry' : 'launch'].value;
    expect(track.x).toBe(boat.position.x);
    expect(track.y).toBe(-boat.position.z);
  }
  scene.dispose();
  expect(release).toHaveBeenCalledTimes(1);
  expect(releasePods).toHaveBeenCalledTimes(1);
});

it('thames_fullBoatCircuits_clearTheEmbankments', () => {
  const river = thames('high');
  const boats = ['river-clipper', 'evening-launch'].map((name) => river.group.getObjectByName(name) as THREE.Group);
  // Include the stern flags and bows, which swing wide as the boats turn.
  const footprints = boats.map((boat) => {
    boat.position.set(0, 0, 0);
    boat.rotation.set(0, 0, 0);
    const { min, max } = new THREE.Box3().setFromObject(boat);
    return [min.x, max.x].flatMap((x) => [min.z, max.z].map((z) => new THREE.Vector3(x, 0, z)));
  });
  let clearance = Infinity;
  for (let t = 0; t <= 85; t += 0.25) {
    river.tick(t);
    for (const [i, boat] of boats.entries()) {
      for (const corner of footprints[i]) {
        const { x, z } = corner.clone().applyQuaternion(boat.quaternion).add(boat.position);
        clearance = Math.min(clearance, -z - Math.abs(x) - QUAY, BANK_DEPTH + z);
      }
    }
  }
  disposeLandmark(river.group, []);
  expect(clearance).toBeGreaterThan(0.3);
});
