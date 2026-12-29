import * as THREE from 'three';
import { later } from './paint-later';
import { createRehearsal } from './rehearsal';

interface FakeProgram {
  id: number;
  program: null;
  usedTimes: number;
}

function theatre() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const sun = new THREE.DirectionalLight();
  scene.add(sun);
  const held = new Map<THREE.Material, { programs: Map<string, FakeProgram> }>();
  const programs: FakeProgram[] = [];
  const drawn: { parts: string[]; lights: number; shadowOnly: boolean }[] = [];
  const compiled = vi.fn();
  const passes = vi.fn();
  const fence = vi.fn(() => ({}));
  const isDone = vi.fn(() => 1);

  const programFor = (material: THREE.Material) => {
    const key = material.customProgramCacheKey();
    const known = programs.find((_, i) => keys[i] === key);
    if (known) return known;
    const made = { id: programs.length, program: null, usedTimes: 1 };
    programs.push(made);
    keys.push(key);
    return made;
  };
  const keys: string[] = [];

  const renderer = {
    info: { programs },
    properties: { get: (material: THREE.Material) => held.get(material) ?? {} },
    getContext: () => ({
      SIGNALED: 1,
      UNSIGNALED: 0,
      getExtension: () => null,
      fenceSync: fence,
      flush: () => undefined,
      getSyncParameter: isDone,
      deleteSync: () => undefined,
    }),
    compile: (root: THREE.Object3D) => {
      compiled();
      root.traverse((object) => {
        if (object instanceof THREE.Mesh)
          held.set(object.material, { programs: new Map([['', programFor(object.material)]]) });
      });
    },
    render: (root: THREE.Object3D, eye: THREE.Camera) => {
      const parts: THREE.Mesh[] = [];
      let lights = 0;
      root.traverseVisible((object) => {
        if (!object.layers.test(eye.layers)) return;
        if (object instanceof THREE.Light) lights++;
        if (object instanceof THREE.Mesh) parts.push(object);
      });
      for (const part of parts)
        if (part.castShadow) part.onAfterShadow(...([] as unknown as Parameters<typeof part.onAfterShadow>));
      drawn.push({
        parts: parts.map(({ name }) => name),
        lights,
        shadowOnly: !parts.some(({ layers }) => layers.test(eye.layers)),
      });
    },
  } as unknown as THREE.WebGLRenderer;

  const part = (name: string, shader: string, castShadow = false) => {
    const material = new THREE.MeshStandardMaterial();
    material.customProgramCacheKey = () => shader;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    return mesh;
  };
  const rehearsal = createRehearsal(renderer, scene, camera, () => {
    passes();
    return [];
  });
  const { signal } = new AbortController();
  return { scene, camera, sun, programs, drawn, compiled, passes, fence, isDone, part, rehearsal, signal };
}

it('rehearsal_newStreet_drawsOnePartForEachShader', async () => {
  const { scene, drawn, passes, part, rehearsal, signal } = theatre();
  scene.add(part('wall', 'stone'), part('step', 'stone'), part('pane', 'glass'));
  await rehearsal.run(signal);
  expect(drawn.map(({ parts }) => parts)).toEqual([['wall'], ['pane']]);
  expect(passes).toHaveBeenCalledOnce();
});

it('rehearsal_shadowOfANewKind_fallsBeforeAnythingIsCompiled', async () => {
  const { scene, drawn, compiled, part, rehearsal, signal } = theatre();
  scene.add(part('wall', 'stone', true));
  compiled.mockImplementation(() => expect(drawn).toEqual([{ parts: ['wall'], lights: 1, shadowOnly: true }]));
  await rehearsal.run(signal);
  expect(compiled).toHaveBeenCalledOnce();
  expect(drawn.map(({ shadowOnly }) => shadowOnly)).toEqual([true, false]);
});

it('rehearsal_picturesStillToPaint_areReadyBeforeTheFirstPartIsDrawn', async () => {
  const { scene, drawn, compiled, part, rehearsal, signal } = theatre();
  const paint = vi.fn(() =>
    expect({ compiled: compiled.mock.calls.length, drawn: drawn.length }).toEqual({ compiled: 1, drawn: 0 })
  );
  later(paint);
  scene.add(part('wall', 'stone'));
  await rehearsal.run(signal);
  expect(paint).toHaveBeenCalledOnce();
});

