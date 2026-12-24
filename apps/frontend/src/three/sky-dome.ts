import * as THREE from 'three';
import { AIR_UNIFORMS, HAZE } from './air';
import { BRICK_WARM } from './palette';
import { makeRng } from './rng';
import type { Atmosphere, SkyPalette } from './sky-palette';
import { cloudTexture, ROOF_DEGREES, rooflineTexture } from './sky-textures';

const RAMP_STEPS = 256;
const LOW_SKY_SIZE = 256;
const REFLECTION_SIZE = 256;
const STARS = 480;

const VERTEX = `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    vec4 at = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0);
    gl_Position = at.xyww;
  }`;

const CLEAR_SKY = `
  uniform sampler2D ramp;
  ${HAZE}

  vec3 clearSky(vec3 dir, float side) {
    return texture2D(ramp, vec2(sunkSky(asin(clamp(dir.y, 0.0, 1.0)) / 1.5708, side), 0.5)).rgb;
  }`;

const SKY = `
  varying vec3 vDirection;
  uniform sampler2D cloudNoise;
  uniform vec3 key;
  uniform vec3 keyColour;
  uniform vec3 cloudLit;
  uniform vec3 cloudShade;
  uniform vec2 cover;
  uniform float disc;
  uniform float stars;
  uniform float day;
  uniform float drift;
  ${CLEAR_SKY}

  float speckle(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  float starlight(vec3 dir) {
    vec2 p = dir.xz / (1.0 + dir.y) * 160.0;
    // About a pixel wide, or stars blink when the view turns.
    float width = clamp(0.7071 * length(vec4(dFdx(p), dFdy(p))), 0.1, 0.3);
    vec2 cell = floor(p);
    float spare = 0.04 * smoothstep(0.08, 0.95, dir.y) / max(speckle(cell), 0.0001) - 1.0;
    if (!(spare > 0.0)) return 0.0;
    vec2 at = vec2(speckle(cell + 17.0), speckle(cell + 43.0)) * 0.4 + 0.3;
    float away = length(p - cell - at) / width;
    return min(spare * 0.025, 1.2) * exp(-0.8 * away * away);
  }

  vec3 skyTowards(vec3 dir) {
    float side = towardsGlow(dir);
    vec3 colour = clearSky(dir, side);
    float angle = acos(clamp(dot(dir, key), -1.0, 1.0));
    colour += keyColour * (0.30 * exp(-angle * 9.0) + 0.10 * exp(-angle * 2.6)) * (0.35 + day);
    colour += stars * starlight(dir);
    float orb = disc * (1. - smoothstep(0.0150, 0.0165, angle));
    colour += orb * keyColour * mix(1.5, 9.0, day);

    vec2 low = dir.xz / (max(dir.y, 0.0) + 0.075) + key.zx * 37.0;
    vec2 toKey = normalize(key.xz + 0.0001);

    float lamplit = side * mix(0.85, 0.3, smoothstep(0.05, 0.6, dir.y)) + 0.1 + 0.16 * cover.x * cover.x;
    vec3 lamplight = mix(skyAir[0].rgb, cloudLit, max(side, day));
    vec3 lit = mix(cloudShade, lamplight, mix(lamplit, 1.0, day));
    float lift = exp(-angle * 1.7);

    vec2 thin = mat2(0.82, 0.57, -0.57, 0.82) * low * 0.09 + vec2(drift * 0.00042, 0.0);
    float patches = texture2D(cloudNoise, thin * 0.7 + 0.21).r;
    vec2 combed = vec2(thin.x * 0.62, thin.y * 1.9 + patches * 0.16);
    float veil = texture2D(cloudNoise, combed).r * 0.5 + texture2D(cloudNoise, combed * vec2(3.3, 2.6)).g * 0.32
      + texture2D(cloudNoise, combed * vec2(8.0, 7.0)).g * 0.18;
    float wisps = smoothstep(0.98 - cover.y * 0.5, 1.5 - cover.y * 0.45, veil + patches * 0.55);
    vec3 icy = mix(lit, lamplight, 0.15 + 0.35 * day) * (0.94 + 0.35 * lift);
    colour = mix(colour, icy, wisps * 0.72 * smoothstep(0.02, 0.2, dir.y));

    vec2 heap = low * 0.17 + vec2(drift * 0.00115, drift * 0.0004);
    float torn = texture2D(cloudNoise, heap * 2.3 + 0.37).g * 0.2 + texture2D(cloudNoise, heap * 7.1).g * 0.09;
    float density = texture2D(cloudNoise, heap).r * 0.71 + torn;
    float beyond = texture2D(cloudNoise, heap + toKey * 0.022).r * 0.71 + torn;
    float bar = 0.8 - cover.x * 0.44;
    float cloud = smoothstep(bar, bar + 0.11, density);
    float relief = clamp(0.95 - 0.75 * smoothstep(0.0, 0.3, density - bar) + (density - beyond) * 4.0, 0.0, 1.0);
    vec3 body = mix(cloudShade, lit, relief);
    body += keyColour * lift * (1.0 - cloud) * 0.5 * (0.3 + day);
    colour = mix(colour, body, cloud * 0.94 * smoothstep(0.015, 0.11, dir.y));

    vec4 band = hazeBand(dir, side);
    return mix(colour, band.rgb, band.a);
  }`;

