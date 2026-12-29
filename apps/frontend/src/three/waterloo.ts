import * as THREE from 'three';
import { raiseFronts } from './carved-front';
import { clockTower, DIAL, parliamentFront } from './clock-tower';
import { disposeLandmark } from './dispose-landmark';
import { farBank, TERRACE } from './far-bank';
import { Grove } from './foliage';
import { crownTone, seasonNow } from './foliage-season';
import { atOnce } from './in-turns';
import { markLamp } from './lamp-light';
import { landmarkDetails } from './landmark-details';
import { eveningClouds } from './liverpool-art';
import { londonEye } from './london-eye';
import type { QualityTier } from './post-processing';
import { makeRng } from './rng';
import { lampHalo, stationClock } from './station-textures';
import { StreetKit } from './street-kit';
import { BANK_DEPTH, QUAY, thames } from './thames';
import { thamesWalk } from './thames-walk';

export const WATERLOO_YAW = (-3 * Math.PI) / 4;

const FLOODS = [
  { colour: 0xffc684, intensity: 2.6, reach: 19, size: 1.6, key: true, x: 21.4, y: 7.8, z: -43 },
  { colour: 0xffbe74, intensity: 1.2, reach: 14, size: 1.4, x: 14, y: 2, z: -41.6 },
  { colour: 0xffbe74, intensity: 1.2, reach: 14, size: 1.4, x: 28, y: 2, z: -41.6 },
  { colour: 0xffcf94, intensity: 2.8, reach: 21, size: 1.6, key: true, x: -26, y: 2.6, z: -46.5 },
  { colour: 0xff6fb4, intensity: 0.8, reach: 18, size: 2.4, key: true, x: -1.6, y: 12, z: -42.5 },
] as const;

function riverside(group: THREE.Group, clock: THREE.Texture) {
  const kit = new StreetKit(true, makeRng(1894));
  const grove = new Grove(makeRng(1951), 2);
  farBank(kit, grove, makeRng(165));
  thamesWalk(kit, grove, group, makeRng(1814));
  const [x, z, turn] = [22, -49, -0.2];
  const dial = new THREE.MeshBasicMaterial({ map: clock, color: new THREE.Color(1.25, 1.08, 0.8) });
  const disk = new THREE.CircleGeometry(DIAL.radius, 40);
  kit.at(x, 0, z, turn, () => {
    clockTower(kit);
    for (const yaw of [0, -Math.PI / 2]) {
      const face = new THREE.Mesh(disk, dial);
      face.position.copy(kit.world(Math.sin(yaw) * DIAL.out, DIAL.y, Math.cos(yaw) * DIAL.out));
      face.rotation.y = turn + yaw;
      group.add(face);
    }
  });
  kit.at(10, TERRACE - 0.2, -45.4, 0, () => parliamentFront(kit, 14, makeRng(1840)));
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 0.86, 0.3), fog: false })
  );
  sun.position.set(-27.4, 16.6, -88);
  group.add(sun);
  for (const { x: across, y, z: deep, ...lamp } of FLOODS) markLamp(group, lamp, { x: across, y, z: deep });
  raiseFronts(kit, { recipe: { kind: 'stone', seed: 1922, wear: 0.7 }, shine: 1.2 }, group);
  return grove.addTo(group);
}

export const buildWaterloo = (quality?: QualityTier) => atOnce(raiseWaterloo(quality));

export function* raiseWaterloo(quality: QualityTier = 'high') {
  const group = new THREE.Group();
  group.name = 'waterloo';
  group.rotation.y = WATERLOO_YAW;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = stationClock();
  const textures: THREE.Texture[] = [clock];
  const eye = londonEye(quality);
  const river = thames(quality);
  const clouds = eveningClouds();
  yield;
  group.add(eye.frame, river.group, clouds);
  const stir = quality === 'high' ? riverside(group, clock) : plainRiverside(group, clock, textures);
  yield;
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      eye.tick(t);
      river.tick(t);
      stir?.(t);
      clouds.material.uniforms.time.value = t * 0.36;
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}

