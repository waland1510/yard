import * as THREE from 'three';
import { markRestless } from './mesh-flags';
import { createStreetMirror, reflectsStreet } from './street-mirror';
import { wetUniforms } from './wet-ground';

function setting() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(66, 1.6, 0.05, 400);
  camera.position.set(0, 1.7, 0);
  const drawn: { visible: string[]; lights: number[]; shadows: boolean; down: boolean }[] = [];
  let bound: THREE.WebGLRenderTarget | null = null;
  const freed = vi.fn();
  const shadowMap = { autoUpdate: true };
  const renderer = {
    coordinateSystem: THREE.WebGLCoordinateSystem,
    shadowMap,
    getRenderTarget: () => bound,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null) => {
      if (target instanceof THREE.WebGLCubeRenderTarget && target !== bound) target.addEventListener('dispose', freed);
      bound = target;
    },
    render: (root: THREE.Object3D, face: THREE.Camera) => {
      if (root !== scene) return;
      const visible: string[] = [];
      const lights: number[] = [];
      root.traverseVisible((object) => {
        if (!object.layers.test(face.layers)) return;
        if (object.name) visible.push(object.name);
        if (object instanceof THREE.Light) lights.push(object.intensity);
      });
      drawn.push({
        visible,
        lights,
        shadows: shadowMap.autoUpdate,
        down: face.getWorldDirection(new THREE.Vector3()).y < -0.9,
      });
    },
  } as unknown as THREE.WebGLRenderer;
  const mirror = createStreetMirror(renderer, scene, camera);
  const wetStreet = () => {
    const street = new THREE.Group();
    const wet = wetUniforms();
    reflectsStreet(street, wet);
    scene.add(street);
    return { street, wet };
  };
  return { scene, camera, drawn, freed, mirror, renderer, wetStreet };
}

it('streetMirror_wetStreet_isPictured_onceFromUnderTheRoad', () => {
  const { drawn, mirror, renderer, wetStreet } = setting();
  const { wet } = wetStreet();
  mirror.refresh();
  mirror.refresh();
  expect(drawn).toHaveLength(5);
  expect(drawn.some(({ down }) => down)).toBe(false);
  expect(drawn.map(({ shadows }) => shadows)).toEqual([true, false, false, false, false]);
  expect(renderer.shadowMap.autoUpdate).toBe(true);
  expect(renderer.getRenderTarget()).toBeNull();
  expect(wet.mirrorReady.value).toBe(1);
  expect(wet.mirror.value).toBeInstanceOf(THREE.CubeTexture);
  expect(wet.mirrorEye.value.y).toBeCloseTo(-1.66);
});

it('streetMirror_dryStreet_drawsNothingAndFreesThePicture', () => {
  const { scene, drawn, freed, mirror, wetStreet } = setting();
  const { street, wet } = wetStreet();
  mirror.refresh();
  scene.remove(street);
  scene.add(new THREE.Group());
  mirror.refresh();
  expect(drawn).toHaveLength(5);
  expect(freed).toHaveBeenCalledOnce();
  expect(wet.mirror.value).toBeNull();
});

it('streetMirror_movingEye_waitsUntilItRests', () => {
  const { camera, drawn, mirror, wetStreet } = setting();
  const { wet } = wetStreet();
  mirror.refresh();
  for (const height of [2, 2.4, 2.8]) {
    camera.position.y = height;
    mirror.refresh();
  }
  expect(drawn).toHaveLength(5);
  mirror.refresh();
  expect(drawn).toHaveLength(10);
  expect(wet.mirrorEye.value.y).toBeCloseTo(-2.76);
});

it('streetMirror_newStreetDuringARide_doesNotWait', () => {
  const { camera, drawn, mirror, wetStreet } = setting();
  wetStreet();
  camera.position.set(4, 2, 9);
  mirror.refresh();
  expect(drawn).toHaveLength(5);
});

it('streetMirror_thingsThatMove_stayOutAndComeBack', () => {
  const { scene, drawn, mirror, wetStreet } = setting();
  wetStreet();
  const [parked, cab] = ['parked', 'cab'].map((name) => {
    const thing = new THREE.Group();
    thing.name = name;
    scene.add(thing);
    return thing;
  });
  markRestless(cab);
  mirror.refresh();
  for (const { visible } of drawn) expect(visible).toEqual(['parked']);
  expect([parked, cab].map(({ visible, layers }) => visible && layers.isEnabled(0))).toEqual([true, true]);
});

it('streetMirror_lampOnSomethingThatMoves_isCountedButDark', () => {
  const { scene, drawn, mirror, wetStreet } = setting();
  wetStreet();
  const [cab, door, unseen] = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
  const lamp = new THREE.PointLight(0xffffff, 9);
  scene.add(cab.add(door.add(lamp), unseen), new THREE.SpotLight(0xffffff, 300));
  for (const moving of [cab, door]) markRestless(moving);
  unseen.layers.disable(0);
  mirror.refresh();
  for (const { lights } of drawn) expect(lights).toEqual([0, 300]);
  expect(lamp.intensity).toBe(9);
  expect(unseen.layers.isEnabled(0)).toBe(false);
});

it('streetMirror_switchedOff_letsGoOfTheStreet', () => {
  const { drawn, mirror, wetStreet } = setting();
  const { wet } = wetStreet();
  mirror.refresh();
  mirror.setEnabled(false);
  mirror.refresh();
  expect([drawn.length, wet.mirrorReady.value, wet.mirror.value]).toEqual([5, 0, null]);
  mirror.setEnabled(true);
  mirror.refresh();
  expect(wet.mirrorReady.value).toBe(1);
  mirror.dispose();
  expect(wet.mirror.value).toBeNull();
});
