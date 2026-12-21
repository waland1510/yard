import * as THREE from 'three';
import { brickwork, sashGlass } from './baker-textures';
import { makePavingTexture, makeTextTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { cafeAir, chalkboard, patisserie } from './marylebone-art';
import { cafeTerrace } from './marylebone-terrace';
import { makeRng } from './rng';
import { lampHalo } from './station-textures';

export function buildMarylebone() {
  const group = new THREE.Group();
  group.name = 'marylebone';
  group.rotation.y = Math.PI / 2;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rng = makeRng(3);
  const details = landmarkDetails();
  const { block, round, cube, addTo } = details;
  const air = cafeAir(group);
  const brick = brickwork();
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(2.4, 3.8);
  const glass = sashGlass();
  const textures: THREE.Texture[] = [brick, glass];
  function paint(map: THREE.Texture, intensity = 1) {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(intensity, intensity, intensity) });
  }
  const wall = (color: number) =>
    new THREE.MeshStandardMaterial({
      map: brick,
      bumpMap: brick,
      bumpScale: 0.058,
      color,
      emissiveMap: brick,
      emissive: 0x432a23,
    });
  const finish = (color: number, emissive = 0, metalness = 0.08) =>
    new THREE.MeshStandardMaterial({ color, emissive, metalness, roughness: 0.45 });
  const cream = finish(0xffe5c2, 0x43261c);
  const stone = finish(0xc1aaa1, 0x291923);
  const rose = wall(0xf8a78c);
  const soot = wall(0x968582);
  const honey = wall(0xffe5b7);
  const wood = finish(0x834129, 0x371408);
  const iron = finish(0x151526, 0x08060a, 0.44);
  const jade = finish(0x104941, 0x041b18);
  const wine = finish(0x94273a, 0x360519);
  const brass = finish(0xecaa47, 0x954b10, 0.43);
  const dark = finish(0x211935);
  const ivory = finish(0xffeacf, 0x7b4e28);
  const leaf = finish(0x224536, 0x061309);
  const basil = finish(0x517431, 0x111905);
  const flowers = [finish(0xd82952, 0x6a0a16), finish(0xff96a2, 0x732426), cream];
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.18, 0.27) });
  const light = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.08, 1.18, 0.38) });
  const glow = paint(lampHalo());
  glow.blending = THREE.AdditiveBlending;
  glow.transparent = true;
  glow.depthWrite = false;
  glow.opacity = 0.51;
  const windowLight = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(1.84, 1.22, 0.77) });
  const dim = new THREE.MeshBasicMaterial({ map: glass, color: new THREE.Color(0.45, 0.25, 0.31) });
  const cakes = paint(patisserie(), 1.44);
  const plane = new THREE.PlaneGeometry();
  const ball = new THREE.SphereGeometry(1, 10, 7);
  const sprig = new THREE.IcosahedronGeometry(1);
  const fan = new THREE.CircleGeometry(1, 36, 0, Math.PI);
  const arch = new THREE.TorusGeometry(1, 0.07, 6, 40, Math.PI);
  function blooms(x: number, y: number, z: number, w: number) {
    for (let j = 0; j < w * 10; j++) {
      const u = x - w / 2 + rng() * w,
        v = y + rng() * 0.19;
      block(j % 3 ? leaf : basil, u, v, z, 0.17, 0.21, 0.19, rng() * 3, sprig);
      block(flowers[j % 3], u, v + 0.058, z + rng() * 0.17, 0.097, 0.096, 0.092, rng() * 3, sprig);
    }
  }

  // The narrow mews breaks the terrace between the coffee shop and the bakery.
  const front = 15.4;
  const awning = new THREE.BoxGeometry(1, 0.072, 1.56).rotateX(0.295);
  const scallop = new THREE.CircleGeometry(0.5, 16, Math.PI, Math.PI);
  function cafe(x: number, mat: THREE.Material, name: string, bg: string) {
    const title = paint(
      makeTextTexture(name, {
        width: 1536,
        height: 171,
        bg,
        fg: '#ffe8aa',
        fontFamily: 'Georgia, serif',
        fontWeight: '500',
        fontPx: 128,
        border: '#cf9740',
      }),
      1.64
    );
    block(mat, x, 2.22, -15.22, 7.89, 4.34, 0.45);
    // The right-hand lamp stands in front of the bakery's first bay.
    const bakery = mat === wine;
    block(title, x + (bakery ? 1.18 : 0), 3.96, -14.943, bakery ? 5.29 : 7.68, 0.812, 1, 0, plane);
    if (bakery) {
      const roseSign = x - 2.96;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        block(ivory, roseSign + 0.14 * Math.cos(a), 3.96 + 0.14 * Math.sin(a), -14.924, 0.108, 0.108, 0.052, 0, ball);
      }
      block(brass, roseSign, 3.96, -14.85, 0.091, 0.091, 0.072, 0, ball);
    }
    for (const s of [-1, 1]) {
      const px = x + s * 2.27;
      block(cakes, px, 1.96, -14.96, 2.67, 2.56, 1, 0, plane);
      for (const dx of [-1.35, -0.45, 0.45, 1.35]) block(mat, px + dx, 1.96, -14.88, 0.071, 2.7, 0.112);
      for (const dy of [0.7, 2.67, 3.28]) block(brass, px, dy, -14.81, 2.75, 0.056, 0.058);
      for (const dx of [0.79, 3.76]) {
        block(mat, x + s * dx, 1.85, -14.87, 0.27, 3.59, 0.41);
        block(brass, x + s * dx, 1.85, -14.64, 0.043, 3.48, 0.045);
      }
      block(wood, px, 0.63, -14.61, 2.62, 0.4, 0.49);
      blooms(px, 0.88, -14.5, 2.47);
    }
    block(iron, x, 1.76, -14.94, 1.46, 3.34, 0.2);
    block(windowLight, x, 2.12, -14.826, 1.21, 2.22, 1, 0, plane);
    for (const dy of [0.58, 1, 1.93, 2.75, 3.19]) block(mat, x, dy, -14.777, 1.21, 0.09, 0.084);
    block(mat, x, 2.12, -14.77, 0.058, 2.18, 0.079);
    block(brass, x + 0.49, 1.31, -14.68, 0.049, 0.52, 0.061);
    for (let i = 0; i < 23; i++) {
      const px = x + (i - 11) * 0.342;
      const stripe = i % 2 ? ivory : mat;
      block(stripe, px, 3.33, -14.18, 0.344, 1, 1, 0, awning);
      block(stripe, px, 3.105, -13.43, 0.344, 0.42, 1, 0, scallop);
      if (i % 2 === 0) block(warm, px, 3.01, -13.68, 0.048, 0.06, 0.048, 0, ball);
    }
    const spill = new THREE.PointLight(0xffa258, 37, 9);
    spill.position.set(x, 2.5, -13.1);
    group.add(spill);
  }
  function house(x: number, z: number, mat: THREE.Material, height: number, shop = false, litChimney = false) {
    block(mat, x, height / 2, z - 3.41, 8, height, 6.82);
    block(stone, x, 0.345, z, 8, 0.68, 0.28);
    for (const y of [4.54, 8.06, height - 0.5, height]) {
      block(cream, x, y, z + 0.05, 8.04, 0.167, 0.42);
      block(stone, x, y - 0.108, z + 0.05, 8.04, 0.062, 0.32);
    }
    for (let i = -9; i <= 9; i++) block(cream, x + i * 0.407, height - 0.26, z + 0.11, 0.184, 0.226, 0.231);
    block(iron, x, height + 0.14, z - 3.14, 7.84, 0.18, 5.64);
    block(mat, x + 3.21, height + 0.74, z - 2.45, 0.99, 1.77, 1.71);
    block(stone, x + 3.21, height + 1.64, z - 2.45, 1.18, 0.22, 1.9);
    for (const dx of [-0.28, 0.28]) block(wood, x + 3.21 + dx, height + 2.09, z - 2.44, 0.191, 0.77, 0.191, 0, round);
    if (litChimney) air.steam(x + 3.21, height + 2.3, z - 2.48, 3.1, 4.3);
    for (let i = -1; i <= 1; i++) {
      const px = x + i * 2.48;
      for (const [y, h] of [
        [2.55, 2.3],
        [6.32, 2.68],
        [9.48, 1.91],
      ]) {
        if (y < 4 && (shop || i === -1)) continue;
        block(cream, px, y, z + 0.08, 1.79, h + 0.28, 0.21);
        block(iron, px, y, z + 0.203, 1.54, h, 0.071);
        const shade = rng();
        block(shade > 0.47 ? windowLight : shade > 0.17 ? dim : dark, px, y, z + 0.25, 1.41, h - 0.13, 1, 0, plane);
        for (const dx of [-0.235, 0.235]) block(cream, px + dx, y, z + 0.267, 0.038, h, 0.056);
        for (const dy of [-0.25, 0, 0.25])
          block(cream, px, y + h * dy, z + 0.267, 1.46, dy === 0 ? 0.093 : 0.044, 0.056);
        block(cream, px, y - h / 2 - 0.147, z + 0.139, 2.01, 0.171, 0.41);
        block(stone, px, y + h / 2 + 0.179, z + 0.081, 1.96, 0.203, 0.264);
        if (y === 6.32) {
          for (const dy of [4.88, 5.66]) block(iron, px, dy, z + 0.658, 2.48, 0.066, 0.075);
          for (let j = -5; j <= 5; j++) block(iron, px + j * 0.22, 5.27, z + 0.658, 0.037, 0.79, 0.042);
          block(cream, px, 4.79, z + 0.375, 2.48, 0.174, 0.96);
          if (z === -front) {
            block(iron, px, 5.28, z + 0.67, 1.84, 0.31, 0.31);
            blooms(px, 5.46, z + 0.726, 1.87);
          }
        }
      }
    }
    if (shop) return;
    // Panelled doors, brass knockers and radiating glazed fanlights.
    const door = x - 2.46;
    block(cream, door, 1.87, z + 0.116, 2.33, 3.15, 0.37);
    block(x < 0 ? wine : jade, door, 1.75, z + 0.333, 1.83, 2.77, 0.16);
    for (const dx of [-0.39, 0.39]) {
      for (const y of [1.1, 2.29]) block(iron, door + dx, y, z + 0.426, 0.61, 0.96, 0.049);
      block(cream, door + dx * 2.68, 1.85, z + 0.37, 0.107, 3, 0.107, 0, round);
    }
    block(warm, door, 3.14, z + 0.387, 0.919, 0.866, 1, 0, fan);
    block(cream, door, 3.14, z + 0.43, 0.975, 0.926, 0.91, 0, arch);
    for (let i = -3; i <= 3; i++) {
      const a = (i * Math.PI) / 8;
      block(iron, door + Math.sin(a) * 0.448, 3.14 + 0.448 * Math.cos(a), z + 0.44, 0.038, 0.91, 0.044, 0, cube, -a);
    }
    block(brass, door, 2.14, z + 0.491, 0.104, 0.117, 0.053, 0, ball);
    block(brass, door, 1.32, z + 0.49, 0.47, 0.089, 0.035);
    for (let i = 0; i < 3; i++) block(stone, door, 0.11 + i * 0.14, z + 1.21 - i * 0.34, 2.36, 0.18, 0.56);
  }
  for (const [i, x] of [-16.65, -8.65, -0.65, 11.35, 19.35].entries()) {
    house(
      x,
      -front,
      [honey, soot, cream, rose, honey][i],
      [11.78, 12.29, 11.63, 11.98, 11.58][i],
      i === 2 || i === 3,
      i === 1 || i === 2 || i === 4
    );
  }
  cafe(-0.65, jade, 'C A F É   L A R K', '#0b3731');
  cafe(11.35, wine, 'R O S E   &   R Y E', '#641e2c');
  for (let i = -1; i <= 1; i++) house(7 + i * 8, -37, i === 0 ? stone : rose, 11.61);
  for (const s of [-1, 1]) {
    block(honey, 5.35 + s * 5.41, 4.29, -29.5, 6.82, 8.58, 14.65);
    for (let i = 0; i < 6; i++) {
      const z = -17.28 - i * 3.43;
      for (const y of [2.14, 5.94]) {
        block(cream, 5.35 + s * 1.97, y, z, 1.7, 2.48, 0.19, (-s * Math.PI) / 2);
        block(i % 3 ? windowLight : dark, 5.35 + s * 1.86, y, z, 1.39, 2.28, 1, (-s * Math.PI) / 2, plane);
        block(iron, 5.35 + s * 1.81, y, z, 0.065, 2.39, 0.073);
      }
    }
  }
  // Rose climbers flank the entrance, with trails cascading over the balcony.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 92; i++) {
      const x = -0.65 + side * (3.89 + 0.13 * Math.sin(i * 0.21));
      const y = 0.5 + i * 0.094;
      block(i % 3 ? leaf : basil, x, y, -14.684, 0.145 + rng() * 0.175, 0.174, 0.149, rng() * 3, sprig);
      if (i % 4 === 0) block(flowers[i % 3], x + 0.28 * (rng() - 0.5), y, -14.554, 0.088, 0.1, 0.1, 0, sprig);
    }
    for (let i = 0; i < 29; i++) {
      const x = -0.65 + side * (3.87 - rng() * 1.42);
      const y = 4.79 - 0.36 * rng();
      block(i % 2 ? leaf : basil, x, y, -14.38, 0.167, 0.196, 0.131, 0, sprig);
      if (i % 3 === 0) block(flowers[i % 2], x, y - 0.06, -14.267, 0.078, 0.091, 0.067, 0, sprig);
    }
  }
  const pavement = new THREE.PlaneGeometry(47, 32);
  const uv = pavement.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12, uv.getY(i) * 8);
  const path = new THREE.Mesh(
    pavement,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0x867576, roughness: 0.46 })
  );
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.062, -21.33);
  path.receiveShadow = true;
  group.add(path);
  const terrace = cafeTerrace(group, details, air, {
    iron,
    jade,
    brass,
    cream,
    ivory,
    wood,
    light,
    warm,
    glow,
    wine,
    leaf,
    blooms,
    menu: paint(chalkboard(), 1.4),
  });
  addTo(group);
  return {
    group,
    tick(t: number) {
      if (reduced) return;
      air.time.value = t;
      terrace(t);
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
