import * as THREE from 'three';
import { ARCHIVOLT, DISC, made, type Quad } from './front-shapes';
import { block, course, OCTAGON, OCTAGON_LID } from './masonry';
import { lit, type StreetKit, tinted } from './street-kit';

const GREEN = 0x5d7f66;
const PALE = 0x86a487;
const GRANITE = 0x8c8982;
const GILT = 0xa8853f;
const IRON = 0x1d2a24;
const GLOBE = lit(0xffd9a4, 2.1);
const BRIDGE_START = 15.2;
const SPAN = 11.2;
const FRONT = -32.9;
const DEEP = 4.1;
const [SPRING, RISE, HALF, ROAD] = [0.77, 2.97, 4.86, 5.17];
const HOOP = new THREE.TorusGeometry(1, 0.13, 4, 14);

const vault = (steps: number, out = 0) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const angle = Math.PI * (1 - i / steps);
    return [Math.cos(angle) * (HALF + out), SPRING + Math.sin(angle) * (RISE + out)] as const;
  });

function archShape(steps: number, back: number, rib: number): THREE.BufferGeometry {
  const inner = vault(steps);
  const outer = vault(steps, 0.34);
  const quads: Quad[] = [];
  for (let i = 0; i < steps; i++) {
    const [[x0, y0], [x1, y1]] = [inner[i], inner[i + 1]];
    const [[u0, v0], [u1, v1]] = [outer[i], outer[i + 1]];
    quads.push(
      [
        [x0, y0, 0],
        [x1, y1, 0],
        [x1, ROAD, 0],
        [x0, ROAD, 0],
      ],
      [
        [x0, y0, -back],
        [x1, y1, -back],
        [x1, y1, rib],
        [x0, y0, rib],
      ]
    );
    if (rib === 0) continue;
    quads.push(
      [
        [x0, y0, rib],
        [x1, y1, rib],
        [u1, v1, rib],
        [u0, v0, rib],
      ],
      [
        [u0, v0, rib],
        [u1, v1, rib],
        [u1, v1, 0],
        [u0, v0, 0],
      ]
    );
  }
  return made(quads, ([x, y]) => [x / 3, y / 3]);
}

function spandrels(kit: StreetKit) {
  for (let j = -10; j <= 10; j++) {
    const x = (j / 10) * (HALF - 0.1);
    const foot = SPRING + (RISE + 0.3) * Math.sqrt(Math.max(0, 1 - (x / (HALF + 0.34)) ** 2));
    if (ROAD - foot > 0.2) kit.box('solid', PALE, [x, foot, 0.06], [0.07, ROAD - foot, 0.12]);
  }
  for (const side of [-1, 1]) {
    kit.shape(HOOP, 'solid', PALE, [side * 4.12, 4.15, 0.1], [0.56, 0.56, 0.5]);
    kit.shape(HOOP, 'solid', GILT, [side * 4.12, 4.15, 0.12], [0.33, 0.33, 0.5]);
    kit.shape(HOOP, 'solid', PALE, [side * 3.0, 4.52, 0.1], [0.34, 0.34, 0.6]);
  }
}

function parapet(kit: StreetKit, width: number) {
  const run = [-width / 2, width / 2] as const;
  course(kit, PALE, run, ROAD - 0.06, 0.26, 0.3, 0, 'solid');
  kit.box('solid', GREEN, [0, ROAD + 0.98, 0.02], [width, 0.11, 0.22]);
  const count = Math.round(width / (kit.fine ? 0.4 : 1.1));
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * width;
    kit.box('solid', GREEN, [x - width / count / 2, ROAD + 0.2, 0.02], [0.075, 0.8, 0.09]);
    if (kit.fine) kit.shape(HOOP, 'solid', GREEN, [x, ROAD + 0.72, 0.02], [0.15, 0.15, 0.3]);
  }
}

