import * as THREE from 'three';
import { ring } from './arch-work';
import type { UvRect } from './mesh-batch';
import type { Painter } from './street-atlas';
import { type Point, type Shade, type StreetKit, shade } from './street-kit';

const FACE = new THREE.CircleGeometry(1, 40);
const BLACK = 0x15120f;
const BRASS = 0xa9803c;

export const clockDial: Painter = (ctx, glow, w) => {
  ctx.fillStyle = '#efe4c8';
  ctx.fillRect(0, 0, w, w);
  const light = glow.createRadialGradient(w / 2, w / 2, w * 0.1, w / 2, w / 2, w / 2);
  light.addColorStop(0, '#e6c894');
  light.addColorStop(1, '#8f6c3c');
  glow.fillStyle = light;
  glow.fillRect(0, 0, w, w);
  for (const layer of [ctx, glow]) {
    layer.save();
    layer.translate(w / 2, w / 2);
    layer.fillStyle = '#17130f';
    for (let i = 0; i < 60; i++) {
      layer.rotate(Math.PI / 30);
      if (i % 5 === 4) layer.fillRect(-w / 60, -w * 0.46, w / 30, w * 0.1);
      else layer.fillRect(-w / 200, -w * 0.46, w / 100, w * 0.03);
    }
    layer.restore();
  }
};

interface ClockCase {
  dial: UvRect;
  time: readonly [hour: number, minute: number];
  rim: Shade;
}

export function wallClock(kit: StreetKit, [x, y, z]: Point, r: number, { dial, time, rim }: ClockCase) {
  const steps = kit.fine ? 40 : 16;
  const round = { to: Math.PI * 2, steps };
  ring(kit, 'trim', rim, [x, y, z + r * 0.12], [r * 1.05, r * 1.2], {
    ...round,
    rim: kit.fine ? r * 0.12 : 0,
    soffit: kit.fine ? r * 0.1 : 0,
  });
  if (kit.fine) ring(kit, 'iron', BRASS, [x, y, z + r * 0.08], [r, r * 1.06], { ...round, soffit: r * 0.05 });
  kit.shape(FACE, 'pane', 0xffffff, [x, y, z + r * 0.02], [r, r, 1], [0, 0, 0], dial);
  const [hour, minute] = time;
  for (const [turn, long, wide] of [
    [((hour + minute / 60) / 12) * Math.PI * 2, r * 0.52, r * 0.09],
    [(minute / 60) * Math.PI * 2, r * 0.8, r * 0.055],
  ]) {
    const middle = long / 2 - r * 0.08;
    kit.slab(
      'iron',
      BLACK,
      [x + Math.sin(turn) * middle, y + Math.cos(turn) * middle, z + r * 0.06],
      [wide, long, r * 0.02],
      [0, 0, -turn]
    );
  }
  kit.shape(FACE, 'iron', shade(BRASS), [x, y, z + r * 0.075], [r * 0.06, r * 0.06, 1]);
}
