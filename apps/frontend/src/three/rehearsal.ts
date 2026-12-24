import * as THREE from 'three';
import { breath, paintNext, paintWaiting } from './paint-later';

export interface Rehearsal {
  /** Compiling is not enough: a driver only finishes a shader at its first draw, and that freezes the page. */
  run: (signal: AbortSignal) => Promise<void>;
  /** The same for sets that are still hidden, in turns so short that the picture goes on meanwhile. */
  runHidden: (sets: readonly THREE.Object3D[], signal: AbortSignal) => Promise<void>;
  /** Lets go of every shader, but not before the driver has made it: deleting it sooner blocks the page. */
  release: () => Promise<void>;
}

type Program = NonNullable<THREE.WebGLRenderer['info']['programs']>[number];
type Part = THREE.Object3D & Pick<THREE.Mesh, 'geometry' | 'material' | 'customDepthMaterial'>;

interface Turn {
  prepares: string[];
  draw: () => void;
}

const LONGEST_COMPILE_MS = 20_000;
const LONGEST_DRAW_MS = 3000;
const TURN_MS = 20;
const SHORT_TURN_MS = 5;
const QUICK_CARD_MS = 15;
const MOST_AT_ONCE = 4;
const STAGE = 31;

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const isPart = (object: THREE.Object3D): object is Part =>
  'geometry' in object && 'material' in object && Boolean(object.material);

const materialsOf = ({ material }: Part) => [material].flat();

function layoutOf(part: Part): string {
  const { attributes } = part.geometry;
  const numbers = Object.keys(attributes).map((name) => {
    const { array, itemSize, normalized } = attributes[name];
    return `${name}${array.constructor.name}${itemSize}${normalized}`;
  });
  return `${part.type} ${'isInstancedMesh' in part} ${numbers}`;
}

