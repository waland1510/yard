import * as THREE from 'three';
import { brickwork } from './brickwork';
import { paintTexture } from './canvas-textures';
import { TFL_BLUE, TFL_RED } from './palette';
import { makeRng } from './rng';
import { bookingHall } from './station-hall';
import { StreetKit } from './street-kit';
import { dress, hitBox } from './vehicle-assembly';
import { cell, partsMat, placeUv, type Rect, type Swatch } from './vehicle-atlas';
import { type CoachKit, chamfered, coachwork, gridUv, turned } from './vehicle-coach';
import {
  cachedTexture,
  eveningLamp,
  hex,
  type Mat,
  makeHandle,
  nightLit,
  reflective,
  type VehicleHandle,
  vehicleNight,
} from './vehicle-kit';
import { every, sweep } from './vehicle-shell';

/** The origin is the middle of the front. */
export const STATION_FOOTPRINT = { width: 6.4, depth: 4.6 } as const;

interface StationLook {
  hover?: number;
  walls?: 'faience' | 'brick';
}

const { width: W, depth: D } = STATION_FOOTPRINT;
const H = 5.6;
const DOOR = { half: 1.4, top: 2.95 };
const UPSTAIRS = { spring: 4.42, radius: 0.62, sill: 4.1 };
const ARCHES = [-2.1, 0, 2.1] as const;
const SIDES = [1, -1] as const;
const HALL_BACK = -3.1;

const SHEET = [1024, 512] as const;
const CELLS = {
  sign: [0, 0, 704, 88],
  steamSign: [0, 88, 704, 88],
  bar: [704, 0, 320, 64],
  opened: [704, 64, 320, 112],
  hall: [0, 176, 512, 336],
  hallSide: [512, 176, 256, 336],
  window: [768, 176, 128, 128],
  poster: [896, 176, 128, 192],
  posterTwo: [768, 304, 128, 192],
  white: [900, 372, 24, 24],
  red: [932, 372, 24, 24],
  blue: [964, 372, 24, 24],
  globe: [996, 372, 24, 24],
  warm: [900, 404, 24, 24],
  green: [932, 404, 24, 24],
} as const satisfies Record<string, Rect>;
type StationCell = keyof typeof CELLS;

const on = (geometry: THREE.BufferGeometry, name: StationCell) => placeUv(geometry, CELLS[name], ...SHEET);

function plain(geometry: THREE.BufferGeometry, name: StationCell) {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.5);
  return on(geometry, name);
}

function tiles(ctx: CanvasRenderingContext2D, [x, y, w, h]: Rect, ink: string, line: string) {
  const size = 14;
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = line;
  for (let row = 0; row * size < h; row++) {
    ctx.fillRect(x, y + row * size, w, 1);
    for (let col = 0; col * size * 2 < w + size; col++) {
      ctx.fillRect(x + col * size * 2 + (row % 2) * size, y + row * size, 1, size);
    }
  }
}

function poster(ctx: CanvasRenderingContext2D, [x, y, w, h]: Rect, [paper, ink, shade]: string[], lines: string[]) {
  ctx.fillStyle = paper;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.72);
  ctx.quadraticCurveTo(x + w * 0.4, y + h * 0.4, x + w, y + h * 0.62);
  ctx.lineTo(x + w, y + h * 0.78);
  ctx.lineTo(x, y + h * 0.78);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + w * 0.68, y + h * 0.33, w * 0.14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.font = `800 ${Math.round(w * 0.17)}px Georgia, serif`;
  ctx.fillText(lines[0], x + w / 2, y + h * 0.12, w * 0.9);
  ctx.font = `700 ${Math.round(w * 0.1)}px Arial, sans-serif`;
  ctx.fillText(lines[1], x + w / 2, y + h * 0.89, w * 0.9);
}

