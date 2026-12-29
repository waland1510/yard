import * as THREE from 'three';
import { within } from './front-shapes';
import type { UvRect } from './mesh-batch';
import { onApproach } from './near-front';
import { BULB, type Point, type Shade, type StreetKit } from './street-kit';

const BLACK = 0x17191d;
const PANEL = 2.4;
const BARS_REACH = 25;

const BAR = new THREE.CylinderGeometry(1, 1, 1, 3, 1, true).translate(0, 0.5, 0);

const LOZENGE = new THREE.BufferGeometry();
{
  const rim = [
    [0.5, 0],
    [0, 0.5],
    [-0.5, 0],
    [0, -0.5],
  ];
  const points = [1, 0.8].flatMap((scale) => rim.map(([x, y]) => [x * scale, y * scale, 0]));
  const front = [0, 1, 2, 3].flatMap((i) => {
    const next = (i + 1) % 4;
    return [i, next, i + 4, next, next + 4, i + 4];
  });
  LOZENGE.setAttribute('position', new THREE.Float32BufferAttribute([...points, ...points].flat(), 3));
  LOZENGE.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(Array.from({ length: 16 }, (_, i) => [0, 0, i < 8 ? 1 : -1]).flat(), 3)
  );
  LOZENGE.setIndex([...front, ...front.map((_, i) => front[i - (i % 3) + 2 - (i % 3)] + 8)]);
}

type Spot = readonly [x: number, z: number];

export function railings(kit: StreetKit, [x0, z0]: Spot, [x1, z1]: Spot, height = 0.95, iron: Shade = BLACK): void {
  const length = Math.hypot(x1 - x0, z1 - z0);
  const count = Math.max(1, Math.round(length / 0.13));
  const each = length / count;
  const rail = height * 0.84;
  kit.at(x0, 0, z0, Math.atan2(z0 - z1, x1 - x0), () => {
    for (const y of [0.12, rail]) kit.box('iron', iron, [length / 2, y, 0], [length, 0.022, 0.045]);
    for (let i = 0; i <= count; i++) {
      const stout = i % 16 === 0 || i === count;
      const [radius, x] = [stout ? 0.024 : 0.013, i * each];
      kit.shape(BAR, 'iron', iron, [x, 0, 0], [radius, rail + 0.1, radius]);
      const head: Point = stout ? [0.045, 0.055, 0.045] : [0.022, 0.062, 0.022];
      kit.shape(BULB, 'iron', iron, [x, rail + 0.13, 0], head);
    }
  });
}

function flatBars(kit: StreetKit, from: number, to: number, y: number, z: number, height: number) {
  const count = Math.max(1, Math.round((to - from) / 0.26));
  for (const at of [0.05, height - 0.06]) kit.sheet('iron', BLACK, [from, y + at, z], [to - from, 0, 0], [0, 0.04, 0]);
  for (let i = 0; i <= count; i++) {
    const x = from + ((to - from) * i) / count;
    kit.sheet('iron', BLACK, [x - 0.014, y, z], [0.028, 0, 0], [0, height, 0]);
  }
}

export function railing(kit: StreetKit, rail: UvRect, x0: number, x1: number, z: number, height = 1.05): void {
  const [from, to] = [Math.min(x0, x1), Math.max(x0, x1)];
  if (kit.fine && to > from) {
    const bars = (own: StreetKit) => own.at(0, 0.05, 0, 0, () => railings(own, [from, z], [to, z], height));
    if (within(kit, BARS_REACH)) bars(kit);
    else onApproach(kit, (own, close) => (close ? bars(own) : flatBars(own, from, to, 0.05, z, height)));
    return;
  }
  const [u0, v0, u1, v1] = rail;
  for (let done = 0; done < to - from - 0.01; done += PANEL) {
    const w = Math.min(PANEL, to - from - done);
    const part: UvRect = [u0, v0, u0 + ((u1 - u0) * w) / PANEL, v1];
    kit.sheet('cutout', 0xffffff, [from + done, 0.05, z], [w, 0, 0], [0, height, 0], 0xffffff, part);
  }
}

const HEIGHT = 0.95;

export function balustrade(kit: StreetKit, width: number, foot: number, out: number): void {
  if (within(kit, BARS_REACH)) turnedBars(kit, width, foot, out);
  else
    onApproach(kit, (own, close) =>
      close ? turnedBars(own, width, foot, out) : flatBars(own, -width / 2, width / 2, foot, out, HEIGHT)
    );
}

function turnedBars(kit: StreetKit, width: number, foot: number, out: number) {
  const side = (length: number) => {
    const count = Math.max(3, Math.round(length / 0.13));
    const each = length / count;
    for (const [at, tall] of [
      [0.05, 0.02],
      [HEIGHT - 0.02, 0.035],
    ])
      kit.box('iron', BLACK, [0, foot + at, 0], [length, tall, 0.045]);
    for (let i = 0; i <= count; i++) {
      const x = i * each - length / 2;
      const radius = i % 9 === 0 ? 0.018 : 0.0105;
      kit.shape(BAR, 'iron', BLACK, [x, foot, 0], [radius, HEIGHT, radius]);
      if (i % 3 === 1 && i < count)
        kit.shape(LOZENGE, 'iron', BLACK, [x + each / 2, foot + HEIGHT / 2, 0.012], [each * 0.95, 0.46, 1]);
    }
  };
  kit.at(0, 0, out, 0, () => side(width));
  for (const end of [-1, 1]) kit.at((end * width) / 2, 0, out / 2, (end * Math.PI) / 2, () => side(out - 0.04));
}

export function downpipe(kit: StreetKit, x: number, top: number, foot: number): void {
  kit.box('iron', BLACK, [x, top - 0.26, 0.09], [0.2, 0.22, 0.16]);
  kit.rod('iron', BLACK, [x, foot, 0.075], [x, top - 0.25, 0.075], 0.036);
  for (let y = foot + 1; y < top - 1; y += 2.4) kit.box('iron', BLACK, [x, y, 0.07], [0.11, 0.05, 0.1]);
}
