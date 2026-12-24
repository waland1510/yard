import * as THREE from 'three';
import type { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

const REACH = 0.75;
/** Metres. Further out the depth is too coarse to rebuild a wall's direction. */
const FADE_FROM = 45;
const FADE_TO = 75;
const MAX_PIXELS = 330_000;

const VERTEX = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/** 1 / distance: it changes evenly across a flat surface in the picture, which the filters rely on. */
const NEARNESS = `
  uniform sampler2D depth;
  uniform vec2 range;
  float nearness(float d) { return mix(1.0 / range.x, 1.0 / range.y, d); }`;

const HORIZON_SHADER = `
  #define SLICES 3
  #define STEPS 4
  ${NEARNESS}
  uniform vec2 lens;
  uniform vec2 pixel;
  varying vec2 vUv;

  // From the middle of the very pixel that is read: half a pixel out, a road seen edge-on gets stripes.
  vec3 place(ivec2 at) {
    float z = 1.0 / nearness(texelFetch(depth, at, 0).r);
    return vec3(((vec2(at) + 0.5) * pixel * 2.0 - 1.0) * lens * z, -z);
  }

  vec3 along(ivec2 at, vec3 here, ivec2 to) {
    vec3 ahead = place(at + to);
    vec3 behind = place(at - to);
    float middle = 1.0 / here.z;
    float a = abs(1.0 / place(at + to * 2).z - 2.0 / ahead.z + middle);
    float b = abs(1.0 / place(at - to * 2).z - 2.0 / behind.z + middle);
    return a < b ? ahead - here : here - behind;
  }

  void main() {
    ivec2 at = ivec2(vUv / pixel + 0.25);
    float away = 1.0 / nearness(texelFetch(depth, at, 0).r);
    float close = 1.0 - smoothstep(${FADE_FROM.toFixed(1)}, ${FADE_TO.toFixed(1)}, away);
    gl_FragColor = vec4(1.0, 1.0 / away, 0.0, 1.0);
    if (close <= 0.0) return;

    ivec2 size = textureSize(depth, 0);
    at = clamp(at, ivec2(2), size - 3);
    vec3 here = place(at);
    vec3 normal = normalize(cross(along(at, here, ivec2(1, 0)), along(at, here, ivec2(0, 1))));
    // Painted lines and paving stand a few centimetres above the road and must cast nothing.
    float proud = 0.035 + 0.002 * away;
    vec3 view = normalize(-here);

    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float stagger = fract(52.9829189 * fract(dot(gl_FragCoord.yx + 17.0, vec2(0.06711056, 0.00583715))));
    vec2 span = ${REACH.toFixed(2)} / (2.0 * lens * away);
    span *= min(1.0, 0.12 / span.y);

    float open = 0.0;
    for (int i = 0; i < SLICES; i++) {
      float angle = (float(i) + turn) * 3.14159265 / float(SLICES);
      vec3 side = vec3(cos(angle), sin(angle), 0.0);
      vec3 axis = normalize(cross(side, view));
      vec3 tangent = cross(view, axis);
      vec3 flatNormal = normal - axis * dot(normal, axis);
      float share = max(length(flatNormal), 1e-4);
      float tilt = sign(dot(flatNormal, tangent)) * acos(clamp(dot(flatNormal, view) / share, -1.0, 1.0));
      vec2 horizon = vec2(-1.0);
      for (int j = 0; j < STEPS; j++) {
        float t = (float(j) + 0.25 + 0.75 * stagger) / float(STEPS);
        ivec2 offset = ivec2(round(side.xy * span / pixel * t * t));
        for (int k = 0; k < 2; k++) {
          ivec2 to = at + (k == 0 ? offset : -offset);
          if (min(to.x, to.y) < 0 || any(greaterThanEqual(to, size))) continue;
          vec3 there = place(to) - here;
          float reach = length(there);
          float fall = clamp(1.0 - reach * reach / ${(REACH * REACH).toFixed(4)}, 0.0, 1.0);
          fall *= smoothstep(proud, proud * 2.0, dot(there, normal));
          float height = mix(-1.0, dot(there, view) / max(reach, 1e-4), fall);
          if (k == 0) horizon.x = max(horizon.x, height);
          else horizon.y = max(horizon.y, height);
        }
      }
      vec2 h = acos(min(horizon, 1.0)) * vec2(1.0, -1.0);
      h = tilt + clamp(h - tilt, -1.57079633, 1.57079633);
      vec2 arc = cos(tilt) + 2.0 * h * sin(tilt) - cos(2.0 * h - tilt);
      open += share * 0.25 * (arc.x + arc.y);
    }
    gl_FragColor.r = mix(1.0, clamp(open / float(SLICES), 0.0, 1.0), close);
  }`;

const SMOOTH_SHADER = `
  uniform sampler2D rough;
  uniform vec2 stride;
  varying vec2 vUv;
  void main() {
    vec2 here = textureLod(rough, vUv, 0.0).rg;
    vec2 next = textureLod(rough, vUv + stride, 0.0).rg;
    vec2 back = textureLod(rough, vUv - stride, 0.0).rg;
    float ahead = next.g - here.g;
    float behind = here.g - back.g;
    float slope = abs(ahead) < abs(behind) ? ahead : behind;
    vec2 sum = vec2(here.r, 1.0);
    for (int i = -3; i <= 3; i++) {
      if (i == 0) continue;
      vec2 there = i == 1 ? next : i == -1 ? back : textureLod(rough, vUv + stride * float(i), 0.0).rg;
      float step = abs(there.g - here.g - slope * float(i)) / here.g;
      float weight = (1.0 - abs(float(i)) * 0.2) * max(0.0, 1.0 - step * 45.0);
      sum += vec2(there.r, 1.0) * weight;
    }
    gl_FragColor = vec4(sum.r / sum.g, here.g, 0.0, 1.0);
  }`;

/** `contactAt` is 1 in the open and falls towards 0 in corners. */
export const CONTACT_READ = `
  ${NEARNESS}
  uniform sampler2D contact;
  float contactAt(vec2 at) {
    float here = nearness(textureLod(depth, at, 0.0).r);
    ivec2 size = textureSize(contact, 0);
    vec2 cell = at * vec2(size) - 0.5;
    ivec2 corner = ivec2(floor(cell));
    vec2 part = fract(cell);
    vec2 sum = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      ivec2 to = ivec2(i & 1, i >> 1);
      vec2 there = texelFetch(contact, clamp(corner + to, ivec2(0), size - 1), 0).rg;
      vec2 share = mix(1.0 - part, part, vec2(to));
      float weight = (share.x * share.y + 0.01) / (0.004 + abs(there.g - here) / here);
      sum += vec2(there.r, 1.0) * weight;
    }
    return sum.x / sum.y;
  }`;

export class ContactShadows {
  readonly uniforms: { contact: THREE.IUniform; depth: THREE.IUniform; range: THREE.IUniform<THREE.Vector2> };
  private readonly rough = target();
  private readonly smooth = target();
  private readonly horizon: THREE.ShaderMaterial;
  private readonly soften: THREE.ShaderMaterial;
  readonly materials: THREE.Material[];
  private readonly across = new THREE.Vector2();
  private readonly down = new THREE.Vector2();

  constructor(
    depth: THREE.DepthTexture,
    private readonly camera: THREE.PerspectiveCamera
  ) {
    const range = { value: new THREE.Vector2() };
    this.uniforms = { contact: { value: this.rough.texture }, depth: { value: depth }, range };
    this.horizon = pass(HORIZON_SHADER, {
      depth: { value: depth },
      range,
      lens: { value: new THREE.Vector2() },
      pixel: { value: new THREE.Vector2() },
    });
    this.soften = pass(SMOOTH_SHADER, { rough: { value: null }, stride: { value: this.across } });
    this.materials = [this.horizon, this.soften];
  }

  /** Wants the size of the full picture, which is also that of the depth texture. */
  setSize(width: number, height: number) {
    const scale = Math.min(0.5, Math.sqrt(MAX_PIXELS / (width * height)));
    const [w, h] = [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
    this.rough.setSize(w, h);
    this.smooth.setSize(w, h);
    this.across.set(1 / w, 0);
    this.down.set(0, 1 / h);
    this.horizon.uniforms.pixel.value.set(1 / width, 1 / height);
  }

  cast(renderer: THREE.WebGLRenderer, quad: FullScreenQuad) {
    const { near, far, projectionMatrixInverse: lens } = this.camera;
    this.uniforms.range.value.set(near, far);
    this.horizon.uniforms.lens.value.set(lens.elements[0], lens.elements[5]);
    this.draw(renderer, quad, this.horizon, this.rough);
    this.soften.uniforms.rough.value = this.rough.texture;
    this.soften.uniforms.stride.value = this.across;
    this.draw(renderer, quad, this.soften, this.smooth);
    this.soften.uniforms.rough.value = this.smooth.texture;
    this.soften.uniforms.stride.value = this.down;
    this.draw(renderer, quad, this.soften, this.rough);
  }

  private draw(
    renderer: THREE.WebGLRenderer,
    quad: FullScreenQuad,
    material: THREE.ShaderMaterial,
    to: THREE.WebGLRenderTarget
  ) {
    quad.material = material;
    renderer.setRenderTarget(to);
    quad.render(renderer);
  }

  dispose() {
    for (const thing of [this.rough, this.smooth, this.horizon, this.soften]) thing.dispose();
  }
}

function target() {
  return new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    format: THREE.RGFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
  });
}

function pass(fragmentShader: string, uniforms: Record<string, THREE.IUniform>) {
  return new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    uniforms,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
  });
}
