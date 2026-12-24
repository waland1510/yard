import * as THREE from 'three';
import { silk } from './bond-art';
import type { BondFinish } from './bond-finish';
import type { Boutique } from './bond-front';
import { paintTexture } from './canvas-textures';
import type { landmarkDetails } from './landmark-details';
import { lathed } from './lathe';

export function plainFronts(
  { block, round, cube }: ReturnType<typeof landmarkDetails>,
  finishes: BondFinish,
  houses: readonly Boutique[]
) {
  const { art, finish, plane, ball, jewel, petal, jet, brass, ruby, pearl, leafy, warm, flame, cool } = finishes;
  const handle = new THREE.TorusGeometry(0.22, 0.031, 8, 20, Math.PI);
  const skirt = lathed(
    [
      [0.57, 0],
      [0.56, 0.12],
      [0.28, 0.89],
      [0.178, 1.24],
      [0.24, 1.61],
    ],
    24
  );
  const limestone = finish(0xf6dfbc, 0x4e2a19);
  const stone = finish(0xb79780, 0x291927);
  const trim = finish(0xffe9ce, 0x573627);
  const slate = finish(0x202235, 0x0b0717);
  const emerald = finish(0x045344, 0x022019);
  const velvet = finish(0x59122d, 0x200414);
  const navy = finish(0x153275, 0x071134, 0.32);
  const salon = art(silk(false), 1.28);
  const upstairs = art(silk(true), 0.73);
  const glass = art(
    paintTexture(256, 256, (ctx) => {
      const pane = ctx.createLinearGradient(0, 0, 243, 126);
      for (const [x, a] of [
        [0, 0.31],
        [0.28, 0.02],
        [0.29, 0.14],
        [0.37, 0.04],
        [0.42, 0.19],
        [0.58, 0],
        [0.85, 0],
        [1, 0.16],
      ])
        pane.addColorStop(x, `rgba(255,241,218,${a})`);
      ctx.fillStyle = pane;
      ctx.fillRect(0, 0, 256, 256);
    })
  );
  glass.transparent = true;
  glass.depthWrite = false;
  houses.forEach(({ x: originX, z: originZ, yaw, index, height }, i) => {
    const central = index === 0;
    const panel = [jet, emerald, jet, velvet, jet][i];
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    function piece(
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      geo: THREE.BufferGeometry = cube
    ) {
      block(mat, originX + x * c + z * s, y, originZ - x * s + z * c, w, h, d, yaw, geo);
    }
    const facade = i % 2 ? stone : limestone;
    piece(facade, 0, height / 2, -4.52, 11.8, height, 7.26);
    piece(panel, 0, 2.49, -0.59, 11.81, 4.98, 0.64);
    piece(panel, 0, 0.23, 0, 11.79, 0.46, 0.62);
    piece(panel, 0, 4.41, -0.12, 11.78, 1.17, 0.92);
    for (const y of [0.41, 3.86, 4.94]) piece(brass, 0, y, 0.34, 11.8, 0.061, 0.12);
    for (const x of [-5.55, -1.24, 1.24, 5.55]) {
      piece(panel, x, 2.15, 0.08, 0.51, 3.52, 0.61);
      for (const dx of [-0.18, 0.18]) piece(brass, x + dx, 2.15, 0.395, 0.037, 3.49, 0.046);
      for (const y of [0.55, 3.71]) piece(brass, x, y, 0.14, 0.62, 0.13, 0.62);
    }
    for (const sign of [-1, 1]) {
      const x = 3.4 * sign;
      piece(salon, x, 2.11, -0.244, 3.83, 3.34, 1, plane);
      piece(glass, x, 2.11, 0.334, 3.83, 3.34, 1, plane);
      piece(pearl, x, 0.48, 0.018, 3.81, 0.09, 0.53);
      piece(warm, x, 3.75, 0.29, 3.82, 0.062, 0.07);
      for (const offset of [-0.88, 0.88]) {
        const px = x + offset;
        const raised = offset * sign > 0;
        const base = raised ? 0.97 : 0.69;
        piece(panel, px, (base + 0.5) / 2, 0, 1.31, base - 0.5, 0.59);
        piece(brass, px, base, 0.02, 1.35, 0.066, 0.62);
        piece(flame, px, 3.64, 0.07, 0.136, 0.061, 0.136, round);
        if (central) {
          const fabric = sign === 1 ? (raised ? emerald : velvet) : raised ? navy : ruby;
          piece(brass, px, base + 0.26, 0, 0.038, 0.48, 0.038, round);
          piece(fabric, px, base + 0.24, 0.022, raised ? 0.85 : 1.08, 1, 0.49, skirt);
          piece(fabric, px, base + 1.81, 0.026, 0.33, 0.102, 0.138, ball);
          piece(brass, px, base + 0.29, 0.02, raised ? 0.487 : 0.618, 0.037, 0.283, round);
          for (let j = -3; j <= 3; j++) {
            piece(warm, px + j * 0.046, base + 1.714 + j * j * 0.013, 0.157, 0.017, 0.025, 0.012, jewel);
          }
          piece(brass, px, base + 1.5, 0.022, 0.19, 0.072, 0.11, round);
          piece(jet, px, base + 1.91, 0, 0.112, 0.19, 0.098, round);
          piece(brass, px, base + 2.02, 0, 0.12, 0.06, 0.11, round);
          piece(flame, px, base + 1.74, 0.175, 0.045, 0.083, 0.045, jewel);
        } else if (index < 0) {
          piece(jet, px, base + 0.98, 0.005, 0.547, 0.68, 0.25, ball);
          piece(jet, px, base + 1.54, 0.005, 0.225, 0.49, 0.215, round);
          for (let k = -7; k <= 7; k++) {
            piece(k % 2 ? warm : cool, px + 0.052 * k, base + 0.86 + 0.011 * k * k, 0.261, 0.039, 0.046, 0.032, jewel);
          }
          piece(raised ? emerald : ruby, px, base + 0.68, 0.26, 0.151, 0.226, 0.129, jewel);
        } else {
          const leather = raised ? ruby : jet;
          piece(trim, px, base + 0.26, 0.031, 1.04, 0.5, 0.48);
          piece(leather, px, base + 0.91, 0.04, 1.06, 0.76, 0.41);
          piece(brass, px, base + 0.97, 0.261, 1.04, 0.041, 0.041);
          piece(brass, px, base + 0.97, 0.29, 0.142, 0.15, 0.052);
          piece(leather, px, base + 1.29, 0.04, 1, 1, 1, handle);
        }
      }
      piece(upstairs, sign * 0.514, 1.94, -0.23, 0.99, 3.72, 1, plane);
      for (const dx of [0, 0.98]) piece(brass, sign * (0.04 + dx), 1.96, -0.16, 0.046, 3.77, 0.06);
      piece(brass, sign * 0.19, 1.66, 0.019, 0.044, 1.08, 0.06);
      piece(panel, sign * 0.516, 0.43, -0.16, 0.94, 0.79, 0.084);
    }
    piece(panel, 0, 3.36, 0.66, 2.98, 0.22, 1.71);
    piece(brass, 0, 3.29, 1.53, 3.01, 0.073, 0.073);
    for (let j = -5; j <= 5; j++) piece(warm, j * 0.26, 3.23, 1.43, 0.052, 0.057, 0.052, ball);

    for (const y of [5.14, 8.47, height]) {
      piece(trim, 0, y, -0.37, 11.92, 0.236, 1.44);
      piece(brass, 0, y - 0.155, 0.25, 11.85, 0.054, 0.12);
    }
    const floors = height > 14 ? 3 : 2;
    for (let level = 0; level < floors; level++) {
      const y = 6.79 + level * 3.18;
      for (let bay = -2; bay <= 2; bay++) {
        const x = bay * 2.24;
        piece(trim, x, y, -0.54, 1.72, 2.65, 0.84);
        piece(jet, x, y, -0.077, 1.48, 2.44, 0.18);
        if ((bay + level * 2 + i + 6) % 5 !== 0) piece(upstairs, x, y, 0.018, 1.27, 2.23, 1, plane);
        piece(jet, x, y, 0.054, 0.073, 2.33, 0.092);
        for (const dy of [-0.37, 0.56]) piece(jet, x, y + dy, 0.054, 1.39, 0.071, 0.092);
        piece(trim, x, y + 1.32, -0.1, 1.96, 0.136, 0.62);
        if (level === 0) {
          for (const dy of [-1.16, -0.54]) piece(jet, x, y + dy, 0.54, 2.24, 0.061, 0.082);
          for (let j = -5; j <= 5; j++) piece(jet, x + j * 0.2, y - 0.85, 0.54, 0.04, 0.66, 0.04);
          piece(trim, x, y - 1.24, 0.136, 2.24, 0.16, 1.06);
        }
      }
    }
    if (central) {
      for (const x of [-5.55, -3.36, -1.12, 1.12, 3.36, 5.55]) {
        piece(limestone, x, 8.59, 0.06, 0.351, 6.67, 0.361);
        for (const y of [5.49, 8.45, 11.68]) piece(trim, x, y, 0.06, 0.556, 0.25, 0.51);
      }
      for (const x of [-4.48, -2.24, 2.24, 4.48]) {
        piece(jet, x, 5.79, 0.584, 1.6, 0.28, 0.271);
        for (let j = 0; j < 24; j++) {
          const u = x - 0.71 + j * 0.062;
          const y = 6.01 + 0.074 * Math.sin(j * 4);
          piece(leafy, u, y, 0.597, 0.135, 0.15, 0.166, petal);
          piece(j % 4 ? ruby : pearl, u, y + 0.042 * Math.sin(j), 0.727, 0.068, 0.067, 0.072, petal);
        }
      }
    }
    for (let j = -12; j <= 12; j++) piece(trim, j * 0.465, height - 0.22, 0.028, 0.24, 0.28, 0.49);
    piece(slate, 0, height + 1, -3.31, 11.8, 2.11, 5.44);
    for (let j = -2; j <= 2; j++) {
      piece(jet, j * 2.22, height + 0.89, -0.39, 1.25, 1.64, 0.68);
      piece(upstairs, j * 2.22, height + 0.89, -0.034, 0.9, 1.21, 1, plane);
      piece(trim, j * 2.22, height + 1.71, -0.26, 1.49, 0.147, 0.76);
    }
  });
}
