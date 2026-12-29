import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { bushInStreet } from '../foliage';
import { CONE, DISC, DRUM } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { pickFloat } from '../rng';
import { type Berth, roofOf } from '../stagecraft/mile-end-boats';
import type { Painter } from '../street-atlas';
import { BULB, lit, type Point, StreetKit, tinted } from '../street-kit';
import { bead, rose } from './blooms';
import { loft, type Rib } from './hyde-park-loft';

type Rng = () => number;

const [HOT, PINK, CREAM, GOLD] = [0xff4f9f, 0xff9cc8, 0xfffaf2, 0xf0bd55];

export const script =
  (title: string, small: string, field: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = field;
    ctx.beginPath();
    ctx.roundRect(1, 1, w - 2, h - 2, h * 0.3);
    ctx.fill();
    ctx.strokeStyle = '#fff8f0';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(7, 7, w - 14, h - 14, h * 0.25);
    ctx.stroke();
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#ffffff' : '#6a4a58';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `italic 700 ${h * (small ? 0.5 : 0.62)}px "Snell Roundhand", "Brush Script MT", cursive`;
      layer.fillText(title, w / 2, h * (small ? 0.42 : 0.54), w * 0.86);
      if (!small) continue;
      layer.font = `700 ${h * 0.18}px Georgia, serif`;
      layer.fillText(small, w / 2, h * 0.75, w * 0.8);
    }
  };

function sign(kit: StreetKit, board: UvRect, z: number, facing: 1 | -1) {
  kit.at(0, roofOf(kit), z, facing > 0 ? 0 : Math.PI, () => {
    for (const side of [-1, 1]) {
      kit.post('trim', CREAM, [side * 0.92, -0.25, -0.06], 0.06, 2.35);
      for (let i = 0; i < 6; i++)
        kit.shape(DRUM, 'trim', PINK, [side * 0.92, -0.1 + i * 0.36, -0.06], [0.066, 0.17, 0.066]);
      kit.shape(BULB, 'glow', lit(0xfff0c4, 1.4), [side * 0.92, 2.2, -0.06], [0.11, 0.13, 0.11]);
    }
    kit.sheet('trim', tinted(HOT, 0.8), [1.24, 0.94, -0.04], [-2.48, 0, 0], [0, 1.02, 0]);
    kit.sheet('cutout', CREAM, [-1.24, 0.94, 0], [2.48, 0, 0], [0, 1.02, 0], CREAM, board);
    heart(kit, [0, 1.9, -0.02], 0.5, HOT);
  });
}

function cupcake(kit: StreetKit, x: number, y: number, z: number, size: number, icing: number) {
  kit.shape(CONE, 'trim', 0xffb0d0, [x, y + size * 0.52, z], [size * 0.62, size * -1.55, size * 0.62]);
  kit.shape(DRUM, 'trim', 0xffffff, [x, y + size * 0.47, z], [size * 0.65, size * 0.07, size * 0.65]);
  for (const [i, r] of [0.6, 0.47, 0.31, 0.15].entries())
    kit.ball(
      'trim',
      i % 2 ? tinted(icing, 1.08) : icing,
      [x, y + size * (0.56 + i * 0.2), z],
      [size * r, size * 0.19, size * r]
    );
  kit.ball('trim', 0xf0243c, [x, y + size * 1.36, z], [size * 0.13, size * 0.13, size * 0.13]);
  if (!kit.fine) return;
  for (let i = 0; i < 16; i++) {
    const [a, k] = [i * 2.4, i % 3];
    const r = [0.58, 0.45, 0.3][k] * size;
    const at: Point = [x + Math.cos(a) * r, y + size * (0.64 + k * 0.2), z + Math.sin(a) * r];
    bead(kit, 'trim', SWEETS[i % 6], at, size * 0.045, i);
  }
}

