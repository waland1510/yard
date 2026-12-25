import * as THREE from 'three';
import { CONE } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { type Berth, roofOf } from '../stagecraft/mile-end-boats';
import type { Hanging } from '../stagecraft/mile-end-wharf';
import type { Ctx, Painter } from '../street-atlas';
import { type Shade, type StreetKit, tinted } from '../street-kit';
import { GILT, SOOT, STEEL } from './pieces';

const TWINE = 0xc2ae82;
const TAR = 0x24201d;
const TIMBER = 0x5c4631;
const CORK = [0xe2553a, 0xf1ede4];
const SCALES = [0xbfcbd4, 0x9fb0bd, 0xd9e2e8];

type Span = readonly [from: number, to: number];

/** Stands on its butt at the origin and points up. */
export function trident(kit: StreetKit, length: number, colour: Shade, thick = length * 0.012) {
  const [neck, half] = [length * 0.8, length * 0.085];
  kit.rod('solid', colour, [0, 0, 0], [0, neck, 0], thick);
  kit.rod('solid', colour, [-half, neck, 0], [half, neck, 0], thick);
  for (const [x, reach] of [
    [-half, 0.1],
    [0, 0.14],
    [half, 0.1],
  ]) {
    const tip = neck + length * reach;
    kit.rod('solid', colour, [x, neck, 0], [x, tip, 0], thick * 0.8);
    kit.shape(CONE, 'solid', colour, [x, tip, 0], [thick * 2.2, length * 0.06, thick * 2.2]);
  }
}

function mesh(kit: StreetKit, [x0, x1]: Span, [y0, y1]: Span, z: number, pitch: number) {
  const [w, h] = [x1 - x0, y1 - y0];
  for (let c = -h + pitch / 2; c < w; c += pitch) {
    const [from, to] = [Math.max(0, -c), Math.min(h, w - c)];
    if (to - from < 0.05) continue;
    kit.rod('solid', TWINE, [x0 + c + from, y0 + from, z], [x0 + c + to, y0 + to, z], 0.022);
    kit.rod('solid', tinted(TWINE, 0.86), [x0 + c + from, y1 - from, z], [x0 + c + to, y1 - to, z], 0.022);
  }
}

function corks(kit: StreetKit, [x0, x1]: Span, y: number, z: number, size: number) {
  const count = Math.max(2, Math.round((x1 - x0) / (size * 3.4)));
  for (let i = 0; i <= count; i++)
    kit.ball('solid', CORK[i % 2], [x0 + ((x1 - x0) * i) / count, y, z], [size, size * 0.8, size]);
}

export function netWall(kit: StreetKit, { x, y, z, w, h }: Hanging) {
  kit.at(x, y, z, 0, () => {
    const planks = Math.round(w / 0.9);
    for (let i = 0; i < planks; i++)
      kit.slab(
        'solid',
        tinted(TAR, 0.85 + ((i * 7) % 5) * 0.09),
        [((i + 0.5) / planks - 0.5) * w, 0, 0.02],
        [w / planks - 0.03, h, 0.1]
      );
    kit.slab('solid', TIMBER, [0, h / 2 - 0.16, 0.16], [w + 0.5, 0.26, 0.2]);
    const net: Span = [-w / 2 + 0.35, w / 2 - 0.35];
    mesh(kit, net, [-h / 2 + 0.55, h / 2 - 0.42], 0.2, w / 17);
    corks(kit, net, h / 2 - 0.42, 0.26, 0.13);
    for (let i = 0; i <= 12; i++)
      kit.ball('solid', 0x5d6066, [net[0] + ((net[1] - net[0]) * i) / 12, -h / 2 + 0.55, 0.24], [0.07, 0.1, 0.07]);
    for (const lean of [-0.62, 0.62])
      kit.within(new THREE.Matrix4().makeRotationZ(lean).setPosition(Math.sin(lean) * h * 0.42, -h * 0.42, 0.36), () =>
        trident(kit, h * 0.98, GILT)
      );
  });
}

export function wharfBoard(kit: StreetKit, { x, y, z, w, h }: Hanging, picture: UvRect) {
  kit.at(x, y, z, 0, () => {
    kit.slab('solid', SOOT, [0, 0, 0.02], [w + 0.5, h + 0.5, 0.12]);
    kit.pane(picture, 0, -h / 2, 0.09, w, h);
    for (const side of [-1, 1]) {
      kit.slab('solid', STEEL, [side * (w / 2 + 0.12), 0, 0.1], [0.14, h + 0.4, 0.1]);
      kit.slab('solid', STEEL, [0, side * (h / 2 + 0.12), 0.1], [w + 0.4, 0.14, 0.1]);
      for (const up of [-1, 1])
        kit.ball('solid', GILT, [side * (w / 2 + 0.12), up * (h / 2 + 0.12), 0.17], [0.16, 0.16, 0.08]);
    }
  });
}

