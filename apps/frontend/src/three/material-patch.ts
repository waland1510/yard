import type * as THREE from 'three';

export type ShaderPatch = (shader: THREE.WebGLProgramParametersWithUniforms, renderer: THREE.WebGLRenderer) => void;

const PATCHES = new WeakMap<THREE.Material, Map<string, ShaderPatch>>();

/** `key` must name the edit and its variant: materials with the same keys share one compiled program. */
export function patchMaterial<T extends THREE.Material>(material: T, key: string, patch: ShaderPatch): T {
  let patches = PATCHES.get(material);
  if (!patches) {
    const made = new Map<string, ShaderPatch>();
    patches = made;
    PATCHES.set(material, made);
    material.onBeforeCompile = (shader, renderer) => {
      for (const apply of made.values()) apply(shader, renderer);
    };
    material.customProgramCacheKey = () => [...made.keys()].join('|');
  }
  patches.set(key, patch);
  material.needsUpdate = true;
  return material;
}

export function patchesOn(material: THREE.Material): readonly string[] {
  return [...(PATCHES.get(material)?.keys() ?? [])];
}
