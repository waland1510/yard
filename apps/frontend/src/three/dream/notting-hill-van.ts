import * as THREE from 'three';
import { heart } from '../confections';
import { LID } from '../dream-lids';
import { CONE, DISC, DRUM, FINE_RING } from '../front-shapes';
import { puppet } from '../stagecraft/camden-market-tools';
import { isUpright } from '../stagecraft/notting-hill-boards';
import type { Point, StreetKit } from '../street-kit';
import { lit, tinted } from '../street-kit';
import type { Stage } from '../world-set';
import { gelatoSign } from './notting-hill-signs';
import { bow } from './ribbon-bow';

const FLOOR = 0.079;
/** Nearer the middle in an upright picture, which is narrower than the street. */
const parked = () => (isUpright() ? { x: 4.25, z: -12.85 } : { x: 5.2, z: -12.55 });
const [STRAWBERRY, CREAM, MINT, CHROME] = [0xff86b8, 0xfff3e2, 0x9fe3d2, 0xe9e4ee];
const SCOOPS = [0xffa3c7, 0xfff0c4, 0xb4ecd8];

/** A loaf with round corners, long in x, from `y0` up to `y1`. */
function loaf(long: number, y0: number, y1: number, deep: number, round: number) {
  const outline = new THREE.Shape();
  const [a, b] = [long / 2, round];
  outline.moveTo(-a + b * 0.3, y0);
  outline.lineTo(a - b * 0.3, y0);
  outline.quadraticCurveTo(a, y0, a, y0 + b * 0.3);
  outline.lineTo(a, y1 - b);
  outline.quadraticCurveTo(a, y1, a - b, y1);
  outline.lineTo(-a + b * 1.5, y1);
  outline.quadraticCurveTo(-a + b * 0.2, y1, -a, y1 - b * 1.7);
  outline.lineTo(-a, y0 + b * 0.3);
  outline.quadraticCurveTo(-a, y0, -a + b * 0.3, y0);
  return new THREE.ExtrudeGeometry(outline, {
    depth: deep - 0.2,
    bevelThickness: 0.1,
    bevelSize: 0.1,
    bevelOffset: -0.1,
    bevelSegments: 3,
    curveSegments: 7,
  }).translate(0, 0, -(deep - 0.2) / 2);
}

function wheel(kit: StreetKit, x: number, z: number) {
  const flat: Point = [Math.PI / 2, 0, 0];
  kit.shape(DRUM, 'solid', 0x5a4a5e, [x, 0.36, z - 0.22], [0.36, 0.24, 0.36], flat);
  kit.shape(LID, 'trim', 0x6a5870, [x, 0.36, z + 0.02], [0.36, 0.36, 1]);
  kit.shape(DISC, 'trim', 0xffffff, [x, 0.36, z + 0.025], [0.27, 0.27, 1]);
  kit.shape(DISC, 'trim', STRAWBERRY, [x, 0.36, z + 0.03], [0.18, 0.18, 1]);
  kit.shape(FINE_RING, 'trim', CHROME, [x, 0.36, z + 0.03], [0.18, 0.18, 0.5]);
  heart(kit, [x, 0.27, z + 0.03], 0.2, 0xffffff);
}

function tinyCone(kit: StreetKit, [x, y, z]: Point, i: number) {
  kit.shape(CONE, 'solid', 0xe2a758, [x, y + 0.17, z], [0.055, 0.19, 0.055], [Math.PI, 0, 0]);
  kit.ball('solid', SCOOPS[i % 3], [x, y + 0.2, z], [0.07, 0.07, 0.07]);
}

/** Three scoops, a cherry and a wafer, as tall as the van. */
function giantCone(kit: StreetKit) {
  const [tall, r] = [1.15, 0.56];
  kit.shape(CONE, 'solid', 0xe7ab5c, [0, tall, 0], [r, tall, r], [Math.PI, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    for (const twist of [-0.95, 0.95]) {
      const spot = (t: number): Point => {
        const out = r * t * 1.015;
        return [Math.cos(a + twist * t) * out, tall * t, Math.sin(a + twist * t) * out];
      };
      for (let k = 1; k < 5; k++) kit.rod('solid', 0xb9742f, spot(k / 5), spot((k + 1) / 5), 0.015);
    }
  }
  kit.shape(DRUM, 'solid', 0xd8953f, [0, tall - 0.07, 0], [r * 1.06, 0.12, r * 1.06]);
  const spots: Point[] = [
    [0.29, tall + 0.3, 0.13],
    [-0.28, tall + 0.32, 0.1],
    [0.02, tall + 0.3, -0.29],
    [0.02, tall + 0.85, 0.02],
  ];
  spots.forEach((at, i) => {
    const colour = [SCOOPS[0], SCOOPS[1], SCOOPS[2], 0xff8fc0][i];
    const size = i === 3 ? 0.46 : 0.42;
    kit.shape(SCOOP, 'solid', colour, at, [size, size * 0.96, size], [0, i, 0]);
    for (let k = 0; k < 10; k++) {
      const a = k * 0.63 + i;
      kit.ball(
        'solid',
        colour,
        [at[0] + Math.cos(a) * size * 0.88, at[1] - size * 0.42, at[2] + Math.sin(a) * size * 0.88],
        [0.1, 0.09, 0.1]
      );
    }
  });
  for (let k = 0; k < 20; k++) {
    const [a, up] = [k * 2.4, 0.25 + ((k * 7) % 10) / 12];
    const out = Math.cos(up) * 0.465;
    kit.slab(
      'solid',
      [0xffe27a, 0x7fd8ff, 0xffffff, 0xff3f94][k % 4],
      [0.02 + Math.cos(a) * out, tall + 0.85 + Math.sin(up) * 0.45, 0.02 + Math.sin(a) * out],
      [0.085, 0.028, 0.028],
      [k, a, k * 1.3]
    );
  }
  kit.ball('solid', 0xe8174f, [0.02, tall + 1.38, 0.02], [0.13, 0.13, 0.13]);
  kit.rod('solid', 0x5f9a4a, [0.02, tall + 1.48, 0.02], [0.12, tall + 1.72, 0.05], 0.014);
  kit.slab('solid', 0xe7ab5c, [-0.36, tall + 1.1, -0.1], [0.2, 0.75, 0.06], [0.1, 0.5, 0.42]);
}

const SCOOP = (() => {
  const shape = new THREE.SphereGeometry(1, 22, 14);
  const { position } = shape.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const lump = 1 + 0.035 * Math.sin(x * 9 + z * 4) * Math.cos(y * 8) + 0.02 * Math.sin(z * 17);
    position.setXYZ(i, x * lump, y * lump, z * lump);
  }
  shape.computeVertexNormals();
  return shape;
})();