export function fishCrate(kit: StreetKit, x: number, y: number, z: number, turn = 0) {
  kit.at(x, y, z, turn, () => {
    kit.box('solid', TIMBER, [0, 0, 0], [0.86, 0.34, 0.56], 0x8fa3ae);
    for (const rail of [-0.3, 0.3]) kit.box('solid', tinted(TIMBER, 0.75), [rail, 0, 0], [0.07, 0.36, 0.6]);
    for (let i = 0; i < 7; i++) {
      const [fx, fz] = [-0.3 + (i % 4) * 0.2, -0.14 + (i % 3) * 0.14];
      kit.slab('solid', SCALES[i % 3], [fx, 0.37, fz], [0.3, 0.05, 0.09], [0, 0.5 + i * 0.9, 0]);
    }
  });
}

/** Faces +z. */
export function catchStack(kit: StreetKit, x: number, y: number, z: number, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    fishCrate(kit, -0.48, 0, 0, 0.08);
    fishCrate(kit, 0.48, 0, 0.05, -0.12);
    fishCrate(kit, 0.02, 0.36, 0, 0.2);
    kit.post('solid', 0x6a7a86, [0.05, 0, 0.72], 0.24, 0.5);
    kit.post('solid', 0x8fa3ae, [0.05, 0.5, 0.72], 0.21, 0.02);
  });
}

/** Faces +z. */
export function tridentRack(kit: StreetKit, x: number, y: number, z: number, yaw = 0) {
  kit.at(x, y, z, yaw, () => {
    for (const side of [-0.95, 0.95]) kit.box('solid', TIMBER, [side, 0, 0], [0.12, 1.5, 0.4]);
    for (const rail of [0.4, 1.36]) kit.box('solid', TIMBER, [0, rail, 0], [2, 0.08, 0.14]);
    [-0.62, -0.2, 0.2, 0.62].forEach((at, i) =>
      kit.at(at, 0.05, 0.1, 0, () => trident(kit, 2.6 + (i % 2) * 0.25, i === 1 ? GILT : 0xc9d2da, 0.028))
    );
  });
}

export function fishingBoat(kit: StreetKit, { at, yaw }: Berth) {
  const roof = roofOf(kit) + 0.02;
  kit.at(...at, yaw, () => {
    for (let i = 0; i < 5; i++) {
      const turn = i * 2.4;
      kit.clump(
        'solid',
        tinted(TWINE, 0.8 + (i % 3) * 0.12),
        [Math.cos(turn) * 0.3, roof + 0.16 + (i % 2) * 0.1, 0.4 + Math.sin(turn) * 0.42],
        [0.42, 0.2, 0.42],
        i
      );
      kit.ball(
        'solid',
        CORK[i % 2],
        [Math.cos(turn + 1) * 0.5, roof + 0.3, 0.4 + Math.sin(turn + 1) * 0.55],
        [0.1, 0.08, 0.1]
      );
    }
    fishCrate(kit, 0, roof, 3.25, 0.1);
  });
}

function tridentMark(ctx: Ctx, x: number, y: number, r: number) {
  ctx.lineWidth = r * 0.13;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.7);
  ctx.lineTo(x, y - r * 0.7);
  ctx.moveTo(x - r * 0.4, y - r * 0.6);
  ctx.lineTo(x - r * 0.4, y - r * 0.12);
  ctx.lineTo(x + r * 0.4, y - r * 0.12);
  ctx.lineTo(x + r * 0.4, y - r * 0.6);
  ctx.stroke();
}

export const wharfPicture: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    layer.globalAlpha = layer === glow ? 0.5 : 1;
    layer.fillStyle = '#0f3b46';
    layer.fillRect(0, 0, w, h * 0.74);
    layer.fillStyle = '#7d1a1a';
    layer.fillRect(0, h * 0.74, w, h * 0.26);
    layer.strokeStyle = '#e7c15a';
    layer.lineWidth = h * 0.02;
    layer.strokeRect(h * 0.04, h * 0.04, w - h * 0.08, h * 0.92);
    tridentMark(layer, w * 0.17, h * 0.37, h * 0.24);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillStyle = '#f1ede4';
    layer.font = `700 ${h * 0.25}px Georgia, serif`;
    layer.fillText('DISTRICT 4', w * 0.64, h * 0.29, w * 0.62);
    layer.fillStyle = '#e7c15a';
    layer.font = `700 ${h * 0.13}px Georgia, serif`;
    layer.fillText('FISHERIES WHARF', w * 0.64, h * 0.55, w * 0.62);
    layer.font = `700 ${h * 0.1}px Georgia, serif`;
    layer.fillText('EVERY CATCH IS WEIGHED FOR THE CAPITOL', w / 2, h * 0.865, w * 0.9);
  }
  glow.globalAlpha = 1;
};
