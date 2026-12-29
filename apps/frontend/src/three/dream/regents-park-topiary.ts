import * as THREE from 'three';
import { heart } from '../confections';
import { foliageSheet, type Spray } from '../foliage-sheet';
import { CONE, FINE_RING } from '../front-shapes';
import { Growth } from '../growth';
import { modelled } from '../modelled';
import { makeRng, pickFloat, pickFrom } from '../rng';
import {
  type Coat,
  headTurn,
  onHead,
  onSteed,
  REARING,
  steedAhead,
  steedBody,
  steedTail,
} from '../stagecraft/regents-park-steed';
import type { Point, StreetKit } from '../street-kit';
import { bead, rose } from './blooms';
import { bow } from './ribbon-bow';

const GREENS = [0x9fd48a, 0x86c27a, 0xb7e09a, 0x74b46e];
export const ROSES = [0xff6fae, 0xffa3cb, 0xfff0f5, 0xff4f97, 0xffc9de];
const CLIPPED: Coat = { hair: 0x4f8f4c, shade: 0x1f4a2c, mane: 0xd94f92, hoof: 0x3f7a42, eye: 0xffd36e };
const HORN = 0xf0b83e;

/** `shape` must have a `color` attribute: the leaves take their light and shade from it. */
export function leafed(
  shape: THREE.BufferGeometry,
  count: number,
  size: number,
  tones: readonly number[],
  spray: Spray
) {
  const growth = new Growth();
  const rng = makeRng(count * 3 + spray.length);
  const { position, normal, color } = shape.attributes;
  const rects = foliageSheet().rects[spray];
  const [at, out, across, up] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const [turn, spin, tone] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Color()];
  const ahead = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < count; i++) {
    const vertex = Math.floor(((i + rng()) / count) * position.count) % position.count;
    out.fromBufferAttribute(normal, vertex);
    at.fromBufferAttribute(position, vertex).addScaledVector(out, size * 0.12);
    spin.setFromEuler(new THREE.Euler(pickFloat(rng, -0.5, 0.5), pickFloat(rng, -0.5, 0.5), rng() * 6.28));
    turn.setFromUnitVectors(ahead, out).multiply(spin);
    const side = size * pickFloat(rng, 0.8, 1.2);
    across.set(side, 0, 0).applyQuaternion(turn);
    up.set(0, side, 0).applyQuaternion(turn);
    const open = 0.62 + 0.38 * color.getY(vertex) * 2;
    growth.card(at, across, up, pickFrom(rng, rects), tone.set(pickFrom(rng, tones)), (_, facing) => {
      facing.copy(out);
      return Math.min(1.1, open);
    });
  }
  return growth.geometry();
}

const cellOf = (fine: boolean) => (fine ? 0.064 : 0.1);

export function topiaryAhead(fine: boolean) {
  const cell = cellOf(fine);
  return steedAhead(REARING, CLIPPED, { body: cell, tail: cell }, false);
}

/** A clipped hedge in the shape of a rearing unicorn, with a mane of roses. Its feet stand on y = 0. */
export function unicornTopiary(kit: StreetKit) {
  const cell = cellOf(kit.fine);
  const [cards, blooms] = kit.fine ? [2800, 196] : [420, 56];
  const body = modelled((form) => steedBody(form, REARING, CLIPPED, cell, false));
  kit.shape(body, 'solid', 0xffffff, [0, 0, 0], [1, 1, 1]);
  const leaves = leafed(body, cards, kit.fine ? 0.115 : 0.26, GREENS, 'box');
  kit.shape(leaves, 'leaf', 0xffffff, [0, 0, 0], [1, 1, 1]);

  const rump = onSteed(REARING.rear, [0, 1.5, -0.95]);
  const tail = modelled((form) => steedTail(form, CLIPPED, cell));
  kit.shape(tail, 'solid', 0xffffff, rump, [1, 1, 1]);
  const spill = leafed(tail, kit.fine ? 260 : 70, 0.2, ROSES, 'blossom');
  kit.shape(spill, 'leaf', 0xffffff, rump, [1, 1, 1]);
  for (let i = 0; i < blooms; i++) {
    const [down, aside] = [(i % 14) / 13, kit.extra() - 0.5];
    const at = onSteed(REARING.rear, [
      aside * 0.42,
      2.34 - down * 0.86 + (kit.extra() - 0.5) * 0.18,
      1.02 - down * 0.76 - kit.extra() * 0.2,
    ]);
    const [colour, size] = [ROSES[i % ROSES.length], (kit.fine ? 0.085 : 0.11) + (i % 3) * 0.02];
    if (kit.fine) rose(kit, colour, at, [aside * 3, 0.7, -0.3], size, { spin: i, light: true });
    else bead(kit, 'trim', colour, at, size, i);
  }
  const brow = onHead(REARING.rear, [0, 2.2, 1.24]);
  const lean = 0.5 - headTurn(REARING.rear);
  kit.shape(CONE, 'trim', HORN, brow, [0.062, 0.78, 0.062], [lean, 0, 0]);
  for (let i = 1; i < 6; i++) {
    const [along, r] = [i * 0.12, 0.066 * (1 - i * 0.155)];
    const at: Point = [0, brow[1] + Math.cos(lean) * along, brow[2] + Math.sin(lean) * along];
    kit.shape(FINE_RING, 'trim', 0xffe08a, at, [r, r, r * 1.6], [lean + Math.PI / 2 + 0.25, 0, 0]);
  }
  const throat = onSteed(REARING.rear, [0, 1.42, 1.02]);
  bow(kit, throat, 0.42, 0xff3f94);
}

export function plinth(kit: StreetKit, tall: number) {
  kit.box('solid', 0xffd3e4, [0, 0, 0], [1.9, tall, 1.3]);
  kit.box('trim', 0xfff6ee, [0, 0, 0], [2.06, 0.14, 1.46]);
  kit.box('trim', 0xfff6ee, [0, tall, 0], [2.06, 0.1, 1.46]);
  heart(kit, [0, tall * 0.22, 0.66], tall * 0.6, 0xff4f9e);
}
