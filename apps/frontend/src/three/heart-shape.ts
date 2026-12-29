import * as THREE from 'three';

export const HEART = (() => {
  const steps = 26;
  const rim = Array.from({ length: steps }, (_, i) => {
    const turn = (i / steps) * Math.PI * 2;
    return new THREE.Vector2(
      -(Math.sin(turn) ** 3) / 2,
      (13 * Math.cos(turn) - 5 * Math.cos(2 * turn) - 2 * Math.cos(3 * turn) - Math.cos(4 * turn)) / 32 + 0.08
    );
  });
  const made = new THREE.ExtrudeGeometry(new THREE.Shape(rim), {
    depth: 0.5,
    bevelThickness: 0.5,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 1,
  });
  return made;
})();
