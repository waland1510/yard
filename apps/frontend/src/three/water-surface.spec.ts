import * as THREE from 'three';
import { createStreetMirror } from './street-mirror';
import { type OpenWater, openWater, TIDEWAY } from './water-surface';

const RIVER: OpenWater = { body: TIDEWAY, bank: 40, chop: 0.1 };

const river = (options: Partial<OpenWater> = {}) =>
  openWater('river', new THREE.PlaneGeometry(20, 20).rotateX(-Math.PI / 2), { ...RIVER, ...options });

const ferry = () => ({ track: new THREE.Vector4(3, 12, 0, 1), hull: [4, 1, 2] as const, paint: 0x224488 });

function compiled(options: Partial<OpenWater> = {}) {
  const { material } = river(options);
  const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
  const shader = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader, fragmentShader };
  material.onBeforeCompile(shader as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
  return shader;
}

it('openWater_shader_keepsTheAnchorsOtherEditsHoldOnTo', () => {
  const { vertexShader, fragmentShader } = compiled();
  expect(vertexShader).toContain('#include <begin_vertex>');
  for (const token of ['color_fragment', 'roughnessmap_fragment', 'normal_fragment_maps', 'opaque_fragment'])
    expect(fragmentShader).toContain(`#include <${token}>`);
});

it('openWater_vessel_isFollowedThroughTheTrackOfItsOwner', () => {
  const vessel = ferry();
  const { uniforms } = compiled({ vessels: { ferry: vessel } });
  expect(uniforms.ferry.value).toBe(vessel.track);
  expect(uniforms.ferryWake.value).toBe(1);
});

it('openWater_program_isSharedByWatersWithTheSameThingsInThem', () => {
  const key = (options: Partial<OpenWater>) => river(options).material.customProgramCacheKey();
  const pier = [0, 20, 2, 2] as const;
  expect(key({ piers: [pier], body: 0x112233 })).toBe(key({ piers: [pier] }));
  expect(key({ piers: [pier, pier] })).not.toBe(key({ piers: [pier] }));
  expect(key({ vessels: { ferry: ferry() } })).not.toBe(key({}));
});

it('openWater_pictures_canBeFoundOnTheMaterialAndAreShared', () => {
  const [a, b] = [river(), river()].map(({ material }) =>
    Object.values(material).filter((value) => value instanceof THREE.Texture)
  );
  expect(a).toHaveLength(2);
  expect(b).toEqual(a);
});

it('openWater_inTheStreet_isGivenItsReflection', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, 1.6, 0.05, 400);
  camera.position.y = 1.7;
  const water = river();
  scene.add(water);
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => null,
    setRenderTarget: vi.fn(),
    render: vi.fn(),
  } as unknown as THREE.WebGLRenderer;
  const shader = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: '', fragmentShader: '' };
  water.material.onBeforeCompile(shader as THREE.WebGLProgramParametersWithUniforms, renderer);
  createStreetMirror(renderer, scene, camera).refresh();
  expect(shader.uniforms.mirrorReady.value).toBe(1);
  expect(shader.uniforms.mirror.value).toBeInstanceOf(THREE.CubeTexture);
});
