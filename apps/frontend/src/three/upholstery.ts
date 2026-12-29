import * as THREE from 'three';
import { holeIn, withHoles } from './cut-out';
import type { Paint } from './saloon-kit';
import type { Spot, TubeKit } from './tube-light';
import { chamfered } from './vehicle-coach';
import { type Outline, rectangle, rounded, type Shell, type ShellFace, surface } from './vehicle-shell';

export const look = ({ colour, ...rest }: Paint) => [colour, rest] as const;

function swollen(
  [wide, tall]: readonly [number, number],
  [across, up]: readonly [number, number],
  rise: (x: number, y: number) => number
) {
  const made = new THREE.PlaneGeometry(wide, tall, across, up).translate(0, tall / 2, 0);
  const { position } = made.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, rise(position.getX(i), position.getY(i)));
  made.computeVertexNormals();
  return made;
}

const seam = (x: number, y: number, [wide, tall]: readonly [number, number], soft: number) =>
  Math.sqrt(THREE.MathUtils.clamp(Math.min(wide / 2 - Math.abs(x), y, tall - y) / soft, 0, 1));

interface Cushion {
  size: readonly [wide: number, tall: number];
  at: Spot;
  turn?: Spot;
  leather: Paint;
}

export function buttoned(kit: TubeKit, { size, at, turn, leather }: Cushion, fine: boolean, lozenge = 0.15) {
  const { colour, ...look } = leather;
  const [wide, tall] = size;
  const [across, up] = [Math.round(wide / lozenge), Math.round(tall / lozenge)];
  const [w, h] = [wide / across, tall / up];
  const deep = 0.045;
  const swell = (x: number, y: number) => {
    const [u, v] = [(x + wide / 2) / w, y / h];
    const folds = Math.abs(Math.sin((Math.PI * (u + v)) / 2) * Math.sin((Math.PI * (u - v)) / 2));
    return deep * folds ** 0.42 * seam(x, y, size, 0.04);
  };
  const grain = fine ? 5 : 1;
  kit.shape(swollen(size, [across * grain, up * grain], swell), colour, at, look, turn);
  if (!fine) return;
  const stud = new THREE.IcosahedronGeometry(0.013, 1).scale(1, 1, 0.5);
  const studs: THREE.BufferGeometry[] = [];
  for (let i = 1; i < across; i++)
    for (let j = 1; j < up; j++)
      if ((i + j) % 2 === 0) studs.push(stud.clone().translate(i * w - wide / 2, j * h, 0.008));
  stud.dispose();
  for (const one of studs) kit.shape(one, colour, at, look, turn);
}

export function pleated(kit: TubeKit, { size, at, turn, leather }: Cushion, fine: boolean, pitch = 0.09, deep = 0.024) {
  const { colour, ...look } = leather;
  const [wide] = size;
  const across = Math.round(wide / pitch);
  const swell = (x: number, y: number) =>
    deep * Math.abs(Math.sin((Math.PI * across * (x + wide / 2)) / wide)) ** 0.5 * seam(x, y, size, 0.03);
  kit.shape(swollen(size, [across * (fine ? 6 : 2), fine ? 7 : 2], swell), colour, at, look, turn);
}

/** 44 triangles where `TubeKit.block` takes 108: a room must stay under 25,000. */
export function chunk(
  kit: TubeKit,
  fine: boolean,
  size: Spot,
  { colour, ...rest }: Paint,
  at: Spot,
  { turn, edge = 0.01 }: { turn?: Spot; edge?: number } = {}
) {
  if (fine) kit.shape(chamfered(...size, edge), colour, at, rest, turn);
  else kit.box(size, colour, at, rest, turn);
}

/** Without points along its edges a rectangle cuts through the bent bodywork. */
export const straight = (a0: number, b0: number, a1: number, b1: number) =>
  rounded(rectangle(a0, b0, a1, b1), 0.001, 1, 0.1);

export function lined(shell: Shell, face: ShellFace, outline: Outline, holes: readonly Outline[], deep: number) {
  const points = (line: Outline) => line.map(([a, b]) => new THREE.Vector2(a, b));
  const sheet = new THREE.Shape(points(outline));
  sheet.holes = holes.map((hole) => new THREE.Path(points(hole)));
  const made = new THREE.ShapeGeometry(sheet);
  const { position, normal } = made.attributes;
  for (let i = 0; i < position.count; i++) {
    const [a, b] = [position.getX(i), position.getY(i)];
    position.setXYZ(i, ...shell.at(face, a, b, -deep).toArray());
    normal.setXYZ(i, ...shell.normal(face, a, b).negate().toArray());
  }
  return made;
}

export function bent(shell: Shell, face: ShellFace, across: readonly number[], up: readonly number[], deep: number) {
  const made = new THREE.PlaneGeometry(1, 1, across.length - 1, up.length - 1);
  const { position, normal } = made.attributes;
  for (let i = 0; i < position.count; i++) {
    const [a, b] = [across[i % across.length], up[up.length - 1 - Math.floor(i / across.length)]];
    position.setXYZ(i, ...shell.at(face, a, b, -deep).toArray());
    normal.setXYZ(i, ...shell.normal(face, a, b).negate().toArray());
  }
  return made;
}

const evenly = (from: number, to: number, parts: number) =>
  Array.from({ length: parts + 1 }, (_, i) => from + ((to - from) * i) / parts);

export const lapped = (
  shell: Shell,
  face: ShellFace,
  [a0, b0, a1, b1]: readonly [number, number, number, number],
  [across, up]: readonly [across: number, up: number],
  deep: number
) => bent(shell, face, evenly(a0, a1, across), evenly(b0, b1, up), deep);

interface Wall {
  face: Exclude<ShellFace, 'top'>;
  across: readonly number[];
  up: readonly number[];
  holes: readonly Outline[];
  beyond: number;
}

export const walled = (shell: Shell, { face, across, up, holes, beyond }: Wall, deep: number) =>
  withHoles(
    bent(shell, face, across, up, deep),
    holes.map((hole) => holeIn(shell, face, hole, beyond))
  );

/** `inner` and `outer` must hold as many points each, in the same order. */
export function cheeks(inner: readonly THREE.Vector3[], outer: readonly THREE.Vector3[]): THREE.BufferGeometry {
  const corners = inner.flatMap((_, i) => {
    const next = (i + 1) % inner.length;
    return [inner[i], inner[next], outer[next], inner[i], outer[next], outer[i]];
  });
  const made = surface(
    corners.flatMap((corner) => corner.toArray()),
    new Array(corners.length * 2).fill(0),
    corners.map((_, i) => i)
  );
  made.computeVertexNormals();
  return made;
}

interface Frame {
  deep: number;
  cheek: Paint;
  bead: Paint;
  thick: number;
  sides?: number;
}

export function framed(
  kit: TubeKit,
  shell: Shell,
  face: ShellFace,
  pane: Outline,
  { deep, cheek, bead, thick, sides = 5 }: Frame
) {
  const line = (lift: number) => pane.map(([a, b]) => shell.at(face, a, b, lift));
  const nowhere: Spot = [0, 0, 0];
  const [[dark, soft], [bright, sheen]] = [look(cheek), look(bead)];
  kit.shape(cheeks(line(-deep), line(-0.002)), dark, nowhere, soft);
  kit.shape(shell.bead(face, pane, thick, { sides, closed: true, lift: -deep }), bright, nowhere, sheen);
}
