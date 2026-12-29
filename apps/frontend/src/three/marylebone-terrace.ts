import * as THREE from 'three';
import { markLamp } from './lamp-light';
import type { landmarkDetails } from './landmark-details';
import type { cafeAir } from './marylebone-art';
import { CHAIR, cafeGuests, PAVING, SEAT, TABLE_TOP } from './marylebone-diners';
import type { QualityTier } from './post-processing';
import type { Point } from './street-kit';

interface Finishes {
  iron: THREE.Material;
  brass: THREE.Material;
  cream: THREE.Material;
  ivory: THREE.Material;
  wood: THREE.Material;
  warm: THREE.Material;
  glow: THREE.Material;
  menu: THREE.Material;
}

const CORE = 0.42;

function shadeDisc(quality: QualityTier): THREE.BufferGeometry {
  const [around, out] = quality === 'high' ? [24, 5] : [12, 2];
  const disc = new THREE.RingGeometry(0, 1, around, out).rotateX(-Math.PI / 2);
  const { position } = disc.attributes;
  const fades = Array.from({ length: position.count }, (_, i) => {
    const away = Math.hypot(position.getX(i), position.getZ(i));
    return [1, 1, 1, 1 - THREE.MathUtils.smoothstep(away, CORE, 1)];
  });
  disc.setAttribute('color', new THREE.Float32BufferAttribute(fades.flat(), 4));
  return disc;
}

export function cafeTerrace(
  group: THREE.Group,
  details: ReturnType<typeof landmarkDetails>,
  air: ReturnType<typeof cafeAir>,
  finishes: Finishes,
  quality: QualityTier = 'high'
) {
  const { block, round, cube } = details;
  const { iron, brass, cream, ivory, wood, warm, glow, menu } = finishes;
  const plane = new THREE.PlaneGeometry();
  const sphere = new THREE.SphereGeometry(1, 10, 8);
  const loop = new THREE.TorusGeometry(1, 0.087, 8, 32);
  const saucer = shadeDisc(quality);
  const dark = { color: 0x1d0e28, transparent: true, opacity: 0.62, depthWrite: false };
  const shadow = new THREE.MeshBasicMaterial({ ...dark, vertexColors: true });
  const shaded = (x: number, z: number, wide: number, deep = wide) =>
    block(shadow, x, PAVING, z, wide, 1, deep, 0, saucer);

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

  function strut([x, y, z]: Point, [toX, toY, toZ]: Point, radius: number) {
    const [dx, dy, dz] = [toX - x, toY - y, toZ - z];
    const level = Math.hypot(dx, dz);
    const middle = [(x + toX) / 2, (y + toY) / 2, (z + toZ) / 2] as const;
    const [yaw, roll] = [Math.atan2(-dz, dx), -Math.atan2(level, dy)];
    block(wood, ...middle, radius, Math.hypot(level, dy), radius, yaw, round, roll);
  }

  const candle = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.9, 1.48, 0.29) });
  function table(x: number, z: number, taken: boolean) {
    const top = PAVING + TABLE_TOP;
    const seat = PAVING + SEAT;
    shaded(x, z, 0.62);
    shaded(x, z, 0.24);
    block(iron, x, top / 2 + 0.03, z, 0.031, TABLE_TOP - 0.05, 0.031, 0, round);
    for (const turn of [0, 1, 2]) {
      const angle = (turn * Math.PI * 2) / 3 + 0.5;
      block(iron, x + Math.sin(angle) * 0.12, 0.115, z + Math.cos(angle) * 0.12, 0.028, 0.045, 0.27, angle);
    }
    block(iron, x, top - 0.05, z, 0.16, 0.02, 0.16, 0, round);
    block(cream, x, top - 0.016, z, 0.345, 0.024, 0.345, 0, round);
    block(brass, x, top - 0.018, z, 0.353, 0.017, 0.353, 0, round);
    block(wood, x + 0.02, top + 0.032, z - 0.12, 0.042, 0.06, 0.042, 0, round);
    block(candle, x + 0.02, top + 0.079, z - 0.12, 0.013, 0.03, 0.013, 0, sphere);
    block(glow, x + 0.02, top + 0.08, z - 0.09, 0.62, 0.62, 1, 0, plane);
    markLamp(
      group,
      { colour: 0xffa04a, intensity: 0.06, reach: 2.6, size: 0.3 },
      { x: x + 0.02, y: top + 0.16, z: z - 0.1 }
    );
    for (const side of [-1, 1]) {
      const cx = x + side * CHAIR;
      shaded(cx, z, 0.36);
      if (taken) shaded(cx - side * 0.33, z, 0.3, 0.27);
      block(wood, cx, seat - 0.012, z, 0.198, 0.026, 0.198, 0, round);
      block(iron, cx, seat - 0.034, z, 0.19, 0.022, 0.19, 0, round);
      block(wood, cx + side * 0.2, seat + 0.27, z, 0.205, 0.2, 0.2, Math.PI / 2, loop);
      block(wood, cx + side * 0.2, seat + 0.23, z, 0.012, 0.36, 0.05);
      for (const j of [-1, 1]) {
        strut([cx + side * 0.142, seat - 0.02, z + j * 0.122], [cx + side * 0.2, seat + 0.19, z + j * 0.186], 0.014);
        for (const k of [-1, 1])
          block(wood, cx + k * 0.155, 0.3, z + j * 0.14, 0.014, SEAT - 0.02, 0.014, 0, round, k * 0.09);
      }
      const cup = x + 0.2 * side;
      const near = z - side * 0.1;
      block(ivory, cup, top + 0.005, near, 0.07, 0.009, 0.07, 0, round);
      air.steam(cup, top + 0.075, near, 0.2, 0.42);
      if (taken) continue;
      block(ivory, cup, top + 0.045, near, 0.04, 0.07, 0.04, 0, round);
      block(wood, cup, top + 0.081, near, 0.036, 0.004, 0.036, 0, round);
      block(cream, cup + side * 0.045, top + 0.046, near, 0.022, 0.022, 0.03, 0, loop);
    }
  }
  table(-2.44, -12.05, true);
  table(1.24, -10.41, false);
  table(10.86, -11.92, true);
  const guests = cafeGuests(group, quality);

  shaded(-0.476, -9.86, 0.86, 0.62);
  for (const z of [-9.57, -10.17]) shaded(-0.476, z, 0.62, 0.15);
  block(wood, -0.476, 0.86, -9.58, 0.91, 1.32, 0.125);
  block(menu, -0.476, 0.876, -9.513, 0.794, 1.18, 1, 0, plane);
  for (const j of [-1, 1]) {
    block(wood, -0.476 + j * 0.422, 0.803, -9.58, 0.077, 1.524, 0.143);
    block(wood, -0.476 + j * 0.422, 0.76, -9.9, 0.08, 1.55, 0.071, Math.PI / 2, cube, 0.44);
    block(iron, -0.476 + j * 0.466, 1.41, -9.6, 0.024, 0.09, 0.18);
    block(iron, -0.476 + j * 0.4, 0.44, -9.845, 0.009, 0.009, 0.42);
  }
  for (const [y, z] of [
    [0.3, -10.117],
    [1.16, -9.712],
  ])
    block(wood, -0.476, y, z, 0.035, 0.09, 0.78, Math.PI / 2, cube, 0.44);
  guests(0);

  return (t: number) => {
    candle.color.g = 1.42 + 0.15 * Math.sin(t * 8.7) + 0.17 * Math.sin(t * 13.9);
    guests(t);
  };
}