function plainRiverside(group: THREE.Group, clock: THREE.Texture, textures: THREE.Texture[]): undefined {
  const rng = makeRng(165);
  const { block, round, addTo } = landmarkDetails();
  const plane = new THREE.PlaneGeometry();
  const disk = new THREE.CircleGeometry(1, 64);
  const ball = new THREE.SphereGeometry(1, 12, 8);
  const leaf = new THREE.IcosahedronGeometry(1, 0);
  const plum = new THREE.MeshBasicMaterial({ color: 0x261f42 });
  const spire = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  const halo = lampHalo();
  textures.push(halo);
  const face = new THREE.MeshBasicMaterial({ map: clock, color: new THREE.Color(2, 1.6, 1.15) });
  const glow = new THREE.MeshBasicMaterial({
    map: halo,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const iron = new THREE.MeshStandardMaterial({ color: 0x172139, metalness: 0.47, roughness: 0.4 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xb07135, emissive: 0x6a2d0a });
  const stone = new THREE.MeshStandardMaterial({ color: 0xd19368, emissive: 0x59200b });
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 1.48, 0.33) });
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.24, 0.37, 0.063) });
  const ice = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.22, 0.72, 1.61) });
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.56, 0.83, 0.45) });
  const night = new THREE.MeshBasicMaterial({ color: 0x17223f });
  const roof = new THREE.MeshBasicMaterial({ color: 0x342544 });
  const tower = new THREE.MeshBasicMaterial({ color: 0x303960 });
  const dusky = (luck: number) =>
    new THREE.MeshBasicMaterial({ color: new THREE.Color(crownTone(0x4a6a3a, luck)).multiplyScalar(0.3) });
  const [shaded, crown] = seasonNow() ? [dusky(0.1), dusky(0.5)] : [plum, night];

  // Long sunset behind the roofs, with successively hazier layers of high rises.
  const sun = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.8, 2.36, 0.77) });
  block(sun, -34, 15, -81, 3.25, 3.25, 1, 0, disk);
  block(glow, -34, 15, -80.8, 45, 45, 1, 0, plane);
  for (const depth of [76, 62, 51]) {
    for (let x = QUAY - depth + 3; x < depth - QUAY - 3; ) {
      const w = 2.7 + rng() * 3.3;
      const h = depth === 76 ? 5 + rng() * 9 : depth === 62 ? 4 + rng() * 5 : 2.65 + rng() * 3.8;
      const mat = depth === 76 ? tower : rng() > 0.55 ? night : roof;
      block(mat, x, h / 2, -depth, w, h, 3);
      block(mat, x + 0.17, h + 0.25, -depth, w * 0.73, 0.6, 1.8);
      if (rng() > 0.6) block(mat, x - 0.46, h + 0.81, -depth, 0.1, 1.54, 0.1);
      for (let i = 0.38; i < w - 0.2; i += 0.62) {
        for (let y = 1.51; y < h - 0.19; y += 0.88) {
          if (rng() < 0.45) continue;
          block(rng() < 0.23 ? ice : rng() < 0.64 ? amber : warm, x - w / 2 + i, y, -depth + 1.53, 0.31, 0.41, 0.06);
        }
      }
      x += w + 0.14;
    }
  }
  // The illuminated clock tower and pinnacles across the river.
  const tx = 22;
  block(stone, tx, 7, -49, 3.27, 14, 3.25);
  for (let i = -3; i <= 3; i++) block(trim, tx + i * 0.48, 7, -47.34, 0.15, 13.8, 0.16);
  for (const y of [7, 11.9, 12.35, 15.98, 16.47, 18.3]) block(trim, tx, y, -49, 3.82, 0.26, 3.83);
  block(iron, tx, 14.17, -49, 3.49, 3.42, 3.46);
  block(face, tx, 14.17, -47.22, 1.5, 1.5, 1, 0, disk);
  block(face, tx - 1.77, 14.17, -49, 1.5, 1.5, 1, -Math.PI / 2, disk);
  block(stone, tx, 17.27, -49, 3.12, 1.53, 3.12);
  for (let i = -3; i <= 3; i++) block(gold, tx + i * 0.39, 17.3, -47.41, 0.17, 1.07, 0.13);
  block(iron, tx, 20.87, -49, 2.68, 5.12, 2.68, 0, spire);
  block(trim, tx, 22.85, -49, 0.43, 2.19, 0.43);
  block(gold, tx, 24, -49, 0.13, 0.24, 0.13);
  for (const s of [-1, 1]) {
    block(trim, tx + s * 1.62, 17.98, -47.4, 0.19, 3.58, 0.19);
    block(gold, tx + s * 1.62, 19.8, -47.4, 0.084, 0.33, 0.084);
  }
  for (let x = 10; x < 31; x += 1.6) {
    const h = x < 18 ? 4.9 : 6.1;
    block(stone, x, h / 2, -46, 1.62, h, 2.35);
    block(trim, x - 0.76, h / 2 + 0.47, -44.79, 0.2, h + 0.95, 0.33);
    block(iron, x - 0.76, h + 1.21, -44.79, 0.29, 0.92, 0.29, 0, spire);
    for (const side of [-0.28, 0.28]) {
      block(iron, x + side, h - 1.74, -44.78, 0.42, 2.5, 0.19);
      block(amber, x + side, h - 1.74, -44.66, 0.22, 2.28, 0.055);
    }
  }

  block(iron, -1.45, 1.51, -44.6, 12.8, 0.63, 2.05);
  block(ice, -1.45, 1.66, -43.54, 12.8, 0.105, 0.11);
  block(night, 0, 0.62, -BANK_DEPTH - 1.4, 62.9, 1.24, 2.83);
  block(amber, 0, 1.09, -BANK_DEPTH + 0.05, 62.84, 0.073, 0.1);
  for (let i = -10; i <= 10; i++) {
    const x = i * 3;
    block(iron, x, 2.04, -42.14, 0.054, 1.82, 0.054, 0, round);
    block(i % 3 === 0 ? ice : gold, x, 3.02, -42.14, 0.149, 0.195, 0.149, 0, ball);
    block(glow, x, 3.02, -41.94, 1.86, 1.86, 1, 0, plane);
    block(trim, x, 0.51, -41.94, 0.34, 1.1, 0.26);
    if (i === 10) continue;
    for (let j = 0; j < 9; j++) {
      const u = j / 9;
      block(warm, x + u * 3, 2.86 - 0.39 * Math.sin(Math.PI * u), -42.1, 0.052, 0.052, 0.052, 0, ball);
    }
    if (Math.abs(i) > 1 && i % 3 !== 1) {
      block(iron, x, 1.9, -43.95, 0.16, 1.59, 0.16);
      for (let j = 0; j < 12; j++) {
        block(
          night,
          x + rng() * 1.9 - 0.91,
          2.42 + rng() * 1.29,
          -43.9,
          0.51 + rng() * 0.78,
          0.36 + rng() * 0.73,
          0.94,
          0,
          ball
        );
      }
    }
  }

  // Cast-iron balustrades follow the two pavements, framing the open water.
  const edge = (BANK_DEPTH - QUAY) * Math.SQRT2;
  for (const side of [-1, 1]) {
    const yaw = (side * Math.PI) / 4;
    // Trees along the outer end of the promenade, with small strings of lights.
    for (const distance of [31, 40, 50, 62]) {
      const x = side * (distance - QUAY + 1.36);
      const height = distance === 31 ? 7.8 : 10.6;
      block(iron, x, height * 0.43, -distance, 0.27, height * 0.86, 0.27, 0, round);
      for (const branch of [-1, 1]) {
        block(iron, x + branch * 0.93, height * 0.68, -distance, 0.145, 4.15, 0.145, 0, round, -branch * 0.51);
      }
      for (let i = 0; i < 62; i++) {
        const a = rng() * Math.PI * 2;
        const r = 2.96 * Math.sqrt(rng());
        const y = height + (rng() - 0.5) * 3.1;
        const dx = r * Math.cos(a);
        const z = -distance + r * Math.sin(a);
        block(i % 3 ? crown : shaded, x + dx, y, z, 1.51, 1.45, 1.51, a, leaf);
        if (i % 2 === 0) block(i % 5 ? gold : warm, x + dx, y, -distance + 3.78, 0.061, 0.061, 0.061, 0, leaf);
      }
      for (let i = 0; i < 26; i++) {
        const a = i * 0.87;
        block(warm, x + 0.28 * Math.cos(a), 1 + i * 0.164, -distance + 0.28 * Math.sin(a), 0.04, 0.04, 0.04, 0, leaf);
      }
    }
    const mid = (BANK_DEPTH - QUAY) / 2;
    for (const y of [0.2, 0.9, 1.13]) {
      block(y === 1.13 ? trim : iron, side * mid, y, -QUAY - mid, edge, 0.078, 0.093, yaw);
    }
    for (let i = 0; i < 125; i++) {
      const u = (i * mid * 2) / 125;
      block(iron, u * side, 0.58, -QUAY - u, 0.046, 1.06, 0.046, yaw);
    }
    for (let i = 0; i <= 10; i++) {
      const u = (i * mid) / 5,
        x = side * u,
        z = -QUAY - u;
      block(iron, x, 0.6, z, 0.19, 1.2, 0.19, yaw);
      block(trim, x, 1.23, z, 0.139, 0.139, 0.139, 0, ball);
      if (i % 3 !== 2) continue;
      block(iron, x, 2.48, z, 0.077, 4.88, 0.077, 0, round);
      block(iron, x, 0.68, z, 0.19, 1.36, 0.19, 0, round);
      for (const y of [1.39, 3.94, 4.74]) block(trim, x, y, z, 0.14, 0.089, 0.14, 0, round);
      block(iron, x, 4.98, z, 0.344, 0.21, 0.344, 0, round);
      block(gold, x, 5.34, z, 0.326, 0.44, 0.326, 0, ball);
      markLamp(group, { colour: 0xffb866, intensity: 1.1, reach: 12 }, { x, y: 5.34, z });
      block(iron, x, 5.71, z, 0.294, 0.123, 0.294, 0, round);
      block(iron, x, 5.86, z, 0.11, 0.25, 0.11, 0, ball);
      block(glow, x, 5.34, z + 0.45, 4.21, 4.21, 1, 0, plane);
    }
  }
  addTo(group);
}
