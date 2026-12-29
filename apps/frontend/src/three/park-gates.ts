import * as THREE from 'three';
import { markLamp } from './lamp-light';
import { parkIronwork } from './park-ironwork';
import { onPlot, railedOff } from './park-plot';
import type { QualityTier } from './post-processing';

// Curve the nameplate itself, so the gold trim follows the iron arch even
// when viewed from an oblique angle during a ride.
function nameplate() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Park lettering requires a 2D canvas');
  ctx.fillStyle = '#0e302c';
  ctx.fillRect(0, 0, 1536, 192);
  ctx.strokeStyle = '#dfa858';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 1520, 176);
  ctx.fillStyle = '#ffe29d';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 112px Georgia, serif';
  ctx.fillText('R E G E N T ’ S   P A R K', 768, 105, 1150);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

const archY = (x: number) => 5.3 - 0.091 * x * x;
const DEPTH = -10;

function plainGates(group: THREE.Group) {
  const stone = new THREE.MeshStandardMaterial({ color: 0xe0cba7 });
  const edge = new THREE.MeshStandardMaterial({ color: 0xaa8c66 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x11332f, metalness: 0.47, roughness: 0.37 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xffc24b, emissive: 0x87521b, metalness: 0.42 });
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.8, 2.55, 0.82) });
  const shapes = new Map<THREE.BufferGeometry, Map<THREE.Material, THREE.Matrix4[]>>();
  const block = new THREE.BoxGeometry();
  const point = new THREE.OctahedronGeometry(1);
  const ball = new THREE.SphereGeometry(1, 12, 8);
  const ring = new THREE.TorusGeometry(1, 0.1, 5, 18);
  const dummy = new THREE.Object3D();
  function piece(
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape: THREE.BufferGeometry = block,
    yaw = 0
  ) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    const materials = shapes.get(shape) ?? new Map<THREE.Material, THREE.Matrix4[]>();
    const instances = materials.get(mat) ?? [];
    instances.push(dummy.matrix.clone());
    materials.set(mat, instances);
    shapes.set(shape, materials);
  }

  const depth = DEPTH;
  for (const side of [-1, 1]) {
    const x = side * 3.92;
    piece(stone, x, 2.03, depth, 0.93, 4, 0.93);
    piece(stone, x + side * 0.065, 0.22, depth, 1.06, 0.44, 1.19);
    for (const y of [3.44, 3.82, 4.1]) piece(y === 3.82 ? edge : stone, x, y, depth, 1.19, 0.18, 1.19);
    for (let j = 1; j <= 6; j++) piece(edge, x, 0.55 + j * 0.41, depth, 0.94, 0.021, 0.94);
    piece(iron, x, 4.29, depth, 0.57, 0.24, 0.57);
    piece(warm, x, 4.75, depth, 0.47, 0.76, 0.47);
    for (const dx of [-0.235, 0.235]) piece(iron, x + dx, 4.74, depth + 0.24, 0.05, 0.81, 0.05);
    piece(iron, x, 5.17, depth, 0.76, 0.12, 0.76);
    piece(iron, x, 5.27, depth, 0.43, 0.21, 0.43);
    piece(gold, x, 5.52, depth, 0.07, 0.17, 0.07, point);
    piece(iron, x, 2.38, depth + 0.49, 0.54, 0.76, 0.06);
    piece(gold, x, 2.38, depth + 0.54, 0.19, 0.28, 0.04, point);
    markLamp(group, { colour: 0xffb752, intensity: 0.1, reach: 4 }, { x, y: 4.65, z: depth + 0.63 });

    // Fixed perimeter, with a pair of open leaves angled into the park.
    for (const [near, far] of railedOff(side, 4.35, 60.05))
      for (const y of [0.38, 1.77, 2.04]) piece(iron, side * ((near + far) / 2), y, depth, far - near, 0.073, 0.08);
    for (let i = 0; i < 198; i++) {
      const rx = side * (4.53 + i * 0.28);
      if (onPlot(side, Math.abs(rx))) continue;
      piece(iron, rx, 1.14, depth, 0.046, 2.23, 0.046);
      piece(gold, rx, 2.34, depth, 0.067, 0.14, 0.067, point);
      if (i % 12 === 0) piece(iron, rx, 1.21, depth, 0.12, 2.4, 0.12);
    }
    const angle = 1.16;
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const gx = side * (3.4 - Math.cos(angle) * 3.4 * u);
      const gz = depth - Math.sin(angle) * 3.4 * u;
      const h = 3.25 - 0.64 * Math.sin(u * Math.PI);
      piece(iron, gx, h / 2 + 0.12, gz, i % 14 === 0 ? 0.12 : 0.058, h, 0.065);
      piece(gold, gx, h + 0.24, gz, 0.085, 0.19, 0.085, point);
      if (i % 2 === 1) piece(iron, gx, 2.16, gz, 0.226, 0.226, 0.22, ring, -side * angle);
    }
    for (const y of [0.29, 0.55, 1.9, 2.41]) {
      piece(
        iron,
        side * (3.4 - Math.cos(angle) * 1.7),
        y,
        depth - Math.sin(angle) * 1.7,
        3.52,
        0.095,
        0.105,
        block,
        -side * angle
      );
    }

    // Oak benches and low clipped flowerbed borders.
    for (let j = 0; j < 6; j++) {
      piece(edge, side * 6.5, 0.54, -8.1 + j * 0.09, 2.46, 0.066, 0.082);
      if (j < 4) piece(edge, side * 6.5, 0.69 + j * 0.13, -8.12, 2.46, 0.107, 0.06);
    }
    for (const dx of [-0.94, 0.94]) {
      piece(iron, side * 6.5 + dx, 0.4, -7.88, 0.085, 0.78, 0.09);
      piece(iron, side * 6.5 + dx, 0.62, -8.12, 0.077, 1.1, 0.085);
    }
    piece(stone, side * 2.48, 0.17, -15.25, 0.14, 0.2, 4);
  }

  for (let i = 0; i <= 28; i++) {
    const x = (i - 14) * 0.24;
    const y = archY(x);
    piece(iron, x, y + 0.53, depth, 0.045, 0.31, 0.055);
    piece(gold, x, y + 0.72, depth, 0.055, 0.11, 0.055, point);
    if (i % 2 === 0) piece(iron, x, y + 0.51, depth, 0.145, 0.145, 0.155, ring);
  }
  piece(gold, 0, 6.15, depth, 0.115, 0.115, 0.115, ball);

  for (const [geometry, materials] of shapes) {
    for (const [material, matrices] of materials) {
      const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      mesh.castShadow = material !== warm;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }
}

/** Returns the sign's texture, which the caller frees. */
export function buildParkGates(group: THREE.Group, quality: QualityTier) {
  const fine = quality === 'high';
  if (fine) parkIronwork(group, archY);
  else plainGates(group);
  const map = nameplate();
  const arch = new THREE.PlaneGeometry(7, 0.86, 64);
  const positions = arch.getAttribute('position');
  for (let i = 0; i < positions.count; i++) positions.setY(i, positions.getY(i) + archY(positions.getX(i)));
  const paint = fine
    ? new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: 0xffffff,
        emissiveIntensity: 0.3,
        roughness: 0.45,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
  paint.userData.surface = 'none';
  const sign = new THREE.Mesh(arch, paint);
  sign.name = 'park-name';
  sign.position.z = DEPTH + 0.03;
  group.add(sign);
  return map;
}
