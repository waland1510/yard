import * as THREE from 'three';
import { DISC } from '../front-shapes';
import { nameBoard } from '../name-board';
import { slopeAt } from '../stagecraft/bank-reshape';
import type { Ctx, Painter, StreetAtlas } from '../street-atlas';
import type { StreetKit } from '../street-kit';
import { askew, onBank } from './bank-crooked';

const SERIF = '700 {} Georgia, serif';

/** What the bank is doing now. It is hardly ever open. */
const HOURS = ['OPEN', 'COUNTING', 'LUNCH', 'COUNTING', 'CLOSED', 'COUNTING'];

const dial: Painter = (ctx, light, w) => {
  const middle = w / 2;
  ctx.fillStyle = '#f3dfae';
  ctx.fillRect(0, 0, w, w);
  ctx.strokeStyle = '#7a4a1c';
  ctx.lineWidth = w * 0.012;
  for (const r of [0.47, 0.3]) {
    ctx.beginPath();
    ctx.arc(middle, middle, w * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const face = (layer: Ctx, ink: string) => {
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.fillStyle = ink;
    HOURS.forEach((word, i) => {
      layer.save();
      layer.translate(middle, middle);
      layer.rotate((i / HOURS.length) * Math.PI * 2);
      layer.font = `700 ${w * (word.length > 6 ? 0.072 : 0.1)}px Georgia, serif`;
      layer.fillText(word, 0, -w * 0.385);
      layer.restore();
    });
    layer.font = `italic 700 ${w * 0.064}px Georgia, serif`;
    layer.fillText('Time is Money', middle, middle + w * 0.17);
  };
  face(ctx, '#2a1420');
  light.globalAlpha = 0.34;
  light.fillStyle = '#ffd99a';
  light.fillRect(0, 0, w, w);
  light.globalAlpha = 1;
  face(light, '#140808');
};

export function bankSigns(kit: StreetKit, atlas: StreetAtlas) {
  const board = (key: string, text: string, w: number, h: number, size: number) =>
    atlas.cell(key, w, h, nameBoard({ text, field: '#1d1026', ink: '#f4c95e', edge: '#a8742c', font: SERIF, size }));
  const name = board('name', 'THE GOBLINS’ BANK', 500, 46, 0.74);
  const warning = board('warning', 'PLEASE DO NOT FEED THE DRAGON', 400, 40, 0.6);
  const rates = board('rates', '1 GALLEON = 17 SICKLES = 493 KNUTS', 400, 40, 0.54);
  const face = atlas.cell('dial', 250, 250, dial);
  onBank(kit, [0, 8, kit.fine ? -23.4 : -23.05], () => {
    kit.box('trim', 0x1d1026, [0, -0.6, -0.12], [12.9, 1.2, 0.14]);
    kit.pane(name, 0, -0.57, 0, 12.7, 1.14);
  });
  for (const [side, rect] of [
    [-1, rates],
    [1, warning],
  ] as const)
    onBank(kit, [side * 11.6, 5.94, -26.1], () => kit.pane(rect, 0, -0.43, 0, 7.5, 0.88));
  const [y, z] = kit.fine ? [11.05, -24.92] : [11.56, -24.2];
  onBank(kit, [0, y, z], () => kit.shape(DISC, 'pane', 0xffffff, [0, 0, 0], [1.95, 1.95, 1], [0, 0, 0], face));
}

/** Points at the hour, thinks better of it, and goes back to counting. */
export function dialHand(group: THREE.Group, fine: boolean) {
  const outline = new THREE.Shape()
    .moveTo(-0.07, -0.35)
    .lineTo(0.07, -0.35)
    .lineTo(0.045, 0.85)
    .lineTo(0.17, 0.85)
    .lineTo(0, 1.3)
    .lineTo(-0.17, 0.85)
    .lineTo(-0.045, 0.85)
    .closePath();
  const hand = new THREE.Mesh(new THREE.ShapeGeometry(outline), new THREE.MeshBasicMaterial({ color: 0x5a0f1a }));
  hand.name = 'bank-hours-hand';
  const holder = new THREE.Group();
  const spot = new THREE.Vector3(0, fine ? 11.05 : 11.56, fine ? -24.86 : -24.12);
  slopeAt(spot, askew)
    .multiply(new THREE.Matrix4().setPosition(spot))
    .decompose(holder.position, holder.quaternion, holder.scale);
  holder.add(hand);
  group.add(holder);
  return (t: number) => {
    const step = Math.floor(t / 4);
    const settle = 1 - Math.exp(-(t % 4) * 3) * Math.cos((t % 4) * 9);
    hand.rotation.z = -(1 + step - 1 + (t < 4 ? 1 : settle)) * (Math.PI / 3);
  };
}
