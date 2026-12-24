import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { landmarkDetails } from './landmark-details';

type Point = [number, number, number];

// Model along the spine, with the rostrum at the negative X end. Long curved
// bones share one geometry, and the repeating vertebrae and joints are instanced.
export function blueWhale(parent: THREE.Group, fine: boolean) {
  const animal = new THREE.Group();
  animal.name = 'blue-whale';
  parent.add(animal);
  const ivory = new THREE.MeshStandardMaterial({
    color: 0xffefc5,
    emissive: fine ? 0x1c130b : 0x523821,
    roughness: 0.66,
  });
  const ridge = new THREE.MeshStandardMaterial({ color: 0xdebd8f, emissive: fine ? 0x140b09 : 0x39201a });
  const wire = new THREE.MeshBasicMaterial({ color: 0x392e31, transparent: true, opacity: 0.64 });
  const { block, round, addTo } = landmarkDetails();
  const oval = new THREE.SphereGeometry(1, 14, 10);
  const fin = new THREE.ConeGeometry(1, 1, 8);
  const curves: THREE.BufferGeometry[] = [];
  function bone(radius: number, ...path: Point[]) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)));
    curves.push(new THREE.TubeGeometry(curve, path.length * 4, radius, 8, false));
  }

  // A broad, flattened upper jaw and two long, bowed lower mandibles.
  block(ivory, -4.46, -0.03, 0, 1.135, 0.637, 1.254, 0, oval, 0.24);
  block(ridge, -4.81, 0.318, 0, 0.82, 0.405, 0.79, 0, oval, 0.16);
  bone(0.152, [-10.89, -1.61, 0], [-8.2, -0.94, 0], [-6.2, -0.61, 0], [-4.8, -0.322, 0]);
  for (const side of [-1, 1]) {
    block(ivory, -7.391, -0.74, 0.467 * side, 3.392, 0.174, 0.459, side * 0.131, oval, 0.244);
    bone(
      0.142,
      [-10.86, -1.61, 0.082 * side],
      [-9, -1.121, 0.747 * side],
      [-6.23, -0.397, 1.174 * side],
      [-4.52, -0.044, 1.19 * side]
    );
    bone(
      0.095,
      [-10.79, -1.593, 0.121 * side],
      [-7.45, -0.669, 0.487 * side],
      [-5.29, 0.283, 0.469 * side],
      [-4.34, 0.309, 0.37 * side]
    );
    bone(
      0.163,
      [-10.895, -2.686, 0.072 * side],
      [-9.31, -2.484, 1.03 * side],
      [-6.72, -1.781, 1.53 * side],
      [-5.019, -0.957, 1.58 * side],
      [-4.197, -0.529, 1.176 * side]
    );
    block(ivory, -4.37, -0.513, side * 1.229, 0.472, 0.278, 0.263, 0, oval, 0.369);
    bone(
      0.158,
      [-5.72, -0.327, 1.066 * side],
      [-5.078, 0.039, 1.572 * side],
      [-4.49, 0.286, 1.39 * side],
      [-3.748, 0.118, 0.61 * side]
    );
    bone(
      0.084,
      [-5.624, -0.312, 1.091 * side],
      [-5.149, -0.58, 1.555 * side],
      [-4.678, -0.495, 1.604 * side],
      [-4.28, -0.131, 1.273 * side]
    );

    // The ribs are open at the sternum and shorten toward the lumbar spine.
    for (let i = 0; i < 15; i++) {
      const u = i / 14;
      const x = -3.441 + u * 5.13;
      const y = 0.183 + 0.31 * Math.sin(u * 2.43);
      const radius = (1.104 + 0.618 * Math.sin(u * Math.PI) - 0.27 * u) * side;
      const drop = 2.349 + 0.923 * Math.sin(u * Math.PI) - 0.696 * u ** 3;
      const sweep = 0.177 + 0.83 * u;
      bone(
        0.084 - 0.027 * u,
        [x, y, 0.213 * side],
        [x + 0.037, y - 0.313, radius * 0.788],
        [x + sweep * 0.368, y - drop * 0.42, radius],
        [x + sweep * 0.724, y - drop * 0.82, radius * 0.849],
        [x + sweep, y - drop, radius * (0.273 + 0.393 * u)]
      );
    }

    // Shoulder blade, upper arm, paired forearm bones and spreading finger rays.
    block(ivory, -2.526, -0.422, side * 1.529, 0.934, 0.648, 0.117, side * 0.158, oval, 0.349);
    const elbow: Point = [-2.469, -1.56, side * 2.198];
    bone(0.171, [-2.943, -0.749, side * 1.428], elbow);
    block(ridge, ...elbow, 0.251, 0.246, 0.269, 0, oval);
    for (const offset of [-0.14, 0.14]) {
      bone(0.092, elbow, [-2.071 + offset, -2.173, side * 2.766], [-1.471 + offset, -2.679, side * 3.211]);
    }
    for (let j = 0; j < 4; j++) {
      const length = 1.817 - 0.181 * Math.abs(j - 1.5);
      const origin = -1.69 + 0.141 * j;
      for (let k = 0; k < 5; k++) {
        const joint = (v: number): Point => [
          origin + v * length,
          v * (0.14 * j - 0.836) - 2.691,
          side * (3.216 + v * (1.474 - j * 0.309)),
        ];
        bone(0.059 - 0.006 * k, joint(k / 5), joint((k + 0.884) / 5));
      }
    }
  }

  // Cylindrical centra, neural spines and transverse processes taper at the tail.
  for (let i = 0; i < 59; i++) {
    const u = i / 58;
    const x = -3.625 + 15.28 * u;
    const taper = 1 - 0.819 * u ** 2;
    const y = 0.154 + 0.341 * Math.sin(u * 6.26) + 1.532 * u ** 3;
    const z = 1.26 * Math.sin(6.283 * u) * u;
    const yaw = -Math.atan((1.26 * Math.sin(6.283 * u) + 7.916 * u * Math.cos(6.283 * u)) / 15.28);
    const angle = Math.atan((2.135 * Math.cos(u * 6.26) + 4.596 * u * u) / 15.28);
    block(ivory, x, y, z, 0.294 * taper, 0.234, 0.285 * taper, yaw, round, angle - Math.PI / 2);
    block(ridge, x, y, z, 0.146, 0.257 * taper, 0.246 * taper, yaw, oval, angle);
    block(ivory, x, y + 0.415 * taper, z, 0.118, 0.674 * taper, 0.082 * taper, yaw, fin, angle - 0.259);
    block(ivory, x, y, z, 0.097, 0.071 * taper, 0.819 * taper, yaw, oval, angle);
    if (u > 0.44) block(ridge, x, y - 0.375 * taper, z, 0.08, 0.476 * taper, 0.066, yaw, fin, Math.PI + angle);
  }
  const frame = new THREE.Mesh(mergeGeometries(curves), ivory);
  frame.name = 'whale-ribs-and-jaws';
  animal.add(frame);
  for (const curve of curves) curve.dispose();
  for (const [x, y, z] of [
    [-8.36, -1, 0.52],
    [-3.12, 0.38, 0],
    [1.36, 0.47, 0],
    [5.48, 0.318, -0.45],
    [10.61, 1.197, -0.55],
  ]) {
    block(wire, x, 6.74 + y, z, 0.009, 13.62, 0.009, 0, round);
  }
  addTo(animal);

  // A more end-on view keeps both the jaw and tail in a narrow frame.
  function reframe() {
    const aspect = window.innerWidth / window.innerHeight;
    const portrait = 1 - THREE.MathUtils.smoothstep(aspect, 0.47, 1.64);
    animal.rotation.set(0, 0.362 + 0.589 * portrait, 0.071 + 0.067 * portrait, 'YXZ');
    animal.scale.setScalar((1 - 0.12 * portrait) * Math.min(1, aspect / 0.431));
    animal.position.set(1.672 + 0.305 * portrait, 6.611 + 1.359 * portrait, -14.621 - 8.111 * portrait);
    return animal;
  }
  return reframe;
}