function standard(kit: StreetKit) {
  kit.shape(OCTAGON, 'iron', IRON, [0, 0, 0], [0.2, 0.7, 0.2]);
  kit.rod('iron', IRON, [0, 0.7, 0], [0, 3.1, 0], 0.075);
  for (const [x, y, size] of [
    [-0.62, 2.35, 0.2],
    [0.62, 2.35, 0.2],
    [0, 3.2, 0.24],
  ]) {
    if (x) {
      kit.rod('iron', IRON, [0, 1.75, 0], [x, 1.95, 0], 0.035);
      kit.rod('iron', IRON, [x, 1.95, 0], [x, 2.15, 0], 0.03);
    }
    kit.ball('glow', GLOBE, [x, y, 0], [size, size * 1.15, size]);
    kit.shape(OCTAGON, 'iron', IRON, [x, y + size, 0], [size * 0.55, 0.09, size * 0.55]);
    kit.shape(OCTAGON_LID, 'iron', IRON, [x, y + size + 0.09, 0], [size * 0.55, 1, size * 0.55]);
  }
}

function pier(kit: StreetKit) {
  block(kit, 'trim', GRANITE, [0, -0.4, -2], [1.62, 3.7, 5.2]);
  kit.shape(OCTAGON, 'trim', GRANITE, [0, -0.4, 0.42], [0.94, 3.5, 0.94]);
  for (const y of kit.fine ? [0.15, 0.95, 1.75, 2.55] : []) {
    kit.shape(OCTAGON, 'trim', tinted(GRANITE, 0.86), [0, y, 0.42], [0.97, 0.05, 0.97]);
  }
  kit.shape(OCTAGON, 'trim', 0x9c988f, [0, 3.1, 0.42], [1.08, 0.3, 1.08]);
  kit.shape(OCTAGON_LID, 'trim', 0x9c988f, [0, 3.4, 0.42], [1.08, 1, 1.08]);
  kit.shape(OCTAGON, 'solid', GREEN, [0, 3.4, 0.36], [0.72, 1.75, 0.72]);
  kit.shape(OCTAGON, 'solid', PALE, [0, ROAD - 0.1, 0.36], [0.86, 0.3, 0.86]);
  kit.shape(OCTAGON, 'solid', GREEN, [0, ROAD + 0.2, 0.36], [0.74, 0.9, 0.74]);
  kit.shape(OCTAGON_LID, 'solid', PALE, [0, ROAD + 1.1, 0.36], [0.8, 1, 0.8]);
  if (kit.fine) kit.shape(HOOP, 'solid', GILT, [0, 4.3, 1.06], [0.27, 0.27, 0.5]);
}

export function westminsterBridge(kit: StreetKit, spans: number): void {
  const arch = archShape(kit.fine ? 28 : 12, DEEP, kit.fine ? 0.16 : 0);
  kit.at(BRIDGE_START, 0, FRONT, 0, () => {
    kit.box('trim', GRANITE, [-3.1, -0.3, -5.1], [5, ROAD + 0.3, 11.4]);
    kit.at(-3.1, 0, 0.6, 0, () => {
      if (kit.fine) for (let i = 1; i < 6; i++) course(kit, GRANITE, [-2.5, 2.5], i * 0.8, 0.06, 0.05);
      kit.shape(ARCHIVOLT, 'trim', 0x9c988f, [0, 2.3, 0], [2.4, 2.4, 0.22]);
      kit.sheet('solid', 0x14171a, [-1.2, -0.3, 0.02], [2.4, 0, 0], [0, 2.6, 0]);
      kit.shape(DISC, 'solid', 0x14171a, [0, 2.3, 0.02], [1.2, 1.2, 1]);
      course(kit, 0x9c988f, [-2.6, 2.6], ROAD - 0.1, 0.3, 0.2);
      kit.box('trim', GRANITE, [0, ROAD + 0.2, -0.12], [5, 0.95, 0.4]);
    });
    kit.box('solid', 0x2a2d30, [(spans * SPAN) / 2, ROAD - 0.05, -DEEP / 2 - 0.2], [spans * SPAN, 0.1, DEEP]);
    for (let i = 0; i < spans; i++) {
      const last = i === spans - 1;
      kit.at(i * SPAN, 0, 0, 0, () => {
        pier(kit);
        kit.at(0, ROAD + 1.1, 0.36, 0, () => standard(kit));
        if (kit.fine && i < 4) kit.light({ colour: 0xffd29a, intensity: 0.9, reach: 9, size: 0.5 }, [0, ROAD + 4, 0.6]);
        if (last) return;
        kit.at(SPAN / 2, 0, 0, 0, () => {
          kit.shape(arch, 'solid', GREEN, [0, 0, 0], [1, 1, 1]);
          if (kit.fine) spandrels(kit);
          parapet(kit, SPAN - 1.2);
        });
      });
    }
  });
  arch.dispose();
}
