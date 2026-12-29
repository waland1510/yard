import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { darker, WHOLE } from '../court-kit';
import { PEA } from '../goods-shapes';
import { patchMaterial } from '../material-patch';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { makeRng, pickFloat, pickFrom } from '../rng';
import type { Ctx } from '../street-atlas';
import { bevelled } from '../street-furniture';
import type { Point, StreetKit } from '../street-kit';
import { flask, gingerJar, mortar } from '../wizard-flasks';
import type { Stage } from '../world-set';
import { HAN, HERBS } from './chinatown-shops';

const [COLUMNS, ROWS] = [5, 6];
const [PITCH, FACE] = [0.36, 0.305];
const [FOOT, TALL] = [0.24, 2.4];
const HALF = (COLUMNS * PITCH) / 2;
const [WOOD, DARK, BRASS] = [0x7a3f1f, 0x35190e, 0xc8953a];
const [GRID, PROUD] = [0.28, 0.3];

const drawerAt = (i: number): Point => [
  ((i % COLUMNS) - (COLUMNS - 1) / 2) * PITCH,
  FOOT + (Math.floor(i / COLUMNS) + 0.5) * PITCH,
  PROUD,
];

const FLANGE = (() => {
  const side = new THREE.Shape()
    .moveTo(-0.1, 0)
    .lineTo(0.04, 0)
    .quadraticCurveTo(0.15, 0.02, 0.17, 0.2)
    .quadraticCurveTo(0.08, 0.1, -0.1, 0.06)
    .closePath();
  return new THREE.ExtrudeGeometry(side, { depth: 0.7, bevelEnabled: false, curveSegments: 5 }).translate(0, 0, -0.35);
})();

function carcass(kit: StreetKit) {
  const block = ([w, h, d]: Point, at: Point, colour = WOOD, edge = 0.008) =>
    kit.shape(bevelled(w, h, d, edge), 'solid', colour, at, WHOLE);
  const wide = HALF * 2;
  kit.box('solid', DARK, [0, 0.14, -0.03], [wide + 0.02, TALL - 0.14, 0.52]);
  for (let i = 0; i <= COLUMNS; i++)
    block([0.044, TALL - FOOT, 0.06], [i * PITCH - HALF, (TALL + FOOT) / 2, GRID - 0.03], 0x5e2d16);
  for (let i = 0; i <= ROWS; i++) block([wide, 0.044, 0.056], [0, FOOT + i * PITCH, GRID - 0.03], 0x5e2d16);
  for (const side of [-1, 1]) {
    const x = side * (HALF + 0.045);
    for (const z of [GRID - 0.04, -0.28]) block([0.09, TALL, 0.1], [x, TALL / 2 + 0.02, z]);
    for (const y of [0.24, 1.32, 2.36]) block([0.06, 0.1, 0.48], [x, y, -0.02]);
    for (const y of [0.78, 1.84]) block([0.03, 0.94, 0.44], [x, y, -0.02], 0x8f4d26);
    for (const y of [0.09, 2.3]) block([0.1, 0.12, 0.11], [x, y, GRID - 0.04], BRASS, 0.012);
    kit.shape(FLANGE, 'solid', WOOD, [side * (HALF + 0.12), TALL + 0.13, 0.02], [side, 1, 1.1]);
  }
  block([wide + 0.2, 0.1, 0.08], [0, 0.15, GRID - 0.03]);
  block([wide + 0.24, 0.05, 0.68], [0, TALL + 0.03, 0.01], 0x5e2d16);
  block([wide + 0.3, 0.09, 0.76], [0, TALL + 0.1, 0.02]);
  for (const at of [-0.62, 0, 0.62]) block([0.09, TALL - 0.3, 0.03], [at, TALL / 2 + 0.05, -0.3], 0x4a2414);
}

const BREWS: readonly (readonly [colour: number, kind: number, x: number, wide: number, tall: number])[] = [
  [0x3fd0a8, 0, -0.42, 0.12, 0.33],
  [0xff7a4a, 1, -0.14, 0.075, 0.4],
  [0xb07aff, 2, 0.12, 0.12, 0.34],
  [0xffc64a, 3, 0.38, 0.1, 0.24],
  [0x5ab0ff, 0, 0.6, 0.095, 0.28],
];

export function chest(kit: StreetKit) {
  const top = TALL + 0.145;
  if (kit.fine) carcass(kit);
  else {
    kit.box('solid', DARK, [0, 0, 0], [HALF * 2 + 0.1, TALL, 0.6]);
    kit.box('solid', WOOD, [0, TALL, 0], [HALF * 2 + 0.3, 0.145, 0.78]);
    kit.box('solid', WOOD, [0, 0, 0.02], [HALF * 2 + 0.2, 0.2, 0.7]);
    for (const side of [-1, 1])
      kit.shape(FLANGE, 'solid', WOOD, [side * (HALF + 0.12), TALL + 0.13, 0.02], [side, 1, 1.1]);
    for (let i = 0; i < COLUMNS * ROWS; i++) {
      const [x, y] = drawerAt(i);
      const wood = [0x8f4d26, WOOD, 0xa35c30][i % 3];
      kit.sheet('solid', wood, [x - FACE / 2, y - FACE / 2, 0.31], [FACE, 0, 0], [0, FACE, 0]);
      kit.sheet('solid', 0xe8c98c, [x - 0.08, y, 0.318], [0.16, 0, 0], [0, 0.1, 0]);
    }
  }
  for (const [colour, kind, x, wide, tall] of BREWS)
    flask(kit, [x, top, 0.12 - Math.abs(x) * 0.1], [wide, tall], {
      colour,
      kind,
      strength: 1.1,
      label: kit.fine && kind !== 2 ? 0xe9d8ae : undefined,
    });
  gingerJar(kit, [-0.74, top, 0.02], 0.27, 0.37);
  if (kit.fine) mortar(kit, [0.84, top, 0.08], 0.2, 0xbfb8aa);
}

