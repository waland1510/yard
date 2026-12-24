import * as THREE from 'three';
import { AIR_HEIGHTS, type SkyPalette } from './sky-palette';

const VECTORS = 6;

/** Has to be a typed array: three copies the vectors and plain arrays in a material's uniforms. */
const AIR = new Float32Array(VECTORS * 4);

export const AIR_UNIFORMS = { skyAir: { value: AIR } };

const between = (from: number, to: number) =>
  `clamp((height - ${from.toFixed(3)}) / ${(to - from).toFixed(3)}, 0.0, 1.0)`;

export const HAZE = `
  uniform vec4 skyAir[${VECTORS}];
  float towardsGlow(vec3 dir) {
    float side = 0.5 + 0.5 * dot(dir.xz, skyAir[2].xy) / max(length(dir.xz), 0.001);
    return side * side;
  }
  float sunkSky(float height, float side) {
    return height + (1.0 - side) * skyAir[2].z * exp(-height * 3.2);
  }
  vec4 hazeBand(vec3 dir, float side) {
    return vec4(mix(skyAir[0].rgb, skyAir[1].rgb, side), exp(-max(dir.y, 0.0) * 17.0));
  }
  vec3 hazeTowards(vec3 dir) {
    float side = towardsGlow(dir);
    float rise = max(dir.y, 0.0);
    float height = sunkSky(rise * (0.6366 + 0.1061 * rise * rise), side);
    vec3 sky = mix(skyAir[3].rgb, skyAir[4].rgb, ${between(AIR_HEIGHTS[0], AIR_HEIGHTS[1])});
    sky = mix(sky, skyAir[5].rgb, ${between(AIR_HEIGHTS[1], AIR_HEIGHTS[2])});
    vec4 band = hazeBand(dir, side);
    return mix(sky, band.rgb, band.a);
  }`;

const HAZE_HEIGHT = 34;

const { ShaderChunk, ShaderLib } = THREE;

for (const { uniforms } of Object.values(ShaderLib)) {
  if ('fogColor' in uniforms) Object.assign(uniforms, AIR_UNIFORMS);
}

ShaderChunk.fog_pars_vertex = `
#if defined( USE_FOG ) && defined( FOG_EXP2 )
  varying vec3 vAirRay;
#else
  ${ShaderChunk.fog_pars_vertex}
#endif`;

ShaderChunk.fog_vertex = `
#if defined( USE_FOG ) && defined( FOG_EXP2 )
  vAirRay = mvPosition.xyz * mat3( viewMatrix );
#else
  ${ShaderChunk.fog_vertex}
#endif`;

ShaderChunk.fog_pars_fragment = `
#if defined( USE_FOG ) && defined( FOG_EXP2 )
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;
  varying vec3 vAirRay;
  ${HAZE}
#else
  ${ShaderChunk.fog_pars_fragment}
#endif`;

ShaderChunk.fog_fragment = `
#if defined( USE_FOG ) && defined( FOG_EXP2 )
  float airReach = length( vAirRay );
  float airRise = max( vAirRay.y, 0.0 ) / ${HAZE_HEIGHT.toFixed(1)} + 0.001;
  float airDepth = airReach * mix( 1.0, ( 1.0 - exp( - airRise ) ) / airRise, skyAir[0].a );
  float airClear = ( 1.0 - smoothstep( fogNear, fogFar, airDepth ) ) * exp( - max( airDepth - 12.0, 0.0 ) * skyAir[1].a );
  vec3 airColour = mix( fogColor, hazeTowards( vAirRay / airReach ), skyAir[0].a );
  gl_FragColor.rgb = mix( airColour, gl_FragColor.rgb, airClear );
#else
  ${ShaderChunk.fog_fragment}
#endif`;

/** Both kinds of fog at once: `isFog` makes three set near and far, `isFogExp2` compiles the code above. */
export function createAir(colour: THREE.Color, near: number, far: number): THREE.Fog {
  return Object.assign(new THREE.Fog(colour, near, far), { isFogExp2: true });
}

export function fillAir(sky: SkyPalette | null, far: number): void {
  if (!sky) {
    AIR.fill(0);
    return;
  }
  const { hazeAway, hazeGlow, hazeHigh, glow, glowSink } = sky;
  hazeAway.toArray(AIR, 0);
  AIR[3] = 1;
  hazeGlow.toArray(AIR, 4);
  AIR[7] = 0.4 / far;
  AIR.set([glow.x, glow.y, glowSink], 8);
  hazeHigh.forEach((colour, i) => {
    colour.toArray(AIR, 12 + i * 4);
  });
}
