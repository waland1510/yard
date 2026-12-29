// A sharp screen can't afford a second full-size pass: add effects to FINISH_SHADER instead.

import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { CONTACT_READ, ContactShadows } from './contact-shadows';
import { StreetBloom } from './street-bloom';

export type QualityTier = 'low' | 'high';

export interface PostProcessing {
  render: () => void;
  compile: () => readonly THREE.Material[];
  setGrade: (london: number, vivid: number) => void;
  /** Not a real lamp: three.js would compile every material again for one more light. */
  setTorch: (level: number) => void;
  /** Match the renderer's size. `sharpness` is its share of the full pixel ratio, so the glow keeps its reach. */
  resize: (sharpness?: number) => void;
  /** Needs a `resize` afterwards. */
  setQuality: (tier: QualityTier) => void;
  dispose: () => void;
}

export const MSAA_SAMPLES: Record<QualityTier, number> = { low: 0, high: 4 };

/** For a shape without positions Three.js compiles another program than the one the passes are drawn with. */
const CORNERS = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));

const BLOOM_STRENGTH = 0.28;
const CONTACT_STRENGTH = 0.85;
const SHARPNESS = 0.4;
const GRAIN = 0.016;
const GRAIN_FPS = 20;
const VIGNETTE_STRENGTH = 0.24;
const BEAM = { edge: 0.4, middle: 0.13 };

