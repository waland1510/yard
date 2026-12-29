import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { lathed } from '../lathe';
import { makeRng } from '../rng';
import { cell, placeUv, type Rect } from '../vehicle-atlas';
import { type CoachKit, chamfered } from '../vehicle-coach';
import { cachedTexture } from '../vehicle-kit';
import { every } from '../vehicle-shell';

const { smoothstep, clamp, lerp } = THREE.MathUtils;

const SHEET = [512, 512] as const;
const CUT = {
  shaft: [0, 0, 512, 256],
  foot: [0, 256, 512, 128],
  tongue: [0, 384, 128, 128],
  lace: [136, 392, 32, 32],
  brass: [176, 392, 32, 32],
  welt: [216, 392, 32, 32],
  rubber: [256, 392, 32, 32],
  inside: [296, 392, 32, 32],
} as const satisfies Record<string, Rect>;
const SHAFT = { from: -0.2, to: 0.535 };
const ROWS = every(0, 5, 1).map((i) => -0.02 + i * 0.08);
const EYELET = { aside: 0.076, turn: 0.43 };
const CAP = 0.5;

function hide(ctx: CanvasRenderingContext2D, rng: () => number, [x, y, w, h]: Rect, wear: number) {
  ctx.fillStyle = '#62452b';
  ctx.fillRect(x, y, w, h);
  for (let i = 0; i < wear * 2; i++) {
    const [cx, cy, r] = [x + rng() * w, y + rng() * h, 14 + rng() * 42];
    const blotch = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    const ink = i % 3 === 0 ? '150,112,68' : '36,20,10';
    blotch.addColorStop(0, `rgba(${ink},${0.1 + rng() * 0.2})`);
    blotch.addColorStop(1, `rgba(${ink},0)`);
    ctx.fillStyle = blotch;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  for (let i = 0; i < wear * 26; i++) {
    ctx.fillStyle = i % 2 ? `rgba(22,12,6,${rng() * 0.3})` : `rgba(186,146,98,${rng() * 0.16})`;
    ctx.fillRect(x + rng() * w, y + rng() * h, 1 + rng() * 2, 1 + rng() * 1.6);
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < wear; i++) {
    const [cx, cy] = [x + rng() * w, y + rng() * h];
    ctx.strokeStyle = i % 3 ? `rgba(196,156,106,${0.12 + rng() * 0.25})` : `rgba(18,9,4,${0.3 + rng() * 0.3})`;
    ctx.lineWidth = 0.8 + rng() * 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + 8 + rng() * 12, cy + (rng() - 0.5) * 12, cx + 14 + rng() * 26, cy + (rng() - 0.5) * 16);
    ctx.stroke();
  }
}

function seam(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]) {
  const line = (ink: string, width: number, dash: number[]) => {
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.beginPath();
    points.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  };
  line('rgba(20,10,4,0.75)', 4, []);
  line('#cdb687', 1.7, [6, 4]);
}

