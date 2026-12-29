import * as THREE from 'three';
import { heart } from '../confections';
import { lathed } from '../lathe';
import { nameBoard } from '../name-board';
import type { Painter } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { doves, type Perch } from './doves';
import { weddingCake } from './st-pauls-icing';
import { driftingPetals, flyingBouquet, weddingBells } from './st-pauls-sky';
import { aisle, flowerArch, GOLD, garlands, guests, newlyweds } from './st-pauls-wedding';

const FACE = new THREE.CircleGeometry(1, 40);
const FRIEZE = { y: 7.42, z: -29.38 };
const DIAL = { x: 12.49, y: 13.83, wall: -30.82, deep: 0.42 };
const [CASE, FAR_CASE] = [40, 12].map((sides) =>
  lathed(
    [
      [1.6, 0],
      [1.6, 0.74],
      [1.54, 0.94],
      [1.42, 1],
      [1.3, 0.94],
      [1.28, 0.8],
    ],
    sides
  )
);

const PERCHES: readonly Perch[] = [
  [-3.6, -16.1, 0],
  [-2.7, -15.6, 2.4],
  [-2.4, -18.1, 4.7],
  [-2.2, -22.7, 0.8],
  [1.82, -13.75, 3.2],
  [2.59, -14.21, 5.5],
  [2.1, -15.32, 1.6],
  [4.41, -19.7, 4],
];

const roseGlass: Painter = (ctx, glow, w, h) => {
  for (const [layer, colours] of [
    [ctx, ['#ffb3d1', '#fff3d6', '#bfeee4', '#d9c6ff']],
    [glow, ['#7a4a5c', '#80704c', '#4c706a', '#5c5078']],
  ] as const) {
    const size = w / 4;
    for (let row = -1; row < h / size + 1; row++) {
      for (let col = -1; col < 5; col++) {
        const [x, y] = [(col + (row % 2 ? 0.5 : 0)) * size, row * size * 0.86];
        layer.fillStyle = colours[(((row * 2 + col) % 4) + 4) % 4];
        layer.beginPath();
        layer.moveTo(x, y);
        layer.lineTo(x + size / 2, y + size * 0.86);
        layer.lineTo(x, y + size * 1.72);
        layer.lineTo(x - size / 2, y + size * 0.86);
        layer.fill();
        layer.strokeStyle = layer === ctx ? '#ffffff' : '#30222a';
        layer.lineWidth = 4;
        layer.stroke();
      }
    }
  }
};

const heartClock: Painter = (ctx, glow, w) => {
  const half = w / 2;
  for (const layer of [ctx, glow]) {
    layer.save();
    layer.translate(half, half);
    layer.fillStyle = layer === ctx ? '#fff6f0' : '#6a5a58';
    layer.fillRect(-half, -half, w, w);
    layer.fillStyle = layer.strokeStyle = '#ff3f94';
    layer.font = `700 ${w * 0.15}px Georgia, serif`;
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      layer.fillText(i % 3 ? '•' : '♥', Math.sin(a) * w * 0.38, -Math.cos(a) * w * 0.38);
    }
    layer.lineWidth = w * 0.035;
    layer.lineCap = 'round';
    layer.beginPath();
    layer.moveTo(w * 0.13, -w * 0.2);
    layer.lineTo(0, 0);
    layer.lineTo(-w * 0.09, -w * 0.13);
    layer.stroke();
    layer.restore();
  }
};

function gardenWalls(kit: StreetKit) {
  for (const side of [-1, 1])
    kit.at(side * 16, 0, -45.5, 0, () => {
      kit.box('trim', 0xf6bfd4, [0, 0, 0], [5.6, 2.7, 0.3]);
      kit.box('trim', 0xfff4f8, [0, 2.7, 0], [5.8, 0.16, 0.44]);
      kit.box('trim', 0xe89ab8, [0, 0, 0.17], [5.6, 0.4, 0.08]);
      for (const x of [-2.4, -0.8, 0.8, 2.4]) kit.box('trim', 0xfff4f8, [x, 0, 0.18], [0.3, 2.7, 0.14]);
      if (!kit.fine) return;
      for (const x of [-1.6, 0, 1.6]) heart(kit, [x, 0.95, 0.2], 0.7, x ? 0xffffff : 0xff4fa3);
      for (let i = 0; i < 13; i++)
        kit.clump(
          'trim',
          [0xff8fbf, 0x8cc88a, 0xffffff][i % 3],
          [(i - 6) * 0.45, 2.96, i % 2 ? 0.08 : -0.06],
          [0.36, 0.3, 0.32],
          i
        );
    });
}

export const stPauls: Restyle = {
  atlas: [1024, 512],
  without: ['resting-pigeons'],
  paint: (colour, { name }) => {
    if (name === 'great-dome') colour.set(0xff9dc6);
  },
  *add(stage) {
    const { kit, rng, atlas, london, fine } = stage;
    weddingCake(kit);
    garlands(kit);
    yield;
    flowerArch(kit, rng);
    aisle(kit, rng);
    newlyweds(kit);
    yield;
    guests(kit);
    flyingBouquet(stage);
    weddingBells(stage);
    driftingPetals(stage);

    for (const flock of ['cathedral-pigeons', 'pigeon-wings']) {
      const birds = london.getObjectByName(flock);
      if (birds instanceof THREE.Mesh && birds.material instanceof THREE.MeshStandardMaterial)
        birds.material.color.set(0xffffff);
    }
    doves(stage, PERCHES);
    yield;

    const name = atlas.cell(
      'name',
      1000,
      54,
      nameBoard({
        text: 'ST PAUL’S  CATHEDRAL',
        field: '#f0358c',
        ink: '#ffffff',
        font: '700 {} Georgia, serif',
        size: 0.84,
        glow: 0.6,
      })
    );
    kit.pane(name, 0, FRIEZE.y - 0.34, FRIEZE.z, 12.6, 0.68);
    const dial = atlas.cell('heart-clock', 256, 256, heartClock);
    for (const side of [-1, 1]) {
      const [x, y] = [side * DIAL.x, DIAL.y];
      kit.shape(fine ? CASE : FAR_CASE, 'trim', GOLD, [x, y, DIAL.wall], [1, DIAL.deep, 1], [Math.PI / 2, 0, 0]);
      kit.shape(FACE, 'pane', 0xffffff, [x, y, DIAL.wall + DIAL.deep * 0.86], [1.3, 1.3, 1], [0, 0, 0], dial);
    }
    gardenWalls(kit);
    if (!fine) return;
    const glass = atlas.cell('rose-glass', 128, 256, roseGlass);
    for (const x of [-6.4, -3.2, 0, 3.2, 6.4]) {
      kit.pane(glass, x, 1.68, -32.9, 2.05, 4.62);
      kit.pane(glass, x, 8.05, -32.9, 1.46, 2.5);
    }
    for (const side of [-1, 1]) {
      kit.pane(glass, side * DIAL.x, 2.06, -30.46, 2.1, 4.1);
      kit.pane(glass, side * DIAL.x, 8.3, -30.46, 1.66, 2.7);
    }
  },
};
