import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CONE } from '../front-shapes';
import { modelled } from '../modelled';
import { makeRng } from '../rng';
import type { StreetKit } from '../street-kit';

const { smoothstep, lerp } = THREE.MathUtils;
export const LONG = 5.6;
const HIGH = 2.55;
const [LINING, SOLE] = [0xfff0e4, 0xf3c14e].map((colour) => new THREE.Color(colour));

const instep = (s: number) => HIGH * smoothstep(s, 0.3, 0.94);
const width = (s: number) =>
  0.02 +
  0.86 *
    Math.sin(Math.min(1, s / 0.36) * 1.5) ** 0.9 *
    lerp(1, 0.66, smoothstep(s, 0.36, 0.7)) *
    (1 - 0.92 * smoothstep(s, 0.86, 1) ** 2.4);
const wall = (s: number) => 0.02 + 0.56 * Math.min(1, s / 0.24) ** 0.7 + 0.5 * smoothstep(s, 0.72, 0.98);
/** How far round the foot the leather goes: all the way over the toes, then open. */
const wrap = (s: number) => lerp(Math.PI, 1.72, smoothstep(s, 0.24, 0.36));

export function skin(s: number, v: number, inset = 0): THREE.Vector3 {
  const turn = v * wrap(s);
  const [w, h] = [Math.max(0.01, width(s) - inset), wall(s)];
  return new THREE.Vector3(
    -LONG * 0.5 + s * LONG,
    instep(s) + 0.1 + inset + h * (1 - Math.cos(turn)) * (Math.abs(turn) > Math.PI / 2 ? 0.86 : 1),
    w * Math.sin(turn)
  );
}

/** Curves in under the foot on its way down. */
function heel(s: number, v: number): THREE.Vector3 {
  const r = 0.1 + 0.32 * s ** 2.6;
  const x = LONG * (0.44 - 0.055 * Math.sin(s * Math.PI));
  return new THREE.Vector3(x + r * Math.cos(v * Math.PI), s * (HIGH + 0.12), r * 0.92 * Math.sin(v * Math.PI));
}

function sole(s: number, v: number): THREE.Vector3 {
  const [at, turn] = [s * 0.985, v * Math.PI];
  return new THREE.Vector3(
    (at - 0.5) * LONG,
    instep(at) + 0.07 + 0.08 * Math.min(1, s * 12) * Math.sin(turn),
    width(at) * 0.9 * Math.cos(turn)
  );
}

type Surface = (s: number, v: number) => THREE.Vector3;

/** Each facet is a sequin that leans its own way, so that the shoe glitters as it turns. */
function quilted(surface: Surface, steps: number, around: number, colour: THREE.Color, sparkle: number) {
  const rng = makeRng(312);
  const [places, normals, colours]: [number[], number[], number[]] = [[], [], []];
  const [edgeA, edgeB, lean, tone] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()];
  for (let i = 0; i < steps; i++)
    for (let j = 0; j < around; j++) {
      const at = (di: number, dj: number) => surface((i + di) / steps, ((j + dj) / around) * 2 - 1);
      const corners = [at(0, 0), at(1, 0), at(1, 1), at(0, 0), at(1, 1), at(0, 1)];
      lean.crossVectors(edgeA.subVectors(corners[2], corners[0]), edgeB.subVectors(corners[5], corners[1]));
      lean.normalize();
      lean.x += (rng() - 0.5) * sparkle;
      lean.y += (rng() - 0.5) * sparkle;
      lean.z += (rng() - 0.5) * sparkle;
      lean.normalize();
      const glint = rng();
      tone
        .copy(colour)
        .lerp(LINING, sparkle * (glint > 0.9 ? 0.75 : glint * 0.24))
        .multiplyScalar(1 - sparkle * 0.3 * rng());
      for (const { x, y, z } of corners) {
        places.push(x, y, z);
        normals.push(lean.x, lean.y, lean.z);
        colours.push(tone.r, tone.g, tone.b);
      }
    }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((places.length / 3) * 2).fill(0), 2));
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return shape;
}

interface Cut {
  leather: number;
  steps: number;
  around: number;
  bow: boolean;
  sparkle?: number;
}

/** Toe to -x, standing on y 0. */
export function stiletto({ leather, steps, around, bow, sparkle = 0.7 }: Cut) {
  const shell = new THREE.Color(leather);
  const parts = [
    quilted(skin, steps, around, shell, sparkle),
    quilted((s, v) => skin(s, v, 0.05), steps, around, LINING, 0),
    quilted(heel, Math.round(steps * 0.3), Math.round(around * 0.5), shell, sparkle * 0.72),
    quilted(sole, Math.round(steps * 0.5), 6, SOLE, 0),
  ];
  if (bow) parts.push(modelled(ribbonBow).toNonIndexed());
  return mergeGeometries(parts);
}

function ribbonBow(kit: StreetKit) {
  for (const side of [-1, 1]) {
    const at = [-LONG * 0.27, 1.26, side * 0.42] as const;
    kit.shape(CONE, 'solid', SOLE, at, [0.34, 0.62, 0.2], [(-side * Math.PI) / 2, 0, 0]);
    kit.slab('solid', SOLE, [-LONG * 0.3, 0.98, side * 0.24], [0.2, 0.05, 0.7], [side * 0.5, side * 0.4, 0.3]);
  }
  kit.ball('solid', LINING, [-LONG * 0.27, 1.26, 0], [0.18, 0.18, 0.18]);
}