function paintShaft(ctx: CanvasRenderingContext2D, rng: () => number) {
  const [, , w, h] = CUT.shaft;
  hide(ctx, rng, CUT.shaft, 44);
  const down = (y: number) => ((SHAFT.to - y) / (SHAFT.to - SHAFT.from)) * h;
  ctx.strokeStyle = 'rgba(18,9,4,0.55)';
  for (const [y, width] of [
    [0.03, 5],
    [0.16, 4],
    [0.1, 2],
    [-0.08, 3],
  ] as const) {
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) ctx.lineTo(x, down(y) + 5 * Math.sin(x * 0.037 + y * 40));
    ctx.stroke();
  }
  for (const side of [0, 1]) {
    const at = (x: number) => (side ? w - x : x);
    ctx.fillStyle = '#1d110a';
    ctx.fillRect(side ? w - 20 : 0, 0, 20, h);
    ctx.fillStyle = 'rgba(28,15,7,0.4)';
    ctx.fillRect(side ? w - 58 : 20, 0, 38, h);
    seam(ctx, [
      [at(56), 4],
      [at(60), h - 4],
    ]);
    for (const y of ROWS) {
      const [cx, cy] = [at((EYELET.turn / Math.PI / 2) * w), down(y)];
      for (const [r, ink] of [
        [8, '#8a6526'],
        [6.4, '#e0b75c'],
        [3.4, '#120a05'],
      ] as const) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.fillStyle = 'rgba(34,19,10,0.55)';
  ctx.fillRect(w / 2 - 20, 0, 40, h);
  for (const x of [-20, 20])
    seam(ctx, [
      [w / 2 + x, 2],
      [w / 2 + x, h - 2],
    ]);
  ctx.fillStyle = 'rgba(30,16,8,0.5)';
  ctx.fillRect(0, 0, w, 24);
  seam(ctx, [
    [20, 25],
    [w - 20, 25],
  ]);
  for (const [x, y, size, ink, lean] of [
    [150, 118, 66, '#7c7a45', 0.12],
    [368, 172, 44, '#85502f', -0.2],
  ] as const) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    ctx.fillStyle = 'rgba(14,7,3,0.6)';
    ctx.fillRect(-size / 2 - 2, -size / 2 - 1, size + 5, size + 6);
    ctx.fillStyle = ink;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.strokeStyle = '#d8c698';
    ctx.lineWidth = 2;
    for (let i = 0; i < 7; i++) {
      const along = -size / 2 + ((i + 0.5) * size) / 7;
      for (const edge of [-size / 2, size / 2]) {
        ctx.beginPath();
        ctx.moveTo(along - 2, edge - 5);
        ctx.lineTo(along + 2, edge + 5);
        ctx.moveTo(edge - 5, along - 2);
        ctx.lineTo(edge + 5, along + 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function paintFoot(ctx: CanvasRenderingContext2D, rng: () => number) {
  const [x, y, w, h] = CUT.foot;
  hide(ctx, rng, CUT.foot, 34);
  /** The line on the sheet where the unit sphere that becomes the foot has `share` as its z. */
  const across = (share: number) => {
    const points: [number, number][] = [];
    const first = Math.asin(share) / Math.PI;
    for (let i = 0; i <= 24; i++) {
      const v = lerp(first, 1 - first, i / 24);
      const aside = Math.acos(clamp(share / Math.sin(v * Math.PI), -1, 1)) / Math.PI / 2;
      points.push([x + (0.5 - aside) * w, y + v * h]);
    }
    const mirrored = points.map(([px, py]) => [2 * (x + w / 2) - px, py] as [number, number]).reverse();
    return [...points, ...mirrored];
  };
  const cap = across(CAP);
  ctx.fillStyle = 'rgba(38,21,11,0.5)';
  ctx.beginPath();
  for (const [px, py] of cap) ctx.lineTo(px, py);
  ctx.fill();
  const tip = ctx.createRadialGradient(x + w / 2, y + h * 0.42, 2, x + w / 2, y + h * 0.42, 46);
  tip.addColorStop(0, 'rgba(206,172,122,0.8)');
  tip.addColorStop(0.5, 'rgba(172,130,82,0.4)');
  tip.addColorStop(1, 'rgba(172,130,82,0)');
  ctx.fillStyle = tip;
  ctx.fillRect(x + w / 2 - 50, y, 100, h);
  seam(ctx, cap);
  seam(ctx, across(CAP - 0.08));
  for (const share of [0.12, 0.2, 0.28]) {
    ctx.strokeStyle = 'rgba(16,8,3,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [px, py] of across(share)) ctx.lineTo(px, py + 2 * Math.sin(px * 0.2));
    ctx.stroke();
  }
}

export function bootTexture(): THREE.Texture {
  return cachedTexture('old-boot', () =>
    paintTexture(...SHEET, (ctx) => {
      const rng = makeRng(0xb007);
      ctx.fillStyle = '#2a190d';
      ctx.fillRect(0, 0, ...SHEET);
      hide(ctx, rng, CUT.tongue, 12);
      seam(ctx, [
        [10, 512],
        [10, 394],
        [118, 394],
        [118, 512],
      ]);
      for (const [name, ink] of [
        ['lace', '#b7a27c'],
        ['brass', '#d9ad4c'],
        ['welt', '#8f6b40'],
        ['rubber', '#211a17'],
        ['inside', '#1a100a'],
      ] as const) {
        const [x, y, w, h] = CUT[name];
        ctx.fillStyle = ink;
        ctx.fillRect(x - 4, y - 4, w + 8, h + 8);
      }
      paintFoot(ctx, rng);
      paintShaft(ctx, rng);
    })
  );
}

export const cut = (geometry: THREE.BufferGeometry, name: keyof typeof CUT) => placeUv(geometry, CUT[name], ...SHEET);

function plain(geometry: THREE.BufferGeometry, name: keyof typeof CUT): THREE.BufferGeometry {
  const { count } = geometry.attributes.position;
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2).fill(0.5), 2));
  return cut(geometry, name);
}

function moulded(geometry: THREE.BufferGeometry, move: (point: THREE.Vector3) => void): THREE.BufferGeometry {
  const { position } = geometry.attributes;
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    move(point.fromBufferAttribute(position, i));
    position.setXYZ(i, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function worn(point: THREE.Vector3) {
  const { x, y, z } = point;
  const up = Math.max(0, y);
  const fold = 0.05 * Math.sin(Math.atan2(x, z) * 3 + y * 26) * smoothstep(0.32, 0, Math.abs(y - 0.06));
  point.x = x * (1 + fold);
  point.z = z * (1.12 + fold) - 0.12 - up * up * 0.18;
  point.y = y - up * up * (x > 0 ? 0.1 : 0) - up * up * 0.12 * smoothstep(z, 0, 0.2);
}

const OUTER = [
  [0.208, SHAFT.from],
  [0.202, -0.13],
  [0.188, -0.06],
  [0.17, 0],
  [0.167, 0.035],
  [0.184, 0.085],
  [0.179, 0.125],
  [0.164, 0.165],
  [0.182, 0.215],
  [0.189, 0.265],
  [0.181, 0.335],
  [0.187, 0.4],
  [0.202, 0.465],
  [0.213, 0.505],
  [0.217, 0.522],
  [0.208, SHAFT.to],
] as const;
const INNER = [
  [0.208, SHAFT.to],
  [0.196, 0.52],
  [0.184, 0.46],
  [0.17, 0.36],
  [0.14, 0.24],
  [0.02, 0.18],
] as const;

function onShaft(turn: number, y: number, off: number): THREE.Vector3 {
  const above = OUTER.findIndex(([, height]) => height >= y);
  const [[r0, y0], [r1, y1]] = [OUTER[Math.max(0, above - 1)], OUTER[Math.max(1, above)]];
  const radius = lerp(r0, r1, (y - y0) / (y1 - y0)) + off;
  const point = new THREE.Vector3(Math.sin(turn) * radius, y, Math.cos(turn) * radius);
  worn(point);
  return point;
}

const HALF_SOLE = [
  [0.098, -0.275],
  [0.135, -0.21],
  [0.128, -0.06],
  [0.15, 0.1],
  [0.17, 0.25],
  [0.142, 0.38],
  [0.075, 0.455],
] as const;

function sole(kit: CoachKit, grow: number, thick: number): THREE.BufferGeometry {
  const half = HALF_SOLE.map(([x, z]) => new THREE.Vector2(x + grow, z + Math.sign(z) * grow));
  const outline = [...half, ...half.map(({ x, y }) => new THREE.Vector2(-x, y)).reverse()];
  const shape = new THREE.Shape().setFromPoints(
    new THREE.SplineCurve([...outline, outline[0]]).getPoints(kit.fine ? 44 : 14)
  );
  return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).rotateX(Math.PI / 2);
}

/** The toe is at +z. */
export function buildBoot(kit: CoachKit) {
  const { fine } = kit;
  const around = fine ? 28 : 9;
  const add = (geometry: THREE.BufferGeometry, place?: THREE.Matrix4) => kit.add('accent', geometry, place);
  const outer = lathed(fine ? OUTER : OUTER.filter((_, i) => i % 3 === 0), around);
  const { position, uv } = outer.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (position.getY(i) - SHAFT.from) / (SHAFT.to - SHAFT.from));
  add(cut(moulded(outer, worn), 'shaft'));
  add(plain(moulded(lathed(fine ? INNER : INNER.filter((_, i) => i !== 1 && i !== 3), around), worn), 'inside'));
  const foot = new THREE.SphereGeometry(1, fine ? 30 : 10, fine ? 18 : 6, -Math.PI / 2);
  add(
    cut(
      moulded(foot, (point) => {
        const { x, y, z } = point;
        const height = 0.155 - Math.max(0, z) * 0.035 + (z > 0.35 ? (z - 0.35) * 0.055 : 0);
        const crease = y > 0.2 ? 0.007 * Math.sin(z * 34) * smoothstep(z, 0, 0.15) * smoothstep(-z, -0.5, -0.35) : 0;
        point.set(x * (0.168 + z * 0.014), Math.max(-0.225, y * height - 0.1 + crease), z * 0.36 + 0.08);
      }),
      'foot'
    )
  );

  add(plain(sole(kit, 0.012, 0.022).translate(0, -0.208, 0), 'welt'));
  const loose = (z: number) => 1.15 * Math.max(0, z - 0.2) ** 2;
  add(
    plain(
      moulded(sole(kit, 0.006, 0.04).translate(0, -0.23, 0), (point) => {
        point.y -= loose(point.z);
      }),
      'rubber'
    )
  );
  add(plain(chamfered(0.24, 0.105, 0.19, 0.018), 'rubber'), new THREE.Matrix4().makeTranslation(0, -0.322, -0.18));
  if (!fine) return;

  for (const x of [-0.09, -0.045, 0, 0.045, 0.09]) {
    const z = 0.43 - Math.abs(x) * 0.5;
    add(plain(new THREE.ConeGeometry(0.007, 0.035, 5), 'brass').translate(x, -0.215 - loose(z), z));
  }
  add(
    cut(
      moulded(new THREE.BoxGeometry(0.16, 0.54, 0.018, 4, 9, 1), (point) => {
        const y = point.y + 0.3;
        const front = onShaft(0, clamp(y, -0.1, 0.5), 0.004);
        point.z += front.z + 0.9 * Math.max(0, y - 0.36) ** 1.5 - point.x ** 2 * 2.4;
        point.y = y;
      }),
      'tongue'
    )
  );

  const eyelet = (row: number, side: number, off = 0.012) => onShaft(side * EYELET.turn, ROWS[row], off);
  const cord = (from: THREE.Vector3, to: THREE.Vector3) => {
    const middle = from
      .clone()
      .lerp(to, 0.5)
      .add(new THREE.Vector3(0, 0, 0.02));
    add(plain(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from, middle, to), 5, 0.0085, 5), 'lace'));
  };
  for (const [row] of ROWS.entries()) {
    for (const side of [-1, 1]) {
      const ring = new THREE.TorusGeometry(0.0145, 0.0045, 5, 12).rotateY(side * EYELET.turn);
      add(plain(ring, 'brass').translate(...eyelet(row, side, 0.006).toArray()));
      if (row > 0) cord(eyelet(row - 1, -side), eyelet(row, side));
    }
  }
  const knot = eyelet(5, -1)
    .lerp(eyelet(5, 1), 0.5)
    .add(new THREE.Vector3(0, 0.005, 0.045));
  for (const side of [-1, 1]) {
    cord(eyelet(5, side), knot);
    const bow = [
      [0, 0, 0],
      [0.06, 0.035, 0.03],
      [0.125, -0.015, 0.03],
      [0.07, -0.055, 0.035],
      [0.004, -0.004, 0.012],
      [0.035, -0.1, 0.03],
      [0.05, -0.2, 0.005],
    ].map(([x, y, z]) => knot.clone().add(new THREE.Vector3(x * side, y - (side > 0 ? 0.01 : 0), z)));
    add(plain(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bow), 26, 0.0085, 5), 'lace'));
    const end = bow[bow.length - 1];
    add(plain(new THREE.CylinderGeometry(0.0085, 0.006, 0.03, 6), 'brass').translate(end.x, end.y - 0.014, end.z));
  }
  add(plain(new THREE.SphereGeometry(0.017, 8, 6), 'lace').translate(...knot.toArray()));
  const loop = new THREE.TorusGeometry(0.045, 0.01, 6, 14).scale(1, 1.2, 2.2);
  add(plain(loop.rotateY(Math.PI / 2), 'welt').translate(...onShaft(Math.PI, 0.5, 0.012).toArray()));
}

export function bootLeather(): THREE.MeshStandardMaterial {
  const map = bootTexture();
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 2.4,
    roughness: 0.62,
    emissive: 0x7fa6ff,
    emissiveMap: map,
    emissiveIntensity: 0.45,
  });
}

/** `STONE.top` is where the gangplank of `gangways` in `river-pier` comes to rest: change both or neither. */
export function landingStone(kit: CoachKit) {
  const { x, top, half } = STONE;
  const [wide, middle] = [x[1] - x[0], (x[0] + x[1]) / 2];
  const at = (height: number) => new THREE.Matrix4().makeTranslation(middle, height, 0);
  kit.add('parts', cell(chamfered(wide, 0.13, half * 2, 0.03), 'stone'), at(top - 0.065));
  for (const [i, tall] of [0.34, 0.36, 0.5].entries()) {
    const under = top - 0.13 - [0, 0.34, 0.7][i] - tall / 2;
    const deep = half * 2 - 0.1 + (i % 2) * 0.05;
    kit.add('parts', cell(chamfered(wide - 0.08, tall - 0.012, deep, 0.025), 'stone'), at(under));
  }
}

export const STONE = { x: [0.82, 1.46], top: 0.91, half: 0.62 } as const;
