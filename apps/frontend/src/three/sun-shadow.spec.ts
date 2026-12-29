import * as THREE from 'three';
import { aimSunShadow, SOFT_RADIUS } from './sun-shadow';

const KEY = new THREE.Vector3(0.4, 0.7, -0.3).normalize();

function lit(viewer: THREE.Camera | null) {
  const sun = new THREE.DirectionalLight();
  sun.shadow.mapSize.setScalar(4096);
  aimSunShadow(sun, KEY, viewer);
  return sun;
}

function facing(yaw: number) {
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 1.7, 0);
  camera.rotation.set(0, yaw, 0, 'YXZ');
  camera.updateMatrixWorld();
  return camera;
}

it('aimSunShadow_anyHeading_keepsTheDirectionOfTheLight', () => {
  for (const viewer of [null, facing(0), facing(2)]) {
    const { position, target } = lit(viewer);
    expect(position.clone().sub(target.position).normalize().angleTo(KEY)).toBeCloseTo(0, 5);
  }
});

it('aimSunShadow_asTheViewerTurns_movesInWholeTexels', () => {
  const across = new THREE.Vector3(0, 1, 0).cross(KEY).normalize();
  const along = KEY.clone().cross(across);
  const texel = (lit(facing(0)).shadow.camera.right * 2) / 4096;
  for (let yaw = 0; yaw < 6; yaw += 0.37) {
    const { position } = lit(facing(yaw)).target;
    for (const axis of [across, along]) {
      const texels = position.dot(axis) / texel;
      expect(Math.abs(texels - Math.round(texels))).toBeLessThan(1e-3);
    }
  }
});

it('aimSunShadow_withAViewer_coversTheGroundBeforeAndBesideThem', () => {
  const viewer = facing(0);
  const { shadow, position, target } = lit(viewer);
  shadow.camera.position.copy(position);
  shadow.camera.lookAt(target.position);
  shadow.camera.updateMatrixWorld();
  for (const [x, z] of [
    [0, 0],
    [0, -55],
    [-20, -20],
    [20, -20],
  ]) {
    const seen = new THREE.Vector3(x, 0, z).project(shadow.camera);
    expect(Math.max(Math.abs(seen.x), Math.abs(seen.y))).toBeLessThan(1);
  }
});

it('sunShadow_shaderText_filtersEvenlyOnceThePenumbraIsWide', () => {
  const text = THREE.ShaderChunk.shadowmap_pars_fragment;
  expect(text.split('float evenShadow(')).toHaveLength(2);
  expect(text).toMatch(/if \( shadowRadius > 2\. \) \{[^}]*return mix\( 1\., evenShadow\([^}]*fades \);/);
  expect(SOFT_RADIUS).toBeGreaterThan(2);
});
