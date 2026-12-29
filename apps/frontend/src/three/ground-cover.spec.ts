import * as THREE from 'three';
import './ground-cover';

it('snow_onARoundedSurface_followsItsSmoothShapeAndNotItsFlatFaces', () => {
  const [flat, round] = THREE.ShaderChunk.metalnessmap_fragment
    .slice(THREE.ShaderChunk.metalnessmap_fragment.indexOf('defined( FLAT_SHADED )'))
    .split('#else');
  expect(flat).toContain('cross( dFdx( vAirRay ), dFdy( vAirRay ) )');
  expect(round).toContain('inverseTransformDirection( normalize( vNormal ), viewMatrix ).y');
  expect(round.split('#endif')[0]).toContain('if ( ! gl_FrontFacing ) coverRise = - coverRise;');
});
