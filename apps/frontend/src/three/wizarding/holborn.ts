import * as THREE from 'three';
import { WHOLE } from '../court-kit';
import { candles, owls } from '../enchantments';
import { nameBoard } from '../name-board';
import type { Painter } from '../street-atlas';
import { bevelled } from '../street-furniture';
import type { StreetKit } from '../street-kit';
import { raven } from '../wizard-props';
import type { Restyle } from '../world-set';
import { ghost } from './holborn-ghost';
import { crossFace, swattingBough } from './holborn-tree';
import { veiledArch } from './holborn-veil';

const FACE = -19.62;
const DIAL = new THREE.CircleGeometry(1, 48);
const HOURS = ['XIII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const SERIF = 'Georgia, "Times New Roman", serif';

/** A clock for people who need one more hour than everybody else. */
const thirteen: Painter = (ctx, glow, w) => {
  const half = w / 2;
  for (const [layer, face] of [
    [ctx, '#e9dcb4'],
    [glow, '#a5905c'],
  ] as const) {
    layer.fillStyle = face;
    layer.fillRect(0, 0, w, w);
    layer.save();
    layer.translate(half, half);
    layer.fillStyle = layer.strokeStyle = '#1c1428';
    layer.lineWidth = w * 0.014;
    for (const r of [0.47, 0.31]) {
      layer.beginPath();
      layer.arc(0, 0, w * r, 0, Math.PI * 2);
      layer.stroke();
    }
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    HOURS.forEach((hour, i) => {
      layer.fillStyle = i ? '#1c1428' : '#9c1f2c';
      layer.font = `700 ${w * (i ? 0.076 : 0.1)}px ${SERIF}`;
      layer.fillText(hour, 0, -w * 0.388);
      layer.rotate((Math.PI * 2) / HOURS.length);
    });
    layer.fillStyle = '#27204a';
    layer.beginPath();
    layer.arc(0, 0, w * 0.27, 0, Math.PI * 2);
    layer.fill();
    layer.fillStyle = '#f0cf7c';
    layer.beginPath();
    layer.arc(0, 0, w * 0.21, 0.5, Math.PI * 2 - 0.5);
    layer.arc(w * 0.1, 0, w * 0.145, Math.PI * 2 - 0.82, 0.82, true);
    layer.fill();
    for (const [x, y, r] of [
      [0.12, -0.09, 0.018],
      [0.17, 0.02, 0.026],
      [0.1, 0.1, 0.014],
    ]) {
      layer.beginPath();
      layer.arc(w * x, w * y, w * r, 0, Math.PI * 2);
      layer.fill();
    }
    layer.restore();
  }
};

const thisWay: Painter = (ctx, glow, w, h) => {
  ctx.fillStyle = '#5a3c26';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < h; y += h / 4) ctx.fillRect(0, y, w, 2);
  for (const [layer, strength] of [
    [ctx, 1],
    [glow, 0.4],
  ] as const) {
    layer.globalAlpha = strength;
    layer.fillStyle = '#f3dfae';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${h * 0.25}px ${SERIF}`;
    layer.fillText('SECRET', w / 2, h * 0.19, w * 0.88);
    layer.fillText('SOCIETY', w / 2, h * 0.44, w * 0.88);
    layer.font = `italic ${h * 0.17}px ${SERIF}`;
    layer.fillText('this way', w * 0.42, h * 0.69);
    layer.font = `${h * 0.13}px ${SERIF}`;
    layer.fillText('(tell nobody)', w / 2, h * 0.88);
    layer.beginPath();
    layer.moveTo(w * 0.7, h * 0.63);
    layer.lineTo(w * 0.88, h * 0.7);
    layer.lineTo(w * 0.7, h * 0.77);
    layer.fill();
  }
};

function post(kit: StreetKit, x: number, z: number, turn: number, board: readonly [number, number, number, number]) {
  kit.at(x, 0.06, z, turn, () => {
    kit.post('solid', 0x4a3020, [0, 0, -0.1], 0.06, 2.5);
    kit.shape(bevelled(1.62, 1.12, 0.07, 0.014), 'solid', 0x3b2618, [0, 1.83, -0.03], WHOLE, [0, 0, 0.05]);
    kit.at(0, 1.83, 0.012, 0, () => {
      const [c, s] = [Math.cos(0.05), Math.sin(0.05)];
      const [w, h] = [1.52, 1.02];
      const foot = [(-w * c + h * s) / 2, (-w * s - h * c) / 2, 0] as const;
      kit.sheet('pane', 0xffffff, foot, [w * c, w * s, 0], [-h * s, h * c, 0], 0xffffff, board);
    });
    raven(kit, [0, 2.5, -0.1], 0.9);
  });
}

const OWL = { radius: 3.9, speed: 2.5 };
const LAP = (Math.PI * 2 * OWL.radius) / OWL.speed;

export const holborn: Restyle = {
  hour: 'night',
  without: ['court-name', 'court-clock', 'court-leaves'],
  add: ({ kit, atlas, group, fine, onTick }) => {
    const dial = atlas.cell('dial', 300, 300, thirteen);
    const board = nameBoard({
      text: 'HOLBORN COURT',
      field: '#1d1330',
      ink: '#f3d58c',
      edge: '#a87b35',
      font: '700 {} Georgia, serif',
    });
    kit.pane(atlas.cell('name', 480, 56, board), 0, 8.3, -19.77, 6.52, 0.74);
    kit.shape(DIAL, 'pane', 0xffffff, [0, 11.21, -19.69], [1.8, 1.8, 1], [0, 0, 0], dial);
    post(kit, -4.35, -9.5, 0.3, atlas.cell('this way', 180, 120, thisWay));
    for (const [x, y, z, turn] of [
      [6.7, 1.7, -11.2, -0.7],
      [-6.7, 1.7, -17.4, 0.9],
      [-6.7, 1.7, -16.7, 1.4],
      [2.4, 9.05, -19.72, -0.2],
    ])
      raven(kit, [x, y, z], turn);
    const spots = fine ? 14 : 8;
    candles(
      kit,
      Array.from({ length: spots }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const z = -10.4 - i * (8 / spots);
        return [side * (4.1 + Math.sin(i * 2.3) * 0.5), 3.5 + Math.sin(i * 1.7) * 0.55, z] as const;
      })
    );
    crossFace(kit, 10.04, -12.67);
    onTick(veiledArch(group, FACE));
    onTick(ghost(group, 14.2, -15.2, fine));
    onTick(
      owls(
        group,
        [
          { centre: [1.2, 8.8, -14], ...OWL },
          { centre: [-2, 16, -22], radius: 11, speed: -3.4, from: 2 },
          { centre: [3, 19, -27], radius: 14, speed: 3.8, from: 4 },
        ],
        fine
      )
    );
    onTick(swattingBough(group, { shoulder: [9.5, 4.1, -12.3], every: LAP, first: LAP, fine }));
  },
};
