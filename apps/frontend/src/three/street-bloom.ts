import * as THREE from 'three';
import type { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const LEVELS = 6;
/** Sunlit cream walls reach 1.0 to 1.3 before tone mapping and may only just begin to glow. */
const KNEE_FROM = 0.95;
const KNEE_TO = 2.4;
/** One hot pixel must not swell into a blob that shimmers as the camera turns. */
const BRIGHTEST = 24;
const SPREAD = 0.62;

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

const SHRINK_SHADER = `
  uniform sampler2D source;
  uniform vec2 pixel;
  varying vec2 vUv;
  vec3 at(float x, float y) {
    vec3 c = textureLod(source, vUv + vec2(x, y) * pixel, 0.0).rgb;
    #ifdef FIRST
      c = any(isnan(c)) ? vec3(0.0) : min(c, vec3(${BRIGHTEST.toFixed(1)}));
      float peak = max(c.r, max(c.g, c.b));
      c *= smoothstep(${KNEE_FROM.toFixed(2)}, ${KNEE_TO.toFixed(2)}, peak);
    #endif
    return c;
  }
  void main() {
    vec3 inner = at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0);
    vec3 edges = at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, -2.0) + at(0.0, 2.0);
    vec3 corners = at(-2.0, -2.0) + at(2.0, -2.0) + at(-2.0, 2.0) + at(2.0, 2.0);
    gl_FragColor = vec4(inner * 0.125 + edges * 0.0625 + corners * 0.03125 + at(0.0, 0.0) * 0.125, 1.0);
  }`;

const GROW_SHADER = `
  uniform sampler2D source;
  uniform sampler2D wider;
  uniform vec2 pixel;
  varying vec2 vUv;
  vec3 at(float x, float y) { return textureLod(wider, vUv + vec2(x, y) * pixel, 0.0).rgb; }
  void main() {
    vec3 halo = at(0.0, 0.0) * 4.0;
    halo += (at(-1.0, 0.0) + at(1.0, 0.0) + at(0.0, -1.0) + at(0.0, 1.0)) * 2.0;
    halo += at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0);
    gl_FragColor = vec4(mix(textureLod(source, vUv, 0.0).rgb, halo / 16.0, ${SPREAD.toFixed(2)}), 1.0);
  }`;

export class StreetBloom {
  private readonly shrunk = Array.from({ length: LEVELS }, target);
  private readonly grown = Array.from({ length: LEVELS - 1 }, target);
  private readonly first = pass(SHRINK_SHADER, { FIRST: '' });
  private readonly shrink = pass(SHRINK_SHADER);
  private readonly grow = pass(GROW_SHADER);
  readonly materials: THREE.Material[] = [this.first, this.shrink, this.grow];

  get texture(): THREE.Texture {
    return this.grown[0].texture;
  }

  setSize(width: number, height: number) {
    this.shrunk.forEach((level, i) => {
      const [w, h] = [width, height].map((side) => Math.max(1, Math.round(side / 2 ** (i + 1))));
      level.setSize(w, h);
      this.grown[i]?.setSize(w, h);
    });
  }

  glow(renderer: THREE.WebGLRenderer, quad: FullScreenQuad, picture: THREE.WebGLRenderTarget) {
    const draw = (material: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget) => {
      material.uniforms.pixel.value.set(1 / from.width, 1 / from.height);
      quad.material = material;
      renderer.setRenderTarget(to);
      quad.render(renderer);
    };
    let from = picture;
    for (const level of this.shrunk) {
      const material = from === picture ? this.first : this.shrink;
      material.uniforms.source.value = from.texture;
      draw(material, from, level);
      from = level;
    }
    for (let i = LEVELS - 2; i >= 0; i--) {
      this.grow.uniforms.source.value = this.shrunk[i].texture;
      this.grow.uniforms.wider.value = from.texture;
      draw(this.grow, from, this.grown[i]);
      from = this.grown[i];
    }
  }

  dispose() {
    for (const thing of [...this.shrunk, ...this.grown, this.first, this.shrink, this.grow]) thing.dispose();
  }
}

function target() {
  return new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
}

function pass(fragmentShader: string, defines: Record<string, string> = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    defines,
    uniforms: { source: { value: null }, wider: { value: null }, pixel: { value: new THREE.Vector2() } },
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
}