export function createRehearsal(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  compileMore: () => readonly THREE.Material[]
): Rehearsal {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const kept = new WeakSet<Program>();
  const rehearsed = new Set<string>();
  const handWritten = new Set<string>();
  let changed = false;
  scene.addEventListener('childadded', () => {
    changed = true;
  });

  /** Three.js throws a program away with its last material, and the next street would compile it again. */
  function keepNewPrograms(): Program[] {
    const fresh = (renderer.info.programs ?? []).filter((program) => !kept.has(program));
    for (const program of fresh) {
      program.usedTimes += 1;
      kept.add(program);
    }
    return fresh;
  }

  /** three.js forgets a shader's text with its last material and would compile the same text again as new. */
  function keepShaders(materials: readonly THREE.Material[]) {
    for (const material of materials) {
      if (!(material instanceof THREE.ShaderMaterial)) continue;
      const text = material.vertexShader + material.fragmentShader;
      if (!handWritten.has(text)) material.dispose = () => undefined;
      handWritten.add(text);
    }
  }

  const isLinked = ({ program }: Program) =>
    !(parallel && program instanceof WebGLProgram) ||
    gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR) === true;

  function programsOf(material: THREE.Material): Program[] {
    const { programs } = renderer.properties.get(material) as { programs?: Map<string, Program> };
    return [...(programs?.values() ?? [])];
  }

  function partsOf(root: THREE.Object3D): Part[] {
    const found: Part[] = [];
    root.traverse((object) => {
      if (isPart(object)) found.push(object);
    });
    return found;
  }

  /** Must run before `renderer.compile`, which skips these: they would queue behind all the others. */
  function shadowTurns(parts: Part[]): Turn[] {
    return parts
      .filter(({ castShadow }) => castShadow)
      .map((part) => ({
        prepares: materialsOf(part).map(({ alphaTest }) =>
          ['shadow', layoutOf(part), part.customDepthMaterial?.customProgramCacheKey(), alphaTest > 0].join()
        ),
        draw: () => drawAlone(part, 'shadow'),
      }));
  }

  function partTurns(parts: Part[]): Turn[] {
    return parts.map((part) => ({
      prepares: materialsOf(part).map((material) => {
        const { blending, transparent, alphaToCoverage } = material;
        const programs = programsOf(material).map(({ id }) => id);
        return [programs, layoutOf(part), blending, transparent, alphaToCoverage].join();
      }),
      draw: () => drawAlone(part),
    }));
  }

  function drawAlone(part: Part, only?: 'shadow') {
    const { mask } = camera.layers;
    const { frustumCulled, onAfterShadow } = part;
    const hidden: THREE.Object3D[] = [];
    scene.traverse((object) => {
      if (object instanceof THREE.Light) object.layers.disable(STAGE);
    });
    scene.traverseVisible((object) => {
      if (object instanceof THREE.Light) object.layers.enable(STAGE);
    });
    for (let at: THREE.Object3D | null = part; at; at = at.parent) {
      if (at.visible) continue;
      at.visible = true;
      hidden.push(at);
    }
    part.frustumCulled = false;
    // Shadows are drawn first, and the picture then leaves out what the camera no longer sees.
    if (only) part.onAfterShadow = () => camera.layers.disableAll();
    part.layers.enable(STAGE);
    camera.layers.set(STAGE);
    renderer.render(scene, camera);
    camera.layers.mask = mask;
    part.layers.disable(STAGE);
    part.frustumCulled = frustumCulled;
    part.onAfterShadow = onAfterShadow;
    for (const object of hidden) object.visible = false;
  }

  async function cardIsDone(meanwhile?: () => void) {
    const from = performance.now();
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const giveUp = from + LONGEST_DRAW_MS;
    while (fence && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED && performance.now() < giveUp) {
      await breath();
      meanwhile?.();
    }
    gl.deleteSync(fence);
    return performance.now() - from;
  }

  async function linked(programs: Program[], signal: AbortSignal) {
    let pending = programs;
    const giveUp = performance.now() + LONGEST_COMPILE_MS;
    while (pending.length > 0 && performance.now() < giveUp && !changed && !signal.aborted) {
      await nextFrame();
      pending = pending.filter((program) => !isLinked(program));
    }
  }

  /** A card that is quick has these shaders from an earlier visit, and then several fit between two pictures. */
  async function perform(turns: Turn[], signal: AbortSignal) {
    let from = performance.now();
    let atOnce = 1;
    let drawn = 0;
    for (const { prepares, draw } of turns) {
      if (prepares.every((each) => rehearsed.has(each))) continue;
      if (performance.now() - from > TURN_MS) {
        await nextFrame();
        from = performance.now();
      }
      if (changed || signal.aborted) return;
      draw();
      for (const each of prepares) rehearsed.add(each);
      drawn += 1;
      if (drawn < atOnce) continue;
      drawn = 0;
      atOnce = (await cardIsDone(paintNext)) < QUICK_CARD_MS ? Math.min(atOnce * 2, MOST_AT_ONCE) : 1;
    }
  }

  /** Draws the known parts too: their textures and buffers would otherwise all be loaded in one frame. */
  async function performMeanwhile(turns: Turn[], signal: AbortSignal) {
    let until = 0;
    for (const { prepares, draw } of turns) {
      if (performance.now() > until) {
        await cardIsDone();
        await nextFrame();
        until = performance.now() + SHORT_TURN_MS;
      }
      if (changed || signal.aborted) return;
      draw();
      if (prepares.every((each) => rehearsed.has(each))) continue;
      for (const each of prepares) rehearsed.add(each);
      until = 0;
    }
  }

  return {
    async run(signal) {
      do {
        changed = false;
        await perform(shadowTurns(partsOf(scene)), signal);
        if (changed || signal.aborted) continue;
        renderer.compile(scene, camera);
        keepShaders([...partsOf(scene).flatMap(materialsOf), ...compileMore()]);
        const fresh = keepNewPrograms();
        await paintWaiting(signal);
        await linked(fresh, signal);
        await perform(partTurns(partsOf(scene)), signal);
        keepNewPrograms();
      } while (changed && !signal.aborted);
    },
    async runHidden(sets, signal) {
      changed = false;
      const parts: Part[] = [];
      for (const child of sets.flatMap(({ children }) => children)) {
        child.traverseVisible((object) => {
          if (isPart(object)) parts.push(object);
        });
      }
      const compiling = parts.map((part) => ({
        prepares: [],
        draw: () => {
          renderer.compile(part, camera, scene);
          keepNewPrograms();
        },
      }));
      await performMeanwhile(compiling, signal);
      keepShaders(parts.flatMap(materialsOf));
      await paintWaiting(signal);
      await linked(renderer.info.programs ?? [], signal);
      await performMeanwhile([...shadowTurns(parts), ...partTurns(parts)], signal);
    },
    async release() {
      changed = false;
      const programs = renderer.info.programs ?? [];
      await linked(programs, new AbortController().signal);
      for (const { program } of programs) gl.deleteProgram(program as WebGLProgram);
    },
  };
}
