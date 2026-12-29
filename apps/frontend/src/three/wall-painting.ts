import * as THREE from 'three';
import { type Line, painted, ribbon } from './painted-letters';
import { makeRng } from './rng';
import type { Ctx, Painter } from './street-atlas';
import { type StreetKit, tinted } from './street-kit';
import { WALL_TILE } from './wall-relief';

interface Patch {
  colour: THREE.Color;
  shapes: readonly Line[];
  box: THREE.Box2;
  level: number;
}

const PICTURE = { wide: 500, tall: 655 };
const SEEN = { x0: 0, y0: 115, x1: 500, y1: 615 };
const FLAT = 0.2;
const COAT = 0.0012;

const spot = (x: number, y: number) => new THREE.Vector2(x, y);

function cut(line: Line, inside: (p: THREE.Vector2) => number): Line {
  return line.flatMap((p, i) => {
    const before = line[(i + line.length - 1) % line.length];
    const [a, b] = [inside(before), inside(p)];
    const kept = b >= 0 ? [p] : [];
    return a >= 0 === b >= 0 ? kept : [before.clone().lerp(p, a / (a - b)), ...kept];
  });
}

const framed = (line: Line): Line =>
  [
    ({ x }: THREE.Vector2) => x - SEEN.x0,
    ({ x }: THREE.Vector2) => SEEN.x1 - x,
    ({ y }: THREE.Vector2) => y - SEEN.y0,
    ({ y }: THREE.Vector2) => SEEN.y1 - y,
  ].reduce(cut, line);

class Tracing {
  fillStyle = '#000000';
  strokeStyle = '#000000';
  lineWidth = 1;
  lineCap = 'butt';
  font = '';
  readonly patches: Patch[] = [];
  private at = new THREE.Matrix3();
  private readonly kept: Partial<Tracing>[] = [];
  private path: Line[] = [];

  save() {
    const { fillStyle, strokeStyle, lineWidth, lineCap } = this;
    this.kept.push(Object.assign({ fillStyle, strokeStyle, lineWidth, lineCap }, { at: this.at.clone() }));
  }

  restore() {
    Object.assign(this, this.kept.pop());
  }

  translate(x: number, y: number) {
    this.at.multiply(new THREE.Matrix3().makeTranslation(x, y));
  }

  rotate(by: number) {
    this.at.multiply(new THREE.Matrix3().makeRotation(by));
  }

  scale(x: number, y: number) {
    this.at.multiply(new THREE.Matrix3().makeScale(x, y));
  }

  beginPath() {
    this.path = [];
  }

  moveTo(x: number, y: number) {
    this.path.push([this.placed(x, y)]);
  }

  lineTo(x: number, y: number) {
    this.on(this.placed(x, y));
  }

  arc(x: number, y: number, radius: number, from: number, to: number, back = false) {
    this.ellipse(x, y, radius, radius, 0, from, to, back);
  }

  ellipse(x: number, y: number, rx: number, ry: number, turn: number, from: number, to: number, back = false) {
    const whole = Math.PI * 2;
    const raw = to - from;
    const sweep =
      Math.abs(raw) >= whole ? Math.sign(raw) * whole : back === raw < 0 ? raw : raw + (back ? -whole : whole);
    const steps = Math.max(5, Math.ceil(Math.abs(sweep) / (2 * Math.acos(1 - FLAT / Math.max(rx, ry, 1)))));
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    for (let i = 0; i <= steps; i++) {
      const angle = from + (sweep * i) / steps;
      const [px, py] = [Math.cos(angle) * rx, Math.sin(angle) * ry];
      this.lineTo(x + px * c - py * s, y + px * s + py * c);
    }
  }

  quadraticCurveTo(cx: number, cy: number, x: number, y: number) {
    this.curve(new THREE.QuadraticBezierCurve(this.pen(), this.placed(cx, cy), this.placed(x, y)));
  }

  bezierCurveTo(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
    this.curve(new THREE.CubicBezierCurve(this.pen(), this.placed(ax, ay), this.placed(bx, by), this.placed(x, y)));
  }

  fill() {
    this.lay(this.fillStyle, this.path);
  }

  stroke() {
    const half = (this.lineWidth * Math.sqrt(Math.abs(this.at.determinant()))) / 2;
    this.lay(
      this.strokeStyle,
      this.path.flatMap((line) => ribbon(line, half, this.lineCap === 'round'))
    );
  }

  fillRect(x: number, y: number, w: number, h: number) {
    this.lay(this.fillStyle, [
      [this.placed(x, y), this.placed(x + w, y), this.placed(x + w, y + h), this.placed(x, y + h)],
    ]);
  }

  measureText(text: string) {
    return { width: painted(text, this.size()).width };
  }

  fillText(text: string, x: number, y: number) {
    const { strokes, thick } = painted(text, this.size());
    const half = (thick * Math.sqrt(Math.abs(this.at.determinant()))) / 2;
    this.lay(
      this.fillStyle,
      strokes.flatMap((line) =>
        ribbon(
          line.map(([px, py]) => this.placed(x + px, y + py)),
          half,
          false
        )
      )
    );
  }

  private size() {
    return Number.parseFloat(this.font.replace(/^\D*/, '')) || 10;
  }

  private placed(x: number, y: number) {
    return spot(x, y).applyMatrix3(this.at);
  }

  private pen() {
    return this.path.at(-1)?.at(-1) ?? spot(0, 0);
  }

  private on(point: THREE.Vector2) {
    const line = this.path.at(-1);
    if (line) line.push(point);
    else this.path.push([point]);
  }

