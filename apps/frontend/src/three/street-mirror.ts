import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { isRestless } from './mesh-flags';
import { MSAA_SAMPLES } from './post-processing';
import type { WetUniforms } from './wet-ground';

export interface StreetMirror {
  /** Call before each frame is rendered. */
  refresh: () => void;
  /** A change of sky or light is not noticed without this call. */
  invalidate: () => void;
  setEnabled: (enabled: boolean) => void;
  dispose: () => void;
}

export const MIRROR_FACE = 512;
/** The cut must clear every pavement and its paint, or the ground mirrors itself. */
const ROAD_LEVEL = 0.02;
const CUT_ABOVE = 0.14;
const EYE_SLACK = 0.03;
const DOWN = 3;

const COPY_SHADER = {
  vertexShader: `
    void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D picture;
    void main() {
      vec3 seen = texelFetch(picture, ivec2(gl_FragCoord.xy), 0).rgb;
      // One texel that is not a number would whiten a whole block of the smaller, blurred copies.
      gl_FragColor = vec4(any(isnan(seen)) || any(isinf(seen)) ? vec3(0.0) : seen, 1.0);
    }`,
};

const surfaces = new WeakMap<THREE.Object3D, WetUniforms>();

export function reflectsStreet(root: THREE.Object3D, uniforms: WetUniforms): void {
  surfaces.set(root, uniforms);
}

