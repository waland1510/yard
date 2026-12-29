import * as THREE from 'three';
import type { QualityTier } from './post-processing';

export interface LampSpec {
  colour: number;
  /** 1 is an ordinary street lamp, not one candela. */
  intensity: number;
  reach: number;
  /** Half the width of what glows, in metres. */
  size?: number;
  hooded?: boolean;
  key?: boolean;
}

export interface LampMark extends LampSpec {
  x: number;
  y: number;
  z: number;
}

export interface LampSpot extends LampSpec {
  position: THREE.Vector3;
}

interface MarkedSpot extends LampSpot {
  mark: LampMark;
}

export interface LampLight {
  setQuality: (tier: QualityTier) => void;
  dispose: () => void;
}

const SPOTS: Record<QualityTier, number> = { low: 4, high: 16 };
const FLOATS = 8;
const CANDELA = 64;
const HEAD = 0.22;
const GLARE = 0.16;
const GLINT = 0.5;
const MARGIN = 2;
const KEY = 12;

const lampSpots = new Float32Array(SPOTS.high * FLOATS);

/** Must run before any program is built. Materials share a typed array; a plain one would be copied. */
for (const shader of ['standard', 'physical', 'lambert', 'phong', 'toon'] as const) {
  THREE.ShaderLib[shader].uniforms.lampSpots = { value: lampSpots };
}

THREE.ShaderChunk.lights_pars_begin = `uniform vec4 lampSpots[ ${SPOTS.high * 2} ];
${THREE.ShaderChunk.lights_pars_begin}`;

const GLINT_CHUNK = `
  vec3 lampGlint( const in vec3 dir, const in vec3 view, const in vec3 n, const in vec3 f0, const in float f90, const in float rough, const in float spread ) {
    float own = max( pow2( rough ), .002 );
    float a = min( own + spread, 1. );
    vec3 h = normalize( dir + view );
    float nh = saturate( dot( n, h ) );
    float nl = saturate( dot( n, dir ) );
    float nv = saturate( abs( dot( n, view ) ) );
    float d = pow2( nh ) * ( a * a - 1. ) + 1.;
    float lobe = RECIPROCAL_PI * own * own / ( d * d );
    float shade = .5 / max( mix( 2. * nl * nv, nl + nv, a ), .01 );
    return F_Schlick( f0, f90, saturate( dot( view, h ) ) ) * min( lobe * shade, 40. );
  }`;

THREE.ShaderChunk.lights_physical_pars_fragment += GLINT_CHUNK;

// A real loop costs the Metal backend three times as much as the light itself.
const throwLight = (from: number, to: number) => `
  #pragma unroll_loop_start
  for ( int i = ${from}; i < ${to}; i ++ ) {
    spot = lampSpots[ UNROLLED_LOOP_INDEX * 2 ];
    ray = spot.xyz - lampAt;
    far = dot( ray, ray );
    fade = 1. - pow2( far * spot.w );
    if ( fade > 0. && spot.w > 0. ) {
      glow = lampSpots[ UNROLLED_LOOP_INDEX * 2 + 1 ];
      near = inversesqrt( max( far, 1e-4 ) );
      dir = ray * near;
      cap = glow.a < 0. ? mix( .12, 1., smoothstep( -.5, .4, dir.y ) ) : 1.;
      arriving = glow.rgb * ( cap * fade * fade / ( far + glow.a * glow.a + ${GLARE.toFixed(2)} ) );
      landing = arriving * saturate( dot( lampNormal, dir ) );
      lampSum += landing;
      #ifdef STANDARD
        spread = min( abs( glow.a ) * near * .4, .5 );
        lampShine += landing * lampGlint( dir, lampView, lampNormal, material.specularColorBlended, material.specularF90, material.roughness, spread );
        #ifdef USE_CLEARCOAT
          clearcoatSpecularDirect += arriving * saturate( dot( lampCoat, dir ) ) * lampGlint( dir, lampView, lampCoat, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness, spread );
        #endif
      #endif
    }
  }
  #pragma unroll_loop_end
`;

// Plain `Fog` marks the low tier, which never lights more than the first few lamps.
THREE.ShaderChunk.lights_fragment_end = `{
  vec3 lampAt = cameraPosition + ( vec4( geometryPosition, 0. ) * viewMatrix ).xyz;
  vec3 lampNormal = ( vec4( geometryNormal, 0. ) * viewMatrix ).xyz;
  vec3 lampSum = vec3( 0. );
  #ifdef STANDARD
    vec3 lampView = ( vec4( geometryViewDir, 0. ) * viewMatrix ).xyz;
    vec3 lampShine = vec3( 0. );
    #ifdef USE_CLEARCOAT
      vec3 lampCoat = ( vec4( geometryClearcoatNormal, 0. ) * viewMatrix ).xyz;
    #endif
  #endif
  vec4 spot, glow;
  vec3 ray, dir, arriving, landing;
  float far, near, fade, cap, spread;
  ${throwLight(0, SPOTS.low)}
  #if defined( FOG_EXP2 ) || ! defined( USE_FOG )
    if ( lampSpots[ ${SPOTS.low * 2} ].w > 0. ) {
      ${throwLight(SPOTS.low, SPOTS.high)}
    }
  #endif
  #ifdef STANDARD
    reflectedLight.directDiffuse += lampSum * BRDF_Lambert( material.diffuseContribution );
    reflectedLight.directSpecular += lampShine * ${GLINT.toFixed(2)};
  #else
    reflectedLight.directDiffuse += lampSum * BRDF_Lambert( material.diffuseColor );
  #endif
}
${THREE.ShaderChunk.lights_fragment_end}`;