it('rehearsal_cardBusyWithTheShadows_paintsMeanwhile', async () => {
  const { scene, isDone, compiled, part, rehearsal, signal } = theatre();
  isDone.mockReturnValueOnce(0);
  const paint = vi.fn(() => expect(compiled).not.toHaveBeenCalled());
  later(paint);
  scene.add(part('wall', 'stone', true));
  await rehearsal.run(signal);
  expect(paint).toHaveBeenCalledOnce();
});

async function waitsForACardThatTakes(ms: number) {
  const { scene, fence, isDone, part, rehearsal, signal } = theatre();
  let now = 0;
  const clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
  isDone.mockImplementation(() => {
    now += ms;
    return 1;
  });
  for (let i = 0; i < 8; i++) scene.add(part(`wall ${i}`, `stone ${i}`));
  await rehearsal.run(signal);
  clock.mockRestore();
  return fence.mock.calls.length;
}

it('rehearsal_slowCard_isWaitedForAfterEachPart', async () => {
  expect(await waitsForACardThatTakes(60)).toBe(8);
});

it('rehearsal_quickCard_isWaitedForAfterSeveralParts', async () => {
  expect(await waitsForACardThatTakes(2)).toBe(3);
});

it('rehearsal_streetLikeTheLastOne_drawsNothing', async () => {
  const { scene, drawn, part, rehearsal, signal } = theatre();
  const street = part('wall', 'stone', true);
  scene.add(street);
  await rehearsal.run(signal);
  scene.remove(street);
  scene.add(part('other wall', 'stone', true));
  await rehearsal.run(signal);
  expect(drawn).toHaveLength(2);
});

it('rehearsal_partOutOfSight_isDrawnAndLeftAsItWas', async () => {
  const { scene, camera, sun, drawn, part, rehearsal, signal } = theatre();
  const hover = new THREE.Group();
  hover.visible = false;
  const lamp = new THREE.PointLight();
  const glow = part('glow', 'glow');
  hover.add(glow, lamp);
  scene.add(hover);
  await rehearsal.run(signal);
  expect(drawn).toEqual([{ parts: ['glow'], lights: 1, shadowOnly: false }]);
  expect(hover.visible).toBe(false);
  expect(glow.frustumCulled).toBe(true);
  expect(glow.layers.mask).toBe(1);
  expect(camera.layers.mask).toBe(1);
  expect(sun.layers.isEnabled(0)).toBe(true);
});

it('rehearsal_streetReplacedMeanwhile_startsOverWithTheNewOne', async () => {
  const { scene, drawn, passes, part, rehearsal, signal } = theatre();
  const first = part('first', 'stone');
  scene.add(first);
  passes.mockImplementationOnce(() => {
    scene.remove(first);
    scene.add(part('second', 'brick'));
  });
  await rehearsal.run(signal);
  expect(drawn.map(({ parts }) => parts)).toEqual([['second']]);
});

it('rehearsal_worldTornDown_stopsDrawing', async () => {
  const { scene, drawn, passes, part, rehearsal } = theatre();
  const leaving = new AbortController();
  scene.add(part('wall', 'stone'));
  passes.mockImplementation(() => leaving.abort());
  await rehearsal.run(leaving.signal);
  expect(drawn).toHaveLength(0);
});

it('rehearsal_shaderSeenTwice_isHeldOnceForTheNextStreet', async () => {
  const { scene, programs, part, rehearsal, signal } = theatre();
  scene.add(part('wall', 'stone'));
  await rehearsal.run(signal);
  await rehearsal.run(signal);
  expect(programs.map(({ usedTimes }) => usedTimes)).toEqual([2]);
});

it('rehearsal_handWrittenShader_staysWithItsFirstMaterial', async () => {
  const { scene, rehearsal, signal } = theatre();
  const [shade, twin, other] = ['void main() {}', 'void main() {}', 'void main() { discard; }'].map(
    (fragmentShader) => new THREE.ShaderMaterial({ fragmentShader })
  );
  const released: THREE.Material[] = [];
  for (const material of [shade, twin, other]) {
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), material));
    material.addEventListener('dispose', () => released.push(material));
  }
  await rehearsal.run(signal);
  for (const material of [shade, twin, other]) material.dispose();
  expect(released).toEqual([twin]);
});

