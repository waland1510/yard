import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { brickwork } from './baker-textures';
import { makePavingTexture, makeTextTexture } from './canvas-textures';
import { markLamp } from './lamp-light';
import type { landmarkDetails } from './landmark-details';
import { towpathMural } from './mile-end-art';
import { BANK } from './mile-end-canal';
import { vertexShader } from './night-shaders';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';

interface Canal {
  details: ReturnType<typeof landmarkDetails>;
  boats: readonly THREE.Object3D[];
  yaw: number;
  textures: THREE.Texture[];
}

function lowSun() {
  const sun = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader,
      fragmentShader: `
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - .5) * 44.;
        float r = length(p);
        float haze = 1. - smoothstep(-4., 3.4, p.y);
        float heart = sqrt(max(0., 1. - r * r / 9.6));
        vec3 light = mix(vec3(1.9, .5, .08), vec3(4.6, 2.7, .9), heart);
        light *= (1. - smoothstep(2.85, 3.1, r)) * (1. - .62 * haze);
        light += vec3(1., .36, .1) * (.9 * exp(-.42 * r) + .28 * exp(-.13 * r)) * (1. - smoothstep(12., 22., r));
        gl_FragColor = vec4(light, 1.);
      }`,
    })
  );
  sun.name = 'low-sun';
  sun.position.set(-2.9, 18, -74);
  sun.renderOrder = -1;
  return sun;
}

