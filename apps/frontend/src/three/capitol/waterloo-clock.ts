import * as THREE from 'three';
import { CONE, RING } from '../front-shapes';
import type { UvRect } from '../mesh-batch';
import { modelled } from '../modelled';
import { onWheel, wheelHolder } from '../stagecraft/waterloo-wheel';
import type { Painter } from '../street-atlas';
import { DOME, lit, type StreetKit } from '../street-kit';
import { GILT } from './pieces';

const TAU = Math.PI * 2;
const HOUR = TAU / 12;
const FACE = 12.6;
const SEA = 0.56;
const BAND = 0.86;
const BEACONS = 14.5;
const SAND = '#d9c28a';
const FACE_DISC = new THREE.CircleGeometry(1, 48);

export const dialPicture: Painter = (ctx, glow, w, h) => {
  const [cx, cy, r] = [w / 2, h / 2, Math.min(w, h) / 2 - 1];
  const ray = (layer: typeof ctx, angle: number, from: number, to: number) => {
    layer.beginPath();
    layer.moveTo(cx + Math.cos(angle) * r * from, cy + Math.sin(angle) * r * from);
    layer.lineTo(cx + Math.cos(angle) * r * to, cy + Math.sin(angle) * r * to);
    layer.stroke();
  };
  ctx.fillStyle = '#0f1512';
  ctx.fillRect(0, 0, w, h);
  glow.fillStyle = '#000';
  glow.fillRect(0, 0, w, h);
  for (let i = 0; i < 12; i++) {
    const from = -Math.PI / 2 + i * HOUR;
    ctx.fillStyle = i % 2 ? '#1c3d28' : '#16301f';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r * BAND, from, from + HOUR);
    ctx.closePath();
    ctx.fill();
  }
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#1d5674' : '#0a2231';
    layer.beginPath();
    layer.arc(cx, cy, r * SEA, 0, TAU);
    layer.fill();
  }
  ctx.strokeStyle = SAND;
  ctx.lineWidth = r * 0.03;
  ctx.beginPath();
  ctx.arc(cx, cy, r * SEA, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = r * 0.022;
  for (let i = 0; i < 12; i++) ray(ctx, i * HOUR, 0.1, SEA);
  ctx.fillStyle = SAND;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.12, 0, TAU);
  ctx.fill();
  glow.globalAlpha = 0.85;
  for (const layer of [ctx, glow]) {
    layer.strokeStyle = '#e7c15a';
    layer.fillStyle = '#e7c15a';
    layer.lineWidth = r * 0.012;
    for (let i = 0; i < 12; i++) ray(layer, i * HOUR, SEA, BAND);
    for (const reach of [BAND, 0.985]) {
      layer.beginPath();
      layer.arc(cx, cy, r * reach, 0, TAU);
      layer.stroke();
    }
    layer.font = `700 ${r * 0.115}px Georgia, serif`;
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) {
      const angle = -Math.PI / 2 + i * HOUR;
      layer.fillText(String(i), cx + Math.cos(angle) * r * 0.925, cy + Math.sin(angle) * r * 0.925);
    }
  }
  glow.globalAlpha = 1;
};

/** Returns where the twelve beacons on its rim burn, for `flames`. */
export function clockFace(kit: StreetKit, dial: UvRect, seal: UvRect): THREE.Vector3[] {
  const fires: THREE.Vector3[] = [];
  onWheel(kit, () => {
    kit.shape(FACE_DISC, 'pane', 0xffffff, [0, 0, -0.7], [FACE, FACE, 1], [0, 0, 0], dial);
    kit.shape(FACE_DISC, 'pane', 0xffffff, [0, 0, 1.62], [2.1, 2.1, 1], [0, 0, 0], seal);
    kit.shape(RING, 'solid', GILT, [0, 0, 1.6], [2.1, 2.1, 2.1]);
    for (let i = 0; i < 12; i++) {
      const [x, y] = [Math.sin(i * HOUR) * BEACONS, Math.cos(i * HOUR) * BEACONS];
      kit.rod('solid', GILT, [x * 0.93, y * 0.93, 0], [x, y - 0.5, 0], 0.1);
      kit.shape(DOME, 'solid', GILT, [x, y, 0], [0.9, 0.6, 0.9], [Math.PI, 0, 0]);
      kit.ball('glow', lit(0xff7a22, 1.8), [x, y - 0.04, 0], [0.74, 0.12, 0.74]);
      fires.push(kit.world(x, y, 0));
    }
  });
  return fires;
}

const hand = () =>
  modelled((kit) => {
    const gilt = lit(GILT, 1.15);
    kit.slab('solid', gilt, [0, 4.1, 0], [0.42, 10.6, 0.16]);
    kit.shape(CONE, 'solid', gilt, [0, 9.4, 0], [0.5, 1.3, 0.16]);
    kit.shape(RING, 'solid', gilt, [0, -1.8, 0], [0.62, 0.62, 0.62]);
    kit.ball('solid', lit(GILT, 1.3), [0, 0, 0.05], [0.46, 0.46, 0.2]);
  });

export function clockHand(group: THREE.Group) {
  const holder = wheelHolder(group);
  const pointer = new THREE.Mesh(hand(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  pointer.name = 'arena-hand';
  pointer.position.z = 1.9;
  const light = new THREE.MeshBasicMaterial({
    color: 0xffc46a,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const struck = new THREE.Mesh(new THREE.RingGeometry(FACE * SEA, FACE * BAND, 8, 1, Math.PI / 2 - HOUR, HOUR), light);
  struck.name = 'arena-hour';
  struck.position.z = -0.62;
  holder.add(struck, pointer);
  return (t: number) => {
    const turned = 0.35 + (t * TAU) / 120;
    pointer.rotation.z = -turned;
    struck.rotation.z = -Math.floor(turned / HOUR) * HOUR;
    light.opacity = 0.34 + 0.22 * Math.max(0, Math.sin(t * 7.3)) * Math.max(0, Math.sin(t * 1.9));
  };
}
