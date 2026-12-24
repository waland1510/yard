import * as THREE from 'three';
import { fountainSpray } from './fountain-spray';
import { markLamp } from './lamp-light';
import type { QualityTier } from './post-processing';
import { openWater } from './water-surface';

type Point = [number, number, number];

// Model the archer in profile so the bow, balancing leg and separate wings
// stay readable in silhouette against the moving lights.
function archer(parent: THREE.Group, bronze: THREE.Material) {
  const statue = new THREE.Group();
  statue.name = 'winged-archer';
  statue.position.y = 4.22;
  parent.add(statue);
  const forms: THREE.Matrix4[] = [];
  const feathers: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  function form(a: Point, b: Point, width: number, depth = width, plume = false) {
    const start = new THREE.Vector3(...a);
    const axis = new THREE.Vector3(...b).sub(start);
    dummy.position.copy(start).addScaledVector(axis, 0.5);
    dummy.scale.set(width, axis.length() / 2, depth);
    dummy.quaternion.setFromUnitVectors(up, axis.normalize());
    dummy.updateMatrix();
    (plume ? feathers : forms).push(dummy.matrix.clone());
  }
  // Weight on one toe. The free leg and wings counterbalance the forward reach.
  form([0, -0.04, 0], [-0.08, 0.29, 0], 0.083);
  form([-0.08, 0.19, 0], [-0.29, 0.76, 0.02], 0.105);
  form([-0.28, 0.63, 0.02], [0.11, 1.23, 0.02], 0.15);
  form([-0.06, 1.06, -0.08], [0.64, 1.01, -0.23], 0.144);
  form([0.55, 1.01, -0.23], [1.13, 1.22, -0.31], 0.092);
  form([1.05, 1.18, -0.31], [1.33, 1.19, -0.31], 0.065);
  form([0.15, 1.01, 0], [-0.18, 1.63, 0], 0.205, 0.25);
  form([-0.08, 1.32, 0], [-0.44, 1.86, 0.02], 0.214, 0.305);
  form([-0.35, 1.67, 0], [-0.55, 1.97, 0.02], 0.107);
  form([-0.54, 1.79, 0.02], [-0.67, 2.18, 0.02], 0.163);
  form([-0.77, 1.94, 0.02], [-0.84, 1.89, 0.02], 0.04);
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    const x = -0.58 + 0.135 * Math.cos(a);
    const z = 0.02 + 0.145 * Math.sin(a);
    form([x, 1.99, z], [x + 0.02, 2.17, z], 0.076);
  }
  form([-0.32, 1.72, -0.15], [-0.81, 1.67, -0.18], 0.09);
  form([-0.75, 1.67, -0.18], [-1.24, 1.51, -0.13], 0.073);
  form([-0.34, 1.67, 0.21], [0.11, 1.86, 0.45], 0.095);
  form([0.08, 1.85, 0.45], [-0.48, 1.72, 0.18], 0.075);
  form([-1.17, 1.54, -0.13], [-1.34, 1.48, -0.13], 0.07);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.14, 0.73, -0.13),
    new THREE.Vector3(-1.37, 1.14, -0.13),
    new THREE.Vector3(-1.28, 1.51, -0.13),
    new THREE.Vector3(-1.22, 1.94, -0.13),
    new THREE.Vector3(-0.83, 2.21, -0.13),
  ]);
  statue.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.026, 6, false), bronze));
  form([-1.14, 0.73, -0.13], [-0.83, 2.21, -0.13], 0.012);
  for (const side of [-1, 1]) {
    const reach = side === 1 ? 1.36 : 0.71;
    const tip = side === 1 ? 2.25 : 3.36;
    form([-0.27, 1.63, side * 0.14], [0.35, 2.14, side * 0.38], 0.155, 0.09);
    form([0.18, 2, side * 0.35], [reach, tip, side * 0.8], 0.12, 0.058);
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      form(
        [-0.13 + 0.42 * t, 1.65 + 0.46 * t, side * 0.26],
        [reach + 0.18 - (side === 1 ? 0.56 : 1.05) * (1 - t) ** 2, tip - 0.94 * (1 - t), side * (0.45 + 0.41 * t)],
        0.095,
        0.048,
        true
      );
    }
  }
  function batch(geometry: THREE.BufferGeometry, matrices: THREE.Matrix4[]) {
    const mesh = new THREE.InstancedMesh(geometry, bronze, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    statue.add(mesh);
  }
  batch(new THREE.SphereGeometry(1, 12, 9), forms);
  batch(new THREE.CylinderGeometry(0.07, 1, 2, 7), feathers);
}

