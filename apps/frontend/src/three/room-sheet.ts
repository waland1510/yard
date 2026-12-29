import * as THREE from 'three';
import { paintedLater } from './paint-later';
import { makeRng } from './rng';
import { FURNITURE, ON_WALLS } from './room-furniture';
import { POSES, type Pose } from './room-guests';
import type { Picture, RoomKind } from './room-picture';
import { type Place, packed } from './sheet-packing';
import { SHELF, STOCKS, stockShelf } from './stock-art';

const WIDTH = 2048;
const GUTTER = 8;
const SHELF_SCALE = 148;
const TAKES = 2;

const furniture = Object.values(FURNITURE).flat();
const onWalls = Object.values(ON_WALLS).flat();
const PICTURES: readonly (Picture & Partial<Pose>)[] = [...POSES, ...furniture, ...onWalls];

const { places, height: used } = packed(
  PICTURES.map(({ wide, tall, scale }) => [Math.round(wide * scale), Math.round(tall * scale)]),
  WIDTH,
  GUTTER
);
const [SHELF_W, SHELF_H] = [Math.round(SHELF.wide * SHELF_SCALE), Math.round(SHELF.tall * SHELF_SCALE)];
const PER_ROW = Math.floor(WIDTH / (SHELF_W + GUTTER));
const HEIGHT = Math.ceil((used + Math.ceil((STOCKS.length * TAKES) / PER_ROW) * (SHELF_H + GUTTER)) / 64) * 64;

const shelfPlace = (i: number): Place => ({
  x: (i % PER_ROW) * (SHELF_W + GUTTER),
  y: used + Math.floor(i / PER_ROW) * (SHELF_H + GUTTER),
  w: SHELF_W,
  h: SHELF_H,
});

const cells = places.map(({ x, y, w, h }) => new THREE.Vector4(x / WIDTH, 1 - (y + h) / HEIGHT, w / WIDTH, h / HEIGHT));
const spans = PICTURES.map(
  ({ wide, tall, back = 0, onSill, blue, lettered }) =>
    new THREE.Vector4(
      wide,
      tall,
      back,
      Number(onSill ?? false) + 2 * Number(blue ?? false) + 4 * Number(lettered ?? false)
    )
);

function firstAndCount(sets: Partial<Record<RoomKind, readonly Picture[]>>, from: number, kind: RoomKind): string {
  let first = from;
  for (const [name, set] of Object.entries(sets)) {
    if (name === kind) return `ivec2(${first}, ${set.length})`;
    first += set.length;
  }
  return 'ivec2(0, 0)';
}

const choose = (sets: Partial<Record<RoomKind, readonly Picture[]>>, from: number) =>
  `roomKind == 0 ? ${firstAndCount(sets, from, 'home')} : roomKind == 1 ? ${firstAndCount(sets, from, 'office')} : ${firstAndCount(sets, from, 'shop')}`;

const glsl = (value: number) => value.toFixed(6);

/** Colours come out multiplied by their alpha: lay them over with `roomOver`, not with `mix`. */
export const ROOM_PICTURES = /* glsl */ `
  uniform sampler2D roomSheet;
  uniform vec4 roomCells[${PICTURES.length}];
  uniform vec4 roomSpans[${PICTURES.length}];

  vec4 roomCut(vec4 cell, vec2 span, vec2 at, float grain) {
    vec2 spot = vec2(at.x / span.x + .5, at.y / span.y);
    if (min(spot.x, spot.y) < 0. || max(spot.x, spot.y) > 1.) return vec4(0.);
    float blur = clamp(log2(max(1., cell.z * ${glsl(WIDTH)} / span.x * grain)), 0., 5.);
    vec2 edge = exp2(blur) * .5 / (cell.zw * vec2(${glsl(WIDTH)}, ${glsl(HEIGHT)}));
    return textureLod(roomSheet, cell.xy + clamp(spot, edge, 1. - edge) * cell.zw, blur);
  }

  vec4 roomPicture(int which, vec2 at, float grain) {
    return roomCut(roomCells[which], roomSpans[which].xy, at, grain);
  }

  ivec2 roomThings() { return ${choose(FURNITURE, POSES.length)}; }
  ivec2 roomHangings() { return ${choose(ON_WALLS, POSES.length + furniture.length)}; }

  vec4 roomShelf(float stock, float take, vec2 at, float grain) {
    float i = stock * ${TAKES}. + take;
    vec2 corner = vec2(mod(i, ${PER_ROW}.) * ${glsl(SHELF_W + GUTTER)}, ${glsl(used)} + floor(i / ${PER_ROW}.) * ${glsl(SHELF_H + GUTTER)} + ${glsl(SHELF_H)});
    vec4 cell = vec4(corner.x / ${glsl(WIDTH)}, 1. - corner.y / ${glsl(HEIGHT)}, ${glsl(SHELF_W / WIDTH)}, ${glsl(SHELF_H / HEIGHT)});
    return roomCut(cell, vec2(${glsl(SHELF.wide)}, ${glsl(SHELF.tall)}), at, grain);
  }`;

let sheet: THREE.CanvasTexture | undefined;

export function roomPictures() {
  sheet ??= roomSheet();
  return { roomSheet: { value: sheet }, roomCells: { value: cells }, roomSpans: { value: spans } };
}

function roomSheet(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const made = paintedLater(new THREE.CanvasTexture(canvas), () => paintRooms(canvas));
  made.colorSpace = THREE.SRGBColorSpace;
  made.premultiplyAlpha = true;
  return made;
}

function paintRooms(canvas: HTMLCanvasElement) {
  [canvas.width, canvas.height] = [WIDTH, HEIGHT];
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');
  const paint = ({ x, y, w, h }: Place, wide: number, draw: Picture['draw']) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(x + w / 2, y + h);
    ctx.scale(w / wide, -w / wide);
    draw(ctx);
    ctx.restore();
  };
  PICTURES.forEach(({ wide, draw }, i) => {
    paint(places[i], wide, draw);
  });
  STOCKS.forEach((stock, i) => {
    for (let take = 0; take < TAKES; take++)
      paint(shelfPlace(i * TAKES + take), SHELF.wide, () => stockShelf(ctx, makeRng(i * 7 + take * 31 + 3), stock));
  });
  return canvas;
}