function paintSheet(ctx: CanvasRenderingContext2D, scale: number) {
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1b1c20';
  ctx.fillRect(0, 0, ...SHEET);
  const board = (name: StationCell, ground: string, ink: string, font: string, text: string, edge = ground) => {
    const [x, y, w, h] = CELLS[name];
    ctx.fillStyle = ground;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
    ctx.fillStyle = ink;
    ctx.font = font;
    ctx.fillText(text, x + w / 2, y + h / 2 + 4, w * 0.9);
  };
  const serif = 'Georgia, "Times New Roman", serif';
  board('sign', hex(TFL_BLUE), '#ffffff', '700 62px Arial, sans-serif', 'U N D E R G R O U N D');
  board('steamSign', '#16402a', '#fbefcf', `700 60px ${serif}`, 'UNDERGROUND', '#e6c063');
  board('bar', hex(TFL_BLUE), '#ffffff', '700 42px Arial, sans-serif', 'UNDERGROUND');
  board('opened', '#1b2a22', '#f0dca6', `700 58px ${serif}`, 'EST. 1863', '#e6c063');

  const [hx, hy, hw, hh] = CELLS.hall;
  tiles(ctx, CELLS.hall, '#e6dcc0', 'rgba(120,100,70,0.35)');
  tiles(ctx, [hx, hy + hh * 0.62, hw, hh * 0.38], '#2f5a45', 'rgba(10,30,20,0.5)');
  ctx.fillStyle = '#7c1d1d';
  ctx.fillRect(hx, hy + hh * 0.59, hw, 9);
  const mouth = ctx.createLinearGradient(0, hy + 90, 0, hy + hh);
  mouth.addColorStop(0, '#caa46a');
  mouth.addColorStop(0.55, '#7a5a34');
  mouth.addColorStop(1, '#2a1c10');
  ctx.fillStyle = '#6b1a1a';
  ctx.beginPath();
  ctx.arc(hx + hw / 2, hy + 170, 98, Math.PI, 0);
  ctx.lineTo(hx + hw / 2 + 98, hy + hh);
  ctx.lineTo(hx + hw / 2 - 98, hy + hh);
  ctx.fill();
  ctx.fillStyle = mouth;
  ctx.beginPath();
  ctx.arc(hx + hw / 2, hy + 170, 84, Math.PI, 0);
  ctx.lineTo(hx + hw / 2 + 84, hy + hh);
  ctx.lineTo(hx + hw / 2 - 84, hy + hh);
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const inset = 78 - i * 5;
    ctx.fillStyle = `rgba(255,226,170,${0.5 - i * 0.045})`;
    ctx.fillRect(hx + hw / 2 - inset, hy + hh - 10 - i * 11, inset * 2, 3);
  }
  ctx.fillStyle = hex(TFL_BLUE);
  ctx.fillRect(hx + hw / 2 - 78, hy + 26, 156, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 23px Arial, sans-serif';
  ctx.fillText('TO THE TRAINS', hx + hw / 2, hy + 44, 144);
  for (const x of [hx + 28, hx + hw - 128]) {
    ctx.fillStyle = '#4a2f1a';
    ctx.fillRect(x - 6, hy + 84, 112, 150);
    ctx.fillStyle = '#ffe9b4';
    ctx.fillRect(x + 6, hy + 98, 88, 92);
    ctx.fillStyle = '#5a3a24';
    ctx.beginPath();
    ctx.arc(x + 50, hy + 142, 15, 0, Math.PI * 2);
    ctx.roundRect(x + 24, hy + 158, 52, 32, 12);
    ctx.fill();
    ctx.fillStyle = '#f0dca6';
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillText('TICKETS', x + 50, hy + 213, 90);
  }

  const [sx, sy, sw, sh] = CELLS.hallSide;
  tiles(ctx, CELLS.hallSide, '#e2d7ba', 'rgba(120,100,70,0.35)');
  tiles(ctx, [sx, sy + sh * 0.62, sw, sh * 0.38], '#2f5a45', 'rgba(10,30,20,0.5)');
  ctx.fillStyle = '#7c1d1d';
  ctx.fillRect(sx, sy + sh * 0.59, sw, 9);
  poster(ctx, [sx + 76, sy + 34, 104, 150], ['#e9dcb4', '#22303c', '#3d6d7c'], ['KEW', 'IN BLOSSOM TIME']);
  poster(ctx, CELLS.poster, ['#f0e2b8', '#7a1d1d', '#c8782a'], ['THE HEATH', 'BY THE NORTHERN TRAINS']);
  poster(ctx, CELLS.posterTwo, ['#20364a', '#f2e3b4', '#d8a23c'], ['STARLIGHT', 'LAST TRAIN 12.40']);

  const [wx, wy, ww, wh] = CELLS.window;
  const room = ctx.createLinearGradient(0, wy, 0, wy + wh);
  room.addColorStop(0, '#ffe7ae');
  room.addColorStop(0.5, '#d99f55');
  room.addColorStop(1, '#5c3a1f');
  ctx.fillStyle = room;
  ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = 'rgba(64,36,20,0.55)';
  ctx.fillRect(wx + 14, wy + 74, 30, 54);
  ctx.fillRect(wx + 88, wy + 60, 26, 68);
  ctx.beginPath();
  ctx.arc(wx + 62, wy + 78, 11, 0, Math.PI * 2);
  ctx.roundRect(wx + 44, wy + 90, 36, 38, 10);
  ctx.fill();

  for (const [name, colour] of [
    ['white', '#f4efe2'],
    ['red', hex(TFL_RED)],
    ['blue', hex(TFL_BLUE)],
    ['globe', '#fff0c8'],
    ['warm', '#e8b368'],
    ['green', '#24463a'],
  ] as const) {
    const [x, y, w, h] = CELLS[name];
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, h);
  }
}

