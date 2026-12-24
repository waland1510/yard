import * as THREE from 'three';
import { capsuleParts, wheelFrame } from './eye-wheel';
import { landmarkDetails } from './landmark-details';
import type { QualityTier } from './post-processing';

export const EYE = { x: -1.6, y: 16.4, depth: 49, radius: 13.55, yaw: -0.36 };
const TAU = 2 * Math.PI;
const CAPSULES = 32;

interface Cabin {
  batch: THREE.InstancedMesh;
  transform: THREE.Matrix4;
  dy: number;
}

function podBatch(frame: THREE.Group, name: string, shape: THREE.BufferGeometry, material: THREE.Material) {
  const batch = new THREE.InstancedMesh(shape, material, CAPSULES);
  batch.name = name;
  batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  frame.add(batch);
  return batch;
}

export function londonEye(quality: QualityTier = 'high') {
  const frame = new THREE.Group();
  frame.position.set(EYE.x, EYE.y, -EYE.depth);
  frame.rotation.y = EYE.yaw;
  const rotor = new THREE.Group();
  rotor.name = 'eye-rim';
  frame.add(rotor);
  const { radius } = EYE;
  let cabins: Cabin[];
  if (quality === 'high') {
    wheelFrame({ radius, capsules: CAPSULES }, 1.2 - EYE.y, frame, rotor);
    cabins = capsuleParts().map(({ name, geometry, material, scale, lift }) => ({
      batch: podBatch(frame, name, geometry, material),
      transform: new THREE.Matrix4().makeScale(...scale),
      dy: lift,
    }));
  } else cabins = plainWheel(frame, rotor, radius);
  function tick(t: number) {
    rotor.rotation.z = t * 0.018;
    for (let i = 0; i < CAPSULES; i++) {
      const angle = rotor.rotation.z + (i * TAU) / CAPSULES;
      const x = Math.cos(angle) * (radius + 0.82),
        y = Math.sin(angle) * (radius + 0.82);
      for (const { batch, transform, dy } of cabins) batch.setMatrixAt(i, transform.setPosition(x, y + dy, 0));
    }
    for (const { batch } of cabins) batch.instanceMatrix.needsUpdate = true;
  }
  tick(0);
  return { frame, tick };
}

function plainWheel(frame: THREE.Group, rotor: THREE.Group, radius: number): Cabin[] {
  const steel = new THREE.MeshStandardMaterial({ color: 0xffcad8, emissive: 0x992452, metalness: 0.25 });
  const pearl = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 0.84, 1.03) });
  const pink = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.032, 0.48) });
  const cable = new THREE.MeshBasicMaterial({ color: 0x683d67 });
  const violet = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.68, 0.16, 2.6) });
  const truss = landmarkDetails();
  const rimPoint = (a: number, r: number, z: number) => new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z);
  const unitY = new THREE.Vector3(0, 1, 0);
  const strut = new THREE.Object3D();
  const rods = new Map<THREE.Material, THREE.Matrix4[]>();
  function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, material: THREE.Material) {
    strut.position.lerpVectors(a, b, 0.5);
    strut.scale.set(r, a.distanceTo(b), r);
    strut.quaternion.setFromUnitVectors(unitY, b.clone().sub(a).normalize());
    strut.updateMatrix();
    const parts = rods.get(material) ?? [];
    parts.push(strut.matrix.clone());
    rods.set(material, parts);
  }
  function ring(r: number, z: number, tube: number, material: THREE.Material) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 192), material);
    hoop.position.z = z;
    rotor.add(hoop);
  }
  ring(radius, -0.53, 0.15, violet);
  ring(radius, 0.53, 0.18, pink);
  ring(radius, 0.68, 0.047, pearl);
  ring(radius - 0.76, 0, 0.115, pink);
  ring(1.15, 1.32, 0.095, pearl);
  for (let i = 0; i < CAPSULES * 4; i++) {
    const angle = (TAU * i) / (CAPSULES * 4);
    const step = TAU / (CAPSULES * 4);
    const node = rimPoint(angle, radius - 0.76, 0);
    for (const side of [-1, 1]) {
      const outer = rimPoint(angle, radius, 0.53 * side);
      rod(node, outer, 0.046, steel);
      rod(outer, rimPoint(angle + step, radius - 0.76, 0), 0.036, pearl);
      if (i % 4 === 0) {
        rod(node, rimPoint(angle + side * 0.62, 0.88, side * 1.2), 0.029, cable);
        rod(outer, rimPoint(angle, radius + 0.54, 0), 0.11, steel);
      }
    }
    rod(rimPoint(angle, radius, -0.53), rimPoint(angle, radius, 0.53), 0.055, pink);
  }
  const shaft = new THREE.CylinderGeometry(1, 1, 1, 8);
  for (const [mat, parts] of rods) {
    const mesh = new THREE.InstancedMesh(shaft, mat, parts.length);
    parts.forEach((part, i) => mesh.setMatrixAt(i, part));
    rotor.add(mesh);
  }
  const drum = new THREE.CylinderGeometry(1, 1, 1, 48).rotateX(Math.PI / 2);
  const support = new THREE.CylinderGeometry(0.31, 0.56, 1, 16);
  for (const side of [-1, 1]) {
    truss.block(steel, 0, 0, side * 1.08, 1.16, 1.16, 0.45, 0, drum);
    truss.block(pink, 0, 0, side * 1.36, 0.83, 0.83, 0.14, 0, drum);
    truss.block(pearl, 0, 0, side * 1.46, 0.52, 0.52, 0.14, 0, drum);
    // The cantilever legs sit behind the wheel, with a forward projecting spindle.
    const leg = new THREE.Vector3(side * 6.8, 1 - EYE.y, -5.5);
    const beam = new THREE.Mesh(support, steel);
    beam.position.copy(leg).multiplyScalar(0.5);
    beam.position.z -= 1.8;
    beam.scale.y = leg.length();
    beam.quaternion.setFromUnitVectors(unitY, leg.clone().normalize().negate());
    frame.add(beam);
    truss.block(violet, leg.x, leg.y, leg.z - 1.8, 1.55, 0.54, 1.55);
  }
  truss.block(steel, 0, 0, -0.85, 0.76, 0.76, 4.7, 0, drum);
  truss.addTo(frame);

  // Only translate the observation pods. Their floors stay level as the rim turns.
  const shell = new THREE.SphereGeometry(1, 16, 10);
  const glass = new THREE.MeshStandardMaterial({
    color: 0x293857,
    emissive: 0x301730,
    metalness: 0.53,
    roughness: 0.22,
  });
  const windowLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.27, 0.48) });
  const pods = (name: string, material: THREE.Material, w: number, h: number, d: number, dy: number) => ({
    batch: podBatch(frame, name, shell, material),
    transform: new THREE.Matrix4().makeScale(w, h, d),
    dy,
  });
  return [
    pods('capsules', glass, 1.04, 0.62, 0.65, 0),
    pods('windows', windowLight, 1.005, 0.36, 0.736, 0.03),
    pods('roofs', pearl, 0.89, 0.18, 0.56, 0.43),
    pods('floors', pink, 0.92, 0.14, 0.55, -0.42),
    pods('frames', steel, 0.072, 0.62, 0.755, 0),
  ];
}
