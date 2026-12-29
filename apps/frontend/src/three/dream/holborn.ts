import * as THREE from 'three';
import { heart, SWEETS } from '../confections';
import { bushInStreet } from '../foliage';
import { seasonNow } from '../foliage-season';
import { nameBoard } from '../name-board';
import type { Paint } from '../repaint';
import type { Painter } from '../street-atlas';
import type { Point, StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { heartSteam, petals } from './holborn-drift';
import { pastelPictures } from './holborn-plain';
import { cake, longTable } from './holborn-table';
import { cup, lid, pouring, teapot } from './holborn-teapot';
import { bow } from './ribbon-bow';

const DIAL = new THREE.CircleGeometry(1, 48);
const SCRIPT = 'italic 700 {} "Snell Roundhand", "Brush Script MT", cursive';
const BLOSSOM = [0xffd9e6, 0xffc4da, 0xfff4f7, 0xffb3cf];
const PETALS = new THREE.Color(0xffa9c9);
const BUDS = new THREE.Color(2.2, 1.25, 1.55);
const PAINTED_BRICK = new THREE.Color(2.4, 1.62, 1.84);

/** It is always four. */
const teatime: Painter = (ctx, glow, w) => {
  const half = w / 2;
  ctx.fillStyle = '#fff7f1';
  ctx.fillRect(0, 0, w, w);
  glow.fillStyle = '#4a3a3e';
  glow.fillRect(0, 0, w, w);
  ctx.save();
  ctx.translate(half, half);
  ctx.strokeStyle = '#ff8fbb';
  ctx.lineWidth = w * 0.03;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.465, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${w * 0.13}px Georgia, serif`;
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    ctx.fillStyle = i % 3 ? '#f2609c' : '#c41d6c';
    ctx.fillText('4', Math.sin(angle) * w * 0.365, -Math.cos(angle) * w * 0.365);
  }
  ctx.strokeStyle = '#c41d6c';
  ctx.lineCap = 'round';
  for (const [angle, long, wide] of [
    [(Math.PI * 2) / 3, 0.19, 0.035],
    [0, 0.27, 0.024],
  ]) {
    ctx.lineWidth = w * wide;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(angle) * w * long, -Math.cos(angle) * w * long);
    ctx.stroke();
  }
  ctx.fillStyle = '#f0bf5a';
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.035, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

const hsl = { h: 0, s: 0, l: 0 };

const inLeaf = () => ['spring', 'summer'].includes(seasonNow()?.season ?? '');

const paint: Paint = (colour, { name, pictured, glows, ground }) => {
  if (ground) return;
  colour.getHSL(hsl, THREE.SRGBColorSpace);
  const { h, s, l } = hsl;
  if (glows && !pictured && h > 0.5 && h < 0.7 && l < 0.45) colour.set(0xa9d8ee);
  if (glows) return;
  if (name === 'grove-wood') colour.setRGB(2.7, 2.05, 2.1);
  else if (name === 'grove-leaves') colour.copy(inLeaf() ? PETALS : BUDS);
  else if (pictured && h > 0.08 && h < 0.2) colour.setRGB(1.35, 1.08, 1.2);
  else if (pictured && (h > 0.9 || h < 0.08)) colour.lerp(PAINTED_BRICK, 0.5);
  else if (!pictured && h > 0.5 && h < 0.75) colour.set(0xbfe8de);
  else if (!pictured && (h > 0.9 || h < 0.08) && s > 0.45 && l < 0.78)
    colour.setHSL(0.94, 0.72, 0.8 + (l - 0.56) * 0.4);
};

/** Blossom over the branches of the two old trees, thickest where they fork. */
function crowns(kit: StreetKit, rng: () => number) {
  const puffs: readonly (readonly [x: number, y: number, z: number, size: number])[] = [
    [0, 10.6, 0, 2.5],
    [-2.6, 9.1, 0.4, 2.1],
    [2.4, 9.2, -0.3, 2.3],
    [-1.1, 7.4, 1.1, 1.9],
    [1.7, 7, 0.9, 1.8],
    [-3.1, 6.7, -0.5, 1.5],
    [3.4, 6.9, 0.2, 1.7],
  ];
  for (const side of [-1, 1]) {
    for (const [x, y, z, size] of puffs) {
      bushInStreet(
        kit,
        rng,
        {
          size: [size, size * 0.72, size],
          colours: BLOSSOM,
          spray: 'blossom',
          cards: kit.fine ? 170 : 34,
          leaf: size * (kit.fine ? 0.36 : 0.72),
        },
        [side * (10.2 + x), y, -12.7 + z]
      );
    }
  }
}

/** Local places of London's bare trees behind the garden walls, as in holborn-trees.ts. */
const BEHIND = [
  [23.3, -20.5, 8.5],
  [22.1, -34, 10.5],
  [25.3, -41.5, 12],
  [20.3, -49.5, 11],
  [11.3, -51.5, 12.5],
] as const;

function gardenBlossom(kit: StreetKit, rng: () => number) {
  for (const [x, z, height] of BEHIND)
    for (const side of [-1, 1])
      for (const [along, up, across, size] of [
        [0, 0.8, 0.2, 2.5],
        [-1.9, 0.62, -0.7, 2],
        [1.8, 0.6, 0.8, 2.1],
      ] as const)
        bushInStreet(
          kit,
          rng,
          { size: [size, size * 0.74, size], colours: BLOSSOM, spray: 'blossom', cards: 84, leaf: size * 0.42 },
          [side * x + along, height * up, z + across]
        );
}

function roseArch(kit: StreetKit, rng: () => number, z: number) {
  const count = 15;
  for (let i = 0; i <= count; i++) {
    const angle = Math.PI * (i / count);
    const at: Point = [Math.cos(angle) * 3.35, 4.45 + Math.sin(angle) * 3.35, z];
    bushInStreet(
      kit,
      rng,
      {
        size: [0.42, 0.42, 0.3],
        colours: i % 3 ? [0xff7fb2, 0xffb9d4, 0xffffff] : [0x8cc07a],
        spray: i % 3 ? 'blossom' : 'broad',
        cards: kit.fine ? 26 : 8,
        leaf: kit.fine ? 0.34 : 0.6,
      },
      at
    );
  }
}

const POT: Point = [-0.9, 16.25, -22.3];
const LEAN = new THREE.Euler(0.42, 0, -0.3, 'XYZ');
const CUP: Point = [8.35, 0.5, -21.15];
const TEA = 2.02;

export const holborn: Restyle = {
  without: ['court-name', 'court-clock', 'court-leaves', 'gaslight-halo'],
  paint,
  *add({ kit, atlas, group, london, rng, fine, keep, onTick }) {
    if (!fine) pastelPictures(london, keep);
    const board = nameBoard({
      text: '♥ Holborn Court ♥',
      field: '#e02a83',
      ink: '#ffffff',
      edge: '#ffd9ea',
      font: SCRIPT,
      size: 0.8,
      glow: 0.45,
    });
    kit.pane(atlas.cell('name', 480, 56, board), 0, 8.28, -19.77, 6.6, 0.78);
    kit.shape(
      DIAL,
      'pane',
      0xffffff,
      [0, 11.21, -19.69],
      [1.8, 1.8, 1],
      [0, 0, 0],
      atlas.cell('dial', 300, 300, teatime)
    );

    const pivot = new THREE.Matrix4().makeRotationFromEuler(LEAN).setPosition(...POT);
    kit.within(pivot, () => teapot(kit));
    kit.ball('trim', 0xff8fbb, [-0.4, 15.95, -22.4], [3.1, 0.62, 2.2]);
    for (const side of [-1, 1]) kit.ball('iron', 0xf0bf5a, [-0.4 + side * 3.05, 15.9, -21.6], [0.22, 0.22, 0.22]);

    kit.at(...CUP, 0.5, () => cup(kit, TEA));
    kit.at(-8.4, 0.36, -20.7, 0, () => cake(kit, [0, 0, 0], 2, 3, [0xff8fbb, 0xfff6ee, 0xffb9d4]));
    yield;
    longTable(kit, -9, -18.2);
    crowns(kit, rng);
    yield;
    if (fine) gardenBlossom(kit, rng);
    yield;
    roseArch(kit, rng, -19.5);
    for (const side of [-1, 1]) {
      bow(kit, [side * 5.72, 2.72, -8.3], 0.5, 0xff3f94);
      for (const [i, x] of [6.9, 8.6, 10.3, 12].entries()) {
        if (fine || !i) heart(kit, [side * x, 1.42, -8.5], 0.32, SWEETS[i % 2]);
      }
    }

    const top = new THREE.Mesh(lid(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
    top.name = 'teapot-lid';
    const hinge = new THREE.Group();
    hinge.applyMatrix4(pivot);
    hinge.add(top);
    group.add(hinge);
    onTick((t) => {
      const hop = Math.max(0, Math.sin(t * 2.1)) ** 6;
      top.position.y = 4.52 + hop * 0.42;
      top.rotation.z = Math.sin(t * 17) * 0.07 * hop;
    });
    const tip = new THREE.Vector3(5.9, 4.2, 0).applyMatrix4(pivot);
    const { x, y, z } = tip;
    onTick(
      pouring(
        group,
        [
          [x - 0.1, y - 0.02, z],
          [x + 0.5, y - 0.25, z],
          [x + 0.95, y - 1.6, z + 0.15],
          [x + 1.2, y - 5, z + 0.5],
          [x + 1.32, y - 10, z + 0.9],
          [x + 1.36, CUP[1] + TEA, z + 1.2],
        ],
        fine
      )
    );
    onTick(heartSteam(group, { from: [8.6, 2.9, -20.5], height: 5, size: 0.62, count: fine ? 9 : 4 }));
    onTick(petals(group, { seed: 41, count: fine ? 90 : 40, centre: [0, 0.1, -13], size: [24, 9, 10] }));
  },
};
