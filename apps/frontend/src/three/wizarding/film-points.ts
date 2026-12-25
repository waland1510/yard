import * as THREE from 'three';

/** For a shader with a `scale` uniform: point sizes are in pixels, and only the renderer knows how many there are. */
export function sizedPoints(name: string, geometry: THREE.BufferGeometry, material: THREE.ShaderMaterial) {
  const points = new THREE.Points(geometry, material);
  points.name = name;
  points.frustumCulled = false;
  const canvas = new THREE.Vector2();
  points.onBeforeRender = (renderer) => {
    const target = renderer.getRenderTarget();
    material.uniforms.scale.value = (target ? target.height : renderer.getDrawingBufferSize(canvas).y) / 2;
  };
  return points;
}