const FINISH_SHADER = {
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D picture;
    uniform float londonGrade;
    uniform float vivid;
    uniform float torch;
    uniform vec2 opening;
    #ifdef EFFECTS
      ${CONTACT_READ}
      uniform sampler2D bloom;
      uniform float grainSeed;

      vec3 squash(vec3 c) { return any(isnan(c)) ? vec3(0.0) : c / (1.0 + max(c.r, max(c.g, c.b))); }

      vec3 crisp(ivec2 at) {
        ivec2 last = textureSize(picture, 0) - 1;
        vec3 here = squash(texelFetch(picture, at, 0).rgb);
        vec3 up = squash(texelFetch(picture, min(at + ivec2(0, 1), last), 0).rgb);
        vec3 down = squash(texelFetch(picture, max(at - ivec2(0, 1), ivec2(0)), 0).rgb);
        vec3 right = squash(texelFetch(picture, min(at + ivec2(1, 0), last), 0).rgb);
        vec3 left = squash(texelFetch(picture, max(at - ivec2(1, 0), ivec2(0)), 0).rgb);
        vec3 low = min(here, min(min(up, down), min(left, right)));
        vec3 high = max(here, max(max(up, down), max(left, right)));
        vec3 room = sqrt(clamp(min(low, 1.0 - high) / max(high, vec3(1e-4)), 0.0, 1.0));
        vec3 pull = room * ${(-0.2 * SHARPNESS).toFixed(3)};
        vec3 sharp = clamp((here + (up + down + left + right) * pull) / (1.0 + 4.0 * pull), low, high);
        return sharp / max(1.0 - max(sharp.r, max(sharp.g, sharp.b)), 1e-3);
      }

      float speck(vec2 at) {
        vec3 p = fract(vec3(at.xyx) * 0.1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
    #endif
    varying vec2 vUv;

    vec3 torchlight(vec3 colour, float away) {
      vec2 aside = (vUv * 2.0 - 1.0) * opening + vec2(0.0, 0.04);
      float turned = length(aside);
      float beam = smoothstep(${BEAM.edge.toFixed(2)}, ${(BEAM.edge * 0.55).toFixed(2)}, turned) * 0.55
        + smoothstep(${(BEAM.middle * 1.7).toFixed(2)}, ${(BEAM.middle * 0.5).toFixed(2)}, turned) * 0.45;
      float dim = 1.0 / (1.0 + 2.5 * max(colour.r, max(colour.g, colour.b)));
      return colour * (1.0 + torch * beam * dim * 9.0 / (1.0 + away * away * 0.014) * vec3(1.0, 0.95, 0.84));
    }

    void main() {
      #ifdef EFFECTS
        vec3 colour = crisp(ivec2(gl_FragCoord.xy));
        float shine = max(colour.r, max(colour.g, colour.b));
        colour *= mix(1.0, contactAt(vUv), ${CONTACT_STRENGTH.toFixed(2)} * (1.0 - smoothstep(1.2, 2.4, shine)));
        if (torch > 0.0) colour = torchlight(colour, 1.0 / nearness(textureLod(depth, vUv, 0.0).r));
        colour += texture2D(bloom, vUv).rgb * ${BLOOM_STRENGTH.toFixed(2)};
        shine = max(colour.r, max(colour.g, colour.b));
        if (shine > 1.0) {
          float held = 1.0 + log(1.0 + (shine - 1.0) * 0.7) / 0.7;
          colour *= held / shine;
          colour = mix(colour, vec3(held), 0.3 * smoothstep(1.0, 9.0, shine));
        }
      #else
        vec3 colour = texture2D(picture, vUv).rgb;
        if (torch > 0.0) colour = torchlight(colour, 9.0);
      #endif
      gl_FragColor = vec4(colour, 1.0);
      #include <tonemapping_fragment>
      // Grade the tone-mapped linear picture. A hint of blue in the toe keeps
      // dark coats legible, with warm paper whites on stone, windows and lamps.
      vec3 film = gl_FragColor.rgb;
      float luma = dot(film, vec3(0.2126, 0.7152, 0.0722));
      float light = smoothstep(0.08, 0.82, luma);
      vec3 tint = mix(vec3(0.93, 1.01, 1.09), vec3(1.035, 1.0, 0.925), light);
      vec3 printColour = film * tint + (1.0 - light) * vec3(0.002, 0.003, 0.006);
      printColour += (light - 0.44) * 0.18 * film * (1.0 - film);
      gl_FragColor.rgb = max(mix(vec3(luma), mix(film, printColour, londonGrade), 1.0 + vivid), 0.0);
      #include <colorspace_fragment>
      float edge = length(vUv - 0.5) * 1.35;
      gl_FragColor.rgb *= 1.0 - smoothstep(0.35, 1.0, edge) * ${VIGNETTE_STRENGTH.toFixed(2)};
      #ifdef EFFECTS
        vec2 mote = gl_FragCoord.xy + grainSeed * vec2(59.0, 113.0);
        float level = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11));
        float grain = speck(mote) + speck(mote + 71.7) - 1.0;
        vec3 dither = vec3(speck(mote + 13.1), speck(mote + 29.7), speck(mote + 47.3)) - 0.5;
        gl_FragColor.rgb += grain * ${GRAIN.toFixed(3)} * (0.45 + 0.55 * sin(3.14159265 * sqrt(level))) + dither / 255.0;
      #endif
    }`,
};

interface Pipeline {
  picture: THREE.WebGLRenderTarget;
  finish: THREE.ShaderMaterial;
  effects: { contact: ContactShadows; bloom: StreetBloom } | null;
}

export function createPostProcessing(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  initialTier: QualityTier = 'high'
): PostProcessing {
  const quad = new FullScreenQuad();
  const size = new THREE.Vector2();
  const londonGrade = { value: 0 };
  const vivid = { value: 0 };
  const torch = { value: 0 };
  const opening = { value: new THREE.Vector2(1, 1) };
  const grainSeed = { value: 0 };
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tier = initialTier;
  let pipeline = build();

  function build(): Pipeline {
    const samples = MSAA_SAMPLES[tier];
    const picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    const finish = new THREE.ShaderMaterial({
      ...FINISH_SHADER,
      uniforms: { picture: { value: picture.texture }, londonGrade, vivid, torch, opening },
      depthTest: false,
      depthWrite: false,
    });
    if (tier === 'low') return { picture, finish, effects: null };

    const depth = new THREE.DepthTexture(1, 1);
    picture.depthTexture = depth;
    const contact = new ContactShadows(depth, camera);
    const bloom = new StreetBloom();
    finish.defines.EFFECTS = '';
    Object.assign(finish.uniforms, contact.uniforms, { bloom: { value: bloom.texture }, grainSeed });
    return { picture, finish, effects: { contact, bloom } };
  }

  function resize(sharpness = 1) {
    const { picture, effects } = pipeline;
    renderer.getDrawingBufferSize(size);
    const { x: width, y: height } = size;
    picture.setSize(width, height);
    // Shaders are compiled for whichever target is bound, and `compileAsync` callers mean this one.
    renderer.setRenderTarget(picture);
    if (!effects) return;
    effects.contact.setSize(width, height);
    effects.bloom.setSize(width / sharpness, height / sharpness);
  }

  function release() {
    const { picture, finish, effects } = pipeline;
    picture.depthTexture?.dispose();
    picture.dispose();
    finish.dispose();
    effects?.contact.dispose();
    effects?.bloom.dispose();
  }

  function compilePasses(materials: readonly THREE.Material[], target: THREE.WebGLRenderTarget | null) {
    const passes = new THREE.Group();
    for (const material of materials) passes.add(new THREE.Mesh(CORNERS, material));
    renderer.setRenderTarget(target);
    renderer.compile(passes, camera);
  }

  return {
    compile() {
      const { picture, finish, effects } = pipeline;
      const others = effects ? [...effects.contact.materials, ...effects.bloom.materials] : [];
      // three.js only compiles tone mapping into a shader while no render target is bound.
      compilePasses([finish], null);
      compilePasses(others, picture);
      return [finish, ...others];
    },
    render() {
      const { picture, finish, effects } = pipeline;
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      if (effects) {
        effects.contact.cast(renderer, quad);
        effects.bloom.glow(renderer, quad, picture);
        if (!still) grainSeed.value = Math.floor((performance.now() / 1000) * GRAIN_FPS) % 997;
      }
      const { elements } = camera.projectionMatrixInverse;
      opening.value.set(elements[0], elements[5]);
      quad.material = finish;
      renderer.setRenderTarget(null);
      quad.render(renderer);
      renderer.setRenderTarget(picture);
    },
    resize,
    setGrade(london, strength) {
      londonGrade.value = london;
      vivid.value = strength;
    },
    setTorch(level) {
      torch.value = level;
    },
    setQuality(next) {
      if (next === tier) return;
      release();
      tier = next;
      pipeline = build();
      renderer.setRenderTarget(pipeline.picture);
    },
    dispose() {
      release();
      quad.dispose();
    },
  };
}
