import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';
import { stationClock } from './station-textures';

function skatingSign() {
  return paintTexture(1024, 144, (ctx) => {
    ctx.fillStyle = '#201d44';
    ctx.fillRect(0, 0, 1024, 144);
    ctx.fillStyle = '#ffc86a';
    for (const y of [4, 135]) ctx.fillRect(0, y, 1024, 5);
    ctx.font = 'bold 89px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff4c8';
    ctx.fillText('SOMERSET HOUSE', 512, 105, 906);
  });
}

export function somersetCourt(group: THREE.Group, textures: THREE.Texture[]) {
  const rng = makeRng(104);
  const { block, round, addTo } = landmarkDetails();
  const finish = (color: number, emissive: number) => new THREE.MeshStandardMaterial({ color, emissive });
  const stone = finish(0xb19aba, 0x34204c);
  const trim = finish(0xe1d6e4, 0x59415e);
  const dark = finish(0x282448, 0x110c25);
  const recessed = finish(0x684b6d, 0x22173f);
  const copper = finish(0x30536b, 0x122541);
  const snow = finish(0xe9f1ff, 0x7f98c9);
  const brass = finish(0xe7b056, 0xae4824);
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.31, 1.2, 0.43) });
  const amber = new THREE.MeshBasicMaterial({ color: 0xff8842 });
  const violet = new THREE.MeshBasicMaterial({ color: 0x794e9c });
  const arch = new THREE.TorusGeometry(1, 0.119, 7, 20, Math.PI);
  const fan = new THREE.CircleGeometry(1, 20, 0, Math.PI);
  const ball = new THREE.SphereGeometry(1, 10, 7);
  const flat = new THREE.PlaneGeometry();
  const sign = skatingSign();
  const dial = stationClock();
  const wash = paintTexture(128, 256, (ctx) => {
    const light = ctx.createRadialGradient(64, 248, 3, 64, 248, 236);
    light.addColorStop(0, '#ffc5a1');
    light.addColorStop(0.55, '#ff54958c');
    light.addColorStop(1, '#ae36ff00');
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 128, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createLinearGradient(0, 0, 128, 0);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(0.5, 'white');
    fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 128, 256);
  });
  textures.push(sign, dial, wash);
  const uplight = new THREE.MeshBasicMaterial({
    map: wash,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });

  // The east and west ranges wrap around the ice. Work in the local coordinates of each wall.
  function range(side: number, bays: number) {
    const yaw = (-side * Math.PI) / 2;
    const bay = (
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      geo?: THREE.BufferGeometry
    ) => {
      const u = side ? side * (21.75 - z) : x;
      const depth = side ? 21.22 - side * x : 36 - z;
      block(mat, u, y, -depth, w, h, d, yaw, geo);
    };
    const width = bays * 3.42;
    bay(stone, 0, 7.27, -2.14, width, 14.54, 4.28);
    bay(dark, 0, 15.18, -2.12, width, 1.57, 3.821);
    for (const y of [1, 5.23, 5.63, 10.21, 13.866, 14.21, 14.63]) {
      bay(y === 14.63 ? snow : trim, 0, y, 0.16, width + 0.11, 0.207, 0.68);
    }
    for (let j = 0; j < bays; j++) {
      const x = (j - (bays - 1) / 2) * 3.42;
      const light = rng() < 0.5 ? gold : amber;
      bay(recessed, x, 2.259, 0.095, 2.679, 3.311, 0.26);
      bay(dark, x, 2.269, 0.266, 2.331, 2.94, 0.17);
      bay(light, x, 2.326, 0.373, 1.991, 2.798, 0.039);
      bay(light, x, 3.71, 0.368, 1.049, 1.026, 1, fan);
      bay(trim, x, 3.71, 0.415, 1.183, 1.172, 1, arch);
      bay(dark, x, 2.857, 0.436, 0.105, 3.764, 0.067);
      bay(dark, x, 3.69, 0.429, 2.218, 0.12, 0.08);
      for (const dx of [-1.196, 1.196]) bay(trim, x + dx, 2.216, 0.411, 0.26, 3.069, 0.38);
      for (const [y, h] of [
        [7.891, 2.83],
        [12.037, 1.92],
      ]) {
        bay(recessed, x, y, 0.127, 2.17, h + 0.32, 0.31);
        bay(rng() < 0.2 ? violet : light, x, y, 0.31, 1.719, h, 0.09);
        bay(dark, x, y, 0.388, 0.088, h, 0.09);
        for (const dy of [-0.17, 0.17]) bay(dark, x, y + h * dy, 0.383, 1.787, 0.073, 0.091);
        for (const s of [-1, 1]) bay(trim, x, y + s * (h / 2 + 0.128), 0.38, 2.365, 0.199, 0.572);
      }
      const column = x - 1.71;
      bay(trim, column, 9.823, 0.561, 0.241, 8.228, 0.241, round);
      for (const y of [5.84, 6.13, 13.36, 13.653]) bay(trim, column, y, 0.56, 0.734, 0.204, 0.744);
      bay(uplight, column, 9.61, 0.866, 2.92, 8.12, 1, flat);
      bay(gold, column, 5.971, 0.959, 0.232, 0.129, 0.164);
      bay(stone, x, 15.061, 0.09, 0.51, 1.161, 0.511);
      bay(snow, x, 15.674, 0.09, 0.668, 0.118, 0.671);
      for (let k = 1; k < 7; k++) bay(trim, x - k * 0.489, 15.036, 0.11, 0.099, 0.81, 0.099, round);
      if (j % 3 === 1) {
        bay(stone, x, 16.385, -1.62, 1.504, 2.27, 1.51);
        bay(snow, x, 17.589, -1.62, 1.713, 0.197, 1.727);
      }
    }
    bay(trim, 0, 15.547, 0.092, width, 0.173, 0.381);
  }
  range(0, 13);
  range(-1, 9);
  range(1, 9);

  // The pediment and clock lantern above the central carriage arches.
  for (const x of [-8.55, -5.13, -1.71, 1.71, 5.13, 8.55]) {
    block(trim, x, 9.632, -34.346, 0.364, 8.02, 0.364, 0, round);
    for (const y of [5.823, 13.571]) block(trim, x, y, -34.346, 0.973, 0.461, 0.972);
  }
  block(trim, 0, 13.93, -34.31, 18.84, 0.62, 1.41);
  const pediment = new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(-Math.PI / 2);
  block(stone, 0, 15.031, -34.21, 10.825, 2.03, 2.017, 0, pediment);
  for (const s of [-1, 1]) {
    block(snow, s * 4.785, 15.673, -33.565, 10.017, 0.239, 1.332, 0, undefined, -s * 0.326);
  }
  block(dark, 0, 17.5, -37.014, 3.439, 4.9, 3.439, 0, round);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const x = Math.sin(a) * 3.271;
    const z = -37.014 + Math.cos(a) * 3.271;
    block(trim, x, 18.243, z, 0.176, 3.6, 0.176, 0, round);
  }
  block(
    new THREE.MeshBasicMaterial({ map: dial }),
    0,
    18.481,
    -33.417,
    1.239,
    1.239,
    1,
    0,
    new THREE.CircleGeometry(1, 40)
  );
  block(brass, 0, 18.481, -33.391, 1.269, 1.269, 0.822, 0, new THREE.TorusGeometry(1, 0.066, 6, 40));
  block(
    copper,
    0,
    20.014,
    -37,
    3.54,
    2.582,
    3.54,
    0,
    new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  );
  for (const y of [16.582, 19.946, 20.172]) block(trim, 0, y, -37, 3.724, 0.171, 3.724, 0, round);
  block(brass, 0, 23.092, -37, 0.058, 2.317, 0.058, 0, round);
  block(gold, 0, 23.626, -37, 0.246, 0.246, 0.246, 0, ball);

  const board = new THREE.MeshBasicMaterial({ map: sign });
  block(dark, 0, 0.668, -24.61, 40, 1.316, 0.441);
  block(gold, 0, 1.369, -24.59, 40, 0.044, 0.493);
  for (const s of [-1, 1]) {
    block(board, s * 8.412, 0.809, -24.362, 7.149, 0.987, 1, 0, flat);
    block(dark, s * 17.61, 0.664, -15.45, 0.538, 1.306, 18.36);
    block(gold, s * 17.61, 1.369, -15.45, 0.568, 0.046, 18.36);
  }
  block(snow, 0, 0.045, -22.61, 65, 0.136, 34.52);
  addTo(group);
}
