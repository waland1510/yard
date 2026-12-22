import * as THREE from 'three';
import { brickwork } from './baker-textures';
import { makePavingTexture } from './canvas-textures';
import { disposeLandmark } from './dispose-landmark';
import { landmarkDetails } from './landmark-details';
import { fanlight, gildedSign, lanternReflections } from './piazza-art';
import { piazzaShow } from './piazza-show';
import { makeRng } from './rng';
import { lampHalo, stationClock } from './station-textures';
import { streetCrowd } from './street-crowd';

export function buildCoventGarden() {
  const group = new THREE.Group();
  group.name = 'covent-garden';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { block, addTo, cube, round } = landmarkDetails();
  const rng = makeRng(88);
  const brick = brickwork();
  brick.wrapS = brick.wrapT = THREE.RepeatWrapping;
  brick.repeat.set(2, 3);
  const textures: THREE.Texture[] = [brick];
  function mapped(map: THREE.Texture, gain = 1) {
    textures.push(map);
    return new THREE.MeshBasicMaterial({ map, color: new THREE.Color(gain, gain, gain) });
  }
  const paint = (color: number, emissiveIntensity = 0.12) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity, roughness: 0.52 });
  const wall = new THREE.MeshStandardMaterial({
    map: brick,
    bumpMap: brick,
    bumpScale: 0.04,
    color: 0xd9846b,
    emissive: 0x431a25,
    emissiveMap: brick,
  });
  const stone = paint(0xe2b990);
  const limestone = paint(0xffe2b7);
  const iron = paint(0x093c39);
  const green = paint(0x096154);
  const dark = paint(0x191728);
  const gold = paint(0xebaf50, 0.36);
  const wood = paint(0x83412a);
  const wine = paint(0x972748);
  const leaf = paint(0x185337);
  const blooms = [paint(0xff4775, 0.33), paint(0xff929a, 0.25), limestone, paint(0xa755c7, 0.28)];
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.35, 1.01, 0.28) });
  const honey = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.47, 0.414, 0.127) });
  const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.38, 1.04, 0.239) });
  const halo = lampHalo();
  textures.push(halo);
  // Billboards cast rectangular ambient occlusion on the sky in high quality.
  // Point sprites share the glow map without entering the opaque normal pass.
  const glows = new Map<number, number[]>();
  function glow(x: number, y: number, z: number, size: number) {
    const positions = glows.get(size) ?? [];
    positions.push(x, y, z);
    glows.set(size, positions);
  }
  const plane = new THREE.PlaneGeometry();
  const disc = new THREE.CircleGeometry(1, 48);
  const globe = new THREE.SphereGeometry(1, 12, 8);
  const arch = new THREE.TorusGeometry(1, 0.026, 8, 56, Math.PI);
  const rim = new THREE.TorusGeometry(1, 0.055, 6, 36);
  const glass = mapped(fanlight(), 1.17);
  glass.alphaTest = 0.5;
  const lanternGlass = new THREE.CylinderGeometry(0.87, 0.64, 1, 6);
  const cap = new THREE.CylinderGeometry(0.18, 1, 1, 6);
  function lantern(x: number, y: number, z: number, size: number) {
    const r = size * 0.305;
    block(flame, x, y, z, r, 0.628 * size, r, 0, lanternGlass);
    block(iron, x, y + size * 0.422, z, r * 1.19, size * 0.238, r * 1.19, 0, cap);
    block(gold, x, y + size * 0.294, z, r, 0.053 * size, r, 0, round);
    block(iron, x, y - size * 0.347, z, r * 0.84, 0.103 * size, r * 0.84, 0, round);
    block(gold, x, y - size * 0.433, z, r * 0.28, r * 0.29, r * 0.28, 0, globe);
    for (const s of [-1, 1])
      block(iron, x + s * r * 0.675, y, z + r * 0.327, 0.033 * size, 0.681 * size, 0.036 * size, 0, cube, -s * 0.113);
    glow(x, y, z + r, 4.67 * size);
  }

  // Rows of tall sash windows and chimney pots close the far end of the piazza.
  for (let i = -5; i <= 5; i++) {
    const x = i * 7.32;
    const h = 11.25 + rng() * 4.14;
    block(wall, x, h / 2, -34, 7.32, h, 6);
    block(dark, x, h, -34, 7.58, 0.38, 6.56);
    block(stone, x, h - 0.39, -30.9, 7.38, 0.167, 0.3);
    block(wall, x - 2.24, h + 0.68, -33, 1.33, 1.54, 1.4);
    for (const dx of [-2.55, -1.92]) block(wood, x + dx, h + 1.53, -33, 0.23, 0.65, 0.23, 0, round);
    for (let row = 0; row < 4; row++) {
      const y = h - 2.18 - row * 2.87;
      if (y < 0.9) continue;
      for (const dx of [-2.32, 0, 2.32]) {
        const u = x + dx;
        block(dark, u, y, -30.93, 1.55, 2.19, 0.21);
        block(rng() > 0.49 ? honey : dark, u, y, -30.797, 1.29, 1.96, 0.06);
        block(dark, u, y, -30.741, 0.079, 2, 0.051);
        block(dark, u, y, -30.741, 1.34, 0.089, 0.051);
        block(stone, u, y - 1.11, -30.781, 1.68, 0.128, 0.427);
      }
    }
  }

  // The vaulted iron and glass roof extends back through the open nave.
  const radius = 5.63;
  const spring = 6.39;
  const roof = new THREE.CylinderGeometry(radius, radius, 10.4, 48, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  const skylight = paint(0x396362);
  skylight.side = THREE.DoubleSide;
  block(skylight, 0, spring, -25.36, 1, 1, 1, 0, roof);
  for (const z of [-30.5, -27.9, -25.3, -22.7, -20.1]) {
    block(iron, 0, spring, z, radius, radius, 6.6, 0, arch);
    for (const s of [-1, 1]) {
      block(iron, s * radius, 3.19, z, 0.18, 6.39, 0.18, 0, round);
      block(gold, s * radius, 4.88, z, 0.26, 0.127, 0.26, 0, round);
      block(iron, s * 4.83, 4.458, z, 2.49, 0.154, 0.164, 0, cube, -s * 0.713);
      lantern(s * 4.72, 4.516, z, 0.62);
    }
    block(iron, 0, 5.31, z, 11.4, 0.181, 0.156);
    if (z < -21) {
      block(iron, 0, 4.75, z, 0.042, 1.19, 0.042);
      lantern(0, 3.94, z, 0.96);
    }
  }
  // Keep the passage behind the juggling arc in shadow.
  block(iron, 0, 2.93, -30.33, 11.14, 5.86, 0.24);
  for (let i = -3; i <= 3; i++) {
    const x = 1.52 * i;
    block(dark, x, 2.32, -30.18, 1.29, 4.32, 0.122);
    block(green, x, 1.14, -30.1, 1.12, 1.71, 0.06);
    block(iron, x, 3.3, -30.09, 0.086, 2.45, 0.067);
    block(iron, x, 3.78, -30.08, 1.321, 0.088, 0.057);
  }
  block(glass, 0, spring + radius / 2, -19.981, 2 * radius, radius, 1, 0, plane);
  for (let i = 0; i <= 12; i++) {
    const a = (Math.PI * i) / 12;
    block(iron, 2.82 * Math.cos(a), spring + 2.82 * Math.sin(a), -19.877, radius, 0.099, 0.14, 0, cube, a);
    block(gold, 5.36 * Math.cos(a), spring + 5.36 * Math.sin(a), -19.71, 0.091, 0.091, 0.096, 0, globe);
  }
  for (const r of [2.18, 3.93, 5.51, 5.81]) block(iron, 0, spring, -19.813, r, r, 6.23, 0, arch);
  block(iron, 0, 7.665, -19.63, 1.33, 1.33, 1, 0, disc);
  block(gold, 0, 7.665, -19.59, 1.205, 1.205, 1, 0, disc);
  block(mapped(stationClock(), 1.42), 0, 7.665, -19.56, 1.12, 1.12, 1, 0, disc);
  block(iron, 0, 5.728, -19.98, 11.61, 1.53, 0.612);
  block(mapped(gildedSign('COVENT GARDEN'), 1.52), 0, 5.728, -19.647, 11.53, 1.44, 1, 0, plane);
  block(gold, 0, 12.481, -20.1, 0.056, 1.153, 0.056, 0, round);
  block(gold, 0, 13.076, -20.1, 0.167, 0.182, 0.167, 0, globe);

  // Portland stone porticoes and recessed shops with striped canvas awnings.
  const shops = [mapped(gildedSign('APPLE MARKET'), 1.37), mapped(gildedSign('FLOWERS'), 1.25)];
  for (const s of [-1, 1]) {
    const x = s * 14.44;
    block(stone, x, 5.786, -23.47, 17.32, 1.83, 6.89);
    for (const y of [4.99, 5.33, 6.54, 6.929]) {
      block(limestone, x, y, -23.48, 17.55, 0.199, 7.47);
    }
    block(iron, x, 7.04, -23.47, 17.65, 0.142, 7.54);
    for (let i = 0; i <= 4; i++) {
      const u = s * (5.99 + i * 4.21);
      block(stone, u, 2.48, -20.22, 0.373, 4.97, 0.373, 0, round);
      for (const y of [0.31, 4.686]) {
        block(limestone, u, y, -20.22, 1.073, 0.549, 1.073);
        block(stone, u, y < 1 ? 0.653 : 4.351, -20.22, 0.498, 0.16, 0.498, 0, round);
      }
      block(stone, u, 7.49, -20.25, 0.653, 0.973, 0.73);
      block(limestone, u, 8.01, -20.25, 0.808, 0.158, 0.897);
      if (i === 4) break;
      const v = u + s * 2.105;
      for (let k = 0; k < 7; k++) {
        const rail = u + s * (k + 1) * 0.524;
        block(limestone, rail, 7.458, -20.25, 0.106, 0.91, 0.106, 0, round);
        block(stone, rail, 7.369, -20.25, 0.165, 0.263, 0.165, 0, globe);
      }
      block(limestone, v, 7.912, -20.25, 4.23, 0.181, 0.462);
      block(iron, v, 2.51, -25, 4.22, 5.02, 0.481);
      block(i % 2 ? honey : warm, v, 1.78, -24.72, 3.85, 3.28, 0.084);
      for (let j = -3; j <= 3; j++) block(iron, v + j * 0.468, 1.768, -24.637, 0.064, 3.32, 0.094);
      for (const y of [0.68, 2.57, 3.09]) block(iron, v, y, -24.632, 4.19, 0.092, 0.078);
      for (let j = -5; j <= 5; j++)
        block(j % 2 ? limestone : i % 2 ? wine : green, v + j * 0.369, 3.23, -24.09, 0.37, 0.341, 1.34);
      block(iron, v, 4.54, -20.78, 0.043, 0.98, 0.046);
      lantern(v, 3.767, -20.78, 1.15);
      if (i === 1) block(shops[s < 0 ? 0 : 1], v + s * 0.338, 5.96, -19.991, 5.73, 0.879, 1, 0, plane);
    }
  }

  // Two flower barrows and the gas lamps flanking the performers.
  for (const s of [-1, 1]) {
    const x = 6.71 * s;
    const z = -11.45;
    block(green, x, 0.919, z, 3.47, 0.56, 1.42);
    block(wood, x, 1.18, z, 3.64, 0.1, 1.56);
    block(gold, x, 0.849, z + 0.72, 3.471, 0.058, 0.043);
    for (const dx of [-1.21, 1.21]) {
      const u = x + dx;
      block(iron, u, 0.56, z + 0.78, 0.466, 0.466, 0.497, 0, rim);
      for (let i = 0; i < 6; i++) block(wood, u, 0.56, z + 0.78, 0.924, 0.033, 0.041, 0, cube, (Math.PI * i) / 6);
      block(gold, u, 0.56, z + 0.81, 0.122, 0.122, 0.084, 0, globe);
    }
    for (let j = -3; j <= 3; j++) {
      const u = x + j * 0.475;
      const y = 1.4 + 0.257 * rng();
      block(leaf, u, y, z, 0.443, 0.431, 0.583, 0, globe);
      for (const dir of [-1, 1]) {
        block(leaf, u + dir * 0.244, y + 0.24, z + 0.179, 0.107, 0.32, 0.093, 0, globe, -dir * 0.54);
        block(leaf, u + dir * 0.154, y - 0.248, z + 0.557, 0.109, 0.253, 0.085, 0, globe, dir * 0.52);
      }
      for (let n = 0; n < 22; n++) {
        const a = n * 2.39996;
        const r = Math.sqrt(n / 22);
        block(
          blooms[(j + 3 + (n % 4 ? 0 : 1)) % 4],
          u + 0.396 * Math.cos(a) * r,
          y + 0.411 * Math.sin(a) * r,
          z + 0.254 + 0.362 * Math.sqrt(1 - r * r),
          0.096,
          0.099,
          0.092,
          0,
          globe
        );
      }
    }
    const post = s * 3.71;
    const d = -8.63;
    block(iron, post, 1.838, d, 0.067, 3.61, 0.067, 0, round);
    block(iron, post, 0.665, d, 0.143, 1.22, 0.143, 0, round);
    for (const y of [0.143, 1.29, 3.36]) {
      block(gold, post, y, d, 0.157, 0.071, 0.157, 0, round);
      block(iron, post, y + 0.117, d, 0.166, 0.123, 0.166, 0, globe);
    }
    lantern(post, 3.989, d, 1.362);
    const lamp = new THREE.PointLight(0xffaf53, 30, 8.9, 1.85);
    lamp.position.set(post, 3.9, d + 0.3);
    group.add(lamp);
  }
  // Swags run from the arcade towards the viewer, framing the central clock.
  for (const s of [-1, 1]) {
    block(iron, s * 11.26, 4.67, -8.6, 0.089, 9.34, 0.089, 0, round);
    block(gold, s * 11.26, 9.41, -8.6, 0.137, 0.21, 0.137, 0, globe);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = s * (3.6 + 7.66 * t);
      const y = 8.76 - 8.2 * t * (1 - t) + 0.56 * t;
      const z = -20.1 + 11.5 * t;
      const yaw = -s * Math.atan2(11.5, 7.66);
      block(dark, x, y, z, 0.401, 0.038, 0.04, yaw, cube, Math.atan((s * (16.4 * t - 7.64)) / 13.82));
      block(flame, x, y - 0.067, z, 0.041, 0.059, 0.039, 0, globe);
      glow(x, y - 0.067, z + 0.062, 0.89);
      if (i % 7 === 4) {
        block(iron, x, y - 0.339, z, 0.023, 0.739, 0.023);
        lantern(x, y - 1.082, z, 0.886);
      }
    }
  }

  const paving = new THREE.PlaneGeometry(55, 28);
  const uv = paving.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12, uv.getY(i) * 6);
  const square = new THREE.Mesh(
    paving,
    new THREE.MeshStandardMaterial({ map: makePavingTexture(), color: 0xa38a8d, roughness: 0.446 })
  );
  square.rotation.x = -Math.PI / 2;
  square.position.set(0, 0.066, -19.38);
  square.receiveShadow = true;
  group.add(square);
  lanternReflections(group);
  const lights = Array.from(glows, ([size, positions]) => {
    const points = new THREE.BufferGeometry();
    points.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const light = new THREE.PointsMaterial({
      map: halo,
      size,
      transparent: true,
      depthWrite: false,
      opacity: 0.74,
      blending: THREE.AdditiveBlending,
    });
    group.add(new THREE.Points(points, light));
    return light;
  });
  const perform = piazzaShow(group, halo);
  const walk = streetCrowd(group, {
    seed: 88,
    count: 29,
    shopping: true,
    path: (_, lane) => ({ depth: 14.6 + lane * 1.27, slope: 0 }),
  });
  const spotlight = new THREE.PointLight(0xffd697, 12, 5.42);
  spotlight.position.set(0, 3.731, -6.61);
  group.add(spotlight);
  addTo(group);
  perform(0);
  return {
    group,
    tick(t: number, visitSeconds = t) {
      if (reduced) return;
      perform(visitSeconds);
      walk(t);
      lights.forEach((light, i) => {
        light.opacity = 0.74 + 0.075 * Math.sin(2.4 * t + i) + 0.037 * Math.cos(5.3 * t + i);
      });
    },
    dispose() {
      disposeLandmark(group, textures);
    },
  };
}