const LABELS = { columns: 5, rows: 2, cell: [96, 48] } as const;

function labels(ctx: Ctx) {
  const [w, h] = LABELS.cell;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w * LABELS.columns, h * (LABELS.rows + 1));
  HERBS.forEach((herb, i) => {
    const [x, y] = [(i % LABELS.columns) * w, Math.floor(i / LABELS.columns) * h];
    ctx.fillStyle = '#efe0b8';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#a3222c';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
    ctx.fillStyle = '#2a140c';
    ctx.font = `bold ${h * 0.6}px ${HAN}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(herb, x + w / 2, y + h * 0.54, w * 0.8);
  });
}

const PLAIN: UvRect = [0.5, 0.1, 0.5, 0.1];
const HERB_HEAP = new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2);
const PULL = new THREE.TorusGeometry(1, 0.14, 4, 12);

const drawer = () => {
  const [w, long] = [FACE * 0.9, 0.36];
  return modelled((kit) => {
    const put = (shape: THREE.BufferGeometry, colour: number, at: Point, size: Point = WHOLE, tilt?: Point) =>
      kit.shape(shape, 'solid', colour, at, size, tilt, PLAIN);
    put(bevelled(FACE, FACE, 0.024, 0.007), 0xffffff, [0, 0, -0.012]);
    put(bevelled(FACE - 0.05, FACE - 0.05, 0.012, 0.005), 0xe6dcd6, [0, 0, 0.002]);
    for (const side of [-1, 1])
      put(bevelled(0.014, FACE * 0.8, long, 0.003), 0xc9b8ac, [side * (w / 2 - 0.007), -0.016, -long / 2 - 0.02]);
    put(bevelled(w, 0.014, long, 0.003), 0x8a7468, [0, -FACE * 0.38, -long / 2 - 0.02]);
    put(HERB_HEAP, 0xb8c27a, [0, -FACE * 0.34, -0.17], [w * 0.46, FACE * 0.52, 0.15]);
    put(PEA, 0xffc66a, [0, -0.052, 0.01], [0.028, 0.028, 0.01]);
    put(PULL, 0xffc66a, [0, -0.083, 0.016], [0.031, 0.034, 0.05], [0.16, 0, 0]);
    kit.sheet('solid', 0xffffff, [-0.09, 0.012, 0.0095], [0.18, 0, 0], [0, 0.09, 0], 0xffffff, [
      0,
      1 - 1 / (LABELS.rows + 1),
      1 / LABELS.columns,
      1,
    ]);
  });
};

const TINTS = [0x8f4d26, 0x7a3f1f, 0xa35c30];

export function restlessDrawers(
  { group, keep }: Stage,
  chests: readonly (readonly [x: number, y: number, z: number, turn: number])[]
) {
  const each = COLUMNS * ROWS;
  const map = keep(paintTexture(LABELS.columns * LABELS.cell[0], (LABELS.rows + 1) * LABELS.cell[1], labels));
  const lacquer = patchMaterial(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, map }),
    'chest:labels',
    (shader) => {
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float paper;\nvoid main() {').replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
          paper = step(.334, uv.y);
          int herb = (gl_InstanceID * 7) % ${LABELS.columns * LABELS.rows};
          vMapUv += paper * vec2(float(herb % ${LABELS.columns}) / ${LABELS.columns}., -float(herb / ${LABELS.columns}) / ${LABELS.rows + 1}.);`
      );
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'varying float paper;\nvoid main() {')
        .replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vColor.rgb, vec3(1.), step(.5, paper));');
    }
  );
  lacquer.userData.surface = 'none';
  const drawers = new THREE.InstancedMesh(drawer(), lacquer, chests.length * each);
  drawers.name = 'restless-drawers';
  drawers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  drawers.frustumCulled = false;
  const rng = makeRng(505);
  const moods = Array.from({ length: drawers.count }, (_, i) => {
    drawers.setColorAt(i, darker(pickFrom(rng, TINTS), 1.25));
    return { from: rng() * 6.28, pace: pickFloat(rng, 0.5, 1.3) };
  });
  group.add(drawers);
  const holder = new THREE.Object3D();
  const one = new THREE.Object3D();
  holder.add(one);
  return (t: number) => {
    chests.forEach(([x, y, z, turn], k) => {
      holder.position.set(x, y, z);
      holder.rotation.y = turn;
      for (let i = 0; i < each; i++) {
        const { from, pace } = moods[k * each + i];
        one.position.set(...drawerAt(i));
        one.position.z += Math.max(0, Math.sin(t * pace + from) - 0.45) ** 2 * 1.05;
        holder.updateMatrixWorld(true);
        drawers.setMatrixAt(k * each + i, one.matrixWorld);
      }
    });
    drawers.instanceMatrix.needsUpdate = true;
  };
}
