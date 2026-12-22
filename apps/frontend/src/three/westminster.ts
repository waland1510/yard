import * as THREE from 'three';
import { MIDNIGHT } from '../core/westminster-time';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { lampHalo } from './station-textures';
import { elizabethTower } from './westminster-clock';
import { westminsterNight } from './westminster-night';
import { parliament } from './westminster-palace';

export const WESTMINSTER_YAW = -Math.PI / 2;

export function buildWestminster() {
  const group = new THREE.Group();
  group.name = 'westminster';
  group.rotation.y = WESTMINSTER_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { tower, map, setTime } = elizabethTower();
  const { palace, bay } = parliament();
  if (reduced) setTime(MIDNIGHT);
  const time = westminsterNight(group);
  group.add(tower, palace);
  const halo = lampHalo();
  const glow = new THREE.MeshBasicMaterial({
    map: halo,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.72,
  });
  const iron = new THREE.MeshStandardMaterial({ color: 0x131f35, metalness: 0.45, roughness: 0.39 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb27c31, emissive: 0x592309 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x646982, emissive: 0x0a0f1f });
  const green = new THREE.MeshBasicMaterial({ color: 0x17615f });
  const trim = new THREE.MeshBasicMaterial({ color: 0x62a898 });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 1.94, 0.48) });
  const { block, round, addTo } = landmarkDetails();
  const sphere = new THREE.SphereGeometry(1, 12, 10);
  const plane = new THREE.PlaneGeometry();
  const pool = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);

  function lamp(x: number, base: number, z: number, h: number) {
    const y = base + h;
    block(iron, x, base + h / 2, z, 0.081, h, 0.081, 0, round);
    block(iron, x, base + 0.55, z, 0.189, 1.11, 0.189, 0, round);
    for (const lift of [0.12, 0.9, 1.13, h - 0.37]) block(brass, x, base + lift, z, 0.212, 0.075, 0.212, 0, round);
    block(brass, x, y - 0.28, z, 0.259, 0.11, 0.259, 0, round);
    block(light, x, y, z, 0.248, 0.347, 0.248, 0, sphere);
    block(iron, x, y + 0.33, z, 0.244, 0.087, 0.244, 0, round);
    block(brass, x, y + 0.47, z, 0.08, 0.133, 0.08, 0, sphere);
    block(glow, x, y, z + 0.35, 5, 5, 1, 0, plane);
  }
  // Westminster Bridge, with green iron spans and gold-edged castings.
  // The shore abutment reaches the opposite bank behind the first arch.
  block(stone, 13, 1.89, -38, 4.7, 3.7, 11.28);
  block(green, 13, 4.42, -38, 4.74, 1.47, 11.1);
  block(trim, 13, 5.18, -38, 4.76, 0.17, 11.4);
  for (let i = 0; i < 11; i++) {
    block(iron, 11 + i * 0.4, 5.63, -32.31, 0.064, 0.87, 0.065);
    block(trim, 11 + i * 0.4, 4.44, -32.39, 0.06, 1.37, 0.18);
  }
  block(iron, 13.04, 6.09, -32.31, 4.34, 0.083, 0.094);
  const medallion = new THREE.TorusGeometry(0.32, 0.051, 8, 22);
  block(brass, 13.2, 4.45, -32.24, 1, 1, 1, 0, medallion);
  const span = new THREE.Shape();
  span.moveTo(-5.6, 0.77);
  span.absellipse(0, 0.77, 5.6, 2.97, Math.PI, 0, true, 0);
  span.lineTo(5.6, 5.17);
  span.lineTo(-5.6, 5.17);
  span.closePath();
  const arch = new THREE.ExtrudeGeometry(span, { depth: 4.1, bevelEnabled: false, curveSegments: 24 });
  for (let i = 0; i < 4; i++) {
    const x = 15.2 + i * 11.2;
    block(green, x + 5.6, 0, -37, 1, 1, 1, 0, arch);
    block(stone, x, 1.68, -34.91, 1.61, 3.36, 5.72);
    block(trim, x, 3.42, -34.91, 1.74, 0.29, 5.89);
    block(green, x, 4.2, -34.91, 1.22, 1.56, 5.43);
    block(trim, x + 5.6, 5.17, -32.89, 11.24, 0.15, 0.33);
    block(iron, x + 5.6, 6.09, -32.91, 11.26, 0.083, 0.094);
    for (let j = 0; j < 21; j++) {
      const dx = (j - 10) * 0.509;
      const bottom = 1.03 + 3.02 * Math.sqrt(1 - (dx / 5.6) ** 2);
      block(trim, x + 5.6 + dx, (bottom + 5.1) / 2, -32.86, 0.061, 5.1 - bottom, 0.11);
    }
    for (let j = 0; j < 28; j++) {
      block(iron, x + j * 0.4, 5.63, -32.92, 0.062, 0.87, 0.067);
      const a = (Math.PI * j) / 28;
      block(light, x + 5.6 + 5.61 * Math.cos(a), 0.87 + 3.05 * Math.sin(a), -32.81, 0.064, 0.065, 0.065, 0, sphere);
    }
    block(brass, x, 4.44, -32.1, 1, 1, 1, 0, medallion);
    lamp(x, 5.24, -32.76, 3.21);
  }
  // The promenade is wide enough for the chase film and ends before the ferry.
  const pavement = new THREE.PlaneGeometry(150, 6.57);
  const uv = pavement.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 33, uv.getY(i) * 1.68);
  const walk = new THREE.Mesh(
    pavement,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.28, color: 0x60768c })
  );
  walk.position.set(0, 0.063, -10.99);
  walk.rotation.x = -Math.PI / 2;
  walk.receiveShadow = true;
  group.add(walk);
  for (const side of [-1, 1]) {
    const start = side < 0 ? 7.63 : 1.67;
    for (let i = 0; i < 68; i++) {
      const x = side * (start + i * 0.54);
      block(iron, x, 0.75, -14, 0.045, 1.26, 0.045);
      if (i % 5 === 0) {
        block(iron, x, 0.76, -14, 0.132, 1.42, 0.132);
        block(brass, x, 1.5, -14, 0.1, 0.1, 0.1, 0, sphere);
      }
    }
    for (const y of [0.33, 1.33]) block(iron, side * (start + 18.1), y, -14, 36.2, 0.083, 0.089);
    for (const n of [9.1, 17.5, 27.2]) {
      lamp(n * side, 0.075, -13.45, 5.42);
      block(glow, n * side, 0.084, -11.43, 2.8, 5.66, 1, 0, pool);
    }
  }
  // Pools of warm light under the buttresses and around the clock.
  for (let i = -15; i <= 5; i++) {
    block(glow, 3 * i, 2.16, -40.38, 3.39, 5.06, 1, 0, plane);
  }
  block(glow, 8.12, 18.6, -45.6, 14, 14, 1, 0, plane);
  addTo(group);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) return;
      time.value = t;
      setTime(visitSeconds);
    },
    dispose() {
      disposeLandmark(group, [bay, map, halo]);
    },
  };
}