export function gelatoVan({ kit, group, atlas, fine, onTick }: Stage) {
  const sign = atlas.cell('gelato', 420, 130, gelatoSign);
  const front = 0.86;
  const van = parked();
  kit.at(van.x, FLOOR, van.z, 0, () => {
    const [lower, upper] = [loaf(3.75, 0.3, 1.28, 1.72, 0.34), loaf(3.55, 0.9, 2.36, 1.62, 0.4)];
    kit.shape(upper, 'solid', CREAM, [0, 0, 0], [1, 1, 1]);
    kit.shape(lower, 'solid', STRAWBERRY, [0, 0, 0], [1, 1, 1]);
    upper.dispose();
    lower.dispose();
    kit.box('trim', CHROME, [0, 0.4, 0], [3.86, 0.09, 1.76]);
    kit.box('trim', 0xffffff, [0, 1.1, 0], [3.72, 0.05, 1.75]);
    for (const x of [-1.2, 1.2]) wheel(kit, x, front + 0.02);
    for (let i = 0; i < 12; i++)
      kit.ball('solid', 0xffffff, [-1.6 + i * 0.29, 1.12, front - 0.015], [0.15, 0.11, 0.03]);

    kit.box('trim', 0x9fd4ea, [-1.32, 1.36, front - 0.05], [0.62, 0.6, 0.02], 0xe6f6ff);
    kit.box('trim', 0x9a5f7e, [0.42, 1.24, front - 0.05], [2.2, 0.78, 0.02], 0xc988a6);
    kit.box('trim', 0xffffff, [0.42, 1.2, front + 0.13], [2.36, 0.06, 0.36]);
    for (const x of [-0.68, 1.52]) kit.box('trim', 0xffffff, [x, 1.22, front - 0.03], [0.05, 0.84, 0.03]);
    const stripes = 10;
    for (let i = 0; i < stripes; i++) {
      const [x, colour] = [-0.78 + i * 0.24, i % 2 ? 0xffffff : 0xff5fa8];
      kit.sheet('solid', colour, [x, 1.98, front + 0.62], [0.24, 0, 0], [0, 0.26, -0.68]);
      kit.sheet('solid', tinted(colour, 0.86), [x + 0.24, 1.98, front + 0.62], [-0.24, 0, 0], [0, 0.26, -0.68]);
      kit.ball('solid', colour, [x + 0.12, 1.96, front + 0.62], [0.12, 0.09, 0.02]);
    }
    for (let i = 0; i < (fine ? 6 : 4); i++) tinyCone(kit, [-0.45 + i * 0.34, 1.26, front + 0.16], i);
    kit.pane(sign, 0.42, 0.52, front + 0.012, 1.55, 0.48);

    kit.ball('trim', 0xfff7d0, [-1.84, 0.78, front - 0.24], [0.06, 0.13, 0.13]);
    kit.rod('trim', CHROME, [-1.96, 0.46, -0.8], [-1.96, 0.46, 0.86], 0.06);
    kit.ball('trim', CHROME, [-1.96, 0.46, 0.86], [0.08, 0.08, 0.08]);
    for (const x of [-1.62, 1.55]) kit.ball('trim', MINT, [x, 2.4, front - 0.3], [0.09, 0.07, 0.09]);
    for (let i = 0; i < (fine ? 15 : 0); i++)
      kit.bud('glow', lit(i % 2 ? 0xffe08a : 0xff9ccb, 1.6), [-1.42 + i * 0.21, 2.36, front - 0.12], 0.045, 0);
    bow(kit, [-1.32, 1.98, front + 0.02], 0.36, 0xff3f94);
    kit.light({ colour: 0xffe2c0, intensity: 0.4, reach: 5, size: 1.4 }, [0.4, 1.7, front + 0.5]);
  });

  const cone = puppet(group, 'gelato-cone', giantCone, 'gloss');
  onTick((t) => {
    cone.position.set(van.x - 1.18, FLOOR + 2.3, van.z + 0.1);
    cone.rotation.set(0.05 * Math.sin(t * 0.8), t * 0.5, 0.05 * Math.cos(t * 0.8));
    cone.scale.setScalar(1.02);
  });
}