  private curve(curve: THREE.Curve<THREE.Vector2>) {
    for (const point of curve.getPoints(18).slice(1)) this.on(point);
  }

  private lay(style: string, lines: readonly Line[]) {
    if (!style.startsWith('#')) return;
    const shapes = lines.map(framed).filter((line) => line.length > 2);
    if (shapes.length === 0) return;
    const box = new THREE.Box2().setFromPoints(shapes.flat());
    const under = this.patches.filter((other) => other.box.intersectsBox(box)).map(({ level }) => level);
    this.patches.push({ colour: new THREE.Color(style), shapes, box, level: Math.max(-1, ...under) + 1 });
  }
}

function tracedPainting(painter: Painter): readonly Patch[] {
  const tracing = new Tracing();
  const ctx = tracing as unknown as Ctx;
  painter(ctx, ctx, PICTURE.wide, PICTURE.tall);
  return tracing.patches;
}

const made = new Map<Painter, THREE.BufferGeometry>();

function inBrick(painter: Painter, side: number, foot: number): THREE.BufferGeometry {
  const known = made.get(painter);
  if (known) return known;
  const [position, normal, uv, color]: number[][] = [[], [], [], []];
  const onWall = ({ x, y }: THREE.Vector2) =>
    spot((x / PICTURE.wide - 0.5) * side, foot + ((SEEN.y1 - y) / PICTURE.wide) * side);
  for (const { colour, shapes, level } of tracedPainting(painter)) {
    for (const shape of shapes) {
      const points = shape.map(onWall);
      for (const face of THREE.ShapeUtils.triangulateShape(points, [])) {
        const [a, b, c] = face.map((i) => points[i]);
        const turned = b.clone().sub(a).cross(c.clone().sub(a)) < 0;
        for (const { x, y } of turned ? [a, c, b] : [a, b, c]) {
          position.push(x, y, level * COAT);
          normal.push(0, 0, 1);
          uv.push(x / WALL_TILE, y / WALL_TILE);
          color.push(colour.r, colour.g, colour.b);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  made.set(painter, geometry);
  return geometry;
}

const BRICK = { course: WALL_TILE / 40, pair: WALL_TILE / 10, long: 0.66 };
const PAINT_ON_BRICK = 1.32;

function bareBricks(kit: StreetKit, wall: number, z: number, side: number, foot: number) {
  const rng = makeRng(Math.round(side * 100) + 7);
  const patches = Array.from({ length: 9 }, (_, i) => ({
    x: (i / 8 - 0.5) * side * 0.94 + (rng() - 0.5) * 0.5,
    y: foot + rng() ** 2 * 2.1,
    wide: 0.16 + rng() * 0.3,
    tall: 0.07 + rng() * 0.2,
  }));
  const { course, pair, long } = BRICK;
  for (let row = Math.ceil(foot / course); row * course < foot + 2.6; row++) {
    const shift = (row % 2) * 0.5;
    for (let c = Math.floor(-side / 2 / pair); c * pair < side / 2; c++) {
      for (const [from, wide] of [
        [0, long],
        [long, 1 - long],
      ]) {
        const [x, w, y] = [(c + shift + from) * pair, wide * pair, row * course];
        if (Math.abs(x + w / 2) + w / 2 > side / 2) continue;
        const near = Math.min(...patches.map((p) => Math.hypot((x + w / 2 - p.x) / p.wide, (y - p.y) / p.tall)));
        if (near + rng() * 0.7 > 1.25) continue;
        const uv = [x / WALL_TILE, y / WALL_TILE, (x + w) / WALL_TILE, (y + course) / WALL_TILE] as const;
        kit.sheet('wall', wall, [x, y, z], [w, 0, 0], [0, course, 0], wall, uv);
      }
    }
  }
}

function drips(kit: StreetKit, colour: number, side: number, foot: number) {
  const rng = makeRng(Math.round(side * 100) + 31);
  for (let i = 0; i < 17; i++) {
    const x = ((i + rng() * 0.8) / 17 - 0.5) * side;
    const [half, long] = [0.008 + rng() * 0.012, 0.05 + rng() ** 2 * 0.42];
    const tip = [0, 1, 2, 3, 4].map((k) => {
      const angle = Math.PI + (k * Math.PI) / 4;
      return [x + Math.cos(angle) * half * 1.3, foot - long + Math.sin(angle) * half * 1.5] as const;
    });
    kit.outline('wall', colour, [[x + half, foot], [x - half, foot], ...tip]);
  }
}

interface Wall {
  side: number;
  foot: number;
  colour: number;
}

const RIM = 0.17;
const RIM_PAINT = 0xefe3ca;

export function paintedFrame(kit: StreetKit, { side, foot }: Wall) {
  const far = side / 2 + RIM;
  const band = (x: number, y: number, w: number, h: number) =>
    kit.sheet('wall', RIM_PAINT, [x, y, 0], [w, 0, 0], [0, h, 0], RIM_PAINT, [
      x / WALL_TILE,
      y / WALL_TILE,
      (x + w) / WALL_TILE,
      (y + h) / WALL_TILE,
    ]);
  for (const y of [foot - RIM, foot + side]) band(-far, y, far * 2, RIM);
  for (const x of [-far, side / 2]) band(x, foot, RIM, side);
}

export function paintingUpClose(kit: StreetKit, painter: Painter, { side, foot, colour }: Wall) {
  kit.shape(inBrick(painter, side, foot), 'wall', tinted(0xffffff, PAINT_ON_BRICK), [0, 0, 0], [1, 1, 1]);
  bareBricks(kit, colour, 0.045, side, foot);
  drips(kit, RIM_PAINT, side + RIM * 2, foot - RIM);
}
