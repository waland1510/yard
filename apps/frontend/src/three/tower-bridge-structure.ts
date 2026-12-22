import * as THREE from 'three';
import { paintTexture } from './canvas-textures';
import { landmarkDetails } from './landmark-details';
import { makeRng } from './rng';
import { BRIDGE_DEPTH, DECK, HALF_GAP } from './tower-bridge-ships';

export const TOWER_CENTER = 11.55;

// Project the blue uplights along the masonry, leaving warm stone around the cornices.
function granite() {
  const rng = makeRng(118);
  return paintTexture(512, 1024, (ctx) => {
    const wash = ctx.createLinearGradient(0, 0, 0, 1024);
    wash.addColorStop(0, '#ffe8ab');
    wash.addColorStop(0.19, '#b8ddff');
    wash.addColorStop(0.4, '#527dbc');
    wash.addColorStop(0.63, '#b6eafa');
    wash.addColorStop(0.76, '#4e9ee5');
    wash.addColorStop(1, '#073489');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 80; i++) {
      for (let j = -1; j < 15; j++) {
        const x = (j + (i % 2) * 0.5) * 36;
        ctx.fillStyle = `rgba(4,19,48,${rng() * 0.23})`;
        ctx.fillRect(x, i * 12.8, 36, 12.8);
        ctx.fillStyle = 'rgba(7,29,55,.42)';
        ctx.fillRect(x, i * 12.8, 36, 1.11);
        ctx.fillRect(x, i * 12.8, 1.3, 12.8);
      }
    }
    for (const x of [85, 255, 427]) {
      const glow = ctx.createRadialGradient(x, 985, 0, x, 985, 198);
      glow.addColorStop(0, '#a5faff');
      glow.addColorStop(0.45, 'rgba(77,191,255,.7)');
      glow.addColorStop(1, 'rgba(0,69,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 775, 512, 249);
    }
  });
}

