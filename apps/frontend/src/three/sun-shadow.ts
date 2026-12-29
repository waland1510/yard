import * as THREE from 'three';

const NEAR_REACH = 38;
const WHOLE_REACH = 55;
/** Tall casters stay in front of the shadow camera even under a low sun. */
const SUN_DISTANCE = 90;

/** Above 2 the even filter below takes over, whatever the number; three's own turns grainy. */
export const SOFT_RADIUS = 2.6;

const EVEN_FILTER = `
  float evenShadow( sampler2DShadow map, vec2 size, vec3 at ) {
    vec2 near = floor( at.xy * size + .5 );
    vec2 part = at.xy * size + .5 - near;
    vec3 wide = vec3( 4. - 3. * part.x, 7., 1. + 3. * part.x );
    vec3 tall = vec3( 4. - 3. * part.y, 7., 1. + 3. * part.y );
    vec3 x = vec3( ( 3. - 2. * part.x ) / wide.x - 2., ( 3. + part.x ) / 7., part.x / wide.z + 2. ) + near.x - .5;
    vec3 y = vec3( ( 3. - 2. * part.y ) / tall.x - 2., ( 3. + part.y ) / 7., part.y / tall.z + 2. ) + near.y - .5;
    float sum = 0.;
    for ( int i = 0; i < 3; i ++ ) {
      sum += tall[ i ] * dot( wide, vec3(
        texture( map, vec3( vec2( x.x, y[ i ] ) / size, at.z ) ),
        texture( map, vec3( vec2( x.y, y[ i ] ) / size, at.z ) ),
        texture( map, vec3( vec2( x.z, y[ i ] ) / size, at.z ) )
      ) );
    }
    return sum / 144.;
  }

  `;
const FILTER = 'float getShadow( sampler2DShadow shadowMap';
const SEEN = 'if ( frustumTest ) {';

const { ShaderChunk } = THREE;
if (!ShaderChunk.shadowmap_pars_fragment.includes(EVEN_FILTER)) {
  const [before, ...after] = ShaderChunk.shadowmap_pars_fragment.split(FILTER);
  const even = `${SEEN}
    if ( shadowRadius > 2. ) {
      vec2 inside = min( shadowCoord.xy, 1. - shadowCoord.xy );
      float fades = shadowIntensity * smoothstep( 0., .07, min( inside.x, inside.y ) );
      return mix( 1., evenShadow( shadowMap, shadowMapSize, shadowCoord.xyz ), fades );
    }`;
  ShaderChunk.shadowmap_pars_fragment = [before + EVEN_FILTER, after.join(FILTER).replace(SEEN, even)].join(FILTER);
}

const UP = new THREE.Vector3(0, 1, 0);
const across = new THREE.Vector3();
const along = new THREE.Vector3();
const centre = new THREE.Vector3();

/** Moves in whole texels, or the edges of shadows would crawl as the viewer turns. */
export function aimSunShadow(sun: THREE.DirectionalLight, key: THREE.Vector3, viewer: THREE.Camera | null): void {
  const reach = viewer ? NEAR_REACH : WHOLE_REACH;
  const { camera, mapSize } = sun.shadow;
  if (camera.right !== reach) {
    [camera.left, camera.right, camera.top, camera.bottom] = [-reach, reach, reach, -reach];
    [camera.near, camera.far] = [0.5, 180];
    camera.updateProjectionMatrix();
  }
  centre.set(0, 0, 0);
  if (viewer) {
    viewer.getWorldDirection(centre).setY(0);
    centre.setLength(Math.min(1, centre.length() * 2) * reach * 0.8);
    centre.x += viewer.position.x;
    centre.z += viewer.position.z;
  }
  across.crossVectors(UP, key).normalize();
  along.crossVectors(key, across);
  const texel = (reach * 2) / mapSize.x;
  const right = centre.dot(across);
  const top = centre.dot(along);
  centre.addScaledVector(across, Math.round(right / texel) * texel - right);
  centre.addScaledVector(along, Math.round(top / texel) * texel - top);
  sun.target.position.copy(centre);
  sun.target.updateMatrixWorld();
  sun.position.copy(centre).addScaledVector(key, SUN_DISTANCE);
}