function weddingCake(kit: StreetKit, y: number, z: number) {
  kit.shape(DRUM, 'trim', GOLD, [0, y, z], [0.3, 0.12, 0.3]);
  let foot = y + 0.1;
  for (const [i, r] of [0.78, 0.58, 0.38].entries()) {
    const tall = 0.46;
    kit.shape(DRUM, 'trim', [0xffc4dc, CREAM, 0xb8ece2][i], [0, foot, z], [r, tall, r]);
    kit.shape(DISC, 'trim', 0xffffff, [0, foot + tall, z], [r * 1.02, r * 1.02, 1], [-Math.PI / 2, 0, 0]);
    const drops = kit.fine ? 14 : 7;
    for (let k = 0; k < drops; k++) {
      const a = (k / drops) * Math.PI * 2;
      const [s, c] = [Math.sin(a) * r, Math.cos(a) * r];
      kit.shape(BULB, 'trim', 0xffffff, [s, foot + tall - 0.05, z + c], [0.12, k % 2 ? 0.26 : 0.16, 0.12]);
      if (kit.fine) bead(kit, 'trim', i % 2 ? HOT : GOLD, [s * 1.02, foot + 0.06, z + c * 1.02], 0.055, k);
    }
    foot += tall;
  }
  heart(kit, [0, foot, z], 0.6, HOT);
}

function macaroons(kit: StreetKit, x: number, y: number, z: number) {
  if (!kit.fine) return;
  for (let i = 0; i < 4; i++) {
    const colour = SWEETS[(i * 2 + 1) % 6];
    for (const up of [0.08, 0.24]) kit.ball('trim', colour, [x, y + i * 0.33 + up, z], [0.34, 0.1, 0.34]);
    kit.shape(DRUM, 'trim', CREAM, [x, y + i * 0.33 + 0.12, z], [0.29, 0.08, 0.29]);
  }
}

export function cakeBoat(kit: StreetKit, { at, yaw }: Berth, board: UvRect) {
  const roof = roofOf(kit);
  kit.at(...at, yaw, () => {
    sign(kit, board, 1.5, 1);
    cupcake(kit, 0, 0.72, 5.1, 1.35, 0xfff0f6);
    cupcake(kit, -0.42, roof, 2.45, 0.62, 0xff7fb8);
    cupcake(kit, 0.42, roof, 2.45, 0.62, 0xa8e6dc);
    weddingCake(kit, roof - 0.05, 0.35);
    macaroons(kit, -0.42, roof - 0.02, -0.95);
    macaroons(kit, 0.42, roof - 0.02, -1.15);
    cupcake(kit, 0, roof - 0.05, -2.4, 1.05, 0xffd36e);
    cupcake(kit, 0, roof - 0.05, -3.8, 0.9, 0xc6b2f2);
  });
}

const BLOOMS = [0xff5fa8, 0xffffff, 0xffd36e, 0xff8f6b, 0xc6b2f2, 0xffb3d4];

function bucket(kit: StreetKit, rng: Rng, x: number, y: number, z: number, size: number, bloom: number) {
  kit.shape(
    CONE,
    'trim',
    [0xa8e6dc, CREAM, PINK][Math.abs(Math.round(z * 3)) % 3],
    [x, y + size * 0.92, z],
    [size * 0.42, size * -1.5, size * 0.42]
  );
  kit.clump('trim', 0x86c46e, [x, y + size * 0.66, z], [size * 0.44, size * 0.3, size * 0.44], z);
  for (let i = 0; i < 11; i++) {
    const [a, luck] = [i * 2.4, rng()];
    if (!kit.fine && i % 3) continue;
    const r = size * 0.42 * Math.sqrt((i + 0.4) / 11);
    const at: Point = [x + Math.cos(a) * r, y + size * (1.06 - r * 0.4 + luck * 0.12), z + Math.sin(a) * r];
    const colour = i % 4 === 3 ? 0xffffff : bloom;
    if (!kit.fine) bead(kit, 'trim', colour, at, size * 0.24, a);
    else rose(kit, colour, at, [Math.cos(a) * r * 2, 0.7, Math.sin(a) * r * 2], size * 0.18, { spin: a, light: true });
  }
}

export function flowerBoat(kit: StreetKit, rng: Rng, { at, yaw }: Berth, board: UvRect) {
  const roof = roofOf(kit);
  kit.at(...at, yaw, () => {
    const front = Math.cos(yaw) > 0 ? 1 : -1;
    sign(kit, board, front * 2.6 - 0.5, front);
    for (let i = 0; i < 14; i++) {
      const [z, size] = [-3.95 + Math.floor(i / 2) * 1.02, pickFloat(rng, 0.85, 1.15)];
      const own = [rng(), rng(), rng()];
      let k = 0;
      if (Math.abs(z - front * 2.6 + 0.5) < 0.4) continue;
      bucket(kit, () => own[k++ % 3], i % 2 ? 0.42 : -0.42, roof - 0.04, z, size, BLOOMS[i % 6]);
    }
    if (kit.fine)
      for (const side of [-1, 1])
        for (let i = 0; i < 4; i++)
          bushInStreet(
            kit,
            kit.extra,
            {
              size: [0.24, 0.3, 0.9],
              colours: [0xff8fc4, 0xffc4dc, 0x86c46e, 0xffffff],
              spray: 'broad',
              cards: 26,
              leaf: 0.3,
            },
            [side * 0.95, roof - 0.12, -3.2 + i * 1.75]
          );
  });
}

