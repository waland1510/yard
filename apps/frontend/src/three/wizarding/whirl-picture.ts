import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export interface AllRound {
  readonly texture: THREE.CubeTexture;
  /** Takes one side at each call, or it would hold up the page. True once all of them are there. */
  take: () => boolean;
  dispose: () => void;
}

const NEAR = 0.05;
const FAR = 400;

const COPY = {
  vertexShader: `
    void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D plate;
    void main() {
      vec3 seen = texelFetch(plate, ivec2(gl_FragCoord.xy), 0).rgb;
      // One texel that is not a number would spoil all the smaller copies.
      gl_FragColor = vec4(any(isnan(seen)) || any(isinf(seen)) ? vec3(0.0) : seen, 1.0);
    }`,
};

export function photograph(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  from: THREE.Vector3,
  side: number
): AllRound {
  const target = new THREE.WebGLCubeRenderTarget(side, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
  // Smoothed like the picture on screen: a driver prepares each shader anew for another kind of target.
  const samples = renderer.getRenderTarget()?.samples ?? 0;
  const plate = new THREE.WebGLRenderTarget(side, side, { type: THREE.HalfFloatType, samples });
  const copy = new THREE.ShaderMaterial({
    ...COPY,
    uniforms: { plate: { value: plate.texture } },
    depthTest: false,
    depthWrite: false,
  });
  const quad = new FullScreenQuad(copy);

  const cube = new THREE.CubeCamera(NEAR, FAR, target);
  cube.position.copy(from);
  cube.coordinateSystem = renderer.coordinateSystem;
  cube.updateCoordinateSystem();
  cube.updateMatrixWorld(true);
  const views = cube.children as THREE.PerspectiveCamera[];
  let taken = 0;

  function develop() {
    plate.dispose();
    copy.dispose();
    quad.dispose();
  }

  return {
    texture: target.texture as THREE.CubeTexture,
    take() {
      if (taken === views.length) return true;
      const bound = renderer.getRenderTarget();
      const { autoUpdate } = renderer.shadowMap;
      renderer.shadowMap.autoUpdate = false;
      try {
        renderer.setRenderTarget(plate);
        renderer.render(scene, views[taken]);
        target.texture.generateMipmaps = taken === views.length - 1;
        renderer.setRenderTarget(target, taken);
        quad.render(renderer);
      } finally {
        renderer.shadowMap.autoUpdate = autoUpdate;
        renderer.setRenderTarget(bound);
      }
      taken += 1;
      if (taken < views.length) return false;
      develop();
      return true;
    },
    dispose() {
      if (taken < views.length) develop();
      target.dispose();
    },
  };
}
