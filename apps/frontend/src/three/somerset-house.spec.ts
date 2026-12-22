// @vitest-environment jsdom
import * as THREE from 'three';
import { MUSICAL_LANDMARKS } from '../core/chase-music-composer';
import { landmarkScene, SOMERSET_HOUSE } from '../core/map-data';
import { SKATE_BAR, SKATE_LOOP } from '../core/skating-waltz';
import { installMatchMedia } from '../test/match-media';
import { LANDMARKS } from './landmarks';
import { buildSomersetHouse } from './somerset-house';

beforeEach(() => {
  const draw = () => undefined;
  const gradient = () => ({ addColorStop: draw });
  const ctx: unknown = new Proxy(
    {},
    {
      get: (_, key) => (key === 'createRadialGradient' || key === 'createLinearGradient' ? gradient : draw),
      set: () => true,
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as CanvasRenderingContext2D);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('landmarkScene_somersetHouse_playsItsOwnScoreOnlyInClassic', () => {
  expect(landmarkScene(SOMERSET_HOUSE, 'classic')).toBe('somerset-house');
  expect(MUSICAL_LANDMARKS.has('somerset-house')).toBe(true);
  expect(landmarkScene(SOMERSET_HOUSE, 'barbie')).toBeNull();
  expect(landmarkScene(SOMERSET_HOUSE, 'harry-potter')).toBeNull();
});

function position(batch: THREE.InstancedMesh, index: number) {
  const matrix = new THREE.Matrix4();
  batch.getMatrixAt(index, matrix);
  return new THREE.Vector3().setFromMatrixPosition(matrix);
}

it.each([false, true])('somersetHouse_waltz_respectsReducedMotion=%s', (reduced) => {
  installMatchMedia(reduced);
  const scene = buildSomersetHouse();
  const snow = scene.group.getObjectByName('somerset-snow') as THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const gloves = scene.group.getObjectByName('mittens') as THREE.InstancedMesh;
  const blades = scene.group.getObjectByName('skate-blades') as THREE.InstancedMesh;
  const ice = scene.group.getObjectByName('courtyard-ice') as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  const tracks = ice.material.uniforms.tracks.value as THREE.Texture;
  const release = vi.spyOn(tracks, 'dispose');
  const dispose = vi.spyOn(gloves, 'dispose');
  const start = position(gloves, 1);
  const time = snow.material.uniforms.time.value;
  scene.tick(80, 3);
  expect(start.equals(position(gloves, 1))).toBe(reduced);
  expect(snow.material.uniforms.time.value === time).toBe(reduced);
  expect(position(blades, 0).y).toBeGreaterThan(position(blades, 1).y + 0.5);
  expect(position(blades, 3).y).toBeCloseTo(position(blades, 1).y);
  const lifted = position(blades, 0);
  scene.tick(80 + SKATE_LOOP, 3 + SKATE_LOOP);
  expect(position(blades, 0).distanceTo(lifted)).toBeLessThan(0.0001);
  scene.dispose();
  expect(dispose).toHaveBeenCalledOnce();
  expect(release).toHaveBeenCalledOnce();
});

it('somersetHouse_partners_keepTheirGripAndOneBladeOnTheIceThroughTheTurn', () => {
  installMatchMedia(false);
  const scene = buildSomersetHouse();
  const gloves = scene.group.getObjectByName('mittens') as THREE.InstancedMesh;
  const blades = scene.group.getObjectByName('skate-blades') as THREE.InstancedMesh;
  const ice = scene.group.getObjectByName('courtyard-ice') as THREE.Mesh;
  for (let i = 0; i <= 32; i++) {
    scene.tick(100, 3 + (2 * SKATE_BAR * i) / 32);
    expect(position(gloves, 1).distanceTo(position(gloves, 3))).toBeLessThan(0.001);
    for (const index of [1, 3]) {
      const contact = position(blades, index);
      expect(contact.y - ice.position.y).toBeCloseTo(0.055);
      expect(contact.z).toBeLessThan(-6);
    }
  }
  scene.dispose();
});

it('somersetHouse_phone_keepsTheLeadPairAboveTheTicketBar', () => {
  installMatchMedia(false);
  vi.stubGlobal('innerWidth', 360);
  vi.stubGlobal('innerHeight', 900);
  const scene = buildSomersetHouse();
  const { view } = LANDMARKS['somerset-house'];
  const camera = new THREE.PerspectiveCamera(66, 360 / 900, 0.05, 400);
  camera.position.y = view.height ?? 1.8;
  camera.rotation.x = view.pitch;
  camera.updateMatrixWorld();
  const blades = scene.group.getObjectByName('skate-blades') as THREE.InstancedMesh;
  const hands = scene.group.getObjectByName('mittens') as THREE.InstancedMesh;
  // The instance transforms and camera are both expressed in courtyard coordinates.
  for (let i = 0; i <= 32; i++) {
    scene.tick(3 + (4 * SKATE_BAR * i) / 32);
    for (const batch of [blades, hands]) {
      for (let k = 0; k < 4; k++) {
        const point = position(batch, k).project(camera);
        expect(Math.abs(point.x)).toBeLessThan(0.98);
        expect(point.y).toBeGreaterThan(-0.71);
      }
    }
  }
  scene.dispose();
});
