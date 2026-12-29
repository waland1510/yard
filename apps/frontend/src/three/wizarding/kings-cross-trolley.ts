import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import type { UvRect } from '../mesh-batch';
import { type Joint, limb } from '../stagecraft/bank-limb';
import { coats } from '../stagecraft/tower-bridge-craft';
import type { Painter } from '../street-atlas';
import { bevelled } from '../street-furniture';
import { lit, type StreetKit } from '../street-kit';
import { solidly } from '../throng';
import { axle, carpetBag, hatBox, LEATHERS, trunk } from '../wizard-luggage';
import { cauldron } from '../wizard-props';

const [BRASS, WINE, IRON] = [0xc99542, 0x7a2130, 0x2a2830];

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

function load(kit: StreetKit) {
  trunk(kit, [0.34, 0.35, 0], [1.06, 0.44, 0.66], LEATHERS[2], 0, 3);
  hatBox(kit, [0.62, 0.79, 0.08], 0.4, LEATHERS[5]);
  hatBox(kit, [0.64, 1.03, 0.07], 0.32, 0xd9b45a, 0x7a3a5a);
  carpetBag(kit, [0.12, 0.79, -0.04], [0.52, 0.34, 0.3], 0.35);
  cauldron(kit, [0.24, 0.79, 0.21], 0.22, 0xb8683a);
}

const BAR: readonly Joint[] = [
  [1.02, 0.32, -0.32, 0.021],
  [1.1, 0.7, -0.32, 0.021],
  [1.17, 1.02, -0.29, 0.021],
  [1.18, 1.07, -0.16, 0.021],
  [1.18, 1.07, 0.16, 0.021],
  [1.17, 1.02, 0.29, 0.021],
  [1.1, 0.7, 0.32, 0.021],
  [1.02, 0.32, 0.32, 0.021],
];

function trolley(kit: StreetKit) {
  if (kit.fine)
    for (let i = 0; i < 6; i++)
      kit.shape(
        bevelled(1.36, 0.03, 0.108, 0.005),
        'solid',
        i % 2 ? 0x6b4326 : 0x7a4f2e,
        [0.35, 0.332, (i - 2.5) * 0.114],
        WHOLE
      );
  else kit.box('solid', 0x6b4326, [0.35, 0.31, 0], [1.36, 0.04, 0.7]);
  for (const side of [-1, 1]) {
    kit.slab('solid', BRASS, [0.35, 0.3, side * 0.352], [1.42, 0.06, 0.03]);
    kit.slab('solid', BRASS, [0.35 + side * 0.695, 0.3, 0], [0.03, 0.06, 0.7]);
    axle(kit, 0.35 + side * 0.46, 0.3, IRON);
  }
  for (const [joints, colour] of [
    [BAR, BRASS],
    [[-0.17, -0.16, 0.16, 0.17].map((z, i): Joint => [1.18, 1.075, z, i % 3 ? 0.038 : 0.022]), WINE],
  ] as const) {
    const bar = limb(joints, { sides: kit.fine ? 8 : 5, steps: kit.fine ? 28 : 14 });
    kit.shape(bar, 'solid', colour, [0, 0, 0], WHOLE);
    bar.dispose();
  }
}

/** Somebody slowed down. */
export function stuckTrolley(group: THREE.Group, fine: boolean) {
  const { body, lamps } = coats(fine, (kit) => {
    trolley(kit);
    load(kit);
  });
  lamps.dispose();
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
  paint.userData.surface = 'none';
  const cart = new THREE.Mesh(body, paint);
  cart.name = 'stuck-trolley';
  cart.castShadow = fine;
  group.add(cart);
  const inTheWay = solidly(group, [{ of: cart, at: [0.2, 0.55, 0.9].map((x) => [x, 0, 0]), wide: 0.38, tall: 1.2 }]);
  const { x, z, w } = PILLAR;
  return (t: number) => {
    const shove = (t * 0.55) % 1;
    const push = Math.exp(-shove * 7) * Math.sin(Math.min(1, shove * 9) * Math.PI);
    cart.position.set(x + w / 2 - 0.13 - 0.12 * push, 0.055, z);
    cart.rotation.z = 0.02 * push * Math.sin(t * 30);
    inTheWay();
  };
}
