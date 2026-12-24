import * as THREE from 'three';
import type { CamdenArt, Sign } from './camden-art';
import { raisedWord } from './raised-word';
import type { SetKit } from './set-kit';
import { BULB, lit, type Point, type Shade, type StreetKit } from './street-kit';

const IRON = 0x25242b;
const BRASS = 0x9a7434;

function bulbFrame(kit: StreetKit, [x, y, z]: Point, [w, h]: readonly [number, number], step: number) {
  const [across, up] = [Math.round(w / step), Math.round(h / step)];
  const size = kit.fine ? 0.045 : 0.065;
  const bulb = (px: number, py: number) => {
    const alight = kit.extra() > 0.06;
    kit.shape(BULB, 'glow', alight ? lit(0xffb45e, 2.6) : lit(0x3a322c, 0.5), [px, py, z], [size, size, size]);
  };
  for (let i = 0; i <= across; i++) for (const side of [0, 1]) bulb(x - w / 2 + (i / across) * w, y + side * h);
  for (let i = 1; i < up; i++) for (const side of [-1, 1]) bulb(x + (side * w) / 2, y + (i / up) * h);
}

export function neonTube(kit: StreetKit, colour: Shade, a: Point, b: Point, radius = 0.022) {
  kit.rod('glow', colour, a, b, kit.fine ? radius : radius * 1.6);
  if (!kit.fine) return;
  for (const [x, y, z] of [a, b]) kit.ball('iron', 0x121118, [x, y, z], [radius * 1.7, radius * 1.7, radius * 1.7]);
}

export const NEON = { pink: lit(0xff2a62, 2.3), teal: lit(0x1fd6c4, 1.5) };

export function marketSign(kit: StreetKit, art: CamdenArt, [x, y, z]: Point) {
  const [w, h] = [8.48, 3.18];
  if (kit.fine) {
    kit.box('iron', IRON, [x, y - 0.08, z - 0.12], [w + 0.16, h + 0.16, 0.22]);
    for (const side of [-1, 1]) {
      kit.rod('iron', IRON, [x + side * 3.4, y + h, z - 0.2], [x + side * 3.4, y + h - 0.7, z - 1.1], 0.05);
    }
  }
  bulbFrame(kit, [x, y + 0.12, z + 0.05], [w - 0.24, h - 0.24], 0.34);
  kit.pane(art.market, x, y, z, w, h);
  raisedWord(kit, art.camden, [x, y + 1.13, z + 0.04], [6.5, 1.62], 0.22, 0x6a1526);
  raisedWord(kit, art.marketWord, [x, y + 0.3, z + 0.04], [4.2, 0.7], 0.14, 0x0e4a48);
  for (const side of [-1, 1]) neonTube(kit, NEON.pink, [x + side * 4.42, y, z], [x + side * 4.42, y + h, z], 0.035);
}

export function shopBoard(kit: StreetKit, { board, word }: Sign, [x, y, z]: Point, [w, h]: readonly [number, number]) {
  kit.box('solid', IRON, [x, y - 0.05, z + 0.03], [w + 0.1, h + 0.1, 0.06]);
  kit.pane(board, x, y, z + 0.065, w, h);
  raisedWord(kit, word, [x, y + h * 0.1, z + 0.07], [w * 0.72, h * 0.8], 0.12, 0x5c4632);
  if (!kit.fine) return;
  for (const side of [-0.3, 0.3]) {
    const px = x + side * w;
    kit.rod('iron', IRON, [px, y + h + 0.05, z], [px, y + h + 0.34, z + 0.3], 0.018);
    kit.rod('iron', IRON, [px, y + h + 0.34, z + 0.3], [px, y + h + 0.24, z + 0.52], 0.018);
    kit.ball('iron', IRON, [px, y + h + 0.2, z + 0.54], [0.12, 0.09, 0.12]);
    kit.ball('glow', lit(0xffc27a, 2.4), [px, y + h + 0.14, z + 0.55], [0.07, 0.05, 0.07]);
  }
}

const GROOVES = 24;