const ROWS = 8;
const COLUMNS = 4;

function faience(size: number): THREE.Texture {
  const texture = paintTexture(size, size, (ctx) => {
    const rng = makeRng(1906);
    const [w, h] = [size / COLUMNS, size / ROWS];
    ctx.fillStyle = '#1f0a0a';
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLUMNS; col++) {
        const tone = rng();
        const colour = `hsl(${2 + rng() * 8}, ${46 + tone * 10}%, ${17 + tone * 10}%)`;
        for (const wrap of [0, -size]) {
          const [x, y] = [col * w + (row % 2) * (w / 2) + wrap, row * h];
          const glaze = ctx.createLinearGradient(0, y, 0, y + h);
          glaze.addColorStop(0, 'rgba(255,214,196,0.18)');
          glaze.addColorStop(0.35, 'rgba(255,214,196,0)');
          glaze.addColorStop(1, 'rgba(0,0,0,0.28)');
          for (const fill of [colour, glaze]) {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 4);
            ctx.fill();
          }
        }
      }
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

export function glazeRelief(size: number): THREE.DataTexture {
  const rng = makeRng(77);
  const tilt = Array.from({ length: ROWS * COLUMNS }, () => [rng() - 0.5, rng() - 0.5]);
  const data = new Uint8Array(size * size * 4);
  const edge = (t: number) => (t < 0.12 ? -(1 - t / 0.12) : t > 0.88 ? (t - 0.88) / 0.12 : 0);
  for (let y = 0; y < size; y++) {
    const across = (y / size) * ROWS;
    const row = Math.floor(across);
    for (let x = 0; x < size; x++) {
      const along = (x / size) * COLUMNS + (row % 2 ? 0 : 0.5);
      const [leanX, leanY] = tilt[row * COLUMNS + (Math.floor(along) % COLUMNS)];
      const u = along - Math.floor(along);
      const v = across - row;
      const normal = new THREE.Vector3(edge(u) * 0.7 + leanX * 0.1, edge(v) * 0.7 + leanY * 0.1, 1).normalize();
      data.set([(normal.x + 1) * 127.5, (normal.y + 1) * 127.5, (normal.z + 1) * 127.5, 255], (y * size + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function brickMat(colour: number): Mat {
  const map = cachedTexture('steam-age-bricks', () => {
    const texture = paintTexture(512, 512, (ctx) => brickwork(1863, '#8a8272', 26)(ctx, 512));
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    return texture;
  });
  return new THREE.MeshStandardMaterial({ map, color: colour, roughness: 0.88 });
}

/** Only for walls whose uv comes from `gridUv`. */
export function glazedMat(fine: boolean): Mat {
  const glazed = new THREE.MeshStandardMaterial({ roughness: fine ? 0.24 : 0.4 });
  if (!fine) return glazed;
  glazed.normalMap = cachedTexture('station-glaze', () => glazeRelief(256));
  return reflective(glazed, 0.8);
}

function wallMat(walls: 'faience' | 'brick', fine: boolean): Mat {
  if (walls === 'brick') return brickMat(0xb98f5c);
  const glazed = glazedMat(fine);
  const size = fine ? 512 : 256;
  glazed.map = cachedTexture(`station-faience-${size}`, () => faience(size));
  return glazed;
}

function wall(kit: CoachKit, geometry: THREE.BufferGeometry, place?: THREE.Matrix4) {
  if (place) geometry.applyMatrix4(place);
  kit.add('paint', gridUv(geometry));
}

const at = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

function front(kit: CoachKit) {
  const { fine } = kit;
  const facade = new THREE.Shape();
  facade.moveTo(-W / 2, 0);
  facade.lineTo(-DOOR.half, 0);
  facade.lineTo(-DOOR.half, DOOR.top);
  facade.lineTo(DOOR.half, DOOR.top);
  facade.lineTo(DOOR.half, 0);
  facade.lineTo(W / 2, 0);
  facade.lineTo(W / 2, H);
  facade.lineTo(-W / 2, H);
  for (const x of ARCHES) {
    const { radius, spring, sill } = UPSTAIRS;
    const light = new THREE.Path();
    light.moveTo(x - radius, sill);
    light.lineTo(x + radius, sill);
    light.lineTo(x + radius, spring);
    light.absarc(x, spring, radius, 0, Math.PI, false);
    facade.holes.push(light);
  }
  for (const side of SIDES) {
    const [from, to] = [side * 1.92, side * 2.76].sort((a, b) => a - b);
    const light = new THREE.Path();
    light.moveTo(from, 1.05);
    light.lineTo(to, 1.05);
    light.lineTo(to, 2.5);
    light.lineTo(from, 2.5);
    facade.holes.push(light);
  }
  const depth = 0.3;
  const curveSegments = fine ? 16 : 7;
  wall(kit, new THREE.ExtrudeGeometry(facade, { depth, bevelEnabled: false, curveSegments }), at(0, 0, -depth));
}

function windows(kit: CoachKit) {
  const { fine } = kit;
  const { radius, spring, sill } = UPSTAIRS;
  const segments = fine ? 16 : 7;
  for (const x of ARCHES) {
    if (!fine) {
      const pane = new THREE.PlaneGeometry(radius * 2, spring + radius - sill);
      kit.add('lamps', on(pane, 'window'), at(x, (sill + spring + radius) / 2, -0.24));
    }
    const outline = [
      new THREE.Vector3(x + radius, sill, 0),
      ...every(0, segments, 1).map((i) => {
        const turn = (i / segments) * Math.PI;
        return new THREE.Vector3(x + Math.cos(turn) * radius, spring + Math.sin(turn) * radius, 0);
      }),
      new THREE.Vector3(x - radius, sill, 0),
    ];
    const out = new THREE.Vector3(0, 0, 1);
    const moulding = outline.map((spot) => ({ at: spot, out }));
    wall(kit, sweep(moulding, 0.075, fine ? 6 : 3));
    kit.box('white', [radius * 2 + 0.3, 0.09, 0.2], [x, sill - 0.05, 0.03], { round: 0.02 });
    if (!fine) continue;
    wall(kit, chamfered(0.22, 0.34, 0.2, 0.03), at(x, spring + radius + 0.12, 0.04));
    for (const bar of [-0.22, 0.22]) kit.box('cream', [0.04, 0.92, 0.05], [x + bar, sill + 0.44, -0.2]);
    kit.box('cream', [radius * 2, 0.045, 0.05], [x, spring, -0.2]);
  }
  for (const side of SIDES) {
    const x = side * 2.34;
    if (!fine) kit.add('lamps', on(new THREE.PlaneGeometry(0.84, 1.45), 'window'), at(x, 1.775, -0.24));
    kit.box('white', [1.0, 0.1, 0.18], [x, 1.0, 0.02], { round: 0.02 });
    kit.box('cream', [0.045, 1.45, 0.05], [x, 1.775, -0.2]);
    kit.box('cream', [0.84, 0.045, 0.05], [x, 2.1, -0.2]);
  }
}

function rooms(seed: number) {
  const kit = new StreetKit(true, makeRng(seed * 31 + 7));
  const { radius, spring, sill } = UPSTAIRS;
  for (const x of ARCHES) {
    const lit = kit.extra() < 0.6 ? 0.85 : 0;
    kit.room(
      { kind: 'office', room: [2.1, 2.4, 3.4, 0.7], panes: [3, 1], light: lit, drapes: 0.3 },
      [x, sill, -0.24],
      [radius * 2, spring + radius - sill]
    );
  }
  for (const side of SIDES) {
    kit.room(
      { kind: 'shop', room: [1.5, 2.7, 2.2, 0.85], panes: [2, 2], light: 0.9, drapes: 0 },
      [side * 2.34, 1.05, -0.24],
      [0.84, 1.45]
    );
  }
  return kit.glazing.meshes(0.35 + 0.65 * vehicleNight.value);
}

function mouldings(kit: CoachKit) {
  const { fine } = kit;
  const course = (y: number, height: number, out: number, name: 'wall' | Swatch) => {
    const size = [W + out * 2, height, D + out] as const;
    if (name !== 'wall') return kit.box(name, size, [0, y, (out - D) / 2], { round: 0.03 });
    return wall(kit, fine ? chamfered(...size, 0.03) : new THREE.BoxGeometry(...size), at(0, y, (out - D) / 2));
  };
  course(H + 0.02, 0.16, 0.24, 'cream');
  course(H - 0.14, 0.16, 0.13, 'cream');
  course(H + 0.2, 0.26, 0.02, 'wall');
  kit.box('gunmetal', [W - 0.4, 0.06, D - 0.4], [0, H + 0.2, -D / 2]);
  for (const x of [-3.05, -1.63, 1.63, 3.05]) {
    wall(kit, fine ? chamfered(0.3, 3.0, 0.16, 0.03) : new THREE.BoxGeometry(0.3, 3.0, 0.16), at(x, 1.62, 0.05));
    if (!fine) continue;
    kit.box('cream', [0.38, 0.14, 0.24], [x, 3.14, 0.07], { round: 0.03 });
    wall(kit, chamfered(0.38, 0.4, 0.24, 0.03), at(x, 0.2, 0.07));
  }
  if (!fine) return;
  for (const x of every(-3.05, 3.05, 0.305)) kit.box('cream', [0.13, 0.12, 0.12], [x, H - 0.28, 0.06]);
  for (const side of SIDES) {
    for (const z of every(-4.4, -0.2, 0.42)) kit.box('cream', [0.12, 0.12, 0.14], [side * (W / 2 + 0.05), H - 0.28, z]);
  }
}

function flanks(kit: CoachKit) {
  const { fine } = kit;
  wall(kit, new THREE.BoxGeometry(W, H, 0.3), at(0, H / 2, -D + 0.15));
  for (const side of SIDES) {
    const face = side * (W / 2);
    wall(kit, new THREE.BoxGeometry(0.3, H, D - 0.3), at(face - side * 0.15, H / 2, -D / 2 - 0.15));
    kit.box('cream', [0.08, 0.14, D], [face + side * 0.03, 3.22, -D / 2]);
    if (!fine) continue;
    for (const [i, z] of [-1.25, -3.35].entries()) {
      const out = new THREE.Vector3(side, 0, 0);
      const arch = every(0, 14, 1).map((k) => {
        const turn = (k / 14) * Math.PI;
        return { at: new THREE.Vector3(face, 4.1 + Math.sin(turn) * 0.66, z + Math.cos(turn) * 0.66 * side), out };
      });
      wall(kit, sweep(arch, 0.07, 6));
      kit.box('white', [0.12, 0.08, 1.5], [face + side * 0.04, 4.06, z], { round: 0.02 });
      kit.box('gloss', [0.05, 1.5, 1.04], [face + side * 0.02, 1.8, z], { round: 0.015 });
      const sheet = new THREE.PlaneGeometry(0.92, 1.38).rotateY((side * Math.PI) / 2);
      kit.add('lamps', on(sheet, i === 0 ? 'poster' : 'posterTwo'), at(face + side * 0.05, 1.8, z));
      kit.box('gloss', [0.2, 0.05, 0.6], [face + side * 0.1, 2.62, z], { round: 0.02 });
    }
    for (const z of [-0.12, -2.3, -4.45]) wall(kit, chamfered(0.14, 3.1, 0.3, 0.03), at(face + side * 0.03, 1.6, z));
  }
}

function paintedHall(kit: CoachKit) {
  const depth = -HALL_BACK - 0.3;
  const middle = HALL_BACK + depth / 2;
  const back = new THREE.PlaneGeometry(DOOR.half * 2 + 0.6, DOOR.top + 0.1);
  kit.add('saloon', on(back, 'hall'), at(0, DOOR.top / 2 + 0.1, HALL_BACK));
  for (const side of SIDES) {
    const face = new THREE.PlaneGeometry(depth, DOOR.top + 0.1).rotateY((-side * Math.PI) / 2);
    kit.add('saloon', on(face, 'hallSide'), at(side * (DOOR.half + 0.12), DOOR.top / 2 + 0.1, middle));
  }
  const lid = new THREE.PlaneGeometry(DOOR.half * 2 + 0.6, depth).rotateX(Math.PI / 2);
  kit.add('saloon', plain(lid, 'warm'), at(0, DOOR.top + 0.08, middle));
  const floor = new THREE.PlaneGeometry(DOOR.half * 2 + 0.3, depth).rotateX(-Math.PI / 2);
  kit.add('parts', cell(floor, 'stone'), at(0, 0.17, middle));
  for (const z of [-0.9, -2.1]) {
    kit.add('lamps', plain(new THREE.SphereGeometry(0.13, 6, 4), 'globe'), at(0, 2.6, z));
    kit.box('gunmetal', [0.03, 0.34, 0.03], [0, 2.86, z]);
  }
}

function doorway(kit: CoachKit) {
  const { fine } = kit;
  kit.box('gunmetal', [DOOR.half * 2, 0.08, 0.1], [0, 2.42, -0.12]);
  const transom = new THREE.PlaneGeometry(DOOR.half * 2, 0.48);
  kit.add('lamps', plain(transom, 'warm'), at(0, 2.7, -0.16));
  for (const x of fine ? every(-1.12, 1.12, 0.28) : [-0.7, 0, 0.7]) {
    kit.box('gunmetal', [0.03, 0.48, 0.05], [x, 2.7, -0.13]);
  }
  for (const [y, z, tread] of [
    [0.08, 0.56, 0.5],
    [0.09, 0.04, 0.7],
  ]) {
    const top = z < 0.1 ? 0.17 : 0.09;
    const step = fine
      ? chamfered(DOOR.half * 2 + 1, top, tread, 0.025)
      : new THREE.BoxGeometry(DOOR.half * 2 + 1, top, tread);
    kit.add('parts', cell(step, 'stone'), at(0, top - y + y / 2, z));
  }
  if (!fine) return;
  kit.box('brass', [DOOR.half * 2, 0.012, 0.04], [0, 0.172, 0.36]);
  for (const side of SIDES) {
    const [from, to] = [side * DOOR.half, side * (DOOR.half - 0.42)];
    for (const x of every(0, 6, 1).map((i) => from + ((to - from) * i) / 6)) {
      kit.box('gunmetal', [0.018, 2.2, 0.018], [x, 1.27, -0.12]);
    }
    for (const y of every(0.3, 2.1, 0.3)) {
      for (const lean of [1, -1]) {
        kit.rod('gunmetal', new THREE.Vector3(from, y, -0.12), new THREE.Vector3(to, y + lean * 0.3, -0.12), 0.007);
      }
    }
  }
}

function signs(kit: CoachKit, walls: 'faience' | 'brick') {
  const { fine } = kit;
  const [ground, face]: [Swatch, StationCell] = walls === 'brick' ? ['gloss', 'steamSign'] : ['navy', 'sign'];
  kit.box(ground, [4.5, 0.66, 0.16], [0, 3.62, 0.09], { round: 0.03 });
  kit.add('accent', on(new THREE.PlaneGeometry(4.36, 0.545), face), at(0, 3.62, 0.175));
  kit.box('gunmetal', [DOOR.half * 2 + 1.4, 0.1, 1.05], [0, 3.1, 0.52], { round: 0.03 });
  kit.box('cream', [DOOR.half * 2 + 1.44, 0.05, 1.09], [0, 3.17, 0.52], { round: 0.02 });
  for (const side of SIDES) {
    const [x, y] = [side * 1.63, 2.5];
    kit.add('lamps', plain(new THREE.SphereGeometry(0.12, fine ? 14 : 6, fine ? 10 : 4), 'globe'), at(x, y, 0.32));
    kit.rod('gunmetal', new THREE.Vector3(x, y + 0.2, 0.1), new THREE.Vector3(x, y + 0.14, 0.32), 0.022);
    if (fine) {
      kit.rod(
        'gunmetal',
        new THREE.Vector3(side * 1.95, 3.18, 0.98),
        new THREE.Vector3(side * 1.95, 3.95, 0.06),
        0.016
      );
    }
  }
}

function totem(kit: CoachKit) {
  const { fine } = kit;
  const place = new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(W / 2 - 0.3, 0, 2);
  const turnedTo = (flip: number, z: number) =>
    place.clone().multiply(new THREE.Matrix4().makeRotationY(flip).setPosition(0, 3.7, flip === 0 ? z : -z));
  kit.trim(
    'gunmetal',
    new THREE.CylinderGeometry(0.05, 0.07, 3.02, fine ? 14 : 7).translate(0, 1.51, 0),
    place.clone()
  );
  if (fine) kit.trim('gunmetal', new THREE.CylinderGeometry(0.11, 0.14, 0.5, 14).translate(0, 0.25, 0), place.clone());
  const rim = turned(
    [
      [0.7, -0.05],
      [0.72, 0],
      [0.7, 0.05],
    ],
    fine ? 40 : 18,
    () => [0, 0]
  ).rotateY(-Math.PI / 2);
  kit.trim('gunmetal', rim, turnedTo(0, 0));
  for (const flip of [0, Math.PI]) {
    kit.add('accent', plain(new THREE.CircleGeometry(0.46, fine ? 32 : 14), 'white'), turnedTo(flip, 0.044));
    kit.add('accent', plain(new THREE.RingGeometry(0.44, 0.7, fine ? 40 : 18, 1), 'red'), turnedTo(flip, 0.05));
    kit.add('accent', on(new THREE.PlaneGeometry(1.62, 0.29), 'bar'), turnedTo(flip, 0.078));
  }
  kit.trim('navy', new THREE.BoxGeometry(1.64, 0.31, 0.15), turnedTo(0, 0));
}

export function createUnderground(
  targetNodeId: number,
  { hover = 0x5c1c14, walls = 'faience' }: StationLook = {},
  fine = true
): VehicleHandle {
  const group = new THREE.Group();
  group.name = `underground-${targetNodeId}`;
  const brick = wallMat(walls, fine);
  const scale = fine ? 1 : 0.5;
  const sheet = cachedTexture(`station-sheet-${scale}`, () =>
    paintTexture(SHEET[0] * scale, SHEET[1] * scale, (ctx) => paintSheet(ctx, scale))
  );
  const lit = (night: number, day: number, color = 0xffffff) =>
    nightLit(
      new THREE.MeshStandardMaterial({ map: sheet, color, emissiveMap: sheet, emissive: 0xffffff, roughness: 0.35 }),
      { night, day }
    );
  const lamps = lit(1.15, 0.45);
  dress(
    group,
    coachwork(`station-${walls}`, fine, (kit) => {
      front(kit);
      windows(kit);
      mouldings(kit);
      flanks(kit);
      if (!fine) paintedHall(kit);
      doorway(kit);
      signs(kit, walls);
      totem(kit);
    }),
    { paint: brick, parts: partsMat(fine), lamps, saloon: lit(0.95, 0.4), accent: lit(0.4, 0.2, 0xa0a0a0) }
  );
  if (fine) group.add(...bookingHall(), ...rooms(targetNodeId));
  eveningLamp(group, { colour: 0xffb56a, intensity: 0.14, reach: 6, size: 0.8 }, { x: 0, y: 2.3, z: 0.9 });
  return makeHandle(
    group,
    hitBox(group, [W + 0.4, H + 0.6, D + 0.4], H / 2, -D / 2),
    'underground',
    targetNodeId,
    { tint: [brick], tintColor: hover, glow: [lamps] },
    {
      rideOffsetY: 0.4,
      rideForwardLocal: new THREE.Vector3(0, 0, -1),
    }
  );
}

export const stationSign = on;
