import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { cutLetters } from '../raised-word';
import { makeRng } from '../rng';
import type { Ctx, Painter } from '../street-atlas';
import type { Stage } from '../world-set';

type Row = readonly [time: string, place: string];

const FRAMES: readonly (readonly [title: string, rows: readonly Row[]])[] = [
  [
    'Departures',
    [
      ['18:42', 'The seaside'],
      ['18:50', 'The moon'],
      ['19:05', 'Home'],
    ],
  ],
  [
    'No, wait',
    [
      ['18:42', 'Other seaside'],
      ['18:50', 'Half the moon'],
      ['19:05', 'Home, slowly'],
    ],
  ],
  [
    'Let me think',
    [
      ['18:42', 'Up'],
      ['18:50', 'Up, then left'],
      ['19:05', 'Down (soon)'],
    ],
  ],
  [
    'Stop staring',
    [
      ['Late', 'Your carpet'],
      ['Early', 'Yesterday'],
      ['Now', 'Tea'],
    ],
  ],
];
const SHUFFLE = FRAMES.length;
const CELL = { w: 640, h: 346 };

function boards(ctx: Ctx) {
  const { w, h } = CELL;
  const rng = makeRng(1842);
  for (let i = 0; i <= SHUFFLE; i++) {
    const top = i * h;
    ctx.fillStyle = '#120d16';
    ctx.fillRect(0, top, w, h);
    const [title, rows] = FRAMES[i % SHUFFLE];
    const jumble = (text: string) =>
      i < SHUFFLE
        ? text
        : [...text].map((c) => (c === ' ' ? c : String.fromCharCode(65 + Math.floor(rng() * 26)))).join('');
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffdf9a';
    ctx.font = '700 60px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(jumble(title), w / 2, top + 52, w * 0.62);
    ctx.textAlign = 'left';
    rows.forEach(([time, place], k) => {
      const y = top + 96 + k * 82;
      ctx.fillStyle = '#231a2a';
      for (let n = 0; n < 15; n++) ctx.fillRect(12 + n * 41.3, y, 38, 72);
      ctx.font = '700 58px Georgia, serif';
      ctx.fillStyle = '#ffb347';
      ctx.fillText(jumble(time), 20, y + 39, 164);
      ctx.fillStyle = '#ffeec4';
      ctx.fillText(jumble(place), 200, y + 39, w - 216);
      ctx.fillStyle = '#0a070c';
      ctx.fillRect(0, y + 35, w, 3);
    });
  }
}

const HOLD = 5.5;

export function fickleBoards({ group, keep, onTick }: Stage) {
  const map = keep(paintTexture(CELL.w, CELL.h * (SHUFFLE + 1), boards));
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  map.repeat.set(1, 1 / (SHUFFLE + 1));
  const face = new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.15, 1.1, 1) });
  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.86, 2.62), face);
    board.name = 'fickle-board';
    board.position.set(side * 12.91, 7.17, -26.47);
    group.add(board);
  }
  onTick((t) => {
    const turn = Math.floor(t / HOLD);
    const into = t - turn * HOLD;
    const flipping = into < 0.7 && Math.floor(into * 14) % 2 === 0;
    const frame = flipping ? SHUFFLE : turn % SHUFFLE;
    map.offset.y = 1 - (frame + 1) / (SHUFFLE + 1);
  });
}

const platform =
  (whole: string, top: string, foot: string): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = '#4a1224';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8b65a';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    for (const layer of [ctx, glow]) {
      layer.fillStyle = layer === ctx ? '#ffe9b8' : '#b89a60';
      layer.textAlign = 'center';
      layer.textBaseline = 'middle';
      layer.font = `700 ${h * 0.74}px Georgia, serif`;
      layer.fillText(whole, w * 0.34, h * 0.54);
      layer.font = `700 ${h * 0.34}px Georgia, serif`;
      layer.fillText(top, w * 0.72, h * 0.32);
      layer.fillText(foot, w * 0.72, h * 0.72);
      layer.fillRect(w * 0.6, h * 0.49, w * 0.24, 4);
    }
  };

const HOURS = [
  ['NOW', 0],
  ['LATE', 1],
  ['TOO LATE', 2],
  ['TEA', 3],
] as const;

const moodClock: Painter = (ctx, glow, w) => {
  for (const layer of [ctx, glow]) {
    const day = layer === ctx;
    const face = layer.createRadialGradient(w / 2, w / 2, w * 0.05, w / 2, w / 2, w * 0.52);
    face.addColorStop(0, day ? '#fff2c8' : '#e6c078');
    face.addColorStop(1, day ? '#e9c27a' : '#9a6a2c');
    layer.fillStyle = face;
    layer.fillRect(0, 0, w, w);
    layer.save();
    layer.translate(w / 2, w / 2);
    layer.fillStyle = '#3a1424';
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (let i = 0; i < 24; i++) {
      layer.rotate(Math.PI / 12);
      layer.fillRect(-w / 160, -w * 0.475, w / 80, w * 0.04);
    }
    for (const [word, quarter] of HOURS) {
      const a = (quarter * Math.PI) / 2;
      layer.font = `700 ${w * (word.length > 5 ? 0.115 : 0.135)}px Georgia, serif`;
      const out = quarter % 2 ? 0.27 : 0.34;
      layer.fillText(word, Math.sin(a) * w * out, -Math.cos(a) * w * out, w * 0.6);
    }
    layer.restore();
  }
};

export const SIGNS: Readonly<Record<string, Painter>> = {
  name: cutLetters({
    text: 'LIVERPOOL STREET',
    face: '#ffe2a0',
    edge: '#4a1224',
    font: '700 {} Georgia, "Times New Roman", serif',
    glow: 0.6,
  }),
  dial: moodClock,
  six: platform('6', '1', '2'),
  four: platform('4', '1', '3'),
};
