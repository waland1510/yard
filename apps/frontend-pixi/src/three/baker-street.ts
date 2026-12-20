import * as THREE from 'three';
import { brickwork, bookWindow, sashGlass, streetPlate } from './baker-textures';
import { makePavingTexture, makeTextTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { addNightAir } from './baker-night';

export const BAKER_YAW = -Math.PI / 4;
const FRONT = 18.6;

export function buildBakerStreet() {
  const group = new THREE.Group();
  group.name = 'baker-street';
  group.rotation.y = BAKER_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Local +Z runs from the brick wall towards the player.
  const house = new THREE.Group();
  house.position.z = -FRONT;
  group.add(house);

  const paving = new THREE.PlaneGeometry(23, 23);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6);
  const court = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.46 })
  );
  court.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  court.position.set(0, 0.055, -19 * Math.SQRT2);
  court.receiveShadow = true;
  group.add(court);

  const brick = brickwork();
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(3, 2);
  const books = bookWindow();
  const glass = sashGlass();
  const plate = streetPlate();
  const shop = makeTextTexture('BOOKS  &  MAPS', {
    width: 1024,
    height: 144,
    fontPx: 109,
    fontFamily: 'Georgia, serif',
    bg: '#481421',
    fg: '#ffd491',
    border: '#ce994b',
  });
  const number = makeTextTexture('221B', {
    width: 512,
    height: 180,
    fontPx: 160,
    fontFamily: 'Georgia, serif',
    bg: '#101d20',
    fg: '#ffe1a1',
  });
  const textures = [brick, books, glass, plate, shop, number];

  const stone = new THREE.MeshStandardMaterial({ color: 0xb6a391 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x131d22, roughness: 0.37 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x741a2a });
  const door = new THREE.MeshStandardMaterial({ color: 0x0c252a, roughness: 0.35 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xeab869, metalness: 0.28, roughness: 0.32 });
  const wall = new THREE.MeshStandardMaterial({ map: brick });
  const amber = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(1.6, 1.25, 1) });
  const unlit = new THREE.MeshStandardMaterial({ color: 0x223347, roughness: 0.14 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 1.68, 0.44) });

  // A single draw for each finish, including the ironwork and sash bars.
  const batches = new Map<THREE.Material, THREE.Matrix4[]>();
  function box(
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0
  ) {
    const matrix = new THREE.Matrix4().makeRotationZ(tilt);
    matrix.scale(new THREE.Vector3(w, h, d)).setPosition(x, y, z);
    const batch = batches.get(mat);
    if (batch) batch.push(matrix);
    else batches.set(mat, [matrix]);
  }
  function detail(geometry: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    house.add(mesh);
    return mesh;
  }
  function sign(map: THREE.Texture, x: number, y: number, z: number, w: number, h: number) {
    detail(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }), x, y, z);
  }
  function sash(x: number, y: number, z: number, lit: boolean) {
    box(stone, x, y, z, 1.74, 2.36, 0.24);
    box(iron, x, y, z + 0.14, 1.52, 2.16, 0.12);
    box(lit ? amber : unlit, x, y, z + 0.21, 1.36, 2, 0.04);
    for (const dx of [-0.23, 0.23]) box(iron, x + dx, y, z + 0.31, 0.032, 2, 0.04);
    for (const dy of [-0.44, 0.24]) box(iron, x, y + dy, z + 0.31, 1.4, 0.048, 0.05);
    box(stone, x, y - 1.21, z + 0.12, 1.95, 0.14, 0.54);
    box(stone, x, y + 1.21, z + 0.09, 1.88, 0.16, 0.38);
    box(stone, x, y + 1.23, z + 0.18, 0.25, 0.35, 0.34);
  }

  box(wall, 0, 5.43, -4, 15, 10.86, 8);
  for (const side of [-1, 1]) {
    box(wall, side * 5.1, 11.25, -1, 1.48, 1.62, 0.92);
    box(stone, side * 5.1, 12.04, -1, 1.64, 0.16, 1.05);
    for (const dx of [-0.46, 0, 0.46]) {
      box(wall, side * 5.1 + dx, 12.43, -1, 0.28, 0.65, 0.28);
      box(iron, side * 5.1 + dx, 12.74, -1, 0.36, 0.13, 0.36);
    }
    for (const x of [1.98, 7.28]) {
      box(stone, x * side, 5.4, 0.06, 0.3, 10.8, 0.23);
      for (let i = 0; i < 16; i++) box(stone, x * side, 0.31 + i * 0.66, 0.18, 0.44, 0.49, 0.16);
    }
    for (const x of [3.35, 5.95]) {
      sash(x * side, 5.72, 0, side === 1 || x === 5.95);
      sash(x * side, 8.94, 0, side === -1 && x === 3.35);
    }
  }
  sash(0, 8.94, 0, true);
  for (const y of [4.12, 7.29, 10.51]) {
    box(stone, 0, y, 0.1, 15.35, 0.18, 0.5);
    box(iron, 0, y + 0.14, 0.12, 15.44, 0.1, 0.63);
  }
  for (let i = -17; i <= 17; i++) box(stone, i * 0.43, 10.32, 0.14, 0.22, 0.29, 0.38);
  box(iron, 0, 10.91, 0, 15.5, 0.16, 0.94);
  box(iron, 0, 5.83, 0.19, 3.99, 0.84, 0.27);
  sign(plate, 0, 5.83, 0.34, 3.85, 0.73);

  // Bookshop with a recessed display and gilded fascia.
  box(wood, -4.67, 2, 0.19, 4.87, 3.96, 0.44);
  sign(books, -4.67, 1.95, 0.43, 4.47, 2.34);
  for (const dx of [-2.25, -0.75, 0.75, 2.25]) box(iron, -4.67 + dx, 1.96, 0.49, 0.085, 2.45, 0.18);
  for (const y of [0.67, 3.21, 3.96]) box(brass, -4.67, y, 0.49, 4.94, 0.073, 0.27);
  sign(shop, -4.67, 3.58, 0.51, 4.9, 0.68);
  for (let i = 0; i < 4; i++) box(iron, -6.43 + i * 1.17, 0.39, 0.43, 1.04, 0.4, 0.08);

  // Projecting drawing room and spear-point railings.
  box(stone, 4.7, 1.91, 0.37, 4.2, 3.82, 0.82);
  for (const x of [3.53, 5.87]) sash(x, 2.17, 0.8, true);
  box(iron, 4.7, 3.79, 0.61, 4.56, 0.18, 1.35);
  for (let i = 0; i < 25; i++) {
    const x = 2 + i * 0.22;
    box(iron, x, 0.65, 1.78, 0.043, 1.2, 0.045);
    box(iron, x, 1.25, 1.78, 0.113, 0.113, 0.08, Math.PI / 4);
  }
  for (const y of [0.34, 1.08]) box(iron, 4.64, y, 1.78, 5.4, 0.07, 0.08);

  // Stone arch, radial fanlight, recessed panels and a brass knocker.
  for (let i = 0; i < 3; i++) box(stone, 0, 0.13 + i * 0.13, 1.15 - i * 0.36, 2.66 - i * 0.2, 0.16, 1.2);
  box(door, 0, 1.79, 0.23, 1.88, 2.84, 0.38);
  for (const s of [-1, 1]) {
    box(stone, s * 1.08, 1.8, 0.33, 0.29, 2.94, 0.5);
    box(stone, s * 1.08, 3.18, 0.34, 0.46, 0.18, 0.61);
    for (const y of [0.99, 1.96]) {
      box(brass, s * 0.46, y, 0.44, 0.59, 0.69, 0.06);
      box(door, s * 0.46, y, 0.48, 0.53, 0.63, 0.06);
    }
  }
  box(door, 0, 2.22, 0.47, 0.38, 0.5, 0.12);
  sign(number, 0, 2.81, 0.45, 1.29, 0.45);
  box(brass, 0, 1.47, 0.53, 0.68, 0.125, 0.1);
  box(iron, 0, 1.48, 0.59, 0.55, 0.049, 0.02);
  detail(new THREE.TorusGeometry(0.13, 0.035, 8, 24), brass, 0, 2.19, 0.59);
  detail(new THREE.SphereGeometry(0.086, 10, 8), brass, 0, 2.32, 0.55);
  detail(new THREE.CircleGeometry(0.92, 32, 0, Math.PI), glow, 0, 3.18, 0.39);
  detail(new THREE.TorusGeometry(1.06, 0.16, 8, 32, Math.PI), stone, 0, 3.18, 0.39);
  for (let i = 1; i < 8; i++) {
    const a = (i * Math.PI) / 8;
    box(iron, 0.46 * Math.cos(a), 3.18 + 0.46 * Math.sin(a), 0.47, 0.95, 0.05, 0.07, a);
  }
  for (const side of [-1, 1]) {
    box(iron, 1.55 * side, 2.63, 0.5, 0.25, 0.47, 0.68);
    box(glow, 1.55 * side, 2.68, 0.75, 0.25, 0.41, 0.27);
    box(iron, 1.55 * side, 2.95, 0.75, 0.39, 0.13, 0.39);
  }

  const cube = new THREE.BoxGeometry();
  for (const [mat, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(cube, mat, matrices.length);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.receiveShadow = true;
    house.add(mesh);
  }

  // A figure pauses behind the curtains of the upstairs study.
  const shadow = new THREE.Group();
  shadow.name = 'study-shadow';
  const silhouette = new THREE.MeshBasicMaterial({ color: 0x241c21 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), silhouette);
  head.scale.y = 1.26;
  head.position.y = 0.77;
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.33, 1.06, 12), silhouette);
  coat.position.y = 0.15;
  shadow.add(head, coat);
  shadow.position.set(3.17, 5.12, 0.263);
  shadow.scale.z = 0.055;
  house.add(shadow);
  const night = addNightAir(group, FRONT, iron, glow);
  return {
    group,
    tick(time: number) {
      if (reduced) return;
      night.tick(time);
      shadow.position.x = 3.35 + 0.35 * Math.tanh(3.6 * Math.sin(time * 0.46));
    },
    dispose() {
      disposeLandmark(group, [...textures, night.halo]);
    },
  };
}
