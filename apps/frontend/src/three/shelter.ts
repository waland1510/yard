import * as THREE from 'three';
import { isGlass, isRestless } from './mesh-flags';

const ACROSS = 128;
const TEXELS = 1024;
/** Over every roof one can stand under, and below the top of a painted sky. */
const TOP = 40;
const DEEP = 45;
const NOWHERE = -1000;

export interface ShelterUniforms {
  shelter: { value: THREE.Texture | null };
  shelterTop: { value: number };
}

export interface Shelter {
  readonly uniforms: ShelterUniforms;
  under: (street: THREE.Object3D, except: readonly THREE.Object3D[]) => void;
  refresh: () => void;
  redraw: () => void;
  dispose: () => void;
}

export const openAir = (): ShelterUniforms => ({ shelter: { value: null }, shelterTop: { value: NOWHERE } });

export const SHELTERED = `
  uniform sampler2D shelter;
  uniform float shelterTop;
  bool sheltered(vec3 at) {
    vec2 spot = 0.5 + vec2(at.x, -at.z) / ${ACROSS.toFixed(1)};
    if (any(lessThan(spot, vec2(0.0))) || any(greaterThan(spot, vec2(1.0)))) return false;
    return at.y < shelterTop - texture2D(shelter, spot).r * ${DEEP.toFixed(1)};
  }`;

export function createShelter(renderer: THREE.WebGLRenderer): Shelter {
  const uniforms = openAir();
  const eye = new THREE.OrthographicCamera(-ACROSS / 2, ACROSS / 2, ACROSS / 2, -ACROSS / 2, 0, DEEP);
  eye.position.y = TOP;
  eye.rotation.x = -Math.PI / 2;
  const blank = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, fog: false });
  let target: THREE.WebGLRenderTarget | null = null;
  let street: THREE.Object3D | null = null;
  let movable: readonly THREE.Object3D[] = [];

  function draw() {
    if (!street) return;
    const depthTexture = target?.depthTexture ?? new THREE.DepthTexture(TEXELS, TEXELS);
    target ??= new THREE.WebGLRenderTarget(TEXELS, TEXELS, { format: THREE.RedFormat, depthTexture });
    const left: THREE.Object3D[] = [];
    const leaveOut = (part: THREE.Object3D) => {
      if (!part.layers.isEnabled(0)) return;
      part.layers.disable(0);
      left.push(part);
    };
    street.updateWorldMatrix(true, true);
    street.traverseVisible((part) => {
      if (isRestless(part) || movable.includes(part)) part.traverse(leaveOut);
      else if (!keepsOut(part)) leaveOut(part);
    });
    const stage = new THREE.Scene();
    stage.overrideMaterial = blank;
    stage.matrixWorldAutoUpdate = false;
    // Not `add`: that would take it out of the scene it stands in.
    stage.children.push(street);
    const bound = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(target);
      renderer.render(stage, eye);
    } finally {
      renderer.setRenderTarget(bound);
      for (const part of left) part.layers.enable(0);
    }
    uniforms.shelter.value = depthTexture;
  }

  function refresh() {
    uniforms.shelterTop.value = street?.parent && street.visible && uniforms.shelter.value ? TOP : NOWHERE;
  }

  return {
    uniforms,
    under(next, except) {
      street = next;
      movable = except;
      draw();
      refresh();
    },
    refresh,
    redraw: draw,
    dispose() {
      target?.dispose();
      blank.dispose();
      street = null;
      movable = [];
    },
  };
}

function keepsOut(part: THREE.Object3D): boolean {
  if (!(part instanceof THREE.Mesh)) return false;
  return [part.material].flat().some((material) => material.depthWrite || isGlass(material));
}
