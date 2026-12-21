import * as THREE from 'three';
import { disposeLandmark } from './dispose-landmark';
import { gateTitle, limestone, royalBanner } from './tower-art';
import { towerNight } from './tower-night';

export const TOWER_HILL_YAW = Math.PI / 2;

function arch(radius: number, spring: number) {
  const outline = new THREE.Shape();
  outline.moveTo(-radius, 0);
  outline.lineTo(-radius, spring);
  outline.absarc(0, spring, radius, Math.PI, 0, true);
  outline.lineTo(radius, 0);
  return outline;
}

export function buildTowerHill() {
  const group = new THREE.Group();
  group.name = 'tower-hill';
  group.rotation.y = TOWER_HILL_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const night = towerNight(group);
  const stone = limestone();
  stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  const banner = royalBanner();
  const title = gateTitle();
  const ashlar = new THREE.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 0.12, color: 0xb4b6b8 });
  const white = ashlar.clone();
  white.color.set(0xfffff8);
  const paving = ashlar.clone();
  paving.roughness = 0.43;
  paving.color.set(0x727a85);
  const trim = new THREE.MeshStandardMaterial({ color: 0xb4ad99 });
  const slate = new THREE.MeshStandardMaterial({ color: 0x263447, roughness: 0.43 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x221f23, metalness: 0.42, roughness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0a849, emissive: 0x663105 });
  const oak = new THREE.MeshStandardMaterial({ color: 0x492818 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x060b13 });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.06, 0.22) });
  const silk = new THREE.MeshStandardMaterial({ map: banner, emissiveMap: banner, emissive: 0x915445 });

  // Batch the repeated battlements, window tracery and ironwork by finish.
  const cube = new THREE.BoxGeometry();
  const round = new THREE.CylinderGeometry(1, 1, 1, 24);
  const windowPane = new THREE.ShapeGeometry(arch(0.5, 1.5));
  const batches = new Map<THREE.BufferGeometry, Map<THREE.Material, THREE.Matrix4[]>>();
  const part = new THREE.Object3D();
  function block(
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    geometry: THREE.BufferGeometry = cube,
    roll = 0
  ) {
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
    part.rotation.set(0, yaw, roll, 'YXZ');
    part.updateMatrix();
    let finishes = batches.get(geometry);
    if (!finishes) {
      finishes = new Map();
      batches.set(geometry, finishes);
    }
    const list = finishes.get(mat) ?? [];
    list.push(part.matrix.clone());
    finishes.set(mat, list);
  }

  function masonry(
    geometry: THREE.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    mat = ashlar,
    yaw = 0
  ) {
    const uv = geometry.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 5, (uv.getY(i) * h) / 5);
    const wall = new THREE.Mesh(geometry, mat);
    wall.position.set(x, y, z);
    wall.rotation.y = yaw;
    wall.receiveShadow = true;
    group.add(wall);
    return wall;
  }
  function lancet(x: number, y: number, z: number, yaw: number, width: number, lit: boolean) {
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    block(trim, x, y - 0.11, z, width + 0.27, width + 0.12, 1, yaw, windowPane);
    block(dark, x + dx * 0.03, y, z + dz * 0.03, width, width, 1, yaw, windowPane);
    if (lit) {
      block(amber, x + dx * 0.06, y + 0.08, z + dz * 0.06, width * 0.76, width * 0.88, 1, yaw, windowPane);
      block(iron, x + dx * 0.08, y + width, z + dz * 0.08, 0.056, width * 1.95, 0.04, yaw);
      block(iron, x + dx * 0.08, y + width * 1.28, z + dz * 0.08, width, 0.065, 0.04, yaw);
    }
    block(trim, x, y - 0.05, z, width + 0.34, 0.12, 0.32, yaw);
  }

  // White Tower. One round stair turret and three square turrets, with lead ogee caps.
  const yaw = -0.38;
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw);
  const keepX = (u: number, v: number) => u * cos + v * sin;
  const keepZ = (u: number, v: number) => -40 - u * sin + v * cos;
  const keep = masonry(new THREE.BoxGeometry(19, 16.8, 15), 0, 8.4, -40, 19, 16.8, white, yaw);
  keep.name = 'white-tower';
  for (const y of [11.4, 16.5, 16.92]) {
    block(trim, 0, y, -40, 19.42, 0.24, 15.42, yaw);
  }
  for (const side of [0, 1]) {
    const angle = yaw + (side * Math.PI) / 2;
    const count = side === 0 ? 6 : 4;
    const x = keepX(side * 9.55, side === 0 ? 7.55 : 0);
    const z = keepZ(side * 9.55, side === 0 ? 7.55 : 0);
    for (let i = 0; i < count; i++) {
      const u = (i - (count - 1) / 2) * 2.58;
      for (const y of [9.05, 12.64]) {
        lancet(
          x + u * Math.cos(angle),
          y,
          z - u * Math.sin(angle),
          angle,
          y > 11 ? 1.03 : 0.63,
          (i + (y > 11 ? 1 : 0)) % 3 !== 0
        );
      }
    }
    for (let i = 1; i < count; i += 2) {
      const u = (i - count / 2) * 2.58;
      block(trim, x + u * Math.cos(angle), 12, z - u * Math.sin(angle), 0.43, 9, 0.42, angle);
    }
  }
  for (let i = -7; i <= 7; i++) {
    block(trim, keepX(i * 1.21, 7.35), 17.35, keepZ(i * 1.21, 7.35), 0.7, 0.78, 0.54, yaw);
  }
  const cap = new THREE.LatheGeometry(
    [
      [0, 0],
      [1.98, 0],
      [1.85, 0.21],
      [1.3, 0.5],
      [1.15, 0.81],
      [1.33, 1.23],
      [1.35, 1.55],
      [1.23, 1.93],
      [0.82, 2.27],
      [0.4, 2.52],
      [0.18, 3.08],
      [0, 3.19],
    ].map(([r, h]) => new THREE.Vector2(r, h)),
    16
  );
  for (const u of [-8.63, 8.63]) {
    for (const v of [-6.7, 6.7]) {
      const x = keepX(u, v),
        z = keepZ(u, v);
      const circular = u < 0 && v > 0;
      const top = circular ? 20.8 : 19.85;
      const drum = circular ? new THREE.CylinderGeometry(1.64, 1.64, 8, 24) : new THREE.BoxGeometry(2.84, 8, 2.84);
      masonry(drum, x, top - 4, z, circular ? 10.3 : 2.84, 8, white, yaw);
      const width = circular ? 1.82 : 3.15;
      for (const y of [top - 2.68, top - 0.18]) block(trim, x, y, z, width, 0.28, width, yaw, circular ? round : cube);
      lancet(x + sin * 1.67, top - 2.24, z + cos * 1.67, yaw, 0.59, v > 0);
      block(slate, x, top, z, 1, 1, 1, 0, cap);
      block(gold, x, top + 3.62, z, 0.052, 1.43, 0.052, 0, round);
      block(gold, x, top + 3.18, z, 0.19, 0.32, 0.19, 0, round);
      block(gold, x + 0.29, top + 4, z, 0.98, 0.24, 0.08, 0, cube, 0.14);
    }
  }

  function bastion(x: number, z: number, r: number, h: number) {
    masonry(new THREE.CylinderGeometry(r, r + 0.16, h, 36), x, h / 2, z, Math.PI * 2 * r, h);
    for (const [y, w, d] of [
      [0.52, 0.42, 0.91],
      [h - 0.78, 0.15, 0.15],
      [h - 0.29, 0.33, 0.48],
    ]) {
      block(trim, x, y, z, r + w, d, r + w, 0, round);
    }
    const count = Math.round(r * 4.6);
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      const px = x + Math.sin(a) * r,
        pz = z + Math.cos(a) * r;
      block(trim, px, h + 0.37, pz, 0.78, 0.83, 0.54, a);
      block(trim, px, h + 0.83, pz, 0.87, 0.11, 0.62, a);
      block(trim, px, h - 0.89, pz, 0.26, 0.72, 0.49, a);
    }
    const level = h - 3.24;
    for (const a of [-1.53, -0.79, 0, 0.79, 1.53]) {
      const px = x + Math.sin(a) * (r + 0.11),
        pz = z + Math.cos(a) * (r + 0.11);
      if (a === 0) {
        block(silk, px, level - 0.84, pz, 1.48, 3.85, 0.09);
        block(gold, px, level + 1.15, pz, 1.94, 0.093, 0.15);
      } else {
        block(dark, px, level, pz, 0.26, 1.52, 0.15, a);
        block(dark, px, level + 0.19, pz, 0.71, 0.17, 0.18, a);
        block(amber, px + Math.sin(a) * 0.09, level + 0.04, pz + Math.cos(a) * 0.09, 0.076, 1.15, 0.05, a);
      }
    }
  }
  for (const side of [-1, 1]) {
    bastion(side * 7.67, -21.7, 3.23, 9.07);
    bastion(side * 21.2, -27.7, 3.85, side === 1 ? 14.3 : 11.65);
    masonry(new THREE.BoxGeometry(32, 6.1, 3), side * 21, 3.05, -23.5, 32, 6.1);
    block(trim, side * 21, 5.94, -23.5, 32, 0.29, 3.36);
    for (let i = 0; i < 22; i++) block(trim, side * (6 + i * 1.46), 6.48, -22.34, 0.9, 0.83, 0.67);
  }

  // A recessed gate with an iron portcullis, keystone arch and heavy oak doors.
  block(dark, 0, 2.4, -23.5, 4.6, 4.8, 0.13);
  const wall = arch(2.2, 2.48);
  wall.lineTo(5, 0);
  wall.lineTo(5, 6.38);
  wall.lineTo(-5, 6.38);
  wall.lineTo(-5, 0);
  masonry(new THREE.ExtrudeGeometry(wall, { depth: 2.8, bevelEnabled: false }), 0, 0, -23.8, 1, 1);
  block(trim, 0, 6.33, -22.4, 10, 0.34, 3.16);
  for (let i = -3; i <= 3; i++) block(trim, i * 1.41, 6.81, -21.18, 0.84, 0.71, 0.58);
  for (let i = 0; i < 17; i++) {
    const angle = (Math.PI * (i + 0.5)) / 17;
    block(
      trim,
      2.41 * Math.cos(angle),
      2.48 + 2.41 * Math.sin(angle),
      -20.93,
      0.43,
      i === 8 ? 0.66 : 0.45,
      0.46,
      0,
      cube,
      angle - Math.PI / 2
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) block(trim, side * 2.41, 0.205 + i * 0.412, -20.93, 0.43, 0.4, 0.46);
    for (let i = 0; i < 8; i++) block(oak, side * (i + 0.5) * 0.28, 2.37, -23.31, 0.264, 4.74, 0.17);
    block(gold, side * 0.31, 1.45, -23.14, 0.14, 0.23, 0.16);
    for (const y of [0.63, 2.29, 3.6]) block(iron, side * 1.1, y, -23.18, 2.18, 0.17, 0.12);
  }
  for (let i = -5; i <= 5; i++) {
    const h = Math.sqrt(4.84 - (i * 0.4) ** 2);
    block(iron, i * 0.4, 2.48 + h * 0.5, -21.37, 0.089, h + 0.14, 0.13);
  }
  for (let i = 0; i <= 4; i++) block(iron, 0, 2.74 + i * 0.42, -21.35, 4.42, 0.083, 0.12);
  const nameplate = new THREE.Mesh(new THREE.PlaneGeometry(6.33, 0.79), new THREE.MeshBasicMaterial({ map: title }));
  nameplate.position.set(0, 5.64, -20.84);
  group.add(nameplate);

  // The bridge crosses the entire moat. The chains hang between pairs of stone piers.
  masonry(new THREE.PlaneGeometry(74, 2.45).rotateX(-Math.PI / 2), 0, 0.058, -6.23, 74, 2.45, paving);
  masonry(new THREE.PlaneGeometry(4.38, 18).rotateX(-Math.PI / 2), 0, 0.17, -14.5, 4.38, 18, paving);
  for (const side of [-1, 1]) {
    block(trim, side * 1.98, 0.18, -14.15, 0.43, 0.42, 16.36);
    for (let i = 0; i <= 4; i++) {
      const z = -8 - i * 3.1;
      const x = side * 1.98;
      block(ashlar, x, 0.73, z, 0.59, 1.26, 0.59);
      block(trim, x, 1.36, z, 0.81, 0.15, 0.81);
      block(slate, x, 1.49, z, 0.63, 0.13, 0.63);
      if (i === 4) break;
      const chain = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x, 1.3, z),
        new THREE.Vector3(x, 0.39, z - 1.55),
        new THREE.Vector3(x, 1.3, z - 3.1)
      );
      group.add(new THREE.Mesh(new THREE.TubeGeometry(chain, 14, 0.045, 6, false), iron));
    }
    for (const [x, y, z] of [
      [side * 1.98, 2.53, -8],
      [side * 3.5, 3.03, -19.79],
    ]) {
      block(iron, x, y - 1.22, z, 0.108, 2.31, 0.108, 0, round);
      for (const height of [-0.95, -0.58, -0.38]) block(gold, x, y + height, z, 0.16, 0.095, 0.16, 0, round);
      block(iron, x, y - 0.23, z, 0.28, 0.21, 0.28, 0, round);
      block(amber, x, y - 0.04, z, 0.25, 0.19, 0.25, 0, round);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        block(
          iron,
          x + Math.sin(a) * 0.31,
          y - 0.025,
          z + Math.cos(a) * 0.31,
          0.059,
          0.59,
          0.066,
          a + Math.PI / 2,
          cube,
          0.28
        );
      }
      night.torch(x, y, z);
    }
  }
  for (const [geometry, finishes] of batches) {
    for (const [mat, parts] of finishes) {
      const batch = new THREE.InstancedMesh(geometry, mat, parts.length);
      parts.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
      batch.receiveShadow = true;
      group.add(batch);
    }
  }
  return {
    group,
    tick(t: number) {
      if (!reduced) night.tick(t);
    },
    dispose() {
      disposeLandmark(group, [stone, banner, title]);
    },
  };
}