function backstage() {
  const { scene, part, ...rest } = theatre();
  const street = new THREE.Group();
  street.visible = false;
  street.add(part('wall', 'stone', true), part('step', 'stone'), part('pane', 'glass'));
  scene.add(street);
  return { scene, part, street, ...rest };
}

it('runHidden_newSet_drawsEachPartItWillShowAndStaysHidden', async () => {
  const { street, drawn, programs, part, rehearsal, signal } = backstage();
  const spare = part('spare', 'never seen');
  spare.visible = false;
  street.add(spare);
  await rehearsal.runHidden([street], signal);
  expect(drawn.map(({ parts, shadowOnly }) => [...parts, shadowOnly])).toEqual([
    ['wall', true],
    ['wall', false],
    ['step', false],
    ['pane', false],
  ]);
  expect(programs).toHaveLength(2);
  expect(street.visible).toBe(false);
});

it('runHidden_eachNewShader_isTheLastWorkOfItsFrame', async () => {
  const { street, drawn, rehearsal, signal } = backstage();
  const frames = vi.spyOn(window, 'requestAnimationFrame');
  const framesBefore: number[] = [];
  drawn.push = (...shot) => framesBefore.push(frames.mock.calls.length) + shot.length;
  await rehearsal.runHidden([street], signal);
  const [shadow, wall, step, pane] = framesBefore;
  expect(wall).toBeGreaterThan(shadow);
  expect(step).toBeGreaterThan(wall);
  expect(pane).toBe(step);
  frames.mockRestore();
});

it('runHidden_shaderAlreadyOnTheStreet_isNotForgottenWithItsMaterial', async () => {
  const { scene, street, rehearsal, signal } = backstage();
  const glow = new THREE.ShaderMaterial({ fragmentShader: 'void main() {}' });
  const released = vi.fn();
  glow.addEventListener('dispose', released);
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(), glow));
  await rehearsal.runHidden([street], signal);
  glow.dispose();
  expect(released).not.toHaveBeenCalled();
});

it('runHidden_worldTornDownWhileCompiling_compilesPaintsAndDrawsNothingMore', async () => {
  const { street, drawn, compiled, rehearsal } = backstage();
  const leaving = new AbortController();
  const paint = vi.fn();
  later(paint);
  compiled.mockImplementation(() => leaving.abort());
  await rehearsal.runHidden([street], leaving.signal);
  expect(compiled).toHaveBeenCalledOnce();
  expect(paint).not.toHaveBeenCalled();
  expect(drawn).toHaveLength(0);
});

it('runHidden_worldTornDownWhilePainting_paintsAndDrawsNothingMore', async () => {
  const { street, drawn, rehearsal } = backstage();
  const leaving = new AbortController();
  later(() => leaving.abort());
  const paint = vi.fn();
  later(paint);
  await rehearsal.runHidden([street], leaving.signal);
  expect(paint).not.toHaveBeenCalled();
  expect(drawn).toHaveLength(0);
});

it('release_shaderStillBeingLinked_isDeletedOnceTheDriverIsDone', async () => {
  class LinkingProgram {}
  vi.stubGlobal('WebGLProgram', LinkingProgram);
  const program = new LinkingProgram();
  const isDone = vi.fn(() => false);
  const deleteProgram = vi.fn();
  const renderer = {
    info: { programs: [{ program }] },
    getContext: () => ({
      getExtension: () => ({ COMPLETION_STATUS_KHR: 1 }),
      getProgramParameter: isDone,
      deleteProgram,
    }),
  } as unknown as THREE.WebGLRenderer;
  const { release } = createRehearsal(renderer, new THREE.Scene(), new THREE.PerspectiveCamera(), () => []);
  const released = release();
  await vi.waitFor(() => expect(isDone.mock.calls.length).toBeGreaterThan(2));
  expect(deleteProgram).not.toHaveBeenCalled();
  isDone.mockReturnValue(true);
  await released;
  expect(deleteProgram).toHaveBeenCalledExactlyOnceWith(program);
  vi.unstubAllGlobals();
});