const ROOFS = `
  uniform sampler2D roofs;

  float degreesUp(vec3 dir) {
    return degrees(asin(clamp(dir.y, -1.0, 1.0)));
  }

  // How much of the sky the painted roofs hide, and how far they stand out from the haze.
  vec2 roofsTowards(vec3 dir) {
    float height = degreesUp(dir);
    vec2 tops = texture2D(roofs, vec2(atan(dir.z, dir.x) / 6.28319, 0.5)).rg * ${ROOF_DEGREES.toFixed(1)};
    vec2 hidden = (1.0 - smoothstep(tops - 0.05, tops + 0.05, vec2(height))) * step(-6.0, height);
    vec2 strength = vec2(0.16, 0.24) + vec2(0.14, 0.22) * clamp(height / 3.0, 0.0, 1.0);
    return vec2(max(hidden.r, hidden.g), mix(hidden.r * strength.r, strength.g, hidden.g));
  }

  vec3 cityIn(vec3 haze) {
    return min(texture2D(ramp, vec2(0.4, 0.5)).rgb * 0.7, haze * 0.8);
  }`;

const DOME_FRAGMENT = `
  ${SKY}
  ${ROOFS}
  void main() {
    vec3 dir = normalize(vDirection);
    vec3 haze = hazeTowards(dir);
    vec3 colour = skyTowards(vec3(dir.x, abs(dir.y), dir.z));
    float height = degreesUp(dir);
    vec2 hidden = roofsTowards(dir);
    colour = mix(mix(colour, haze, hidden.x), cityIn(haze), hidden.y);
    colour = mix(colour, haze, (1. - smoothstep(-0.3, 0.35, height)) * smoothstep(-9.0, -5.0, height));
    // Dither of one 8-bit step; without it slow gradients show bands.
    float luma = dot(colour, vec3(0.2126, 0.7152, 0.0722));
    colour *= 1.0 + (speckle(gl_FragCoord.xy) - 0.5) * 0.012 * pow(luma + 0.002, -0.4545);
    gl_FragColor = vec4(colour, 1.0);
  }`;

const VEILS = 6;
const VEILS_FROM = 0.8;

const VEIL_VERTEX = `
  varying vec3 vDirection;
  varying float vPassed;
  ${HAZE}
  void main() {
    vDirection = position;
    vPassed = float(gl_InstanceID);
    float fogFar = 0.4 / skyAir[1].a;
    float reach = fogFar * mix(${VEILS_FROM.toFixed(2)}, 0.99, vPassed / ${(VEILS - 1).toFixed(1)});
    gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * reach, 1.0);
  }`;

const VEIL_FRAGMENT = `
  varying vec3 vDirection;
  varying float vPassed;
  uniform sampler2D ramp;
  ${HAZE}
  ${ROOFS}
  void main() {
    vec3 dir = normalize(vDirection);
    float share = roofsTowards(dir).y * smoothstep(-0.3, 0.35, degreesUp(dir)) / ${VEILS.toFixed(1)};
    gl_FragColor = vec4(cityIn(hazeTowards(dir)), share / (1.0 - share * vPassed));
  }`;

/**
 * Paints the roofs of the sky over houses that the fog has swallowed, or those would cut them off with an upright
 * edge. Each veil adds a step, so the roofs fade as the houses come out of the fog.
 */
