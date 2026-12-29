import * as THREE from 'three';
import type { TimeOfYear } from '../core/seasons';
import './air';
import { PAVEMENT_Y, ROAD_HALF } from './street-plan';

/** How much snow lies, how much is strewn about and how round it is, then the two colours of what is strewn. */
const COVER = new Float32Array(12);

const COVER_UNIFORMS = { skyCover: { value: COVER } };

/** Water, and whatever stands under a roof. Set it as a define on the material. */
export const UNCOVERED = { UNCOVERED: '' } as const;

export function underRoof<T extends THREE.Material>(material: T): T {
  material.defines = { ...material.defines, ...UNCOVERED };
  return material;
}

const STREWN: Partial<Record<TimeOfYear['season'], Record<TimeOfYear['world'], readonly [number, number, number]>>> = {
  spring: { classic: [0.4, 0xff9dbd, 0xffd9e5], toronto: [0.4, 0xff8fb4, 0xffd0e0] },
  autumn: { classic: [0.85, 0xc4581a, 0xeda825], toronto: [0.9, 0xc22a16, 0xf0921f] },
};

const tone = new THREE.Color();

export function layCover(time: TimeOfYear | null): void {
  COVER.fill(0);
  if (!time) return;
  COVER[0] = time.season === 'winter' ? 1 : 0;
  const strewn = STREWN[time.season]?.[time.world];
  if (!strewn) return;
  COVER[1] = strewn[0];
  COVER[2] = time.season === 'spring' ? 1 : 0;
  tone.setHex(strewn[1]).toArray(COVER, 4);
  tone.setHex(strewn[2]).toArray(COVER, 8);
}

const HELPERS = `
  uniform vec4 skyCover[3];
  vec3 coverLuck( vec2 p ) {
    vec3 q = fract( p.xyx * vec3( .1031, .1030, .0973 ) );
    q += dot( q, q.yxz + 33.33 );
    return fract( ( q.xxy + q.yzz ) * q.zyx );
  }
  float coverDrift( vec2 p ) {
    vec2 cell = floor( p );
    vec2 f = fract( p );
    f *= f * ( 3. - 2. * f );
    return mix( mix( coverLuck( cell ).x, coverLuck( cell + vec2( 1., 0. ) ).x, f.x ),
      mix( coverLuck( cell + vec2( 0., 1. ) ).x, coverLuck( cell + vec2( 1. ) ).x, f.x ), f.y );
  }
  float coverPiece( vec2 p, float share, out float hue ) {
    vec3 luck = coverLuck( floor( p ) );
    hue = luck.y;
    vec2 at = fract( p ) - .5 - ( luck.xy - .5 ) * .5;
    float turn = luck.z * 6.283;
    at = mat2( cos( turn ), sin( turn ), - sin( turn ), cos( turn ) ) * at;
    at.y *= 1.5 + luck.x;
    float angle = atan( at.y, at.x );
    float reach = mix( .2 * ( .78 + .22 * cos( angle * 5. ) ), .13 - .03 * cos( angle ), skyCover[0].z );
    float soft = fwidth( p.x ) + fwidth( p.y );
    return ( 1. - smoothstep( reach - soft * .5, reach + soft * .5, length( at ) ) ) * step( fract( luck.x + luck.z * 3.7 ), share );
  }`;

