// @vitest-environment jsdom
import * as THREE from 'three';
import { MUSICAL_LANDMARKS } from '../core/chase-music-composer';
import { landmarkScene, SOMERSET_HOUSE } from '../core/map-data';
import { SKATE_BAR, SKATE_LOOP } from '../core/skating-waltz';
import { installMatchMedia } from '../test/match-media';
import { atOnce } from './in-turns';
import { LANDMARKS } from './landmarks';
import { buildSomersetHouse } from './somerset-house';
import { RINK } from './somerset-ice';
import { winterTree } from './somerset-tree';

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

it('landmarkScene_somersetHouse_playsItsOwnScore', () => {
  expect(landmarkScene(SOMERSET_HOUSE)).toBe('somerset-house');
  expect(MUSICAL_LANDMARKS.has('somerset-house')).toBe(true);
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

it.each(['high', 'low'] as const)('winterTree_behindTheRinkOn_%s_keepsItsBoughsOffTheIce', (quality) => {
  const group = new THREE.Group();
  atOnce(winterTree(group, [], quality));
  group.updateMatrixWorld(true);
  const [point, place] = [new THREE.Vector3(), new THREE.Matrix4()];
  let nearest = Number.NEGATIVE_INFINITY;
  group.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const corners = part.geometry.getAttribute('position');
    for (let copy = 0; copy < (part instanceof THREE.InstancedMesh ? part.count : 1); copy++) {
      if (part instanceof THREE.InstancedMesh) part.getMatrixAt(copy, place);
      else place.copy(part.matrixWorld);
      for (let i = 0; i < corners.count; i++) {
        point.fromBufferAttribute(corners, i).applyMatrix4(place);
        if (point.y < 6) nearest = Math.max(nearest, point.z);
      }
    }
  });
  const edge = RINK.middle - RINK.depth / 2;
  expect(nearest).toBeLessThan(edge);
  expect(nearest).toBeGreaterThan(edge - 1);
});

it('winterTree_itsBaubles_hangFromTheBoughs', () => {
  const group = new THREE.Group();
  atOnce(winterTree(group, [], 'low'));
  const glass = group.getObjectByName('tree-baubles') as THREE.InstancedMesh;
  const [place, corner] = [new THREE.Matrix4(), new THREE.Vector3()];
  const balls = Array.from({ length: glass.count }, (_, i) => {
    glass.getMatrixAt(i, place);
    return new THREE.Sphere(position(glass, i), place.getMaxScaleOnAxis());
  });
  const widestGap = ({ geometry }: THREE.Mesh) => {
    const corners = geometry.getAttribute('position');
    const gaps = balls.map((ball) => {
      let gap = Number.POSITIVE_INFINITY;
      for (let i = 0; i < corners.count; i++)
        gap = Math.min(gap, ball.distanceToPoint(corner.fromBufferAttribute(corners, i)));
      return gap;
    });
    return Math.max(...gaps);
  };
  const parts = group.children.filter((part): part is THREE.Mesh => part instanceof THREE.Mesh && part !== glass);
  // Only the boughs come near them all.
  expect(Math.min(...parts.map(widestGap))).toBeLessThan(0.15);
});

it('rinkSigns_seenFromTheIce_standInFrontOfThePostsOfTheBoards', () => {
  installMatchMedia(false);
  const { group, dispose } = buildSomersetHouse();
  group.updateMatrixWorld(true);
  const signs = group.getObjectsByProperty('name', 'rink-sign') as THREE.Mesh<THREE.PlaneGeometry>[];
  expect(signs).toHaveLength(2);
  const eye = new THREE.Raycaster();
  eye.far = 0.4;
  for (const sign of signs) {
    const { width } = sign.geometry.parameters;
    const ahead = new THREE.Vector3(0, 0, -1).transformDirection(sign.matrixWorld);
    for (let x = 0.02 - width / 2; x < width / 2; x += 0.06) {
      eye.set(sign.localToWorld(new THREE.Vector3(x, 0.2, 0)).addScaledVector(ahead, -0.2), ahead);
      const [seen] = eye.intersectObject(group);
      expect(seen.object).toBe(sign);
    }
  }
  dispose();
});
