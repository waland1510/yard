// @vitest-environment jsdom
import * as THREE from 'three';
import { LEICESTER_SQUARE, landmarkScene } from '../core/map-data';
import { installMatchMedia } from '../test/match-media';
import { buildLeicesterSquare } from './leicester-square';

vi.mock('./canvas-textures', async () => ({
  ...(await vi.importActual<typeof import('./canvas-textures')>('./canvas-textures')),
  makePavingTexture: () => null,
}));

beforeEach(() => {
  const draw = () => undefined;
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: draw,
    fillText: draw,
    strokeRect: draw,
    createLinearGradient: () => ({ addColorStop: draw }),
    beginPath: draw,
    moveTo: draw,
    lineTo: draw,
    arc: draw,
    ellipse: draw,
    stroke: draw,
    fill: draw,
    save: draw,
    restore: draw,
    translate: draw,
    scale: draw,
  } as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

it('landmarkScene_leicesterSquare_onlyAppearsInClassic', () => {
  expect(landmarkScene(LEICESTER_SQUARE, 'classic')).toBe('leicester-square');
  expect(landmarkScene(LEICESTER_SQUARE, 'barbie')).toBeNull();
  expect(landmarkScene(LEICESTER_SQUARE, 'harry-potter')).toBeNull();
});

it.each([true, false])('leicesterSquare_reducedMotion_%s_controlsThePressAndLights', (reduced) => {
  installMatchMedia(reduced);
  const clock = vi.spyOn(performance, 'now').mockReturnValue(0);
  const scene = buildLeicesterSquare();
  const flash = scene.group.getObjectByName('camera-flash') as
    | THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
    | undefined;
  const crowd = scene.group.getObjectByName('premiere-crowd') as THREE.InstancedMesh;
  const beam = scene.group.getObjectByName('premiere-searchlight') as THREE.Mesh;
  const before = crowd.instanceMatrix.version;
  const angle = beam.rotation.z;
  expect(scene.group.getObjectByName('red-carpet')).toBeDefined();
  expect(scene.group.getObjectByName('press-cameras')).toBeDefined();
  expect(Boolean(flash)).toBe(!reduced);
  scene.tick(-0.008);
  if (flash) {
    expect(flash.position.x).toBeLessThan(0);
    expect(flash.material.uniforms.strength.value).toBe(1);
    clock.mockReturnValue(500);
    scene.tick(0.5);
    expect(flash.material.uniforms.strength.value).toBeLessThan(0.02);
    clock.mockReturnValue(640);
    scene.tick(0.64);
    expect(flash.position.x).toBeGreaterThan(0);
    expect(flash.material.uniforms.strength.value).toBe(1);
  }
  scene.tick(1.7);
  expect(crowd.instanceMatrix.version === before).toBe(reduced);
  expect(beam.rotation.z === angle).toBe(reduced);
  const release = vi.spyOn(crowd, 'dispose');
  const textures = vi.spyOn(THREE.CanvasTexture.prototype, 'dispose');
  const beams = vi.spyOn(beam.geometry, 'dispose');
  scene.dispose();
  expect(release).toHaveBeenCalledTimes(1);
  expect(beams).toHaveBeenCalledTimes(1);
  expect(textures).toHaveBeenCalledTimes(6);
});