/** The position is in `holder`'s own frame. Plain numbers only: three.js clones userData through JSON. */
export function markLamp(
  holder: THREE.Object3D,
  { colour, intensity, reach, size, hooded, key }: LampSpec,
  { x, y, z }: { x: number; y: number; z: number }
): LampMark {
  const marks = (holder.userData.lamps as LampMark[] | undefined) ?? [];
  const mark: LampMark = { colour, intensity, reach, x, y, z };
  if (size !== undefined) mark.size = size;
  if (hooded) mark.hooded = true;
  if (key) mark.key = true;
  marks.push(mark);
  holder.userData.lamps = marks;
  return mark;
}

export function lampsUnder(root: THREE.Object3D): MarkedSpot[] {
  root.updateWorldMatrix(true, true);
  const spots: MarkedSpot[] = [];
  root.traverseVisible((object) => {
    const marks = object.userData.lamps as LampMark[] | undefined;
    if (!marks) return;
    for (const mark of marks) {
      const { x, y, z, ...spec } = mark;
      const position = new THREE.Vector3(x, y, z).applyMatrix4(object.matrixWorld);
      spots.push({ ...spec, position, mark });
    }
  });
  return spots;
}

interface Source {
  holder: THREE.Object3D;
  position: THREE.Vector3;
  colour: THREE.Color;
  mark: LampMark;
  worth: number;
}

const luminance = ({ r, g, b }: THREE.Color) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function worth({ position, colour, mark }: Source, eye: THREE.Vector3, frustum: THREE.Frustum): number {
  if (mark.intensity <= 0) return 0;
  let inside = 1;
  for (const plane of frustum.planes) {
    inside = Math.min(inside, plane.distanceToPoint(position) / mark.reach + 1);
    if (inside <= 0) return 0;
  }
  const pool = mark.intensity * (0.3 + luminance(colour)) * mark.reach * (mark.key ? KEY : 1);
  return (pool * inside ** 4) / (position.distanceToSquared(eye) + 20) ** 1.5;
}

const idle = () => undefined;

function isShown(object: THREE.Object3D | null): boolean {
  return !object || (object.visible && isShown(object.parent));
}

export function lightLamps(scene: THREE.Scene, tier: QualityTier): LampLight {
  const frustum = new THREE.Frustum();
  const view = new THREE.Matrix4();
  const eye = new THREE.Vector3();
  const outer: Float32Array[] = [];
  let sources: Source[] = [];
  let stale = true;
  let room = SPOTS[tier];

  const outdate = () => {
    stale = true;
  };
  scene.addEventListener('childadded', outdate);
  scene.addEventListener('childremoved', outdate);

  const collect = () => {
    stale = false;
    sources = [];
    scene.traverse((holder) => {
      for (const mark of (holder.userData.lamps as LampMark[] | undefined) ?? [])
        sources.push({ holder, position: new THREE.Vector3(), colour: new THREE.Color(mark.colour), mark, worth: 0 });
    });
  };

  const write = (camera: THREE.Camera) => {
    if (stale) collect();
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (const source of sources) {
      const { holder, position, mark } = source;
      position.set(mark.x, mark.y, mark.z).applyMatrix4(holder.matrixWorld);
      source.worth = isShown(holder) && holder.layers.test(camera.layers) ? worth(source, eye, frustum) : 0;
    }
    const ranked = sources.filter((source) => source.worth > 0).sort((a, b) => b.worth - a.worth);
    const bar = ranked[room]?.worth ?? 0;
    lampSpots.fill(0);
    ranked.slice(0, room).forEach(({ position, colour, mark, worth: own }, i) => {
      const share = bar > 0 ? THREE.MathUtils.smoothstep(own, bar, bar * MARGIN) : 1;
      const strength = CANDELA * mark.intensity * share;
      lampSpots.set(
        [
          ...position.toArray(),
          1 / mark.reach ** 2,
          colour.r * strength,
          colour.g * strength,
          colour.b * strength,
          (mark.size ?? HEAD) * (mark.hooded ? -1 : 1),
        ],
        i * FLOATS
      );
    });
  };

  // Every renderer on the page reads the same numbers, so a scene puts back what it found.
  scene.onBeforeRender = (_renderer, _scene, camera) => {
    outer.push(lampSpots.slice());
    write(camera);
  };
  scene.onAfterRender = () => {
    const found = outer.pop();
    if (found) lampSpots.set(found);
  };

  return {
    setQuality: (next) => {
      room = SPOTS[next];
    },
    dispose: () => {
      scene.removeEventListener('childadded', outdate);
      scene.removeEventListener('childremoved', outdate);
      scene.onBeforeRender = idle;
      scene.onAfterRender = idle;
      sources = [];
    },
  };
}