function roofVeils(uniforms: Record<string, THREE.IUniform>) {
  const tall = Math.tan(THREE.MathUtils.degToRad(ROOF_DEGREES));
  const { index, attributes } = new THREE.CylinderGeometry(1, 1, tall, 48, 1, true).translate(0, tall / 2, 0);
  const bands = new THREE.InstancedBufferGeometry();
  bands.setIndex(index);
  bands.setAttribute('position', attributes.position);
  bands.instanceCount = VEILS;
  const veils = new THREE.Mesh(
    bands,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VEIL_VERTEX,
      fragmentShader: VEIL_FRAGMENT,
      side: THREE.BackSide,
      // Not `transparent`, which would draw it after the sky.
      blending: THREE.CustomBlending,
      blendSrcAlpha: THREE.OneFactor,
      depthWrite: false,
      toneMapped: false,
    })
  );
  veils.name = 'roofs-in-the-fog';
  veils.frustumCulled = false;
  veils.renderOrder = 999;
  return veils;
}

const REFLECTION_FRAGMENT = `
  ${SKY}
  uniform vec3 ground;
  uniform vec3 walls;
  uniform float lamps;
  void main() {
    vec3 dir = normalize(vDirection);
    vec2 flatDir = abs(dir.xz) / max(length(dir.xz), 0.001);
    float narrow = min(flatDir.x, flatDir.y);
    float rise = dir.y / max(length(dir.xz), 0.001);
    float away = 9.0 / max(narrow, 0.04);
    float across = away * max(flatDir.x, flatDir.y);
    float house = floor(across / 6.5) + (dir.x > 0.0 ? 31.0 : 0.0) + (dir.z > 0.0 ? 67.0 : 0.0);
    float up = rise * away + 1.7;
    float top = 11.0 + 4.0 * speckle(vec2(house, 5.0));
    vec3 colour = skyTowards(dir);
    colour = mix(colour, vec3(dot(colour, vec3(0.2126, 0.7152, 0.0722))), 0.3);
    float air = exp(-away * 0.012);
    vec2 pane = vec2(fract(across / 1.9), fract(up / 3.1));
    float glass = step(0.3, pane.x) * step(pane.x, 0.75) * step(0.25, pane.y) * step(pane.y, 0.8);
    float on = step(0.55, speckle(vec2(floor(across / 1.9) + house, floor(up / 3.1))));
    float shopfront = step(up, 3.4);
    vec3 front = walls * (0.75 + 0.5 * speckle(vec2(house, 1.0)));
    front = mix(front, front * 0.4 + vec3(1.9, 1.15, 0.5) * lamps * max(on, shopfront * 0.8), glass);
    colour = mix(colour, mix(hazeTowards(dir), front, air), step(up, top));
    colour = mix(ground, colour, smoothstep(-0.015, 0.015, dir.y));
    gl_FragColor = vec4(colour, 1.0);
  }`;

const STAR_VERTEX = `
  attribute float light;
  uniform samplerCube still;
  uniform float stars;
  varying float vLight;
  ${CLEAR_SKY}
  void main() {
    vec3 open = clearSky(position, towardsGlow(position));
    float veil = distance(textureLod(still, position, 0.0).rgb, open) / length(open);
    vLight = stars * light * (1.0 - smoothstep(0.1, 0.6, veil));
    gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0)).xyww;
    gl_PointSize = 3.0;
  }`;

const STAR_FRAGMENT = `
  varying float vLight;
  void main() {
    vec2 away = (gl_PointCoord - 0.5) * 3.0;
    gl_FragColor = vec4(vec3(vLight * exp(-1.6 * dot(away, away))), 1.0);
  }`;

/** Spread and bright like those of the fine tier: see `starlight`. */
function starField(): THREE.BufferGeometry {
  const rng = makeRng(1666);
  const at: number[] = [];
  const light: number[] = [];
  while (light.length < STARS) {
    const out = rng();
    const up = (1 - out) / (1 + out);
    if (rng() > THREE.MathUtils.smoothstep(up, 0.08, 0.95)) continue;
    const round = rng() * Math.PI * 2;
    const flat = Math.sqrt(1 - up * up);
    at.push(Math.cos(round) * flat, up, Math.sin(round) * flat);
    light.push(Math.min((2.2 / Math.max(rng(), 0.001) - 1) * 0.025, 1.2));
  }
  return new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
    .setAttribute('light', new THREE.Float32BufferAttribute(light, 1));
}

export interface SkyDome {
  dome: THREE.Mesh;
  /** For in front of the picture, whose texels are far wider than a star. */
  stars: THREE.Points;
  dress: (atmosphere: Atmosphere, palette: SkyPalette) => void;
  picture: () => THREE.Texture;
  /** Each call disposes the texture of the last one. */
  reflections: () => THREE.Texture;
  drift: (seconds: number) => void;
  dispose: () => void;
}

