import * as THREE from 'three';
import { bankDial, bankInscription, bankReflections, marketTape } from './bank-art';
import { bankSkyline } from './bank-skyline';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { streetCrowd } from './street-crowd';

export const BANK_YAW = Math.PI / 4;

export function buildBank() {
  const group = new THREE.Group();
  group.name = 'bank';
  group.rotation.y = BANK_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skyline = bankSkyline(group);
  const { block, round, cube, addTo } = landmarkDetails();
  const stone = new THREE.MeshStandardMaterial({ color: 0xa7a69d });
  const trim = new THREE.MeshStandardMaterial({ color: 0xe6d6b8 });
  const slate = new THREE.MeshStandardMaterial({ color: 0x344153, roughness: 0.37 });
  const bronze = new THREE.MeshStandardMaterial({ color: 0x193435, metalness: 0.36 });
  const black = new THREE.MeshStandardMaterial({ color: 0x11141a });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xe5ad49,
    metalness: 0.42,
    roughness: 0.31,
    emissive: 0x6f3609,
  });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.88, 0.48) });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 0.56, 0.115) });
  const panel = new THREE.PlaneGeometry();
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const circle = new THREE.CircleGeometry(1, 48);
  const shaft = new THREE.CylinderGeometry(0.83, 1, 1, 18);
  const dial = bankDial(),
    title = bankInscription(),
    ticker = marketTape();
  const ribbon = new THREE.MeshBasicMaterial({ map: ticker });
  const sign = new THREE.MeshBasicMaterial({ map: title });
  const face = new THREE.MeshBasicMaterial({ map: dial });

  // Rusticated stone wings with recessed bronze grilles and a continuous cornice.
  block(stone, 0, 5.62, -32, 31, 11.24, 10);
  for (let row = 0; row < 18; row++) {
    const y = row * 0.6 + 0.32;
    block(slate, 0, y, -26.99, 31, 0.024, 0.05);
    for (let i = -8; i < 8; i++) {
      const x = i * 1.88 + (row % 2) * 0.94;
      block(slate, x, y + 0.3, -26.99, 0.021, 0.58, 0.05);
    }
  }
  for (const y of [0.74, 6.96, 10.53, 11.21]) {
    block(trim, 0, y, -31.9, 31.8, 0.32, 10.87);
    block(bronze, 0, y - 0.24, -26.65, 31.5, 0.14, 0.46);
  }
  for (let i = -21; i <= 21; i++) block(trim, i * 0.728, 10.19, -26.77, 0.27, 0.47, 0.56);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (7.84 + i * 2.04);
      for (const [y, h] of [
        [3.01, 3.55],
        [8.75, 2.09],
      ]) {
        block(trim, x, y, -26.86, 1.78, h + 0.42, 0.36);
        block(black, x, y, -26.64, 1.53, h + 0.14, 0.18);
        block(i === 1 && y > 6 ? bronze : amber, x, y, -26.53, 1.26, h - 0.19, 0.08);
        for (const dx of [-0.38, 0, 0.38]) block(bronze, x + dx, y, -26.39, 0.074, h, 0.22);
        for (const dy of [-0.22, 0.22]) block(bronze, x, y + dy * h, -26.39, 1.41, 0.078, 0.21);
        block(trim, x, y - h * 0.5, -26.56, 1.87, 0.19, 0.55);
      }
    }
    block(bronze, side * 11, 5.92, -26.44, 8.93, 1.25, 0.51);
    block(ribbon, side * 11, 5.92, -26.16, 8.72, 0.88, 1, 0, panel);
    for (const y of [5.37, 6.47]) block(gold, side * 11, y, -26.15, 8.94, 0.059, 0.065);
    block(trim, side * 15.02, 5.54, -26.52, 0.68, 10.36, 0.76);
  }

  // The central entrance projects out under the clock and stepped roofline.
  block(stone, 0, 6.5, -28, 13.54, 13, 5.64);
  block(slate, 0, 4.08, -25.12, 11.83, 6.8, 0.29);
  for (let i = 0; i < 7; i++)
    block(i % 2 ? stone : trim, 0, 0.105 + i * 0.134, -23.38 - i * 0.214, 14.9 - i * 0.21, 0.159, 5.11 - i * 0.42);
  const opening = new THREE.Shape();
  opening.moveTo(-1.95, 0);
  opening.lineTo(-1.95, 3.17);
  opening.absarc(0, 3.17, 1.95, Math.PI, 0, true);
  opening.lineTo(1.95, 0);
  const arch = new THREE.ShapeGeometry(opening);
  block(gold, 0, 1, -24.93, 1.17, 1.16, 1, 0, arch);
  block(black, 0, 1, -24.87, 1.09, 1.1, 1, 0, arch);
  block(light, 0, 1, -24.79, 1, 1, 1, 0, arch);
  for (let i = 0; i <= 10; i++) block(bronze, 0, 4.17, -24.68, 0.066, 3.92, 0.08, 0, cube, (i * Math.PI) / 10);
  block(bronze, 0, 2.61, -24.57, 4.04, 3.2, 0.21);
  for (const x of [-1.44, -0.48, 0.48, 1.44]) {
    for (const y of [1.87, 3.23]) {
      block(gold, x, y, -24.43, 0.8, 1.21, 0.1);
      block(black, x, y, -24.34, 0.71, 1.12, 0.125);
    }
    block(amber, x, 3.98, -24.38, 0.78, 0.25, 0.13);
  }
  for (const side of [-1, 1]) {
    block(gold, side * 0.18, 2.58, -24.16, 0.088, 1.14, 0.13);
    for (const offset of [2.94, 4.46, 5.98]) {
      const x = offset * side;
      block(trim, x, 4.17, -24, 0.486, 5.8, 0.486, 0, shaft);
      for (const [y, w, h] of [
        [1.19, 0.63, 0.34],
        [1.45, 0.57, 0.17],
        [6.85, 0.51, 0.19],
        [7.08, 0.62, 0.29],
      ]) {
        block(stone, x, y, -24, w, h, w, 0, round);
      }
      block(trim, x, 7.29, -24, 1.29, 0.21, 1.29);
      block(gold, x, 1.56, -24, 0.532, 0.085, 0.532, 0, round);
    }
    const uplight = new THREE.PointLight(0xffa147, 36, 9);
    uplight.position.set(side * 4.3, 1.66, -22.61);
    group.add(uplight);
  }
  block(black, 0, 7.98, -24.6, 13.83, 1.35, 2.67);
  block(sign, 0, 7.98, -23.23, 12.74, 1.08, 1, 0, panel);
  for (const y of [7.38, 8.58]) block(gold, 0, y, -23.23, 13.86, 0.067, 0.17);
  block(trim, 0, 8.89, -25.1, 14.3, 0.43, 4.26);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      block(trim, side * (3.11 + i * 0.91), 10.86, -25, 0.48, 3.67, 0.67);
      block(gold, side * (3.11 + i * 0.91), 10.86, -24.62, 0.068, 3.07, 0.054);
    }
  }
  for (const [y, w] of [
    [13, 13.95],
    [13.54, 11.3],
    [14.13, 8.06],
    [14.7, 6.59],
  ]) {
    block(stone, 0, y, -28, w, 0.59, 6.48);
    block(trim, 0, y + 0.22, -28, w + 0.24, 0.18, 6.74);
  }

  // A gilded clock with a sweeping seconds hand.
  for (const [r, z, finish] of [
    [2.44, -24.6, slate],
    [2.24, -24.48, gold],
    [2.1, -24.4, bronze],
    [1.94, -24.28, face],
  ] as const) {
    block(finish, 0, 11.56, z, r, r, 1, 0, circle);
  }
  const hand = new THREE.Mesh(
    new THREE.BoxGeometry(0.057, 2.06, 0.045).translate(0, 0.69, 0),
    new THREE.MeshBasicMaterial({ color: 0xb41319 })
  );
  hand.name = 'bank-second-hand';
  hand.position.set(0, 11.56, -24.2);
  group.add(hand);
  block(gold, 0, 11.56, -24.1, 0.16, 0.16, 0.14, 0, ball);

  const paving = new THREE.PlaneGeometry(30, 30);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7.5, uv.getY(i) * 7.5);
  const court = new THREE.Mesh(paving, new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.3 }));
  court.rotation.set(-Math.PI / 2, 0, Math.PI / 4, 'YXZ');
  court.position.set(0, 0.055, -22.5 * Math.SQRT2);
  court.receiveShadow = true;
  group.add(court);
  for (const side of [-1, 1]) {
    const x = side * 5.86;
    block(black, x, 0.42, -19, 0.27, 0.83, 0.27, 0, round);
    block(bronze, x, 2.28, -19, 0.099, 3.38, 0.099, 0, round);
    for (const y of [0.84, 1.18, 3.66, 3.84]) block(gold, x, y, -19, 0.155, 0.088, 0.155, 0, round);
    for (const dx of [-1, 0, 1]) {
      const mid = dx === 0;
      const y = mid ? 4.47 : 4;
      block(gold, x + dx * 0.316, 3.86, -19, 0.77, 0.071, 0.109, 0, cube, dx * 0.27);
      block(bronze, x + dx * 0.656, y, -19, 0.184, 0.13, 0.184, 0, round);
      block(light, x + dx * 0.656, y + 0.31, -19, 0.301, 0.315, 0.301, 0, ball);
    }
    const pool = new THREE.PointLight(0xffb866, 24, 7);
    pool.position.set(x, 4.16, -19);
    group.add(pool);
  }
  addTo(group);
  const reflections = bankReflections();
  group.add(reflections);
  const walk = streetCrowd(group, {
    seed: 153,
    count: 34,
    umbrellas: true,
    path(x, lane) {
      const arc = Math.hypot(x, 5);
      return { depth: 7.8 + arc + lane * 1.2, slope: x / arc };
    },
  });
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      skyline.tick(t);
      walk(t);
      hand.rotation.z = (-t * Math.PI) / 30;
      ticker.offset.x = THREE.MathUtils.euclideanModulo(t * 0.067, 1);
      reflections.material.uniforms.time.value = t;
    },
    dispose() {
      disposeLandmark(group, [...skyline.textures, dial, title, ticker]);
    },
  };
}
