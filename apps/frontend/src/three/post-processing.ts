// The street is drawn multisampled into a linear HDR picture. Contact shadows and bloom are
// worked out at lower resolution, and one last full-size pass adds them, applies tone
// mapping and sRGB, and darkens the edges.
//
// Full-size passes are what a sharp screen can't afford, so there is only one of them.
// The `low` tier skips multisampling, contact shadows and bloom.

import * as THREE from 'three';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { StreetBloom } from './street-bloom';

export type QualityTier = 'low' | 'high';

export interface PostProcessing {
  render: () => void;
  setLondonGrade: (strength: number) => void;
  /** Match the renderer's size. `sharpness` is its share of the full pixel ratio, so the glow keeps its reach. */
  resize: (sharpness?: number) => void;
  /** Needs a `resize` afterwards. */
  setQuality: (tier: QualityTier) => void;
  dispose: () => void;
}

const MSAA_SAMPLES: Record<QualityTier, number> = { low: 0, high: 4 };

// Bloom runs on linear HDR values before tone mapping. Sunlit cream/yellow diffuse lands
// around 1.0, so the threshold must sit above that or the whole road glows white; only
// emissives driven past 1.0 (lamp heads, signage) are meant to bloom.
const BLOOM_STRENGTH = 0.3;
const BLOOM_RADIUS = 0.4;
const BLOOM_THRESHOLD = 2.4;

// The street is built at human scale (metres, eye height 1.7). GTAO's radius/thickness
// are view-space metres, so keep them sub-metre or every kerb smears a dark halo.
const GTAO_PARAMS = {
  radius: 0.5,
  distanceExponent: 1,
  thickness: 0.6,
  distanceFallOff: 1,
  scale: 1,
  samples: 16,
  screenSpaceRadius: false,
};
const GTAO_DENOISE_PARAMS = {
  lumaPhi: 10,
  depthPhi: 2,
  normalPhi: 3,
  radius: 4,
  radiusExponent: 1,
  rings: 2,
  samples: 16,
};
const GTAO_BLEND_INTENSITY = 0.85;
/** Enough for a full-size pass on an ordinary 1440x900 screen, and half size on a Retina one. */
const GTAO_MAX_PIXELS = 1_300_000;

const VIGNETTE_STRENGTH = 0.24;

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
    #ifdef EFFECTS
      uniform sampler2D contact;
      uniform sampler2D bloom;
    #endif
    varying vec2 vUv;
    void main() {
      vec3 colour = texture2D(picture, vUv).rgb;
      #ifdef EFFECTS
        colour *= mix(1.0, texture2D(contact, vUv).r, ${GTAO_BLEND_INTENSITY.toFixed(2)});
        colour += texture2D(bloom, vUv).rgb;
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
      gl_FragColor.rgb = mix(film, printColour, londonGrade);
      #include <colorspace_fragment>
      float edge = length(vUv - 0.5) * 1.35;
      gl_FragColor.rgb *= 1.0 - smoothstep(0.35, 1.0, edge) * ${VIGNETTE_STRENGTH.toFixed(2)};
    }`,
};

interface Pipeline {
  picture: THREE.WebGLRenderTarget;
  finish: THREE.ShaderMaterial;
  effects: { contact: GTAOPass; bloom: StreetBloom } | null;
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
  let tier = initialTier;
  let pipeline = build();

  function build(): Pipeline {
    const samples = MSAA_SAMPLES[tier];
    const picture = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples });
    const finish = new THREE.ShaderMaterial({
      ...FINISH_SHADER,
      uniforms: { picture: { value: picture.texture }, londonGrade },
      depthTest: false,
      depthWrite: false,
    });
    if (tier === 'low') return { picture, finish, effects: null };

    // Normals rebuilt from the picture's depth would save this pass a trip over the scene, but they mottle distant walls.
    const contact = new GTAOPass(scene, camera, 1, 1);
    contact.output = GTAOPass.OUTPUT.Off;
    contact.updateGtaoMaterial(GTAO_PARAMS);
    contact.updatePdMaterial(GTAO_DENOISE_PARAMS);
    const bloom = new StreetBloom(new THREE.Vector2(1, 1), BLOOM_STRENGTH, BLOOM_RADIUS, BLOOM_THRESHOLD);
    finish.defines.EFFECTS = '';
    finish.uniforms.contact = { value: contact.gtaoMap };
    finish.uniforms.bloom = { value: bloom.texture };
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
    const contactScale = Math.min(1, Math.sqrt(GTAO_MAX_PIXELS / (width * height)));
    effects.contact.setSize(Math.round(width * contactScale), Math.round(height * contactScale));
    effects.bloom.setSize(width / sharpness, height / sharpness);
  }

  function release() {
    const { picture, finish, effects } = pipeline;
    picture.dispose();
    finish.dispose();
    effects?.contact.dispose();
    effects?.bloom.dispose();
  }

  return {
    render() {
      const { picture, finish, effects } = pipeline;
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      if (effects) {
        // The contact pass draws the scene again; its shadow map and matrices are still this frame's.
        renderer.shadowMap.autoUpdate = false;
        scene.matrixWorldAutoUpdate = false;
        effects.contact.render(renderer, picture, picture, 0, false);
        renderer.shadowMap.autoUpdate = true;
        scene.matrixWorldAutoUpdate = true;
        effects.bloom.glow(renderer, quad, picture.texture);
      }
      quad.material = finish;
      renderer.setRenderTarget(null);
      quad.render(renderer);
      renderer.setRenderTarget(picture);
    },
    resize,
    setLondonGrade(strength) {
      londonGrade.value = strength;
    },
    setQuality(next) {
      if (next === tier) return;
      release();
      tier = next;
      pipeline = build();
    },
    dispose() {
      release();
      quad.dispose();
    },
  };
}
