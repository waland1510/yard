import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { makeRng } from '../rng';
import type { Ctx } from '../street-atlas';

const BLADES = 24;
const [INNER, OUTER] = [1.4, 7.3];
const SPAN = Math.PI * 0.9;
const ROUND = 19;

function blossom(ctx: Ctx, x: number, y: number, r: number, turn: number) {
  for (const [scale, colour] of [
    [1, '#ff8dba'],
    [0.82, '#ffd3e4'],
  ] as const) {
    ctx.fillStyle = colour;
    for (let k = 0; k < 5; k++) {
      const angle = turn + (k * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.ellipse(
        x + Math.cos(angle) * r * 0.62,
        y + Math.sin(angle) * r * 0.62,
        r * 0.5 * scale,
        r * 0.4 * scale,
        angle,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }
  ctx.fillStyle = '#e5387f';
  for (let k = 0; k < 5; k++) {
    const angle = turn + 0.6 + (k * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * r * 0.3, y + Math.sin(angle) * r * 0.3, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f7c558';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

function cloud(ctx: Ctx, x: number, y: number, s: number) {
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = s * 0.16;
  ctx.lineCap = 'round';
  for (const [dx, dy, r, from, to] of [
    [-1, 0, 0.62, Math.PI * 0.5, Math.PI * 2.2],
    [0.1, -0.5, 0.85, Math.PI * 0.85, Math.PI * 2.3],
    [1.25, 0, 0.55, Math.PI * 1.1, Math.PI * 2.5],
  ]) {
    ctx.beginPath();
    ctx.arc(x + dx * s, y + dy * s, r * s, from, to);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x - s, y + s * 0.62);
  ctx.lineTo(x + s * 1.25, y + s * 0.55);
  ctx.stroke();
}

function crane(ctx: Ctx, x: number, y: number, s: number, way: 1 | -1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(way * s, s);
  ctx.fillStyle = '#ffffff';
  const shape = (points: readonly (readonly [number, number, number, number])[], colour = '#ffffff') => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    points.forEach(([cx, cy, px, py], i) => (i ? ctx.quadraticCurveTo(cx, cy, px, py) : ctx.moveTo(px, py)));
    ctx.strokeStyle = '#a8486e';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fill();
  };
  shape([
    [0, 0, -10, 2],
    [-26, -34, -52, -46],
    [-30, -14, 8, 6],
    [0, 8, -10, 2],
  ]);
  shape(
    [
      [0, 0, -52, -46],
      [-34, -30, -30, -14],
      [-40, -26, -52, -46],
    ],
    '#54324a'
  );
  shape([
    [0, 0, -4, 0],
    [2, -36, 26, -54],
    [22, -20, 12, 6],
    [4, 8, -4, 0],
  ]);
  shape([
    [0, 0, -34, 14],
    [0, -10, 28, 0],
    [44, -4, 54, -14],
    [46, 4, 28, 9],
    [0, 20, -34, 14],
  ]);
  shape(
    [
      [0, 0, 50, -15],
      [58, -18, 70, -10],
      [58, -10, 50, -10],
    ],
    '#f0a63a'
  );
  ctx.fillStyle = '#e2335f';
  ctx.beginPath();
  ctx.arc(53, -16, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Painted silk as it looks when the fan is open: the pivot is at the bottom in the middle. */
function silk() {
  const [w, h] = [1024, 512];
  return paintTexture(w, h, (ctx) => {
    const rng = makeRng(1888);
    const wash = ctx.createRadialGradient(w / 2, h, h * 0.2, w / 2, h, h);
    for (const [at, colour] of [
      [0, '#f3bf62'],
      [0.22, '#fff3e4'],
      [0.5, '#ffd3e2'],
      [0.86, '#ff93bd'],
      [0.9, '#f0ba55'],
      [0.925, '#fff4e8'],
      [0.955, '#f0ba55'],
      [1, '#e8468b'],
    ] as const)
      wash.addColorStop(at, colour);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe2bd';
    ctx.beginPath();
    ctx.arc(w * 0.6, h * 0.34, h * 0.17, 0, Math.PI * 2);
    ctx.fill();
    cloud(ctx, w * 0.75, h * 0.42, 24);
    cloud(ctx, w * 0.5, h * 0.24, 20);
    cloud(ctx, w * 0.25, h * 0.66, 22);
    ctx.strokeStyle = '#7a4a4a';
    ctx.lineCap = 'round';
    const boughs = [
      [0.03, 0.86, 0.18, 0.62, 0.34, 0.46, 0.47, 0.42, 15],
      [0.2, 0.62, 0.22, 0.44, 0.3, 0.3, 0.37, 0.2, 8],
      [0.33, 0.48, 0.4, 0.56, 0.45, 0.58, 0.52, 0.6, 6],
      [0.97, 0.82, 0.88, 0.62, 0.84, 0.56, 0.76, 0.6, 9],
    ];
    const spots: [number, number][] = [];
    for (const [x0, y0, x1, y1, x2, y2, x3, y3, wide] of boughs) {
      ctx.lineWidth = wide;
      ctx.beginPath();
      ctx.moveTo(x0 * w, y0 * h);
      ctx.bezierCurveTo(x1 * w, y1 * h, x2 * w, y2 * h, x3 * w, y3 * h);
      ctx.stroke();
      for (let i = 1; i <= 7; i++) {
        const t = i / 7;
        const mix = (a: number, b: number, c: number, d: number) =>
          a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
        spots.push([mix(x0, x1, x2, x3) * w + (rng() - 0.5) * 44, mix(y0, y1, y2, y3) * h + (rng() - 0.5) * 44]);
      }
    }
    for (const [x, y] of spots) blossom(ctx, x, y, 15 + rng() * 11, rng() * 6);
    crane(ctx, w * 0.55, h * 0.44, 1.35, 1);
    crane(ctx, w * 0.69, h * 0.29, 0.85, 1);
    ctx.strokeStyle = 'rgba(178, 110, 52, 0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= BLADES; i++) {
      const angle = Math.PI / 2 + (i / BLADES - 0.5) * SPAN;
      ctx.beginPath();
      ctx.moveTo(w / 2, h);
      ctx.lineTo(w / 2 + Math.cos(angle) * h, h - Math.sin(angle) * h);
      ctx.stroke();
    }
  });
}

/** A folding fan as wide as the gate. Its pivot is at the group's place, and it now and then shuts and opens. */
export function greatFan(keep: <T extends THREE.Texture>(texture: T) => T) {
  const shape = new THREE.BufferGeometry();
  const count = (BLADES + 1) * 2;
  const position = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const [uv, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= BLADES; i++) {
    const angle = Math.PI / 2 - (i / BLADES - 0.5) * SPAN;
    for (const r of [INNER, OUTER]) uv.push(0.5 + (Math.cos(angle) * r) / OUTER / 2, (Math.sin(angle) * r) / OUTER);
    if (i < BLADES) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 2, i * 2 + 3, i * 2 + 1);
  }
  shape.setAttribute('position', position);
  shape.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  const map = keep(silk());
  const fan = new THREE.Mesh(
    shape,
    new THREE.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.3,
      roughness: 0.75,
      side: THREE.DoubleSide,
      flatShading: true,
    })
  );
  fan.name = 'great-fan';
  fan.frustumCulled = false;
  const { smoothstep } = THREE.MathUtils;
  const tick = (t: number) => {
    const at = (t + 2) % ROUND;
    const shut = smoothstep(at, 13, 14.1) * (1 - smoothstep(at, 15.3, 17.2));
    const spread = (1 - shut * 0.72) * (1 + Math.sin(t * 1.3) * 0.012);
    const fold = 0.16 + shut * 0.5;
    for (let i = 0; i <= BLADES; i++) {
      const angle = Math.PI / 2 - (i / BLADES - 0.5) * SPAN * spread;
      for (const [k, r] of [INNER, OUTER].entries()) {
        const out = (i % 2 ? fold : -fold) * (r / OUTER);
        position.setXYZ(i * 2 + k, Math.cos(angle) * r, Math.sin(angle) * r, out);
      }
    }
    position.needsUpdate = true;
  };
  return { fan, tick };
}