export function shaftesburyFountain(group: THREE.Group, quality: QualityTier) {
  const base = new THREE.Group();
  base.position.set(0, 0.06, -15.3);
  group.add(base);
  const bronze = new THREE.MeshStandardMaterial({ color: 0x36736f, roughness: 0.38, metalness: 0.52 });
  const patina = new THREE.MeshStandardMaterial({ color: 0x173335, roughness: 0.45, metalness: 0.34 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x777589, roughness: 0.53 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xce9453, roughness: 0.37, metalness: 0.52 });
  const water = new THREE.MeshStandardMaterial({ color: 0x158393, emissive: 0x095970, roughness: 0.19 });
  function tier(mat: THREE.Material, bottom: number, top: number, y: number, h: number, sides = 32) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, h, sides, 1, false, Math.PI / sides), mat);
    mesh.position.y = y + h * 0.5;
    mesh.receiveShadow = true;
    base.add(mesh);
  }
  // Octagonal steps and the scalloped lower basin.
  for (let i = 0; i < 4; i++) tier(stone, 3.56 - i * 0.29, 3.52 - i * 0.29, i * 0.18, 0.18, 8);
  tier(patina, 2.28, 2.42, 0.72, 0.3, 16);
  tier(bronze, 2.45, 2.46, 1.02, 0.12, 16);
  const pool =
    quality === 'low'
      ? null
      : openWater('fountain-basin', new THREE.CircleGeometry(2.33, 32).rotateX(-Math.PI / 2).translate(0, 1.16, 0), {
          body: 0x24504a,
          bank: 24,
          chop: 0.04,
          flow: [0, 0],
          glow: new THREE.Color(0.004, 0.05, 0.06),
          splashes: [[0, 0, 2.05, 0.16]],
        });
  if (pool) base.add(pool);
  else tier(water, 2.33, 2.33, 1.14, 0.02, 16);
  tier(patina, 1.14, 0.72, 1.16, 0.48, 8);
  tier(bronze, 0.76, 0.86, 1.64, 0.15);
  tier(patina, 0.69, 0.58, 1.79, 0.71, 8);
  tier(gold, 0.72, 0.72, 2.41, 0.08);
  tier(bronze, 0.72, 1.51, 2.49, 0.38);
  tier(patina, 1.51, 1.55, 2.87, 0.13);
  tier(gold, 1.55, 1.54, 3, 0.04);
  tier(water, 1.48, 1.48, 3.04, 0.015);
  tier(bronze, 0.57, 0.29, 3.05, 0.46, 8);
  tier(patina, 0.28, 0.44, 3.51, 0.36);
  tier(gold, 0.46, 0.46, 3.87, 0.07);
  tier(bronze, 0.4, 0.16, 3.94, 0.32);
  const flutes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), bronze, 48);
  const shape = new THREE.Object3D();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    function ornament(row: number, r: number, y: number, w: number, h: number) {
      shape.position.set(r * Math.sin(a), y, r * Math.cos(a));
      shape.rotation.y = a;
      shape.scale.set(w, h, w * 0.76);
      shape.updateMatrix();
      flutes.setMatrixAt(i + 16 * row, shape.matrix);
    }
    ornament(0, 0.68, 2.11, 0.095, 0.48);
    ornament(1, 1.49, 2.91, 0.123, 0.11);
    ornament(2, 2.33, 1.01, 0.19, 0.13);
  }
  base.add(flutes);
  archer(base, bronze);
  markLamp(base, { colour: 0x60fffc, intensity: 0.3, reach: 6, key: true }, { x: 0, y: 1.68, z: 1.79 });
  markLamp(base, { colour: 0xffb668, intensity: 0.45, reach: 7 }, { x: -1.4, y: 5.8, z: -1.68 });
  const spray = fountainSpray(
    base,
    [
      { count: 16, start: 1.55, end: 2.18, y: 2.94, landing: 1.16, lift: 0.105 },
      { count: 8, start: 0.41, end: 1.35, y: 3.91, landing: 3.06, lift: 0.28 },
    ],
    { quality, size: 0.059 }
  );
  return (t: number) => {
    if (pool) pool.material.uniforms.time.value = t;
    spray(t);
  };
}