export function bridgeStructure() {
  const bridge = new THREE.Group();
  bridge.position.z = -BRIDGE_DEPTH;
  const { block, cube, round, addTo } = landmarkDetails();
  const map = granite();
  const basic = (color: number) => new THREE.MeshBasicMaterial({ color });
  const lit = (r: number, g: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) });
  const graniteWall = new THREE.MeshBasicMaterial({ map });
  const slate = basic(0x09132e);
  const roof = basic(0x163455);
  const cobalt = basic(0x0649d8);
  const cornice = basic(0xb8dafa);
  const bronze = basic(0xf1b763);
  const white = lit(1.98, 2.81, 3.8);
  const cyan = lit(0.025, 1.01, 4.25);
  const blue = lit(0.014, 0.21, 3.5);
  const gold = lit(3.4, 1.43, 0.39);
  const red = lit(4, 0.015, 0.052);
  const ball = new THREE.SphereGeometry(1, 10, 8);
  const turret = new THREE.ConeGeometry(1, 1, 8);
  const hip = new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4);
  const roundWall = new THREE.CylinderGeometry(1, 1, 1, 8);
  const arch = new THREE.Shape();
  arch.moveTo(-1, 0);
  arch.lineTo(-1, 1.58);
  arch.quadraticCurveTo(-0.87, 2.45, 0, 3);
  arch.quadraticCurveTo(0.87, 2.45, 1, 1.58);
  arch.lineTo(1, 0);
  arch.closePath();
  const gothic = new THREE.ShapeGeometry(arch);

  for (const side of [-1, 1]) {
    const x = side * TOWER_CENTER;
    // Granite river piers, octagonal corner turrets and glazed Gothic openings.
    block(slate, x, 1.92, 0, 6.26, 4, 8.1);
    block(graniteWall, x, 4.33, 0, 5.82, 3.34, 7.73);
    for (const z of [-3.54, 3.54]) {
      block(roof, x, 1.58, z, 3.05, 3.2, 2.33, 0, round);
      block(cobalt, x, 3.22, z, 3.16, 0.36, 2.46, 0, round);
      block(cyan, x, 3.46, z, 3.08, 0.11, 2.41, 0, round);
      block(graniteWall, x, 4.41, z, 2.86, 1.83, 2.28, 0, round);
      block(cornice, x, 5.28, z, 2.95, 0.18, 2.37, 0, round);
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.53;
        block(white, x + 2.89 * Math.sin(a), 3.81, z + 2.23 * Math.cos(a), 0.11, 0.22, 0.11, 0, ball);
      }
    }
    block(graniteWall, x, 13.71, 0, 5.49, 16.83, 6.28);
    block(graniteWall, x, 22.4, 0, 5.82, 3.1, 6.56);
    for (const y of [5.63, 6.94, 11.75, 17.35, 20.96, 23.71, 24.08]) {
      block(slate, x, y - 0.16, 0, 5.83, 0.29, 6.64);
      block(y > 20 ? bronze : cornice, x, y, 0, 6.03, 0.155, 6.73);
    }
    block(roof, x, 25.9, 0, 4.14, 3.64, 4.42, 0, hip);
    block(bronze, x, 27.88, 0, 0.077, 2.4, 0.077);
    block(cornice, x + 0.64, 28.58, 0, 1.26, 0.72, 0.05);
    block(red, x + 0.64, 28.58, 0.036, 1.26, 0.14, 0.035);
    block(red, x + 0.51, 28.58, 0.036, 0.14, 0.72, 0.035);
    block(white, x, 29.15, 0, 0.093, 0.093, 0.093, 0, ball);
    for (const dx of [-2.44, 2.44]) {
      for (const z of [-2.92, 2.92]) {
        block(graniteWall, x + dx, 14.77, z, 0.665, 19.17, 0.656, 0, roundWall);
        for (const y of [7.19, 11.82, 17.45, 21.26, 24.14]) {
          block(cornice, x + dx, y, z, 0.738, 0.24, 0.738, 0, roundWall);
        }
        block(slate, x + dx, 24.63, z, 0.619, 0.95, 0.619, 0, roundWall);
        block(bronze, x + dx, 25.05, z, 0.74, 0.18, 0.74, 0, roundWall);
        block(roof, x + dx, 26.57, z, 0.74, 3, 0.74, 0, turret);
        block(gold, x + dx, 28.14, z, 0.071, 0.42, 0.071, 0, round);
        if (z > 0) block(cyan, x + dx, 14.56, 3.56, 0.084, 17.92, 0.066);
      }
    }
    for (let i = -2; i <= 2; i++) {
      const u = x + i * 0.81;
      block(slate, u, 22.42, 3.34, 0.45, 0.58, 1, 0, gothic);
      block(gold, u, 22.49, 3.39, 0.233, 0.42, 1, 0, gothic);
      block(slate, u, 23.08, 3.43, 0.057, 1.12, 0.061);
      for (const y of [7.66, 18.56]) {
        block(roof, u, y, 3.21, 0.226, 0.52, 1, 0, gothic);
        block(i % 2 ? gold : cyan, u, y + 0.085, 3.27, 0.14, 0.387, 1, 0, gothic);
      }
      block(cornice, u, 24.37, 3.07, 0.52, 0.47, 0.46);
    }
    for (let j = -1; j <= 1; j++) {
      const u = x + 1.27 * j;
      block(cornice, u, 12.39, 3.17, 0.685, 1.54, 1, 0, gothic);
      block(slate, u, 12.56, 3.22, 0.563, 1.387, 1, 0, gothic);
      block(gold, u, 12.81, 3.27, 0.409, 1.16, 1, 0, gothic);
      block(slate, u, 14.17, 3.29, 0.106, 3.01, 0.077);
      block(slate, u, 14.35, 3.29, 0.89, 0.098, 0.095);
      block(slate, u, 10.65, 3.21, 0.43, 0.76, 0.08);
      block(gold, u, 10.67, 3.27, 0.164, 0.48, 0.044);
    }
    // Shadowed passage through the tower at road level.
    block(slate, x - side * 2.77, 8.07, 0, 0.058, 4, 3.92);
    for (let i = -1; i <= 1; i++) {
      block(blue, x - side * 2.83, 15.09, i * 1.39, 0.12, 3.6, 0.39);
      block(cornice, x - side * 2.84, 22.39, i * 1.39, 0.11, 1.26, 0.53);
    }

    // Blue suspension chains rise to the towers, with a drop rod at each joint.
    const span = 38;
    const start = 14.24;
    const chainHeight = (u: number) => 8.29 + 12.74 * (1 - u / span) ** 2;
    for (const z of [1.97, -1.97]) {
      block(cobalt, side * (start + span / 2), DECK - 0.55, z, span, 1.1, 0.38);
      block(cyan, side * (start + span / 2), DECK - 0.92, z + 0.22, span, 0.107, 0.08);
      for (let i = 0; i < span; i++) {
        const h = chainHeight(i);
        const dh = chainHeight(i + 1) - h;
        const u = side * (start + i);
        const angle = Math.atan(side * dh);
        block(cobalt, u + side * 0.5, h + dh / 2, z, Math.hypot(1, dh) + 0.06, 0.49, 0.35, 0, cube, angle);
        block(
          cyan,
          u + side * 0.5,
          h + 0.19 + dh / 2,
          z + 0.19,
          Math.hypot(1, dh) + 0.05,
          0.126,
          0.065,
          0,
          cube,
          angle
        );
        block(i % 2 ? white : blue, u, h + 0.37, z, 0.102, 0.102, 0.102, 0, ball);
        if (i % 2 === 0) block(blue, u, (h + DECK) / 2, z, 0.102, h - DECK, 0.11);
        if (i % 3 === 0) block(gold, u, DECK + 0.44, z, 0.088, 0.088, 0.088, 0, ball);
      }
    }
    block(slate, side * (start + span / 2), DECK - 0.08, 0, span, 0.22, 4.13);
    block(roof, side * 48, 3, 0, 8.69, 6, 6);
    block(graniteWall, side * 48, 8.02, 0, 4.64, 4, 5);
    for (const dx of [-1.76, 1.76]) block(roof, side * 48 + dx, 11.73, 1.92, 0.96, 4.7, 0.96, 0, turret);
  }
  // Twin high-level walkways with an illuminated lattice and a central medallion.
  for (const z of [2.02, -2.02]) {
    block(slate, 0, 19.58, z, 18, 2.48, 0.78);
    for (const y of [18.32, 20.93]) {
      block(cobalt, 0, y, z, 18, 0.42, 1);
      block(cyan, 0, y, z + 0.55, 18, 0.11, 0.08);
    }
    for (let i = -8; i <= 8; i++) {
      block(blue, i, 19.58, z + 0.46, 0.104, 2.36, 0.086);
      for (const dir of [-1, 1]) block(cornice, i, 19.58, z + 0.52, 0.093, 2.51, 0.069, 0, cube, dir * 0.419);
      block(gold, i, 20.59, z + 0.6, 0.137, 0.111, 0.107);
    }
  }
  block(bronze, 0, 19.62, 2.73, 1.22, 1.22, 1, 0, new THREE.CircleGeometry(1, 32));
  block(cobalt, 0, 19.62, 2.78, 1.04, 1.04, 1, 0, new THREE.CircleGeometry(1, 32));
  block(cornice, 0, 19.62, 2.82, 0.92, 0.92, 1, 0, new THREE.CircleGeometry(1, 32));
  const crimson = basic(0xc20f2e);
  block(crimson, 0, 19.62, 2.89, 0.196, 1.74, 0.07);
  block(crimson, 0, 19.62, 2.89, 1.74, 0.196, 0.07);
  addTo(bridge);

  const leaves = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.name = 'bascule';
    pivot.position.set(side * HALF_GAP, DECK, 0);
    const parts = landmarkDetails();
    const centre = (-side * HALF_GAP) / 2;
    parts.block(slate, centre, -0.16, 0, HALF_GAP, 0.31, 4.26);
    for (const z of [-2.12, 2.12]) {
      parts.block(cobalt, centre, -0.56, z, HALF_GAP, 1.09, 0.19);
      parts.block(cyan, centre, -0.99, z + 0.115, HALF_GAP, 0.138, 0.061);
      parts.block(cornice, centre, 0.65, z, HALF_GAP, 0.074, 0.079);
      for (let i = 0; i <= 10; i++) {
        const x = (-side * i * HALF_GAP) / 10;
        parts.block(cornice, x, 0.31, z, 0.048, 0.68, 0.065);
        parts.block(blue, x, -0.55, z + 0.14, 0.103, 1.16, 0.06, 0, parts.cube, (i % 2 ? 1 : -1) * 0.55);
        if (i % 2 === 0) parts.block(i === 10 ? red : gold, x, 0.72, z, 0.102, 0.106, 0.105, 0, ball);
      }
    }
    parts.addTo(pivot);
    bridge.add(pivot);
    return pivot;
  });
  return { bridge, map, leaves };
}
