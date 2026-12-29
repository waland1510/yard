import * as THREE from 'three';
import { ring } from '../arch-work';
import { owls } from '../enchantments';
import { nameBoard } from '../name-board';
import type { Painter } from '../street-atlas';
import { lit, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { astronomers } from './st-pauls-astronomers';
import { heavens } from './st-pauls-heavens';
import { greatTelescope } from './st-pauls-telescope';

const FACE = new THREE.CircleGeometry(1, 40);
const FRIEZE = { y: 7.42, z: -29.38 };

const heavenlyClock: Painter = (ctx, glow, w) => {
  const half = w / 2;
  for (const layer of [ctx, glow]) {
    layer.save();
    layer.translate(half, half);
    layer.fillStyle = layer === ctx ? '#101a4e' : '#1a2766';
    layer.fillRect(-half, -half, w, w);
    layer.strokeStyle = layer.fillStyle = '#f3cf86';
    layer.lineWidth = w * 0.014;
    for (const r of [0.47, 0.33, 0.2]) {
      layer.beginPath();
      layer.arc(0, 0, r * w, 0, Math.PI * 2);
      layer.stroke();
    }
    for (let i = 0; i < 24; i++) {
      layer.rotate(Math.PI / 12);
      layer.fillRect(-w * 0.008, -w * 0.45, w * 0.016, i % 2 ? w * 0.05 : w * 0.1);
    }
    for (const [turn, reach, r, colour] of [
      [0.7, 0.33, 0.075, '#ffd257'],
      [3.6, 0.33, 0.055, '#e8eeff'],
      [5.1, 0.2, 0.035, '#ff9a6a'],
    ] as const) {
      const [x, y] = [Math.sin(turn) * reach * w, -Math.cos(turn) * reach * w];
      layer.beginPath();
      layer.moveTo(0, 0);
      layer.lineTo(x, y);
      layer.stroke();
      layer.fillStyle = colour;
      layer.beginPath();
      layer.arc(x, y, r * w, 0, Math.PI * 2);
      layer.fill();
    }
    layer.restore();
  }
};

const candlelit: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    const warm = layer.createLinearGradient(0, 0, 0, h);
    warm.addColorStop(0, '#9a5a24');
    warm.addColorStop(1, '#ffc566');
    layer.fillStyle = warm;
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = '#7a3f9a';
    for (const y of [0.24, 0.56]) layer.fillRect(0, h * y, w, h * 0.05);
    layer.strokeStyle = '#1d1518';
    layer.lineWidth = 3;
    for (let i = -8; i < 9; i++) {
      for (const way of [-1, 1]) {
        layer.beginPath();
        layer.moveTo(w / 2 + i * 22 - way * h * 0.3, 0);
        layer.lineTo(w / 2 + i * 22 + way * h * 0.3, h);
        layer.stroke();
      }
    }
  }
};

function compass(kit: StreetKit) {
  kit.within(new THREE.Matrix4().makeRotationX(-Math.PI / 2), () => {
    for (const [r, wide] of [
      [4.3, 0.1],
      [3.5, 0.06],
      [1.5, 0.06],
    ])
      ring(kit, 'glow', lit(0xffc873, 0.8), [0, 0, 0], [r, r + wide], { to: Math.PI * 2, steps: 48 });
  });
  for (let i = 0; i < 8; i++) {
    const [long, y] = i % 2 ? [2.7, 0.012] : [4.1, 0.026];
    kit.at(0, y, 0, (i / 8) * Math.PI * 2, () => {
      kit.ground('trim', 0xe2b05e, [
        [0, 0, 0],
        [0, 0, long],
        [0.52, 0, 0.9],
      ]);
      kit.ground('trim', 0x27357e, [
        [0, 0, 0],
        [-0.52, 0, 0.9],
        [0, 0, long],
      ]);
    });
  }
}

export const stPauls: Restyle = {
  hour: 'night',
  atlas: [1024, 512],
  without: ['great-dome', 'cathedral-pigeons', 'pigeon-wings'],
  *add(stage) {
    const { kit, atlas, group, fine, onTick } = stage;
    heavens(stage);
    greatTelescope(stage);
    yield;
    const name = atlas.cell(
      'name',
      1000,
      54,
      nameBoard({
        text: 'ST PAUL’S  CATHEDRAL',
        field: '#141d52',
        ink: '#ffe0a0',
        font: '700 {} Georgia, serif',
        size: 0.84,
      })
    );
    kit.pane(name, 0, FRIEZE.y - 0.34, FRIEZE.z, 12.6, 0.68);
    const dial = atlas.cell('heavenly-clock', 256, 256, heavenlyClock);
    kit.shape(FACE, 'pane', 0xffffff, [12.49, 13.83, -30.56], [1.3, 1.3, 1], [0, 0, 0], dial);
    kit.at(0, 0.075, -17.6, 0, () => compass(kit));
    astronomers(kit);
    if (fine) {
      const leads = atlas.cell('leads', 128, 256, candlelit);
      for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) {
        kit.pane(leads, x, 1.68, -32.9, 2.05, 4.62);
        kit.pane(leads, x, 8.05, -32.9, 1.46, 2.5);
      }
      for (const side of [-1, 1]) {
        kit.pane(leads, side * 12.49, 2.06, -30.46, 2.1, 4.1);
        kit.pane(leads, side * 12.49, 8.3, -30.46, 1.66, 2.7);
      }
    }
    for (const side of [-1, 1]) {
      kit.light({ colour: 0xffb866, intensity: 2.6, reach: 17, size: 1.5, hooded: true, key: true }, [
        side * 6,
        3,
        -25,
      ]);
      kit.light({ colour: 0xffd08a, intensity: 3.4, reach: 24, size: 2, key: true }, [side * 8, 17.5, -26]);
    }
    onTick(
      owls(
        group,
        [
          { centre: [0, 16, -26], radius: 11, speed: 3.6 },
          { centre: [-5, 21, -30], radius: 10, speed: -3.8, from: 2.2 },
          { centre: [6, 19, -24], radius: 8, speed: 3.2, from: 4 },
        ],
        fine
      )
    );
  },
};
