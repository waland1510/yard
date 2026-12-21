import * as THREE from 'three';
import { makePavingTexture } from './canvas-textures';
import { cathedralClock, cathedralGlass, cathedralInscription } from './cathedral-art';
import { cathedralSky } from './cathedral-sky';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';

export const ST_PAULS_YAW = (3 * Math.PI) / 4;

function profile(points: number[][], segments = 24) {
  return new THREE.LatheGeometry(
    points.map(([r, y]) => new THREE.Vector2(r, y)),
    segments
  );
}

export function buildStPauls() {
  const group = new THREE.Group();
  group.name = 'st-pauls';
  group.rotation.y = ST_PAULS_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { block, cube, round, addTo } = landmarkDetails();
  const clock = cathedralClock(),
    glass = cathedralGlass(),
    title = cathedralInscription();
  const dial = new THREE.MeshBasicMaterial({ map: clock });
  const windows = new THREE.MeshBasicMaterial({ map: glass });
  const lettering = new THREE.MeshBasicMaterial({ map: title });
  const stone = new THREE.MeshStandardMaterial({ color: 0xe6cdaa });
  const marble = new THREE.MeshStandardMaterial({ color: 0xffefd8 });
  const shade = new THREE.MeshStandardMaterial({ color: 0xa78776 });
  const recess = new THREE.MeshStandardMaterial({ color: 0x47373b });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x453028, roughness: 0.53 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffc44c,
    metalness: 0.46,
    roughness: 0.34,
    emissive: 0x8e500d,
  });
  const slate = new THREE.MeshStandardMaterial({ color: 0x394757, metalness: 0.24, roughness: 0.48 });
  const ribs = new THREE.MeshStandardMaterial({ color: 0x74757a, roughness: 0.39 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x24202a });
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.5, 1) });
  const sphere = new THREE.SphereGeometry(1, 12, 9);
  const panel = new THREE.PlaneGeometry();
  const circle = new THREE.CircleGeometry(1, 48);
  const tapered = new THREE.CylinderGeometry(0.84, 1, 1, 16);

  function column(x: number, y: number, z: number, r: number, h: number) {
    block(marble, x, y + h * 0.49, z, r, h * 0.88, r, 0, tapered);
    for (const [level, width, height] of [
      [0.035, 1.29, 0.07],
      [0.092, 1.13, 0.033],
      [0.89, 1.02, 0.039],
      [0.94, 1.24, 0.054],
    ]) {
      block(stone, x, y + h * level, z, r * width, h * height, r * width, 0, round);
    }
    block(marble, x, y + h * 0.98, z, r * 2.81, h * 0.06, r * 2.81);
    if (r > 0.22) {
      for (const side of [-1, 1])
        block(marble, x + side * r, y + h * 0.93, z + r * 0.66, r * 0.47, r * 0.45, r * 0.46, 0, sphere);
    }
  }
  function cross(x: number, y: number, z: number, size: number) {
    block(gold, x, y + size * 0.5, z, 0.095 * size, size, 0.08 * size);
    block(gold, x, y + size * 0.66, z, 0.65 * size, 0.098 * size, 0.086 * size);
  }
  function finial(x: number, y: number, z: number, r: number) {
    block(stone, x, y, z, r * 1.65, r * 1.25, r * 1.65);
    block(marble, x, y + r * 1.42, z, r, r * 1.5, r, 0, sphere);
    block(marble, x, y + r * 2.64, z, r * 0.86, r * 0.5, r * 0.86, 0, round);
    block(marble, x, y + r * 3.31, z, r * 0.47, r * 0.54, r * 0.47, 0, sphere);
  }

  // The peristyle stands clear of the darker inner drum so the gaps stay legible at street level.
  const centre = -43;
  function ring(y: number, r: number, h: number, mat: THREE.Material) {
    block(mat, 0, y, centre, r, h, r, 0, round);
  }
  ring(8, 8.7, 16, shade);
  ring(17.6, 7.37, 5.65, recess);
  for (const y of [14.65, 15.14, 19.33, 19.74, 21.12, 21.54]) ring(y, 9.03, 0.31, marble);
  ring(20.36, 8.61, 1.28, stone);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    const x = Math.sin(a),
      z = Math.cos(a);
    column(x * 8.28, 15.22, centre + z * 8.28, 0.29, 4.02);
    block(recess, x * 8.61, 20.42, centre + z * 8.61, 0.82, 0.74, 0.18, a);
    block(stone, x * 8.79, 21.92, centre + z * 8.79, 0.32, 0.72, 0.32, a);
  }
  ring(22.24, 8.97, 0.13, marble);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8.62, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), slate);
  dome.name = 'great-dome';
  dome.position.set(0, 21.6, centre);
  dome.scale.y = 1.09;
  group.add(dome);
  const curve = new THREE.CatmullRomCurve3(
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * 1.37) / 15;
      return new THREE.Vector3(0, 9.43 * Math.sin(a), 8.64 * Math.cos(a));
    })
  );
  const rib = new THREE.TubeGeometry(curve, 24, 0.091, 6, false);
  for (let i = 0; i < 32; i++) block(ribs, 0, 21.6, centre, 1, 1, 1, (i * Math.PI) / 16, rib);
  ring(30.93, 2.09, 0.43, marble);
  ring(32.38, 1.21, 2.68, recess);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    block(stone, 1.56 * Math.sin(a), 32.37, centre + 1.56 * Math.cos(a), 0.19, 2.4, 0.19, 0, round);
  }
  ring(33.6, 1.94, 0.36, marble);
  block(slate, 0, 33.74, centre, 1.55, 1.16, 1.55, 0, sphere);
  block(gold, 0, 35, centre, 0.42, 0.42, 0.42, 0, sphere);
  cross(0, 35.28, centre, 1.91);

  // West front, with two tiers of paired columns and a sculpted pediment.
  const arch = new THREE.Shape();
  arch.moveTo(-0.5, 0);
  arch.lineTo(-0.5, 1.5);
  arch.absarc(0, 1.5, 0.5, Math.PI, 0, true);
  arch.lineTo(0.5, 0);
  const arched = new THREE.ShapeGeometry(arch);
  const uv = arched.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) * 0.5);
  function opening(x: number, y: number, z: number, w: number, h: number, material: THREE.Material) {
    block(marble, x, y - 0.08, z, w + 0.4, h * 0.5 + 0.14, 1, 0, arched);
    block(recess, x, y, z + 0.04, w, h * 0.5, 1, 0, arched);
    block(material, x, y + 0.13, z + 0.09, w * 0.79, h * 0.446, 1, 0, arched);
    block(stone, x, y, z, w + 0.54, 0.17, 0.48);
  }
  block(stone, 0, 5.7, -40, 28, 11.4, 14);
  block(shade, 0, 6.19, -32.8, 20, 10.4, 0.75);
  for (let i = 0; i < 11; i++) {
    block(i % 2 ? marble : stone, 0, 0.09 + i * 0.145, -28.7 - i * 0.218, 22 - i * 0.17, 0.158, 7.4 - i * 0.436);
  }
  for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) {
    opening(x, 1.68, -32.35, 2.25, 4.73, windows);
    if (Math.abs(x) === 3.2) {
      block(stone, x, 2.12, -32.13, 2.46, 1.15, 0.37);
      block(marble, x, 2.7, -32.07, 2.52, 0.17, 0.57);
    } else {
      block(bronze, x, 3.11, -32.18, 1.88, 2.98, 0.21);
      for (const dx of [-0.45, 0.45]) {
        block(recess, x + dx, 3.13, -32.06, 0.73, 2.67, 0.1);
        block(gold, x + dx * 0.44, 3, -31.97, 0.076, 0.48, 0.11);
      }
    }
    opening(x, 8.02, -32.34, 1.57, 2.51, windows);
  }
  for (const side of [-1, 1]) {
    for (const x of [1.26, 2.15, 4.38, 5.27, 7.5, 8.39]) {
      column(x * side, 1.6, -29.9, 0.353, 5.44);
      column(x * side, 7.81, -30.09, 0.276, 3.32);
    }
  }
  for (const y of [7.06, 7.77, 11.16, 11.54]) {
    block(marble, 0, y, -31.22, 19.62, 0.24, 4.12);
    if (y === 7.77) continue;
    for (let i = -20; i <= 20; i++) block(stone, i * 0.468, y - 0.2, -29.35, 0.23, 0.21, 0.36);
  }
  block(stone, 0, 7.42, -31.28, 19.2, 0.68, 3.7);
  block(lettering, 0, 7.42, -29.01, 11.8, 0.85, 1, 0, panel);
  block(stone, 0, 11.36, -31.22, 19, 0.32, 3.72);
  const triangle = new THREE.Shape();
  triangle.moveTo(-9.45, 0);
  triangle.lineTo(0, 2.79);
  triangle.lineTo(9.45, 0);
  const pediment = new THREE.Mesh(new THREE.ExtrudeGeometry(triangle, { depth: 2, bevelEnabled: false }), shade);
  pediment.position.set(0, 11.6, -31.43);
  group.add(pediment);
  for (const side of [-1, 1]) {
    block(marble, side * 4.78, 13.07, -30.86, 10.12, 0.32, 3.62, 0, cube, -side * 0.287);
    block(stone, side * 4.78, 12.74, -29.46, 9.91, 0.12, 0.46, 0, cube, -side * 0.287);
    // Two mirrored laurel sprays frame the central relief.
    for (let i = 0; i < 11; i++) {
      const h = 1 - i * 0.075;
      const x = side * (1.29 + i * 0.536);
      block(marble, x, 11.8 + 0.84 * h, -29.32, 0.18 * h, 0.77 * h, 0.17, 0, sphere, -side * 0.79);
      block(stone, x, 11.8 + 0.52 * h, -29.29, 0.19 * h, 0.67 * h, 0.15, 0, sphere, -side * 1.53);
      block(marble, x, 11.74 + 0.19 * h, -29.27, 0.12 * h, 0.55 * h, 0.14, 0, sphere, side * 1.27);
    }
    finial(9.2 * side, 12.04, -29.94, 0.38);
  }
  block(gold, 0, 12.66, -29.19, 0.85, 0.85, 0.13, 0, circle);
  block(recess, 0, 12.66, -29.14, 0.75, 0.75, 1, 0, circle);
  cross(0, 12.07, -29.03, 1.2);

  // Twin campaniles. The bronze bells sit inside open columned belfries.
  const cupola = profile([
    [0, 0],
    [1.95, 0],
    [1.88, 0.2],
    [1.45, 0.58],
    [1.12, 1.32],
    [0.66, 1.57],
    [0.42, 2.07],
    [0, 2.17],
  ]);
  const bell = profile([
    [0, 0],
    [0.88, 0],
    [0.92, 0.14],
    [0.69, 0.32],
    [0.55, 0.91],
    [0.37, 1.09],
    [0, 1.14],
  ]);
  for (const side of [-1, 1]) {
    const x = side * 12.49;
    const z = -32.87;
    block(stone, x, 6.17, z, 5.97, 12.34, 5.82);
    for (const level of [0.78, 1.2, 7.08, 7.62, 11.63, 12.11]) {
      block(marble, x, level, z, 6.47, 0.29, 6.4);
    }
    for (const dx of [-2.58, -1.96, 1.96, 2.58]) {
      block(marble, x + dx, 6.5, -29.86, 0.37, 10.37, 0.38);
    }
    opening(x, 2.06, -29.87, 2.47, 4.16, windows);
    opening(x, 8.25, -29.87, 1.93, 2.6, windows);
    for (const dx of [-2.54, 2.54]) finial(x + dx, 12.46, -30.16, 0.31);
    block(stone, x, 13.69, z, 4.32, 3.29, 4.12);
    block(recess, x, 13.83, z + 2.1, 1.55, 1.55, 1, 0, circle);
    block(gold, x, 13.83, z + 2.16, 1.38, 1.38, 1, 0, circle);
    if (side === 1) block(dial, x, 13.83, z + 2.22, 1.26, 1.26, 1, 0, circle);
    else {
      block(recess, x, 13.83, z + 2.22, 1.26, 1.26, 1, 0, circle);
      for (let i = 0; i < 9; i++) {
        const y = (i - 4) * 0.27;
        block(shade, x, 13.83 + y, z + 2.26, 2 * Math.sqrt(1.53 - y * y), 0.105, 0.12);
      }
    }
    for (const height of [15.39, 15.74, 18.53, 18.84]) block(marble, x, height, z, 4.87, 0.25, 4.71);
    for (const dx of [-1.99, -1.42, 1.42, 1.99]) {
      block(marble, x + dx, 13.74, z + 2.04, 0.24, 3.22, 0.5);
      for (const dz of [-1.59, 1.59]) column(x + dx, 15.82, z + dz, 0.212, 2.62);
    }
    block(bronze, x, 17.94, z, 0.14, 1.19, 0.14, 0, round);
    block(gold, x, 16.62, z, 1, 1, 1, 0, bell);
    block(bronze, x, 16.45, z, 0.2, 0.22, 0.2, 0, sphere);
    block(slate, x, 18.97, z, 1, 1, 1, 0, cupola);
    for (const dx of [-1.98, 1.98]) finial(x + dx, 19.17, z + 1.87, 0.25);
    block(gold, x, 21.28, z, 0.28, 0.3, 0.28, 0, sphere);
    cross(x, 21.44, z, 1.27);
  }

  // Paved churchyard with a clear central aisle to the steps.
  const paving = new THREE.PlaneGeometry(32, 32);
  const tiles = paving.getAttribute('uv');
  for (let i = 0; i < tiles.count; i++) tiles.setXY(i, tiles.getX(i) * 8, tiles.getY(i) * 8);
  const court = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.39 }));
  court.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  court.position.set(0, 0.055, -23.5 * Math.SQRT2);
  court.receiveShadow = true;
  group.add(court);

  const cap = profile(
    [
      [0, 0],
      [0.53, 0],
      [0.51, 0.09],
      [0.19, 0.32],
      [0.09, 0.59],
      [0, 0.63],
    ],
    8
  );
  for (const side of [-1, 1]) {
    for (const [x, z] of [
      [5.74, -16.67],
      [9.41, -24.3],
    ]) {
      const px = side * x;
      block(stone, px, 0.46, z, 0.91, 0.92, 0.91);
      block(marble, px, 0.96, z, 1.1, 0.16, 1.1);
      block(iron, px, 1.3, z, 0.24, 0.5, 0.24, 0, tapered);
      block(iron, px, 2.63, z, 0.093, 2.38, 0.093, 0, tapered);
      block(iron, px, 3.8, z, 0.32, 0.22, 0.32, 0, round);
      block(lamp, px, 4.34, z, 0.31, 0.89, 0.31, 0, round);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        block(iron, px + 0.32 * Math.sin(a), 4.34, z + 0.32 * Math.cos(a), 0.042, 0.92, 0.042);
      }
      block(iron, px, 4.8, z, 1, 1, 1, 0, cap);
      block(gold, px, 5.49, z, 0.093, 0.13, 0.093, 0, sphere);
    }
    for (let i = 0; i < 42; i++) {
      const x = side * (5.8 + i * 0.21),
        z = -16.96 - i * 0.25;
      block(iron, x, 0.91, z, 0.058, 1.74, 0.058);
      block(gold, x, 1.81, z, 0.075, 0.146, 0.075, 0, sphere);
    }
    for (const y of [0.45, 1.55]) block(iron, side * 10.1, y, -22.085, 13.4, 0.084, 0.083, 0.872 * side);
    block(stone, side * 10.1, 0.176, -22.085, 13.54, 0.33, 0.54, 0.872 * side);
  }
  addTo(group);
  const animate = cathedralSky(group);
  return {
    group,
    tick(t: number) {
      if (!reduced) animate(t);
    },
    dispose() {
      disposeLandmark(group, [clock, title, glass]);
    },
  };
}
