import * as THREE from 'three';
import { CONE, DRUM, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import type { Painter } from '../street-atlas';
import { lit, StreetKit, tinted } from '../street-kit';

const [BRASS, LEATHER, WINE, IRON] = [0xc99542, 0x7a4528, 0x7a2130, 0x2a2830];

export const PLATFORM: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#6d1722';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e0b45e';
  ctx.lineWidth = 7;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#f6dc9a' : '#a4742e';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${h * 0.5}px Georgia, serif`;
    layer.fillText('9¾', w / 2, h * 0.42, w * 0.8);
    layer.font = `700 ${h * 0.13}px Georgia, serif`;
    layer.fillText('RUN. DON’T STOP.', w / 2, h * 0.8, w * 0.82);
  }
};

const PILLAR = { x: -3.35, z: -15.3, w: 1.15, d: 1, h: 2.25 };

export function pillar(kit: StreetKit, plate: UvRect) {
  const { x, z, w, d, h } = PILLAR;
  const [wall, trim] = kit.fine ? (['wall', 'trim'] as const) : (['solid', 'solid'] as const);
  kit.at(x, 0.05, z, 0, () => {
    kit.box(wall, kit.fine ? 0xb07a5e : 0x5e2c20, [0, 0, 0], [w, h, d]);
    for (const [y, out, tall] of [
      [0, 0.18, 0.26],
      [h - 0.02, 0.12, 0.1],
      [h + 0.08, 0.26, 0.13],
    ])
      kit.box(trim, 0x9c8f7c, [0, y, 0], [w + out, tall, d + out]);
    kit.box(trim, BRASS, [0, 1.23, d / 2 + 0.01], [0.88, 0.76, 0.04]);
    kit.pane(plate, 0, 1.27, d / 2 + 0.04, 0.8, 0.68);
    const warm = lit(0xffb04c, 1.7);
    for (const side of [-1, 1]) kit.slab('glow', warm, [w / 2 + 0.012, 0.94, side * 0.43], [0.03, 1.5, 0.05]);
    for (const y of [0.2, 1.69]) kit.slab('glow', warm, [w / 2 + 0.012, y, 0], [0.03, 0.05, 0.9]);
  });
}

function trunk(kit: StreetKit, x: number, y: number, [w, h, d]: readonly [number, number, number], hide: number) {
  kit.box('solid', hide, [x, y, 0], [w, h, d], tinted(hide, 0.8));
  kit.box('solid', tinted(hide, 0.7), [x, y + h * 0.66, 0], [w * 1.02, h * 0.36, d * 1.03]);
  for (const side of [-1, 1]) {
    kit.box('solid', 0x3a2016, [x + side * w * 0.3, y, 0], [w * 0.09, h * 1.03, d * 1.05]);
    kit.box('solid', BRASS, [x + side * w * 0.3, y + h * 0.5, d * 0.53], [w * 0.11, h * 0.14, 0.03]);
  }
  kit.box('solid', BRASS, [x, y + h * 0.52, d * 0.52], [0.09, h * 0.2, 0.04]);
}

function owlInItsCage(kit: StreetKit, x: number, y: number) {
  const [snow, r] = [0xf4ece0, 0.27];
  kit.shape(DRUM, 'solid', BRASS, [x, y, 0], [r * 1.08, 0.05, r * 1.08]);
  for (let i = 0; i < 10; i++) {
    const [c, s] = [Math.cos((i / 10) * Math.PI * 2) * r, Math.sin((i / 10) * Math.PI * 2) * r];
    kit.rod('solid', BRASS, [x + c, y, s], [x + c, y + 0.46, s], 0.009);
    kit.rod('solid', BRASS, [x + c, y + 0.46, s], [x, y + 0.66, 0], 0.009);
  }
  kit.shape(RING, 'solid', BRASS, [x, y + 0.71, 0], [0.05, 0.05, 0.3]);
  kit.ball('solid', snow, [x, y + 0.2, 0], [0.13, 0.17, 0.12]);
  kit.ball('solid', snow, [x, y + 0.4, 0.02], [0.115, 0.1, 0.105]);
  for (const side of [-1, 1]) {
    kit.ball('solid', lit(0xffb42e, 1.4), [x + side * 0.045, y + 0.42, 0.105], [0.034, 0.036, 0.02]);
    kit.ball('solid', 0x140d0a, [x + side * 0.045, y + 0.42, 0.122], [0.017, 0.02, 0.012]);
    kit.ball('solid', 0xcfc2b0, [x + side * 0.12, y + 0.2, -0.01], [0.04, 0.14, 0.09]);
  }
  kit.shape(CONE, 'solid', 0xd9952e, [x, y + 0.395, 0.12], [0.018, -0.05, 0.018]);
}

/** Somebody slowed down. */
export function stuckTrolley(group: THREE.Group, fine: boolean) {
  const kit = new StreetKit(fine);
  kit.box('solid', BRASS, [0.35, 0.27, 0], [1.5, 0.06, 0.74]);
  for (const side of [-1, 1]) {
    kit.shape(RING, 'solid', IRON, [0.88, 0.14, side * 0.33], [0.13, 0.13, 0.7]);
    kit.rod('solid', BRASS, [1.08, 0.28, side * 0.34], [1.2, 1.12, side * 0.34], 0.024);
  }
  kit.rod('solid', WINE, [1.2, 1.12, -0.36], [1.2, 1.12, 0.36], 0.04);
  trunk(kit, 0.42, 0.33, [1.1, 0.46, 0.68], LEATHER);
  trunk(kit, 0.36, 0.79, [0.86, 0.3, 0.56], WINE);
  owlInItsCage(kit, 0.42, 1.1);
  for (let i = 0; i < 9; i++)
    kit.slab('solid', i % 2 ? 0xe0a93a : WINE, [1.23 + i * 0.012, 1.04 - i * 0.075, 0.24], [0.03, 0.077, 0.14]);
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  paint.userData.surface = 'none';
  const trolley = new THREE.Mesh(kit.layer('solid').geometry(), paint);
  trolley.name = 'stuck-trolley';
  trolley.castShadow = fine;
  group.add(trolley);
  const { x, z, w } = PILLAR;
  return (t: number) => {
    const shove = (t * 0.55) % 1;
    const push = Math.exp(-shove * 7) * Math.sin(Math.min(1, shove * 9) * Math.PI);
    trolley.position.set(x + w / 2 - 0.13 - 0.12 * push, 0.055, z);
    trolley.rotation.z = 0.02 * push * Math.sin(t * 30);
  };
}