const rib = (z: number, y: number, w: number, h = w, tone = 0xffd02e): Rib => ({ at: [0, y, z], size: [w, h], tone });

/** The harbour master, and three trainees. */
export function rubberDucks(group: THREE.Group, fine: boolean) {
  const kit = new StreetKit(fine);
  const [sides, steps] = fine ? [16, 3] : [8, 1];
  const parts = [
    loft(
      [
        rib(-1.32, 1.04, 0.05),
        rib(-1.12, 0.82, 0.36, 0.22),
        rib(-0.6, 0.5, 0.86, 0.6),
        rib(0.1, 0.42, 1.02, 0.72),
        rib(0.72, 0.5, 0.78, 0.64),
        rib(1.06, 0.58, 0.1),
      ],
      sides,
      steps
    ),
    loft(
      [
        rib(-0.42, 1.6, 0.06),
        rib(-0.3, 1.6, 0.42),
        rib(0.12, 1.6, 0.68, 0.66),
        rib(0.6, 1.58, 0.5, 0.5),
        rib(0.82, 1.56, 0.06),
      ],
      sides,
      steps
    ),
    loft(
      [
        rib(0.68, 1.48, 0.24, 0.12, 0xff8a2e),
        rib(0.96, 1.46, 0.27, 0.09, 0xff8a2e),
        rib(1.16, 1.52, 0.16, 0.05, 0xff8a2e),
        rib(1.22, 1.54, 0.03, 0.03, 0xff8a2e),
      ],
      fine ? 10 : 6,
      fine ? 2 : 1
    ),
  ];
  for (const part of parts) {
    kit.shape(part, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
    part.dispose();
  }
  for (const side of [-1, 1]) {
    kit.ball('solid', 0xffbf1c, [side * 0.93, 0.62, -0.18], [0.16, 0.34, 0.58]);
    kit.ball('solid', 0x2a1420, [side * 0.36, 1.78, 0.6], [0.09, 0.13, 0.08]);
    kit.ball('solid', 0xffffff, [side * 0.38, 1.83, 0.665], [0.035, 0.045, 0.03]);
    kit.ball('solid', 0xff9a7a, [side * 0.47, 1.52, 0.52], [0.11, 0.07, 0.06]);
    kit.shape(CONE, 'solid', HOT, [side * 0.36, 2.34, 0.06], [0.24, 0.42, 0.13], [0, 0, (side * Math.PI) / 2]);
  }
  kit.ball('solid', 0xe0307f, [0, 2.34, 0.06], [0.12, 0.13, 0.12]);
  const rubber = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 });
  rubber.userData.surface = 'none';
  const ducks = new THREE.InstancedMesh(kit.layer('solid').geometry(), rubber, 4);
  ducks.name = 'rubber-ducks';
  ducks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ducks.frustumCulled = false;
  group.add(ducks);
  const duck = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < 4; i++) {
      const late = t * 0.16 - (i ? 0.42 + i * 0.3 : 0);
      const x = 0.55 * Math.sin(late) + (i ? 2.15 - i * 0.1 : -0.45);
      const z = -16.1 + 0.8 * Math.cos(late * 0.7 + 0.4) - (i ? i * 1.55 - 2 : 0);
      duck.position.set(x, 0.05 + 0.05 * Math.sin(t * 1.7 + i), z);
      duck.rotation.set(
        0.05 * Math.sin(t * 1.4 + i),
        0.45 * Math.sin(t * 0.23 + i * 0.5) - (i ? 0.35 : 0),
        0.05 * Math.sin(t * 1.1 + i * 2),
        'YXZ'
      );
      duck.scale.setScalar(i ? 0.42 : 1.12);
      duck.updateMatrix();
      ducks.setMatrixAt(i, duck.matrix);
    }
    ducks.instanceMatrix.needsUpdate = true;
  };
}
