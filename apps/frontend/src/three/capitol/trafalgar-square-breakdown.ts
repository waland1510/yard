import * as THREE from 'three';
import { DISC } from '../front-shapes';
import { modelled } from '../modelled';
import type { Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import { person } from './trafalgar-square-people';
import { barrel, enamel, eye, orb, pressed, put, TIN } from './trafalgar-square-tin';
import { wheel, windingKey } from './trafalgar-square-wheels';

export const HERE = { x: -5.5, z: -10.4, yaw: 0.8 };

export const excuse: Painter = (ctx, _glow, w, h) => {
  ctx.fillStyle = '#f7e8c6';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#147a72';
  ctx.lineWidth = w * 0.035;
  ctx.strokeRect(w * 0.045, w * 0.045, w * 0.91, h - w * 0.09);
  ctx.fillStyle = '#b63d25';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${h * 0.2}px "Trebuchet MS", sans-serif`;
  ctx.fillText('WOUND', w / 2, h * 0.22, w * 0.8);
  ctx.fillText('DOWN', w / 2, h * 0.42, w * 0.8);
  ctx.fillStyle = '#1c2b4f';
  ctx.font = `600 ${h * 0.1}px "Trebuchet MS", sans-serif`;
  ctx.fillText('back in the race', w / 2, h * 0.64, w * 0.82);
  ctx.fillText('in 5 minutes', w / 2, h * 0.76, w * 0.82);
  ctx.font = `600 ${h * 0.065}px "Trebuchet MS", sans-serif`;
  ctx.fillText('(since Tuesday)', w / 2, h * 0.89, w * 0.82);
};

const tortoise = (fine: boolean) =>
  modelled((kit) => {
    const plates = [TIN.teal, TIN.saffron, TIN.deep, TIN.saffron];
    kit.within(new THREE.Matrix4().makeRotationZ(0.09), () => {
      put(
        kit,
        pressed(
          [
            [0.86, -1.3, 0.05, 0.05],
            [0.95, -1.15, 0.6, 0.38],
            [1.05, -0.6, 0.94, 0.72],
            [1.08, 0, 1.02, 0.82],
            [1.05, 0.55, 0.94, 0.7],
            [0.95, 1.05, 0.6, 0.38],
            [0.86, 1.2, 0.05, 0.05],
          ],
          fine ? [24, 28] : [12, 14],
          (along, turn) => {
            if (Math.min(turn, 1 - turn) > 0.3) return TIN.cream;
            const [a, b] = [Math.floor(along * 6), Math.floor(turn * 14 + 0.5)];
            return plates[(a + b) % 4];
          }
        )
      );
      put(
        kit,
        pressed(
          [
            [0.95, 0.95, 0.26, 0.26],
            [1.02, 1.4, 0.22, 0.22],
            [0.95, 1.75, 0.27, 0.25],
            [0.8, 2.02, 0.22, 0.19],
            [0.74, 2.14, 0.03, 0.03],
          ],
          fine ? [14, 16] : [7, 8],
          (along) => (Math.floor(along * 14) % 5 === 0 ? TIN.saffron : TIN.coral)
        )
      );
      eye(kit, fine, [0.24, 1.04, 1.84], 0.11, 0.9);
      kit.rod('solid', TIN.coral, [0, 0.9, -1.2], [0, 0.72, -1.55], 0.05);
    });
    const rim = wheel(fine);
    for (const [x, y, z, tilt] of [
      [0.95, 0.42, 0.72, 0],
      [0.95, 0.42, -0.72, 0],
      [-0.95, 0.42, -0.72, 0],
      [-1.85, 0.1, 0.95, Math.PI / 2],
    ])
      kit.shape(rim, 'solid', 0xffffff, [x, y, z], [0.76, 0.76, 0.76], [0, 0, tilt]);
    rim.dispose();
    const key = windingKey(fine);
    kit.shape(key, 'solid', 0xffffff, [-0.75, 0.21, 1.75], [1.05, 1.05, 1.05], [0, 1.22, -0.19]);
    key.dispose();
    kit.box('solid', TIN.navy, [-1.7, 0, -0.35], [0.62, 0.3, 0.32]);
    kit.box('solid', TIN.gold, [-1.7, 0.3, -0.35], [0.66, 0.05, 0.36]);
    kit.rod('solid', TIN.gold, [-1.84, 0.46, -0.35], [-1.56, 0.46, -0.35], 0.025);
    for (const x of [-1.83, -1.57]) kit.rod('solid', TIN.gold, [x, 0.34, -0.35], [x, 0.47, -0.35], 0.018);
    kit.slab('solid', 0x8b9197, [-1.32, 0.03, 0.15], [0.09, 0.05, 0.62], [0, 0.5, 0]);
    orb(kit, fine, 0x8b9197, [-1.16, 0.04, 0.42], [0.12, 0.04, 0.12]);
    barrel(kit, fine, 0x5a5f66, [-0.98, 0.16, 0.72], 0.16, 0.3);

    person(
      kit,
      fine,
      {
        coat: 0x2f5e7a,
        legs: 0x2f5e7a,
        trim: TIN.cream,
        shirt: TIN.cream,
        skin: 0xd7a27c,
        hair: 0x5a2f1c,
        hairstyle: 'crop',
        cut: 'jacket',
        hat: { kind: 'cap', colour: TIN.coral },
      },
      {
        nod: 0.42,
        glance: -0.35,
        hands: [
          [0.17, 1.72, 0.06],
          [-0.25, 0.98, 0.03],
        ],
      },
      [-2.35, 0, 0.35],
      1.25
    );
  });

export function breakdown(kit: StreetKit, group: THREE.Group, sign: Parameters<StreetKit['pane']>[0]) {
  const mesh = new THREE.Mesh(tortoise(kit.fine), enamel());
  mesh.name = 'tin-tortoise';
  mesh.position.set(HERE.x, 0.075, HERE.z);
  mesh.rotation.y = HERE.yaw;
  mesh.scale.setScalar(0.86);
  mesh.castShadow = kit.fine;
  group.add(mesh);
  kit.at(HERE.x + 2.75, 0.07, HERE.z + 1.35, 0.2, () => {
    for (const x of [-0.36, 0.36]) kit.rod('trim', 0x8a6a44, [x, 0, 0.02], [x * 0.7, 1.5, -0.12], 0.025);
    kit.rod('trim', 0x8a6a44, [0, 0, -0.55], [0, 1.45, -0.14], 0.025);
    kit.within(new THREE.Matrix4().makeRotationX(-0.1), () => kit.pane(sign, 0, 0.55, 0.12, 0.92, 0.92));
    kit.shape(DISC, 'trim', TIN.gold, [0, 1.52, 0], [0.07, 0.07, 1]);
  });
}