function pressed() {
  const [inner, outer] = [0.35, 0.965];
  const profile = [new THREE.Vector2(1, -0.012), new THREE.Vector2(0.992, 0.012)];
  for (let i = GROOVES * 2; i >= 0; i--) {
    const r = inner + ((outer - inner) * i) / (GROOVES * 2);
    const gap = i % 12 === 0;
    profile.push(new THREE.Vector2(r, gap ? 0.004 : i % 2 ? 0.013 : 0.007));
  }
  profile.push(new THREE.Vector2(0.33, 0.01), new THREE.Vector2(0, 0.01));
  const disc = new THREE.LatheGeometry(profile, 72).rotateX(Math.PI / 2);
  const { position } = disc.attributes;
  const color = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i), position.getY(i)];
    const r = Math.hypot(x, y);
    const wedge = Math.abs(Math.cos(Math.atan2(y, x) - 0.75)) ** 26;
    const track = r > inner && Math.round(((r - inner) / (outer - inner)) * GROOVES * 2) % 12 === 0;
    const tone = track ? 0.05 : 0.11 + 0.95 * wedge;
    color.set([tone, tone * 0.98, tone * 1.06], i * 3);
  }
  disc.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return disc;
}

const DISC_LOW = new THREE.CircleGeometry(1, 40);
const HOOP = new THREE.TorusGeometry(1, 0.012, 6, 72);
const HOOP_LOW = new THREE.TorusGeometry(1, 0.012, 4, 32);

export function giantRecord({ kit }: SetKit, art: CamdenArt, [x, y, z]: Point, r: number) {
  const hoop = kit.fine ? HOOP : HOOP_LOW;
  if (kit.fine) {
    const vinyl = pressed();
    kit.shape(vinyl, 'iron', 0x9a9aa4, [x, y, z], [r, r, r]);
    vinyl.dispose();
    for (const [dx, dy] of [
      [-0.6, 0.55],
      [0.6, 0.55],
      [0, -0.75],
    ])
      kit.rod('iron', IRON, [x + dx * r, y + dy * r, z - 0.02], [x + dx * r, y + dy * r + 0.25, z - 0.7], 0.06);
  } else kit.shape(DISC_LOW, 'solid', 0x17151d, [x, y, z], [r, r, 1]);
  kit.shape(hoop, 'glow', NEON.pink, [x, y, z + 0.03], [r, r, 1.6]);
  kit.shape(hoop, 'glow', NEON.teal, [x, y, z + 0.05], [r * 0.42, r * 0.42, 1.2]);
  const label = r * 0.33;
  kit.shape(DISC_LOW, 'pane', 0xffffff, [x, y, z + 0.055], [label, label, 1], [0, 0, -0.09], art.label);
  kit.shape(DISC_LOW, 'iron', BRASS, [x, y, z + 0.07], [0.09, 0.09, 1]);
}

const instep = (y: number) => (y > 2.7 ? -2.12 - (4.9 - y) * 0.07 : -2.28 - (2.7 - y) ** 1.5 * 0.62);

function boot(): { upper: THREE.BufferGeometry; sole: THREE.BufferGeometry } {
  const skin = new THREE.Shape();
  skin.moveTo(-0.1, 0.52);
  skin.bezierCurveTo(0.02, 1.1, -0.22, 2, -0.06, 3.1);
  skin.lineTo(0.02, 4.9);
  skin.quadraticCurveTo(-1, 5.06, -2.1, 4.92);
  skin.lineTo(-2.26, 2.72);
  skin.bezierCurveTo(-2.42, 2.1, -3.1, 1.86, -3.7, 1.72);
  skin.bezierCurveTo(-4.5, 1.6, -4.98, 1.2, -4.94, 0.52);
  skin.closePath();
  const upper = new THREE.ExtrudeGeometry(skin, {
    depth: 0.86,
    bevelThickness: 0.26,
    bevelSize: 0.13,
    bevelOffset: -0.13,
    bevelSegments: 5,
    curveSegments: 9,
  }).translate(0, 0, -0.43);
  const uv = upper.getAttribute('uv');
  const at = upper.getAttribute('position');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (at.getX(i) + 5) / 5.1, (at.getY(i) - 0.4) / 4.7);
  const tread = new THREE.Shape();
  tread.moveTo(0.08, 0);
  tread.lineTo(-1.5, 0);
  tread.lineTo(-1.66, 0.2);
  tread.lineTo(-2.2, 0.2);
  tread.lineTo(-2.4, 0.02);
  tread.lineTo(-4.6, 0.02);
  tread.quadraticCurveTo(-5.06, 0.1, -5.1, 0.52);
  tread.lineTo(0.08, 0.52);
  tread.closePath();
  const sole = new THREE.ExtrudeGeometry(tread, {
    depth: 1.2,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelOffset: -0.06,
    bevelSegments: 1,
    curveSegments: 5,
  }).translate(0, 0, -0.6);
  return { upper, sole };
}