export function createSkyDome(renderer: THREE.WebGLRenderer): SkyDome {
  const steps = new Uint16Array(RAMP_STEPS * 4);
  const ramp = new THREE.DataTexture(steps, RAMP_STEPS, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  ramp.magFilter = THREE.LinearFilter;
  ramp.minFilter = THREE.LinearFilter;
  const clouds = cloudTexture();
  const roofs = rooflineTexture();
  const uniforms = {
    ...AIR_UNIFORMS,
    ramp: { value: ramp },
    cloudNoise: { value: clouds },
    roofs: { value: roofs },
    key: { value: new THREE.Vector3(0, 1, 0) },
    keyColour: { value: new THREE.Color() },
    cloudLit: { value: new THREE.Color() },
    cloudShade: { value: new THREE.Color() },
    cover: { value: new THREE.Vector2() },
    disc: { value: 0 },
    stars: { value: 0 },
    day: { value: 1 },
    drift: { value: 0 },
    ground: { value: new THREE.Color() },
    walls: { value: new THREE.Color() },
    lamps: { value: 0 },
  };
  const paint = (fragmentShader: string) =>
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX,
      fragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
    });
  const ball = new THREE.SphereGeometry(1, 24, 16);
  const material = paint(DOME_FRAGMENT);
  const dome = new THREE.Mesh(ball, material);
  dome.name = 'sky';
  dome.frustumCulled = false;
  // Drawn after the solid street, so only the sky that shows is ever worked out.
  dome.renderOrder = 1000;
  const veils = roofVeils(uniforms);
  dome.add(veils);

  const mirrorMaterial = paint(REFLECTION_FRAGMENT);
  const surroundings = new THREE.Scene();
  const surround = new THREE.Mesh(ball, mirrorMaterial);
  surround.frustumCulled = false;
  surroundings.add(surround);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let mirror: THREE.WebGLRenderTarget | null = null;

  const still = new THREE.Scene();
  const stillDome = new THREE.Mesh(ball, material);
  stillDome.frustumCulled = false;
  still.add(stillDome);
  let stillTarget: THREE.WebGLCubeRenderTarget | null = null;
  const behindStars: THREE.IUniform<THREE.Texture | null> = { value: null };
  const stars = new THREE.Points(
    starField(),
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, still: behindStars },
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  stars.name = 'stars';
  stars.frustumCulled = false;
  stars.renderOrder = -1000;

  return {
    dome,
    stars,
    dress({ sunColor, ground, disc }, palette) {
      for (let i = 0; i < RAMP_STEPS; i++) {
        const { r, g, b } = palette.ramp(i / (RAMP_STEPS - 1));
        [r, g, b, 1].forEach((value, c) => {
          steps[i * 4 + c] = THREE.DataUtils.toHalfFloat(value);
        });
      }
      ramp.needsUpdate = true;
      uniforms.key.value.copy(palette.key);
      uniforms.keyColour.value.setHex(sunColor);
      uniforms.cloudLit.value.copy(palette.cloudLit);
      uniforms.cloudShade.value.copy(palette.cloudShade);
      uniforms.cover.value.set(...palette.clouds);
      uniforms.disc.value = disc ? 1 : 0;
      uniforms.stars.value = palette.stars;
      uniforms.day.value = palette.day;
      uniforms.ground.value.setHex(ground).multiplyScalar(0.3);
      uniforms.walls.value.setHex(BRICK_WARM).multiplyScalar(0.15 + palette.brightness);
      uniforms.lamps.value = 1 - palette.day;
    },
    picture() {
      stillTarget ??= new THREE.WebGLCubeRenderTarget(LOW_SKY_SIZE, {
        depthBuffer: false,
        colorSpace: THREE.SRGBColorSpace,
      });
      const { value } = uniforms.stars;
      uniforms.stars.value = 0;
      new THREE.CubeCamera(0.1, 10, stillTarget).update(renderer, still);
      uniforms.stars.value = value;
      behindStars.value = stillTarget.texture;
      return stillTarget.texture;
    },
    reflections() {
      const last = mirror;
      mirror = pmrem.fromScene(surroundings, 0, 0.1, 10, { size: REFLECTION_SIZE });
      last?.dispose();
      return mirror.texture;
    },
    drift(seconds) {
      uniforms.drift.value = seconds;
    },
    dispose() {
      for (const held of [ball, material, mirrorMaterial, ramp, clouds, roofs, mirror, stillTarget]) held?.dispose();
      for (const { geometry, material: painted } of [stars, veils]) {
        geometry.dispose();
        painted.dispose();
      }
      pmrem.dispose();
    },
  };
}