/** The picture is only right from where it was taken: the player may turn, not walk. */
export function createStreetMirror(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera
): StreetMirror {
  let target: THREE.WebGLCubeRenderTarget | null = null;
  const copy = new THREE.ShaderMaterial({
    ...COPY_SHADER,
    uniforms: { picture: { value: null } },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new FullScreenQuad(copy);
  let shown: WetUniforms[] = [];
  let enabled = true;
  let stale = true;
  const eye = new THREE.Vector3();
  const before = new THREE.Vector3();
  const invalidate = () => {
    stale = true;
  };
  scene.addEventListener('childadded', invalidate);
  scene.addEventListener('childremoved', invalidate);

  function release() {
    for (const uniforms of shown) {
      uniforms.mirrorReady.value = 0;
      uniforms.mirror.value = null;
    }
    shown = [];
    target?.dispose();
    target = null;
  }

  function wetInSight(): WetUniforms[] {
    const found: WetUniforms[] = [];
    scene.traverseVisible((object) => {
      const uniforms = surfaces.get(object);
      if (uniforms) found.push(uniforms);
    });
    return found;
  }

  function capture(wet: WetUniforms[]) {
    target ??= new THREE.WebGLCubeRenderTarget(MIRROR_FACE, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearMipmapLinearFilter,
      generateMipmaps: true,
    });
    const cube = new THREE.CubeCamera(0.1, camera.far, target);
    cube.position.set(eye.x, 2 * ROAD_LEVEL - eye.y, eye.z);
    cube.coordinateSystem = renderer.coordinateSystem;
    cube.updateCoordinateSystem();
    cube.updateMatrixWorld(true);

    const unseen: THREE.Object3D[] = [];
    const unlit = new Map<THREE.Light, number>();
    const leaveOut = (part: THREE.Object3D) => {
      // With a lamp fewer in the scene every lit material would be compiled again, so lamps only go out.
      if (part instanceof THREE.Light) {
        if (!unlit.has(part)) unlit.set(part, part.intensity);
        part.intensity = 0;
      } else if (part.layers.isEnabled(0)) {
        part.layers.disable(0);
        unseen.push(part);
      }
    };
    scene.traverseVisible((object) => {
      if (isRestless(object) || isMist(object)) object.traverse(leaveOut);
    });
    // The ground is drawn too, and may not read the picture being taken.
    for (const uniforms of [...shown, ...wet]) {
      uniforms.mirrorReady.value = 0;
      uniforms.mirror.value = null;
    }
    const bound = renderer.getRenderTarget();
    const { texture } = target;
    // Smoothed like the picture on screen: a driver prepares each shader anew for another kind of target.
    const face = new THREE.WebGLRenderTarget(MIRROR_FACE, MIRROR_FACE, {
      type: THREE.HalfFloatType,
      samples: MSAA_SAMPLES.high,
    });
    copy.uniforms.picture.value = face.texture;
    try {
      const views = cube.children as THREE.PerspectiveCamera[];
      views.forEach((view, i) => {
        if (i === DOWN) return;
        clipBelow(view, ROAD_LEVEL + CUT_ABOVE);
        renderer.setRenderTarget(face);
        renderer.render(scene, view);
        renderer.shadowMap.autoUpdate = false;
        texture.generateMipmaps = i === views.length - 1;
        renderer.setRenderTarget(target, i);
        quad.render(renderer);
      });
    } finally {
      renderer.shadowMap.autoUpdate = true;
      renderer.setRenderTarget(bound);
      face.dispose();
      for (const part of unseen) part.layers.enable(0);
      for (const [lamp, intensity] of unlit) lamp.intensity = intensity;
    }
    for (const uniforms of wet) {
      uniforms.mirror.value = texture;
      uniforms.mirrorEye.value.copy(cube.position);
      uniforms.mirrorReady.value = 1;
    }
    shown = wet;
  }

  return {
    refresh() {
      const steady = before.equals(camera.position);
      before.copy(camera.position);
      if (!enabled) return;
      const moved = shown.length > 0 && eye.distanceToSquared(camera.position) > EYE_SLACK ** 2;
      if (!stale && !(moved && steady)) return;
      const wet = wetInSight();
      if (wet.length === 0) {
        stale = false;
        return release();
      }
      // A capture costs five renders: on a ride only a street without a picture gets one.
      if (!steady && wet.every((uniforms) => uniforms.mirrorReady.value > 0)) return;
      stale = false;
      eye.copy(camera.position);
      capture(wet);
    },
    invalidate,
    setEnabled(next) {
      enabled = next;
      stale = true;
      if (!next) release();
    },
    dispose() {
      scene.removeEventListener('childadded', invalidate);
      scene.removeEventListener('childremoved', invalidate);
      copy.dispose();
      quad.dispose();
      release();
    },
  };
}

/** Mist is told from painted skies by size alone: a sky must be over 75 m in radius. */
function isMist(object: THREE.Object3D): boolean {
  if (!(object instanceof THREE.Mesh) || Array.isArray(object.material)) return false;
  const { transparent, depthWrite, blending } = object.material as THREE.Material;
  if (!transparent || depthWrite || blending !== THREE.NormalBlending) return false;
  const geometry = object.geometry as THREE.BufferGeometry;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  const radius = (geometry.boundingSphere?.radius ?? 0) * object.matrixWorld.getMaxScaleOnAxis();
  return radius > 5 && radius < 75;
}

const plane = new THREE.Plane();
const clip = new THREE.Vector4();
const corner = new THREE.Vector4();

/** Tilts the near plane because clipping planes would recompile every material. */
function clipBelow(face: THREE.PerspectiveCamera, height: number) {
  face.updateProjectionMatrix();
  face.matrixWorldInverse.copy(face.matrixWorld).invert();
  plane.normal.set(0, 1, 0);
  plane.constant = -height;
  plane.applyMatrix4(face.matrixWorldInverse);
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
  const m = face.projectionMatrix.elements;
  corner.set(
    (Math.sign(clip.x) * Math.sign(m[0]) + m[8]) / m[0],
    (Math.sign(clip.y) * Math.sign(m[5]) + m[9]) / m[5],
    -1,
    (1 + m[10]) / m[14]
  );
  clip.multiplyScalar(2 / clip.dot(corner));
  [m[2], m[6], m[10], m[14]] = [clip.x, clip.y, clip.z + 1, clip.w];
  face.projectionMatrixInverse.copy(face.projectionMatrix).invert();
}