export function plainCanal(group: THREE.Group, { details, boats, yaw, textures }: Canal) {
  const { block, round, cube } = details;
  const rng = makeRng(111);
  group.add(lowSun());
  const plane = new THREE.PlaneGeometry();
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const leaf = new THREE.IcosahedronGeometry(1, 0);
  const bricks = brickwork();
  bricks.wrapS = bricks.wrapT = THREE.RepeatWrapping;
  bricks.repeat.set(2.8, 2.2);
  const halo = lampHalo();
  textures.push(bricks, halo);
  const glow = new THREE.MeshBasicMaterial({
    map: halo,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const paint = (map: THREE.Texture) => {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map });
  };
  const brick = new THREE.MeshStandardMaterial({
    map: bricks,
    emissiveMap: bricks,
    emissive: 0x9c5553,
    bumpMap: bricks,
    bumpScale: 0.055,
  });
  const solid = (color: number) => new THREE.MeshBasicMaterial({ color });
  const towpath = new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0x785459, roughness: 0.42 });
  const iron = solid(0x19152c);
  const slate = solid(0x242344);
  const twilight = solid(0x3d3966);
  const stone = new THREE.MeshStandardMaterial({ color: 0xbe8b73, emissive: 0x441f20 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xffdda3, emissive: 0x754324 });
  const foliage = solid(0x10343c);
  const sage = solid(0x346252);
  const amber = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.7, 0.85, 0.16) });
  const gold = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.5, 2.21, 0.52) });
  const cool = solid(0x68baca);
  const rose = solid(0xeb4269);

  const lines = boats.map((boat) => {
    const side = Math.sign(boat.position.x);
    const cleat = new THREE.Vector3(side * 0.79, 1, 4.86).applyQuaternion(boat.quaternion).add(boat.position);
    const post = new THREE.Vector3(side * 6.58, 0.86, -18);
    const middle = cleat.clone().lerp(post, 0.5);
    middle.y -= 0.32;
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(cleat, middle, post), 10, 0.029, 5);
  });
  block(cream, 0, 0, 0, 1, 1, 1, 0, mergeGeometries(lines));

  for (const z of [-64, -53]) {
    for (let x = -39; x < 42; ) {
      const w = 2.8 + rng() * 4.1;
      const h = 5 + rng() * 7 + (Math.abs(x) > 6 && z === -64 ? rng() * 15 : 0);
      const mat = z === -64 ? twilight : slate;
      block(mat, x, h / 2, z, w, h, 4);
      block(mat, x + 0.4, h + 0.46, z, w * 0.64, 1, 3);
      for (let y = 1; y < h - 0.4; y += 1.03) {
        for (let u = 0.4; u < w - 0.3; u += 0.72) {
          if (rng() < 0.52) continue;
          block(rng() < 0.74 ? amber : cool, x - w / 2 + u, y, z + 2.03, 0.34, 0.47, 0.05);
        }
      }
      x += w + 0.58;
    }
  }
  const ring = new THREE.TorusGeometry(6.2, 0.103, 6, 48).rotateX(Math.PI / 2);
  for (const y of [7, 12, 17, 21.7, 22.3]) block(slate, 12, y, -46, 1, 1, 1, 0, ring);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const middle = a + Math.PI / 16;
    const x = 12 + 6.2 * Math.sin(a);
    const z = -46 + 6.2 * Math.cos(a);
    block(slate, x, 11.3, z, 0.18, 22.6, 0.18);
    for (const y of [9.5, 14.5, 19.5]) {
      for (const dir of [-1, 1]) {
        block(
          slate,
          12 + 6.08 * Math.sin(middle),
          y,
          -46 + 6.08 * Math.cos(middle),
          0.055,
          5.52,
          0.055,
          middle,
          cube,
          dir * 0.45
        );
      }
    }
  }

  function lantern(x: number, base: number, z: number, height: number) {
    const y = base + height;
    block(iron, x, base + height / 2, z, 0.067, height, 0.067, 0, round);
    block(iron, x, y - 0.36, z, 0.245, 0.09, 0.245, 0, round);
    block(gold, x, y, z, 0.32, 0.65, 0.32);
    block(iron, x, y + 0.35, z, 0.31, 0.11, 0.31, 0, round);
    block(iron, x, y + 0.45, z, 0.16, 0.15, 0.16, 0, round);
    block(glow, x, y, z + 0.23, 3.9, 3.9, 1, 0, plane);
  }

  const arch = new THREE.Shape();
  arch.moveTo(-15, 0);
  arch.lineTo(-BANK, 0);
  arch.absellipse(0, 1.16, BANK, 3.52, Math.PI, 0, true, 0);
  arch.lineTo(BANK, 0);
  arch.lineTo(15, 0);
  arch.lineTo(15, 6.96);
  arch.lineTo(-15, 6.96);
  arch.closePath();
  const masonry = new THREE.ExtrudeGeometry(arch, { depth: 5, bevelEnabled: false, curveSegments: 32 });
  const uv = masonry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.08, uv.getY(i) * 0.11);
  block(brick, 0, 0, -40, 1, 1, 1, 0, masonry);
  for (let i = 0; i <= 38; i++) {
    const a = (i * Math.PI) / 38;
    const angle = Math.atan2(-3.77 * Math.cos(a), 6.55 * Math.sin(a));
    const length = (Math.hypot(6.55 * Math.sin(a), 3.77 * Math.cos(a)) * Math.PI) / 39;
    block(
      i === 19 ? cream : stone,
      6.55 * Math.cos(a),
      1.16 + 3.77 * Math.sin(a),
      -34.91,
      length,
      i === 19 ? 0.81 : 0.5,
      0.27,
      0,
      cube,
      angle
    );
    if (i % 2 === 0)
      block(amber, BANK * Math.cos(a), 1.16 + 3.52 * Math.sin(a), -34.76, 0.075, 0.075, 0.075, 0, sphere);
  }
  const plaque = paint(
    makeTextTexture('REGENT’S CANAL', {
      width: 1024,
      height: 128,
      fontPx: 96,
      bg: '#122236',
      fg: '#ffe2ac',
      border: '#dea565',
    })
  );
  block(plaque, 0, 5.96, -34.81, 8.5, 1.06, 1, 0, plane);
  block(stone, 0, 6.86, -35, 29, 0.26, 0.63);
  for (let i = -30; i <= 30; i++) block(iron, i * 0.45, 7.5, -34.94, 0.06, 1.1, 0.07);
  for (const y of [7.3, 8.01]) block(iron, 0, y, -34.94, 27.2, 0.084, 0.085);
  for (const x of [-5, 5]) lantern(x, 7, -34.93, 2.64);

  const lightPool = new THREE.PlaneGeometry().rotateX(-Math.PI / 2);
  const tyre = new THREE.TorusGeometry(0.44, 0.041, 6, 28);
  const planting = makeRng(311);
  const chimney = new THREE.CylinderGeometry(0.78, 1.38, 1, 24);
  for (const side of [-1, 1]) {
    block(slate, side * 7.95, 0.22, -39.1, 3.3, 0.44, 40);
    block(stone, side * 6.56, 0.24, -18.36, 0.52, 0.48, 2.18);
    block(stone, side * 3.15, 0.14, -14.1, 9, 0.28, 0.29, side * yaw);
    for (const y of [0.46, 1.1]) block(iron, side * 3.15, y, -14.1, 9, 0.071, 0.084, side * yaw);
    for (let j = 0; j <= 10; j++) {
      const x = j * 0.63;
      block(iron, side * x, 0.69, -10.95 - x, 0.048, 0.91, 0.048);
      if (j % 5 === 0) {
        block(iron, side * x, 0.68, -10.95 - x, 0.146, 1, 0.146);
        block(cream, side * x, 1.23, -10.95 - x, 0.085, 0.1, 0.085, 0, round);
      }
    }
    for (let i = 0; i < 14; i++) {
      block(towpath, side * 8.16, 0.446, -20.65 - i * 2.72, 2.72, 0.03, 2.72);
    }
    for (let step = 0; step < 3; step++) {
      block(stone, side * 8.16, 0.08 + step * 0.065, -18.36 - step * 0.36, 2.72, 0.16 + step * 0.13, 0.36);
    }
    block(brick, side * 13.32, 0.48, -25.71, 10.67, 0.96, 1.23, side * yaw);
    block(stone, side * 13.32, 0.99, -25.71, 10.84, 0.13, 1.33, side * yaw);
    for (let i = 0; i < 108; i++) {
      const x = 9.59 + planting() * 7.35;
      const z = -12.36 - x + planting() - 0.5;
      const y = 1.2 + planting() * 0.44;
      block(i % 3 ? sage : foliage, side * x, y, z, 0.37, 0.49, 0.4, i, leaf);
      block(i % 4 ? rose : cream, side * x, y + 0.34, z + 0.14, 0.103, 0.12, 0.11, 0, leaf);
    }
    const bike = side * 8.41;
    const paintwork = side === 1 ? cool : rose;
    for (const dx of [-0.71, 0.71]) {
      block(iron, bike + dx, 0.942, -22.15, 1, 1, 1, 0, tyre);
      block(stone, bike + dx, 0.942, -22.15, 0.895, 0.895, 0.895, 0, tyre);
      for (let i = 0; i < 6; i++) block(iron, bike + dx, 0.942, -22.15, 0.82, 0.015, 0.014, 0, cube, (i * Math.PI) / 6);
    }
    block(paintwork, bike - 0.355, 0.94, -22.1, 0.71, 0.07, 0.065);
    block(paintwork, bike - 0.49, 1.28, -22.1, 0.82, 0.067, 0.065, 0, cube, 0.99);
    block(paintwork, bike - 0.157, 1.36, -22.1, 1.02, 0.077, 0.065, 0, cube, 1.91);
    block(paintwork, bike + 0.097, 1.62, -22.1, 0.758, 0.064, 0.065);
    block(paintwork, bike + 0.23, 1.28, -22.1, 0.85, 0.064, 0.065, 0, cube, 0.97);
    block(iron, bike + 0.56, 1.41, -22.1, 1.04, 0.072, 0.07, 0, cube, 1.88);
    block(iron, bike + 0.41, 1.9, -22.1, 0.32, 0.067, 0.48);
    block(iron, bike - 0.31, 1.84, -22.1, 0.4, 0.105, 0.26);
    block(iron, side * 8.82, 14.34, -28.47, 0.082, 0.082, 4.98);
    block(iron, side * 8.82, 13.64, -30.71, 0.13, 1.63, 0.13);
    block(iron, side * 8.82, 13.37, -28.47, 5.37, 0.088, 0.082, Math.PI / 2, cube, -0.38);
    for (let i = 0; i < 32; i++) {
      const z = -18 - i * 1.22;
      block(stone, side * 6.57, 0.5, z, 0.54, 0.17, 1.196);
      if (i % 4 === 0) {
        block(iron, side * 6.58, 0.77, z, 0.11, 0.39, 0.11, 0, round);
        block(cream, side * 6.58, 0.98, z, 0.154, 0.073, 0.154, 0, round);
      }
    }
    for (const d of [21, 29, 42, 50]) {
      lantern(side * 7.05, 0.44, -d, 3.41);
      markLamp(
        group,
        { colour: 0xffb866, intensity: 0.8, reach: 10, hooded: true },
        { x: side * 7.05, y: 3.85, z: -d }
      );
      block(glow, side * 7.8, 0.47, -d, 3, 5, 1, 0, lightPool);
    }
    const x = side * 13.24;
    block(brick, x, 6.64, -36.1, 12.94, 13.28, 11);
    block(paint(towpathMural(side < 0)), x, 5.01, -30.55, 12.37, 7.81, 1, 0, plane);
    for (const y of [1, 9.08, 12.99, 13.39]) block(stone, x, y, -30.51, 13.06, 0.19, 0.36);
    for (let i = -2; i <= 2; i++) {
      const wx = x + 2.42 * i;
      block(iron, wx, 11, -30.55, 1.96, 2.94, 0.2);
      for (let col = -1; col <= 1; col++) {
        for (let row = -1; row <= 1; row++) {
          block(
            i === side ? slate : rng() < 0.82 ? amber : gold,
            wx + col * 0.575,
            11 + row * 0.91,
            -30.41,
            0.49,
            0.83,
            0.05
          );
        }
      }
      block(cream, wx, 9.49, -30.36, 2.08, 0.17, 0.42);
    }
    const stackX = side * (side < 0 ? 12.7 : 18);
    const stackH = side < 0 ? 24 : 18.6;
    block(brick, stackX, stackH / 2, -37, 1, stackH, 1, 0, chimney);
    for (const offset of [0.3, 1.1, 2.7]) block(stone, stackX, stackH - offset, -37, 0.926, 0.29, 0.926, 0, round);
    for (let i = 0; i < 4; i++) {
      const wx = side * (21.7 + i * 6.4);
      const depth = 36 + i * 6.4;
      const h = 9 + rng() * 11;
      block(brick, wx, h / 2, -depth, 6.3, h, 6.3, side * yaw);
      block(iron, wx, h, -depth, 6.6, 0.37, 6.6, side * yaw);
      for (let y = 2; y < h - 1; y += 3.2) {
        for (let j = -1; j <= 1; j++) {
          block(
            rng() > 0.38 ? amber : slate,
            wx + side * (2.26 + j * 1.24),
            y,
            -depth + 2.26 - j * 1.24,
            1.22,
            1.81,
            0.09,
            side * yaw
          );
        }
      }
    }
  }
  for (let i = -18; i <= 18; i++) {
    const x = i * 0.49;
    const y = 11.71 + 0.034 * x * x;
    block(iron, x, y, -26, 0.59, 0.038, 0.04, 0, cube, Math.atan(0.068 * x));
    if (i % 2 === 0) {
      block(iron, x, y - 0.13, -26, 0.05, 0.27, 0.05);
      block(i % 6 === 0 ? rose : gold, x, y - 0.32, -26, 0.115, 0.16, 0.115, 0, sphere);
      block(glow, x, y - 0.32, -25.83, 1.35, 1.35, 1, 0, plane);
    }
  }
}
