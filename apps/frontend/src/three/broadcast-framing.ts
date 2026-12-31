import * as THREE from 'three';
import type { Shot } from '../broadcast/coverage';
import { cityPosition } from './night-scale';

/** Keep north up and leave the lower third free. Live shots establish the
 * squad. A replay can crop to the route and the dated public clue. */
export function frameChase(shot: Shot, overhead: boolean) {
  const { focus, trail } = shot;
  const route = focus?.from != null ? [focus.from, focus.node] : [];
  if (trail) route.push(trail.node);
  const nodes =
    shot.replay && focus?.from != null && !overhead ? route : [...route, ...shot.pins.map((pin) => pin.node)];
  const points = nodes.map((node) => cityPosition(node, 2));
  // Keep the manual overview fixed as the search moves across the city.
  if (overhead) points.push(new THREE.Vector3(-60, 2, -43), new THREE.Vector3(60, 2, 43));
  const bounds = new THREE.Box3().setFromPoints(points);
  const centre = bounds.getCenter(new THREE.Vector3());
  const eye = new THREE.Vector3();
  return (camera: THREE.PerspectiveCamera, progress: number) => {
    const aspect = camera.aspect;
    const landscape = aspect > 1.9;
    const pitch = overhead ? Math.PI / 2 - 0.001 : THREE.MathUtils.lerp(1.22, 0.94, progress);
    const up = Math.sin(pitch);
    const back = Math.cos(pitch);
    const slope = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // Perspective makes the near edge wider. Fit each stop at its own depth.
    let distance = points.length > 1 ? 26 : 62;
    for (const p of points) {
      const z = p.z - centre.z;
      const width = Math.abs(p.x - centre.x) / (aspect * 0.8);
      const height = (Math.abs(z) * up) / (landscape ? 0.28 : 0.38);
      distance = Math.max(distance, z * back + Math.max(width, height) / slope);
    }
    distance *= 1.1 - 0.1 * progress;
    eye.set(0, up * distance, back * distance).add(centre);
    camera.position.copy(eye);
    camera.lookAt(centre);
    const offset = landscape ? 0.13 : 0.09;
    if (camera.view?.offsetY !== offset || camera.view.fullWidth !== aspect) {
      camera.setViewOffset(aspect, 1, 0, offset, aspect, 1);
    }
    camera.updateMatrixWorld();
    return distance;
  };
}