export function giantBoot({ kit }: SetKit, art: CamdenArt, [x, y, z]: Point) {
  const { upper, sole } = boot();
  const paint = kit.fine ? 'pane' : 'solid';
  kit.shape(upper, paint, kit.fine ? 0xffffff : 0x7a2028, [x, y, z], [1, 1, 1], [0, 0, 0], art.boot);
  kit.shape(sole, 'solid', 0x17141a, [x, y, z], [1, 1, 1]);
  upper.dispose();
  sole.dispose();
  const rope = 0xd9c9a4;
  const rows = 6;
  const levels = Array.from({ length: rows + 1 }, (_, i) => 2.05 + (i / rows) * 2.62);
  levels.forEach((level, i) => {
    const edge = instep(level);
    for (const side of [-1, 1]) {
      const eyelet: Point = [x + edge + 0.42, y + level, z + side * 0.7];
      const corner: Point = [x + edge - 0.02, y + level + 0.12, z + side * 0.44];
      if (side > 0) kit.ball('iron', BRASS, eyelet, [0.085, 0.085, 0.03]);
      kit.rod('solid', rope, eyelet, corner, 0.05);
      const next = levels[i + 1];
      if (next === undefined) continue;
      const over: Point = [x + instep(next) - 0.02, y + next - 0.08, z - side * 0.44];
      kit.rod('solid', rope, [corner[0] - 0.03, corner[1], corner[2]], [over[0] - 0.03, over[1], over[2]], 0.05);
    }
  });
  const knot: Point = [x + instep(4.67) - 0.08, y + 4.8, z + 0.2];
  kit.ball('solid', rope, knot, [0.13, 0.11, 0.13]);
  for (const [dx, dy, dz] of [
    [-0.24, -0.62, 0.34],
    [-0.12, -0.86, 0.02],
    [-0.3, 0.16, 0.42],
  ])
    kit.rod('solid', rope, knot, [knot[0] + dx, knot[1] + dy, knot[2] + dz], 0.042);
  if (!kit.fine) return;
  kit.slab('iron', IRON, [x - 2.5, y - 0.14, z], [5.6, 0.24, 1.4]);
  for (const dx of [-0.6, -2.5, -4.4]) {
    kit.rod('iron', IRON, [x + dx, y - 0.2, z + 0.5], [x + dx, y - 1, z - 1.05], 0.06);
  }
  neonTube(kit, NEON.teal, [x - 5.2, y - 0.13, z + 0.73], [x + 0.2, y - 0.13, z + 0.73], 0.028);
}

export function roofStar(kit: StreetKit, [x, y, z]: Point) {
  const gold = lit(0xffb04a, 2.2);
  const tip = (i: number, r: number): Point => {
    const angle = (i * 4 * Math.PI) / 5;
    return [x + Math.sin(angle) * r, y + Math.cos(angle) * r, z];
  };
  for (let i = 0; i < 5; i++) {
    neonTube(kit, gold, tip(i, 1.1), tip(i + 1, 1.1), 0.036);
    if (kit.fine) {
      const [a, b] = [tip(i, 1.16), tip(i + 1, 1.16)];
      kit.rod('iron', IRON, [a[0], a[1], z - 0.09], [b[0], b[1], z - 0.09], 0.05);
    }
  }
  for (const side of [-1, 1])
    kit.rod('iron', IRON, [x + side * 0.9, y - 2.4, z - 0.3], [x + side * 0.5, y - 0.6, z - 0.1], 0.05);
}
