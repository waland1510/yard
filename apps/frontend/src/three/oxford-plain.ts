import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintTexture } from './canvas-textures';
import { CENTRE, RADIUS } from './oxford-lights';
import { STONE } from './oxford-shops';
import { makeRng } from './rng';

type Painter = CanvasRenderingContext2D;
type Field = readonly [x: number, y: number, w: number, h: number];

export interface Doors {
  frame: string;
  glass: readonly [string, string];
  door: string;
}

export const ENTRANCE = { width: 6.8, height: 3 } as const;
const BAY = { width: 1.72, deep: 2.1 } as const;
const WALL = 2.4;
const TOP = 13.1;
/** Worlds that build something else on top cut the front off just above this. */
const SPLIT = 8.3;

export function paintDoors(c: Painter, { frame, glass, door }: Doors) {
  const { width: w, height: h } = ENTRANCE;
  const box = (colour: string, ...field: Field) => {
    c.fillStyle = colour;
    c.fillRect(...field);
  };
  const lobby = c.createLinearGradient(0, 0, 0, h);
  lobby.addColorStop(0, glass[0]);
  lobby.addColorStop(1, glass[1]);
  c.fillStyle = lobby;
  c.fillRect(0, 0, w, h);
  c.save();
  c.globalAlpha = 0.5;
  box(door, 0, 1.96, w, h - 1.96);
  c.globalAlpha = 0.42;
  for (const x of [0.62, 1.72, 4.48, 5.58]) box(door, x, 0.98, 0.6, 0.82);
  box(door, 0, 0.6, w, 0.12);
  c.globalAlpha = 0.85;
  box(door, 2.72, 1.42, 1.36, 0.78);
  box(door, 2.6, 0.76, 1.6, 0.26);
  for (let i = 0; i < 12; i++) box(glass[0], 2.76 + i * 0.112, 1.02, 0.02, 0.4);
  c.globalAlpha = 0.9;
  box(glass[0], 2.66, 1.38, 1.48, 0.06);
  for (const x of [0.69, 1.79, 4.55, 5.65]) {
    box(glass[0], x, 1.05, 0.46, 0.66);
    for (const [y, inset] of [
      [1.1, 0.05],
      [1.17, 0.11],
      [1.6, 0.08],
    ])
      box(door, x + inset, y, 0.46 - inset * 2, 0.045);
    c.beginPath();
    c.arc(x + 0.23, 1.41, 0.13, 0, Math.PI * 2);
    c.fill();
  }
  c.beginPath();
  c.moveTo(2.9, 2.2);
  c.lineTo(3.9, 2.2);
  c.lineTo(4.7, h);
  c.lineTo(2.1, h);
  c.fillStyle = door;
  c.fill();
  for (const x of [1.52, 5.28]) {
    c.fillStyle = '#fffbe9';
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.arc(x + i * 0.085, 0.84 - (i * i) / 160, 0.034, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
  const leaf = (w - 0.2) / 6;
  for (let i = 0; i < 6; i++) {
    const x = 0.1 + i * leaf;
    c.fillStyle = 'rgba(255,255,255,.16)';
    c.beginPath();
    c.moveTo(x + 0.1, 0.62);
    c.lineTo(x + 0.62, 0.62);
    c.lineTo(x + 0.1, 2.3);
    c.fill();
    box(door, x, h - 0.3, leaf, 0.3);
    box('rgba(0,0,0,.28)', x + 0.1, h - 0.26, leaf - 0.2, 0.2);
    for (const edge of [x, x + leaf - 0.07]) box(frame, edge, 0, 0.07, h);
    box(frame, x + leaf / 2 - 0.02, 0.1, 0.04, 0.4);
    box('#f3dfae', x + 0.13, 1.86, leaf - 0.26, 0.05);
    box(frame, x + 0.13, 1.91, leaf - 0.26, 0.025);
  }
  for (const [y, high] of [
    [0, 0.12],
    [0.48, 0.1],
    [h - 0.05, 0.05],
  ])
    box(frame, 0, y, w, high);
  for (const x of [0, w - 0.1]) box(frame, x, 0, 0.1, h);
}

const PER_METRE = 78;
const SHEET = { width: 1024, height: 1024 } as const;
const DOORS: Field = [(BAY.width + WALL) * PER_METRE + 10, 8, 680, 300];

function stones(c: Painter, [x0, y0, w, h]: Field) {
  const random = makeRng(671);
  for (let row = 0; row * 0.5 < h; row++) {
    for (let x = row % 2 ? -0.42 : 0; x < w; x += 0.86) {
      const tone = Math.round(random() * 12);
      c.fillStyle = `rgb(${200 + tone},${193 + tone},${196 + tone})`;
      const [left, right] = [Math.max(0, x), Math.min(w, x + 0.86)];
      c.fillRect(x0 + left, y0 + h - (row + 1) * 0.5, right - left - 0.03, 0.47);
    }
  }
}

function paintEnds(c: Painter) {
  c.save();
  c.scale(PER_METRE, PER_METRE);
  const w = BAY.width;
  const box = (colour: string, x: number, y: number, wide: number, high: number) => {
    c.fillStyle = colour;
    c.fillRect(x, TOP - y - high, wide, high);
  };
  box('#797375', 0, 0, w + WALL, TOP);
  const faces: Field[] = [
    [0, 0, w, TOP],
    [w, 0, WALL, TOP],
  ];
  for (const face of faces) {
    c.save();
    c.beginPath();
    c.rect(...face);
    c.clip();
    stones(c, face);
    c.restore();
  }
  for (const [y, high] of [
    [4.02, 0.2],
    [SPLIT - 0.2, 0.24],
    [TOP - 0.45, 0.45],
  ]) {
    box('#fffbf9', 0, y, w + WALL, high);
    box('#645e5d', 0, y - 0.05, w + WALL, 0.05);
  }
  box('rgba(20,14,18,.34)', 0, 0, 0.1, TOP);
  box('rgba(20,14,18,.34)', w - 0.1, 0, 0.1, TOP);
  for (const [y, light] of [
    [5.15, ['#ffffe3', '#ffdf7b']],
    [9.35, ['#475788', '#273053']],
  ] as const) {
    const x = w / 2 - 0.46;
    box('#fffefb', x - 0.12, y - 0.12, 1.16, 2.36);
    box('#ffffff', x + 0.36, y + 1.98, 0.2, 0.36);
    const pane = c.createLinearGradient(0, TOP - y - 2, 0, TOP - y);
    pane.addColorStop(0, light[0]);
    pane.addColorStop(1, light[1]);
    c.fillStyle = pane;
    c.fillRect(x, TOP - y - 2, 0.92, 2);
    for (const across of [0, 0.44, 0.87]) box('#ffffff', x + across, y, 0.05, 2);
    for (const up of [0, 0.48, 0.97, 1.47, 1.95]) box('#ffffff', x, y + up, 0.92, 0.05);
    box('#fffbf9', x - 0.16, y - 0.14, 1.24, 0.12);
  }
  const left = w / 2 - 0.52;
  box('#fffefb', left - 0.1, 0, 1.24, 2.62);
  box('#1c4041', left, 0.08, 1.04, 2);
  for (const [y, high] of [
    [0.28, 0.66],
    [1.1, 0.8],
  ]) {
    box('#3c797a', left + 0.13, y, 0.78, high);
    box('#254f50', left + 0.19, y + 0.06, 0.66, high - 0.12);
  }
  box('#f9dc88', left + 0.92, 0.98, 0.05, 0.22);
  box('#ffffd0', left, 2.15, 1.04, 0.37);
  box('#22272f', left + 0.5, 2.15, 0.04, 0.37);
  box('#b0b0af', left - 0.14, 0, 1.32, 0.09);
  box('#1d222a', w / 2 - 0.71, 2.74, 1.42, 0.38);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '900 0.2px Georgia, serif';
  c.fillText('STAGE DOOR', w / 2, TOP - 2.92, 1.28);
  const glow = c.createRadialGradient(w / 2, TOP - 3.42, 0.04, w / 2, TOP - 3.42, 1.5);
  glow.addColorStop(0, 'rgba(255,214,150,.75)');
  glow.addColorStop(1, 'rgba(255,190,110,0)');
  c.fillStyle = glow;
  c.fillRect(0, TOP - 4, w, 2.4);
  box('#1d222a', w / 2 - 0.17, 3.42, 0.34, 0.09);
  box('#ffffff', w / 2 - 0.1, 3.32, 0.2, 0.1);
  c.restore();
}

function onSheet(shape: THREE.BufferGeometry, [x, y, w, h]: Field) {
  const uv = shape.getAttribute('uv');
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (x + uv.getX(i) * w) / SHEET.width, 1 - (y + (1 - uv.getY(i)) * h) / SHEET.height);
  return shape;
}

export function doorway(out: number) {
  const span = ENTRANCE.width / RADIUS;
  const r = RADIUS + out;
  return new THREE.CylinderGeometry(r, r, ENTRANCE.height, 14, 1, true, -span / 2, span).translate(
    0,
    ENTRANCE.height / 2,
    -CENTRE
  );
}

function ends() {
  const sheets: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const angle = (side * Math.PI) / 4;
    const [out, along] = [
      [Math.sin(angle), Math.cos(angle)],
      [Math.cos(angle) * side, -Math.sin(angle) * side],
    ];
    const wall = (from: number, w: number, r: number, away: number, yaw: number) => {
      for (const [foot, head] of [
        [0, SPLIT],
        [SPLIT, TOP],
      ]) {
        const field: Field = [from * PER_METRE, (TOP - head) * PER_METRE, w * PER_METRE, (head - foot) * PER_METRE];
        sheets.push(
          onSheet(new THREE.PlaneGeometry(w, head - foot), field)
            .rotateY(yaw)
            .translate(out[0] * r + along[0] * away, (foot + head) / 2, out[1] * r + along[1] * away - CENTRE)
        );
      }
    };
    wall(0, BAY.width, RADIUS - BAY.deep, BAY.width / 2, angle);
    wall(BAY.width, WALL, RADIUS - WALL / 2, 0.02, angle + (side * Math.PI) / 2);
  }
  const joined = mergeGeometries(sheets);
  for (const sheet of sheets) sheet.dispose();
  return joined;
}

export function plainEntrance(group: THREE.Group) {
  const picture = paintTexture(SHEET.width, SHEET.height, (c) => {
    paintEnds(c);
    c.save();
    c.translate(DOORS[0], DOORS[1]);
    c.scale(DOORS[2] / ENTRANCE.width, DOORS[3] / ENTRANCE.height);
    paintDoors(c, { frame: '#30132d', glass: ['#ffe0a0', '#d9702f'], door: '#5c1b34' });
    c.restore();
  });
  const lobby = new THREE.Mesh(onSheet(doorway(0.03), DOORS), new THREE.MeshBasicMaterial({ map: picture }));
  lobby.name = 'oxford-lobby';
  const walls = new THREE.Mesh(
    ends(),
    new THREE.MeshStandardMaterial({ color: STONE, map: picture, emissiveMap: picture, emissive: 0x3b352b })
  );
  walls.name = 'oxford-ends';
  group.add(lobby, walls);
  return picture;
}
