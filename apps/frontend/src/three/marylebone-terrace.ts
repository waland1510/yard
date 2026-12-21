import * as THREE from 'three';
import type { landmarkDetails } from './landmark-details';
import type { cafeAir } from './marylebone-art';
import { makeRng } from './rng';

interface Finishes {
  iron: THREE.Material;
  jade: THREE.Material;
  brass: THREE.Material;
  cream: THREE.Material;
  ivory: THREE.Material;
  wood: THREE.Material;
  light: THREE.Material;
  warm: THREE.Material;
  glow: THREE.Material;
  wine: THREE.Material;
  leaf: THREE.Material;
  blooms: (x: number, y: number, z: number, width: number) => void;
  menu: THREE.Material;
}

export function cafeTerrace(
  group: THREE.Group,
  details: ReturnType<typeof landmarkDetails>,
  air: ReturnType<typeof cafeAir>,
  finishes: Finishes
) {
  const { block, round, cube } = details;
  const { iron, jade, brass, cream, ivory, wood, light, warm, glow, wine, leaf, blooms, menu } = finishes;
  const plane = new THREE.PlaneGeometry();
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const globe = new THREE.SphereGeometry(1, 20, 16);
  const cone = new THREE.CylinderGeometry(0.13, 1, 1, 12);
  const loop = new THREE.TorusGeometry(1, 0.087, 8, 32);
  const saucer = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2);
  const shadow = new THREE.MeshBasicMaterial({ color: 0x1d0e28, transparent: true, opacity: 0.43, depthWrite: false });

  const rng = makeRng(303);
  const crown = new THREE.IcosahedronGeometry(1);
  const foliage = [
    leaf,
    new THREE.MeshStandardMaterial({ color: 0x3e5540 }),
    new THREE.MeshStandardMaterial({ color: 0x5b5723 }),
  ];
  for (const s of [-1, 1]) {
    const trunk = s * 10.9;
    block(wood, trunk, 2.73, -10.28, 0.215, 5.36, 0.215, 0, round);
    for (const side of [-1, 1])
      block(wood, trunk + side * 0.65, 4.39, -10.28, 0.11, 2.94, 0.11, 0, round, -side * 0.47);
    for (let j = 0; j < 117; j++) {
      const a = rng() * Math.PI * 2,
        r = 2.84 * Math.sqrt(rng());
      const px = trunk + r * Math.cos(a),
        py = 6.1 + 2 * rng(),
        pz = -10.28 + r * Math.sin(a);
      block(foliage[j % 3], px, py, pz, 0.78, 0.82, 0.85, a, crown);
      if (j % 4 === 0) block(warm, px, py - 0.46, pz + 0.77, 0.034, 0.034, 0.034, 0, sphere);
    }
    const x = s * 5.49;
    const z = -8.4;
    block(iron, x, 1.96, z, 0.079, 3.83, 0.079, 0, round);
    block(iron, x, 0.54, z, 0.187, 0.98, 0.187, 0, round);
    for (const [y, r] of [
      [0.21, 0.27],
      [1.04, 0.21],
      [1.21, 0.13],
      [3.33, 0.13],
      [3.62, 0.28],
    ]) {
      block(brass, x, y, z, r, 0.102, r, 0, round);
    }
    for (const j of [-1, 1]) {
      block(iron, x + j * 0.293, 3.39, z, 0.048, 0.86, 0.048, 0, round, -j * 0.77);
      block(brass, x + j * 0.59, 3.73, z, 0.188, 0.133, 0.188, 0, round);
      block(light, x + j * 0.59, 4.02, z, 0.238, 0.312, 0.238, 0, globe);
      block(iron, x + j * 0.59, 4.31, z, 0.201, 0.158, 0.201, 0, cone);
      block(glow, x + j * 0.59, 4.04, z + 0.253, 2.38, 2.38, 1, 0, plane);
    }
    block(light, x, 4.28, z, 0.332, 0.452, 0.332, 0, globe);
    block(iron, x, 4.69, z, 0.282, 0.202, 0.282, 0, cone);
    block(brass, x, 4.88, z, 0.089, 0.123, 0.089, 0, sphere);
    block(glow, x, 4.25, z + 0.36, 3.39, 3.39, 1, 0, plane);
    const lantern = new THREE.PointLight(0xffab5b, 25, 10);
    lantern.position.set(x, 3.96, z);
    group.add(lantern);
    for (const offset of [0, 3.8, 7.6]) {
      const px = s * (7.81 + offset);
      block(jade, px, 0.414, -8.31, 3.6, 0.68, 0.73);
      block(brass, px, 0.744, -8.31, 3.68, 0.067, 0.801);
      blooms(px, 0.84, -8.34, 3.47);
    }
  }

  // Strings of exposed bulbs over the tables, hung from the first-floor balconies.
  function festoon(from: THREE.Vector3, to: THREE.Vector3, count: number) {
    const pos = new THREE.Vector3();
    const last = from.clone();
    for (let i = 1; i <= count; i++) {
      const u = i / count;
      pos.lerpVectors(from, to, u);
      pos.y -= 0.48 * Math.sin(Math.PI * u);
      const dx = pos.x - last.x,
        dz = pos.z - last.z;
      const yaw = Math.atan2(-dz, dx);
      const tilt = Math.atan2(pos.y - last.y, Math.hypot(dx, dz));
      block(
        iron,
        (pos.x + last.x) / 2,
        (pos.y + last.y) / 2,
        (pos.z + last.z) / 2,
        pos.distanceTo(last) + 0.01,
        0.017,
        0.017,
        yaw,
        cube,
        tilt
      );
      last.copy(pos);
      block(iron, pos.x, pos.y - 0.059, pos.z, 0.032, 0.133, 0.032, 0, round);
      block(warm, pos.x, pos.y - 0.164, pos.z, 0.063, 0.083, 0.063, 0, sphere);
      block(glow, pos.x, pos.y - 0.17, pos.z + 0.097, 0.697, 0.697, 1, 0, plane);
    }
  }
  for (const side of [-1, 1]) {
    const pole = new THREE.Vector3(side * 5.49, 3.64, -8.4);
    festoon(pole, new THREE.Vector3(-0.65, 5.58, -14.74), 15);
    festoon(pole, new THREE.Vector3(side * 14.41, 5.64, -14.81), 19);
  }
  for (const z of [-16, -22, -28]) festoon(new THREE.Vector3(3.3, 5, z), new THREE.Vector3(7.4, 5, z), 11);

  // Bistro seating and little pools of candlelight.
  const candle = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.9, 1.48, 0.29) });
  const diners: THREE.Group[] = [];
  const skin = [0xe5a479, 0x95583f, 0xb57152, 0xeaba8e].map((color) => new THREE.MeshStandardMaterial({ color }));
  function table(x: number, z: number, seated: boolean) {
    block(shadow, x, 0.071, z, 1.54, 1, 0.72, 0, saucer);
    block(iron, x, 0.49, z, 0.058, 0.81, 0.058, 0, round);
    block(iron, x, 0.16, z, 0.274, 0.118, 0.274, 0, round);
    block(brass, x, 0.89, z, 0.57, 0.086, 0.57, 0, round);
    block(cream, x, 0.944, z, 0.561, 0.047, 0.561, 0, round);
    block(wood, x, 1.09, z - 0.2, 0.114, 0.237, 0.114, 0, round);
    block(candle, x, 1.236, z - 0.2, 0.048, 0.128, 0.048, 0, sphere);
    block(glow, x, 1.217, z - 0.09, 0.96, 0.96, 1, 0, plane);
    for (const side of [-1, 1]) {
      const cx = x + side * 0.91;
      block(iron, cx, 0.31, z, 0.038, 0.594, 0.038, 0, round);
      block(wood, cx, 0.58, z, 0.307, 0.082, 0.307, 0, round);
      block(wood, cx + side * 0.29, 1.14, z, 0.317, 0.363, 0.308, Math.PI / 2, loop);
      for (const j of [-1, 1]) {
        block(iron, cx + side * 0.278, 0.86, z + j * 0.182, 0.034, 0.613, 0.034, 0, round);
        for (const k of [-1, 1])
          block(iron, cx + k * 0.19, 0.32, z + j * 0.166, 0.027, 0.56, 0.027, 0, round, -k * 0.166);
      }
      const cup = x + 0.326 * side;
      block(ivory, cup, 0.993, z + 0.096, 0.174, 0.026, 0.174, 0, round);
      block(ivory, cup, 1.076, z + 0.096, 0.109, 0.159, 0.109, 0, round);
      block(wood, cup, 1.159, z + 0.096, 0.094, 0.011, 0.094, 0, round);
      block(cream, cup + side * 0.107, 1.084, z + 0.096, 0.063, 0.057, 0.086, 0, loop);
      air.steam(cup, 1.155, z + 0.096, 0.51, 0.71);
      if (!seated) continue;
      const i = diners.length;
      const coat = [wine, jade, iron, wood][i];
      block(coat, cx, 0.971, z, 0.21, 0.705, 0.255, 0, round, side * 0.14);
      const head = new THREE.Group();
      head.position.set(cx - side * 0.063, 1.498, z);
      for (const [mat, dy] of [
        [skin[i], 0],
        [i === 0 ? iron : wood, 0.107],
      ] as const) {
        const mesh = new THREE.Mesh(globe, mat);
        mesh.position.set(dy === 0 ? 0 : side * 0.043, dy, 0);
        mesh.scale.set(0.164, dy === 0 ? 0.207 : 0.152, 0.17);
        head.add(mesh);
      }
      head.name = 'cafe-guest';
      group.add(head);
      diners.push(head);
      for (const j of [-1, 1]) {
        block(iron, cx - side * 0.195, 0.671, z + j * 0.114, 0.093, 0.406, 0.099, 0, round, Math.PI / 2);
        block(iron, cx - side * 0.396, 0.393, z + j * 0.114, 0.077, 0.575, 0.08, 0, round);
        block(coat, cx - side * 0.21, 1.083, z + j * 0.202, 0.071, 0.488, 0.071, 0, round, -side * 0.848);
        block(skin[i], cx - side * 0.411, 0.977, z + j * 0.205, 0.079, 0.077, 0.078, 0, sphere);
      }
    }
  }
  table(-2.44, -12.05, true);
  table(1.24, -10.41, false);
  table(10.86, -11.92, true);

  // A curled-up tabby occupies the empty chair nearest the mews.
  const fur = new THREE.MeshStandardMaterial({ color: 0xd27829, emissive: 0x53210a });
  block(fur, 2.15, 0.77, -10.41, 0.263, 0.166, 0.209, 0, sphere);
  block(fur, 2.025, 0.914, -10.29, 0.144, 0.138, 0.123, 0, sphere);
  const ear = new THREE.ConeGeometry(1, 1, 5);
  for (const side of [-1, 1]) {
    block(fur, 2.025 + side * 0.087, 1.04, -10.29, 0.067, 0.151, 0.063, 0, ear, -side * 0.31);
    block(iron, 2.025 + side * 0.057, 0.928, -10.179, 0.046, 0.014, 0.018, 0, sphere);
    block(ivory, 2.026 + side * 0.061, 0.772, -10.176, 0.074, 0.046, 0.069, 0, sphere);
  }
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.038, 8, 18, 1.94).translate(-0.165, 0, 0), fur);
  tail.position.set(2.359, 0.816, -10.23);
  tail.name = 'tabby-tail';
  group.add(tail);

  // Chalkboard and a step-through bicycle leaning against the planter.
  block(wood, -0.476, 0.86, -9.58, 0.91, 1.32, 0.125);
  block(menu, -0.476, 0.876, -9.513, 0.794, 1.18, 1, 0, plane);
  for (const j of [-1, 1]) {
    block(wood, -0.476 + j * 0.422, 0.803, -9.58, 0.077, 1.524, 0.143);
    block(wood, -0.476 + j * 0.422, 0.791, -9.89, 0.08, 1.55, 0.071, Math.PI / 2, cube, -0.44);
  }
  const bike = 3.93;
  const rim = new THREE.TorusGeometry(0.417, 0.015, 6, 40);
  for (const dx of [-0.72, 0.72]) {
    const x = bike + dx;
    block(iron, x, 0.536, -8.18, 0.447, 0.447, 0.46, 0, loop);
    block(brass, x, 0.536, -8.151, 1, 1, 1, 0, rim);
    for (let j = 0; j < 11; j++) block(iron, x, 0.536, -8.18, 0.012, 0.84, 0.015, 0, cube, (j * Math.PI) / 11);
  }
  function tube(x1: number, y1: number, x2: number, y2: number) {
    block(
      wine,
      bike + (x1 + x2) / 2,
      (y1 + y2) / 2,
      -8.126,
      Math.hypot(x2 - x1, y2 - y1),
      0.055,
      0.061,
      0,
      cube,
      Math.atan2(y2 - y1, x2 - x1)
    );
  }
  tube(-0.72, 0.536, -0.24, 1.136);
  tube(-0.72, 0.536, -0.11, 0.485);
  tube(-0.27, 1.27, -0.11, 0.485);
  tube(-0.11, 0.485, 0.536, 1.074);
  tube(0.72, 0.536, 0.479, 1.387);
  block(wood, bike - 0.286, 1.27, -8.158, 0.365, 0.105, 0.219);
  block(iron, bike + 0.42, 1.415, -8.158, 0.26, 0.056, 0.49);
  block(wood, bike + 0.786, 1.209, -8.126, 0.391, 0.277, 0.374);
  blooms(bike + 0.786, 1.38, -8.11, 0.42);

  return (t: number) => {
    tail.rotation.z = -2.67 + 0.33 * Math.sin(t * 2.36);
    candle.color.g = 1.42 + 0.15 * Math.sin(t * 8.7) + 0.17 * Math.sin(t * 13.9);
    diners.forEach((head, i) => {
      head.rotation.z = Math.sin(t * 1.75 + i * 2.6) * 0.109;
      head.rotation.y = Math.sin(t * 0.77 + i * 1.6) * 0.31;
    });
  };
}
