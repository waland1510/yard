import * as THREE from 'three';
import { brickwork } from './baker-textures';
import { gigPosters, marketSign, neonPaving, stallSign } from './camden-art';
import { streetBand } from './camden-band';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { steamPlumes } from './marylebone-art';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';
import { streetCrowd } from './street-crowd';

export function buildCamdenMarket() {
  const group = new THREE.Group();
  group.name = 'camden-market';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { block, addTo, cube, round } = landmarkDetails();
  const rng = makeRng(14);
  const air = steamPlumes(group);
  const brick = brickwork();
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(1.72, 2.65);
  const halo = lampHalo();
  const textures: THREE.Texture[] = [brick, halo];
  const mapped = (map: THREE.Texture, gain = 1) => {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(gain, gain, gain) });
  };
  const lit = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const paint = (color: number) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.16, roughness: 0.52 });
  const wall = new THREE.MeshStandardMaterial({
    map: brick,
    emissive: 0x672133,
    emissiveMap: brick,
    bumpMap: brick,
    bumpScale: 0.06,
  });
  const dark = paint(0x100e23);
  const iron = paint(0x222038);
  const brass = paint(0xed9d3d);
  const cream = paint(0xffe2bc);
  const red = paint(0xbc1736);
  const turquoise = paint(0x047f88);
  const wood = paint(0x894528);
  const skin = paint(0xce8656);
  const green = paint(0x639335);
  const hot = lit(3.5, 0.044, 0.46);
  const lime = lit(0.06, 2.4, 1.96);
  const gold = lit(3.2, 1.41, 0.34);
  const orange = lit(2.2, 0.19, 0.035);
  const purple = lit(0.74, 0.061, 2.25);
  const warm = new THREE.MeshBasicMaterial({
    map: halo,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.58,
  });
  const pink = warm.clone();
  pink.color.setRGB(1.68, 0.02, 0.34);
  const blue = warm.clone();
  blue.color.setRGB(0.04, 1.81, 3.53);
  const ball = new THREE.SphereGeometry(1, 14, 10);
  const plane = new THREE.PlaneGeometry();
  const disc = new THREE.CircleGeometry(1, 48);
  const ring = new THREE.TorusGeometry(1, 0.031, 6, 48);
  const poster = mapped(gigPosters());
  function sign(word: string, color: string, x: number, y: number, z: number, width: number) {
    block(mapped(stallSign(word, color), 1.37), x, y, z, width, width * 0.219, 1, 0, plane);
  }
  // A converted brick railway yard. Rows of high windows frame a deeper alley.
  for (let i = -5; i <= 5; i++) {
    const x = i * 5.22;
    const h = 8.9 + rng() * 6;
    block(wall, x, h / 2, -34, 5.22, h, 6);
    block(iron, x, h, -34, 5.4, 0.3, 6.32);
    for (let floor = 0; floor < 3; floor++) {
      const y = 2.36 + floor * 3.06;
      for (const dir of [-1, 1]) {
        const wx = x + dir * 1.25;
        block(dark, wx, y, -30.92, 1.97, 2.36, 0.26);
        block(rng() > 0.38 ? gold : purple, wx, y, -30.76, 1.66, 2.06, 0.06);
        block(iron, wx, y, -30.66, 0.087, 2.18, 0.07);
        block(iron, wx, y, -30.66, 1.9, 0.078, 0.07);
      }
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (19.8 + i * 5.22);
      const height = [9, 12, 8, 10, 7][i];
      block(wall, x, height / 2, -21.1, 5.22, height, 6);
      block(dark, x, height, -21.1, 5.42, 0.24, 6.38);
      for (let y = 2; y < height - 1; y += 3) {
        for (const offset of [-1.25, 1.25]) {
          block(i % 3 ? iron : orange, x + offset, y, -18.08, 1.37, 1.82, 0.1);
          block(dark, x + offset, y, -18, 0.089, 1.91, 0.1);
        }
      }
    }
  }
  // A five-point neon star on the rooftop, just above the festoons.
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5;
    block(gold, Math.sin(angle) * 0.339, 12.89 + Math.cos(angle) * 0.339, -30.04, 2.1, 0.091, 0.095, 0, cube, -angle);
  }
  block(pink, 0, 12.89, -29.9, 6.4, 6.4, 1, 0, plane);
  // Twin iron beams with diagonal ties carry the incandescent market lettering.
  for (const y of [3.91, 6.5]) block(iron, 0, y, -16.6, 21.6, 0.28, 0.5);
  for (let i = -8; i <= 8; i++) {
    block(iron, i * 1.24, 5.19, -16.27, 0.171, 2.86, 0.21, 0, cube, i % 2 ? 0.46 : -0.46);
    block(i % 2 ? gold : hot, i * 1.22, 3.85, -15.97, 0.064, 0.066, 0.061, 0, ball);
  }
  block(mapped(marketSign(), 1.47), 0, 5.23, -15.79, 8.48, 3.18, 1, 0, plane);
  for (const side of [-1, 1]) {
    block(iron, side * 5.33, 3.3, -16.29, 0.49, 6.6, 0.72);
    block(poster, side * 5.33, 2.19, -15.91, 0.45, 2.27, 1, 0, plane);
    block(hot, side * 4.37, 5.2, -15.92, 0.095, 3.02, 0.11);
    block(pink, side * 4.34, 5.25, -15.78, 4.1, 6.4, 1, 0, plane);
    const x = side * 11.65;
    block(wall, x, 5.5, -20.5, 10.91, 11, 7.5);
    block(dark, x, 11.06, -20.5, 11.44, 0.3, 7.98);
    for (const y of [3.27, 7.18, 10.7]) block(iron, x, y, -16.68, 11.2, 0.22, 0.38);
    for (let i = -2; i <= 2; i++) {
      const wx = x + i * 2.04;
      block(poster, wx, 1.62, -16.63, 1.97, 2.98, 1, 0, plane);
      for (const y of [5.25, 8.86]) {
        block(dark, wx, y, -16.58, 1.72, 2.66, 0.23);
        for (const n of [-1, 0, 1]) {
          for (const row of [-1, 1]) {
            block(
              i === side ? iron : rng() > 0.5 ? orange : purple,
              wx + n * 0.49,
              y + row * 0.62,
              -16.43,
              0.4,
              1.09,
              0.044
            );
          }
        }
      }
    }
    block(side < 0 ? hot : lime, x, 7.09, -16.44, 10.61, 0.066, 0.051);
    for (const d of [20, 24, 28]) {
      block(wall, side * 5.7, 3.65, -d, 1.49, 7.32, 3.95);
      block(side > 0 ? hot : lime, side * 4.89, 3.48, -d, 0.113, 5.71, 0.096);
    }
  }
  // Giant vinyl record and a lace-up platform boot above the shops.
  block(dark, -10.84, 6.53, -16.14, 3.04, 3.04, 1, 0, disc);
  for (const r of [1.09, 1.27, 1.66, 2.03, 2.34, 2.58, 2.89]) {
    block(r > 2.8 ? hot : r === 1.27 ? lime : iron, -10.84, 6.53, -16.04, r, r, 1, 0, ring);
  }
  block(hot, -10.84, 6.53, -16, 1.01, 1.01, 1, 0, disc);
  block(dark, -10.84, 6.53, -15.96, 0.214, 0.214, 1, 0, disc);
  sign('VINYL', '#ff2973', -13.91, 3.68, -15.81, 4.12);
  block(dark, 11.34, 6.82, -15.62, 2.66, 4.48, 1.27, 0, cube, -0.096);
  block(dark, 10.24, 5, -15.62, 4.23, 1.76, 1.31);
  block(dark, 8.28, 4.99, -15.62, 1.04, 0.89, 0.66, 0, ball);
  block(iron, 10, 4.19, -15.62, 5.44, 0.62, 1.49);
  block(lime, 10, 4.34, -14.84, 5.39, 0.09, 0.064);
  for (let i = 0; i < 12; i++) block(brass, 7.57 + i * 0.44, 4.17, -14.84, 0.228, 0.066, 0.059);
  for (let i = 0; i < 5; i++) {
    const x = 10.71 + i * 0.067;
    for (const side of [-1, 1]) {
      block(brass, x + side * 0.59, 5.88 + i * 0.59, -14.88, 0.143, 0.143, 1, 0, disc);
      block(cream, x + 0.04, 6.16 + i * 0.59, -14.83, 0.091, 1.39, 0.087, 0, cube, side * 1.11);
    }
  }
  sign('PUNK', '#28ffe2', 13.19, 3.64, -14.79, 3.71);

  // Two kitchens frame the buskers. Cutlery, jars and the pans sit in front
  // of the vendors so the plumes rise through the pools of counter light.
  const bowl = new THREE.SphereGeometry(1, 16, 8, 0, 2 * Math.PI, Math.PI / 2, Math.PI / 2);
  for (const side of [-1, 1]) {
    const x = side * 4.69;
    const trim = side < 0 ? red : turquoise;
    const neon = side < 0 ? hot : lime;
    const glow = side < 0 ? pink : blue;
    block(wood, x, 1.23, -12.25, 4.54, 2.42, 0.15);
    block(trim, x, 0.57, -10.36, 4.49, 0.98, 1);
    for (let j = -9; j <= 9; j++) block(wood, x + j * 0.223, 0.54, -9.846, 0.062, 0.91, 0.051);
    block(neon, x, 0.92, -9.81, 4.47, 0.067, 0.065);
    block(dark, x, 1.04, -10.3, 4.58, 0.133, 1.19);
    block(trim, x, 2.61, -11.05, 4.88, 0.19, 3.19);
    for (let j = -7; j <= 7; j++) {
      block(j % 2 ? trim : cream, x + j * 0.316, 2.49, -9.46, 0.317, 0.33, 0.24);
      block(j % 2 ? trim : cream, x + j * 0.316, 2.354, -9.46, 0.159, 0.104, 0.123, 0, ball);
    }
    sign(side < 0 ? 'NOODLES' : 'JERK BBQ', side < 0 ? '#ff1861' : '#04eaca', x, 3.12, -9.55, 4.61);
    for (const edge of [-1, 1]) {
      const u = x + edge * 2.15;
      block(dark, u, 1.62, -10.07, 0.108, 3.22, 0.109);
      block(neon, u, 1.62, -9.987, 0.033, 3.2, 0.057);
      block(glow, u, 2.98, -9.36, 2.54, 2.34, 1, 0, plane);
      block(dark, u - edge * 0.456, 2.217, -9.84, 0.03, 0.529, 0.028);
      block(side < 0 ? orange : gold, u - edge * 0.456, 1.969, -9.84, 0.192, 0.311, 0.199, 0, ball);
      for (const y of [1.702, 2.236]) block(brass, u - edge * 0.456, y, -9.84, 0.135, 0.065, 0.125, 0, round);
      block(warm, u - edge * 0.456, 1.969, -9.61, 1.56, 1.56, 1, 0, plane);
    }
    for (const y of [1.38, 1.99]) {
      block(iron, x, y - 0.15, -12, 4.23, 0.06, 0.39);
      for (let i = -7; i <= 7; i++) {
        const color = i % 3 ? (i % 2 ? gold : green) : red;
        block(color, x + 0.274 * i, y, -11.9, 0.086, 0.276, 0.094, 0, round);
        block(cream, x + 0.274 * i, y + 0.148, -11.9, 0.093, 0.05, 0.093, 0, round);
      }
    }
    for (const offset of [-1.35, 1.35]) {
      const board = x + offset;
      block(wood, board, 1.755, -11.61, 1.02, 1.26, 0.07);
      block(dark, board, 1.755, -11.561, 0.952, 1.2, 0.053);
      for (let row = 0; row < 5; row++) {
        block(
          row === 0 ? neon : cream,
          board - 0.089,
          2.149 - row * 0.171,
          -11.522,
          0.48 - (row % 3) * 0.072,
          row ? 0.018 : 0.044,
          0.018
        );
        block(cream, board + 0.305, 2.149 - row * 0.171, -11.522, 0.08, 0.028, 0.021);
      }
    }
    block(trim, x, 1.219, -11.18, 0.31, 0.64, 0.221, 0, round);
    block(cream, x, 1.217, -10.99, 0.194, 0.59, 0.044);
    block(skin, x, 1.727, -11.18, 0.172, 0.217, 0.171, 0, ball);
    block(dark, x, 1.873, -11.18, 0.19, 0.13, 0.184, 0, ball);
    block(trim, x, 1.837, -11.09, 0.215, 0.039, 0.212, 0, round);
    for (const dir of [-1, 1]) {
      block(dark, x + dir * 0.067, 1.72, -11.017, 0.019, 0.022, 0.016, 0, ball);
      block(skin, x + dir * 0.346, 1.299, -10.982, 0.084, 0.469, 0.09, 0, round, dir * 0.452);
    }
    for (const delta of [-1.14, 0.62]) {
      const u = x + delta * side;
      block(iron, u, 1.345, -10.12, 0.473, 0.259, 0.393, 0, bowl);
      block(brass, u, 1.342, -10.12, 0.47, 0.043, 0.397, 0, round);
      for (let i = 0; i < 22; i++) {
        block(
          i % 3 ? (side < 0 ? cream : wood) : green,
          u + rng() * 0.64 - 0.32,
          1.371 + rng() * 0.06,
          -10.27 + rng() * 0.31,
          0.09,
          0.05,
          0.071,
          i,
          ball
        );
      }
      air.steam(u, 1.389, -9.91 + side * delta * 0.21, 1.68, 1.94);
      air.steam(u + 0.08, 1.382, -9.73, 1.07, 1.45);
    }
    for (let i = 0; i < 4; i++)
      block(i % 2 ? red : gold, x + side * (1.32 + i * 0.17), 1.22, -10, 0.062, 0.244, 0.062, 0, round);
  }
  // Draped strings of festoons above the entrance and down the lane.
  for (const [z, width, low, sag] of [
    [-12, 12, 5.85, 2.6],
    [-18, 9.4, 7.45, 2.25],
    [-21, 5, 3.53, 1.64],
    [-26, 5, 3.58, 1.44],
  ]) {
    for (let i = -20; i <= 20; i++) {
      const u = i / 20;
      const x = width * u;
      const y = low + sag * u * u;
      block(iron, x, y, z, width * 0.055, 0.033, 0.034, 0, cube, Math.atan((2 * sag * u) / width));
      if (i % 2 === 0) {
        block(i % 6 ? gold : hot, x, y - 0.148, z, 0.066, 0.099, 0.065, 0, ball);
        block(iron, x, y - 0.064, z, 0.021, 0.158, 0.022);
        block(warm, x, y - 0.148, z + 0.1, 0.79, 0.86, 1, 0, plane);
      }
    }
  }
  const paving = new THREE.PlaneGeometry(47, 27);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 11, uv.getY(i) * 6.5);
  const pavement = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), roughness: 0.36, color: 0x655373 })
  );
  pavement.rotation.x = -Math.PI / 2;
  pavement.position.set(0, 0.069, -19);
  pavement.receiveShadow = true;
  group.add(pavement);
  neonPaving(group);
  const play = streetBand(group);
  const walk = streetCrowd(group, {
    seed: 14,
    count: 36,
    path: (_, lane) => ({ depth: 13.01 + lane * 0.773, slope: 0 }),
  });
  const pulse = new THREE.PointLight(0xfa2078, 9, 5.2, 1.7);
  pulse.position.set(-2.29, 2.14, -7.96);
  const fill = new THREE.PointLight(0x19ebff, 8, 5.1, 1.69);
  fill.position.set(2.42, 2.37, -7.94);
  group.add(pulse, fill);
  addTo(group);
  play(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) return;
      play(visitSeconds);
      walk(t);
      air.time.value = t;
      pulse.intensity = 9 + 2.6 * Math.sin(visitSeconds * Math.PI * 4);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
