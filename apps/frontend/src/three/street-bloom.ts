import * as THREE from 'three';
import type { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

const ACROSS = new THREE.Vector2(1, 0);
const DOWN = new THREE.Vector2(0, 1);

/** Three's bloom, left in its own small texture instead of being blended over the full-size picture. */
export class StreetBloom extends UnrealBloomPass {
  get texture(): THREE.Texture {
    return this.renderTargetsHorizontal[0].texture;
  }

  glow(renderer: THREE.WebGLRenderer, quad: FullScreenQuad, picture: THREE.Texture) {
    const draw = (material: THREE.Material, target: THREE.WebGLRenderTarget) => {
      quad.material = material;
      renderer.setRenderTarget(target);
      quad.render(renderer);
    };
    this.materialHighPassFilter.uniforms.tDiffuse.value = picture;
    draw(this.materialHighPassFilter, this.renderTargetBright);

    let source = this.renderTargetBright;
    this.separableBlurMaterials.forEach((blur, i) => {
      const { colorTexture, direction } = blur.uniforms;
      colorTexture.value = source.texture;
      direction.value = ACROSS;
      draw(blur, this.renderTargetsHorizontal[i]);
      colorTexture.value = this.renderTargetsHorizontal[i].texture;
      direction.value = DOWN;
      source = this.renderTargetsVertical[i];
      draw(blur, source);
    });

    this.compositeMaterial.uniforms.bloomRadius.value = this.radius;
    draw(this.compositeMaterial, this.renderTargetsHorizontal[0]);
  }
}