const LIE = `
  if ( skyCover[0].x + skyCover[0].y > 0. ) {
    vec3 coverAt = vAirRay + cameraPosition;
    #if defined( FLAT_SHADED ) || defined( USE_ALPHATEST )
      vec3 coverUp = cross( dFdx( vAirRay ), dFdy( vAirRay ) );
      float coverRise = coverUp.y / max( length( coverUp ), 1e-9 );
      if ( dot( coverUp, vAirRay ) > 0. ) coverRise = - coverRise;
    #else
      float coverRise = inverseTransformDirection( normalize( vNormal ), viewMatrix ).y;
      #ifdef DOUBLE_SIDED
        if ( ! gl_FrontFacing ) coverRise = - coverRise;
      #endif
    #endif
    float coverAway = length( vAirRay );
    float coverLane = min( abs( coverAt.x ), abs( coverAt.z ) );
    bool coverRoad = coverAt.y < ${(PAVEMENT_Y - 0.008).toFixed(3)} && coverLane < ${ROAD_HALF.toFixed(1)};
    float coverWide = coverDrift( coverAt.xz * .6 ) * .55 + coverDrift( coverAt.xz * 2.1 ) * .3 + coverDrift( coverAt.xz * 7.3 ) * .15;
    vec2 coverRuts = ( coverLane - vec2( 1.6, 3.3 ) ) * 2.4;
    float coverDriven = coverRoad ? max( exp( - coverRuts.x * coverRuts.x ), exp( - coverRuts.y * coverRuts.y ) ) : 0.;
    float coverGutter = exp( - abs( coverLane - ${(ROAD_HALF - 0.2).toFixed(2)} ) * 2.2 );
    if ( skyCover[0].x > 0. ) {
      float standing = smoothstep( .15, .4, coverAt.y ) * ( 1. - smoothstep( 2.1, 2.6, coverAt.y ) );
      float lies = smoothstep( mix( .5, .93, standing ), mix( .8, .985, standing ), coverRise );
      #ifdef USE_ALPHATEST
        lies *= .3;
      #endif
      float deep = coverRoad
        ? smoothstep( .43, .58, coverWide + coverGutter * .4 - coverDriven * .3 ) * .8
        : smoothstep( -.1, .42, coverWide + smoothstep( .3, 1., coverAt.y ) );
      float snow = lies * deep * skyCover[0].x;
      diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .8, .86, .95 ) * ( .9 + .14 * coverWide ), snow );
      roughnessFactor = mix( roughnessFactor, .88, snow );
      metalnessFactor *= 1. - snow;
    }
    if ( skyCover[0].y > 0. && coverAt.y < .3 && coverRise > .9 ) {
      float share = skyCover[0].y * clamp( .16 + smoothstep( .3, .7, coverWide ) * .9 + coverGutter * .9 - coverDriven * .3, 0., 1. );
      float hue;
      float hue2;
      float piece = coverPiece( coverAt.xz * 3.1, share, hue );
      float other = coverPiece( coverAt.zx * 3.7 + 17., share, hue2 );
      hue = other > piece ? hue2 : hue;
      float near = 1. - smoothstep( 14., 30., coverAway );
      float lies = mix( share * .22, max( piece, other ), near );
      diffuseColor.rgb = mix( diffuseColor.rgb, mix( skyCover[1].rgb, skyCover[2].rgb, hue ) * ( .7 + .3 * coverWide ), lies );
      roughnessFactor = mix( roughnessFactor, .8, lies );
    }
  }`;

const { ShaderChunk, ShaderLib } = THREE;

for (const { uniforms } of Object.values(ShaderLib)) {
  if ('fogColor' in uniforms) Object.assign(uniforms, COVER_UNIFORMS);
}

// The air already sends this ray along. The plain fog of the low tier doesn't.
const PLAIN = 'defined( USE_FOG ) && ! defined( FOG_EXP2 ) && defined( STANDARD )';
const COVERED = 'defined( USE_FOG ) && defined( STANDARD ) && ! defined( UNCOVERED )';

ShaderChunk.fog_pars_vertex += `
#if ${PLAIN}
  varying vec3 vAirRay;
#endif`;
ShaderChunk.fog_vertex += `
#if ${PLAIN}
  vAirRay = mvPosition.xyz * mat3( viewMatrix );
#endif`;
ShaderChunk.fog_pars_fragment += `
#if ${PLAIN}
  varying vec3 vAirRay;
#endif
#if ${COVERED}
  ${HELPERS}
#endif`;
ShaderChunk.metalnessmap_fragment += `
#if ${COVERED}
  ${LIE}
#endif`;
