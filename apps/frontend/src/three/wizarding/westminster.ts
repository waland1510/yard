import * as THREE from 'three';
import { broomRider, owls } from '../enchantments';
import { makeRng } from '../rng';
import { cutAway } from '../stagecraft/bank-reshape';
import type { Painter } from '../street-atlas';
import type { Point } from '../street-kit';
import type { Restyle } from '../world-set';
import { floo, visitorsBooth, visitorsSign } from './westminster-booth';
import { memos } from './westminster-memos';
import { politeSquid } from './westminster-squid';

const BOOTH: Point = [4.3, 0.07, -13.05];
const TOWER = [7.44, -45.3] as const;
const TERRACE = 1.56;
const UNION_FLAG = new THREE.Box3(new THREE.Vector3(-35, 30.6, -49.5), new THREE.Vector3(-30.5, 33.2, -45.5));

const flag: Painter = (ctx, _, w, h) => {
  ctx.fillStyle = '#472280';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e2b45c';
  ctx.fillStyle = '#e2b45c';
  ctx.lineWidth = h * 0.06;
  ctx.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h * 0.82);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${h * 0.72}px Georgia, serif`;
  ctx.fillText('M', w / 2, h * 0.54);
};

const banner: Painter = (ctx, glow, w, h) => {
  const cloth = ctx.createLinearGradient(0, 0, w, 0);
  cloth.addColorStop(0, '#2c1450');
  cloth.addColorStop(0.5, '#5a2f92');
  cloth.addColorStop(1, '#2c1450');
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w, h);
  ctx.lineTo(w / 2, h * 0.9);
  ctx.lineTo(0, h);
  ctx.fill();
  for (const layer of [ctx, glow]) {
    layer.strokeStyle = '#e2b45c';
    layer.fillStyle = '#e2b45c';
    layer.globalAlpha = layer === glow ? 0.45 : 1;
    layer.lineWidth = w * 0.045;
    layer.strokeRect(w * 0.07, h * 0.02, w * 0.86, h * 0.82);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    layer.font = `700 ${w * 0.74}px Georgia, serif`;
    layer.fillText('M', w / 2, h * 0.36);
    layer.beginPath();
    layer.moveTo(w * 0.24, h * 0.62);
    layer.lineTo(w * 0.78, h * 0.52);
    layer.stroke();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      layer.fillRect(w * (0.8 + Math.cos(angle) * 0.07), h * 0.51 + Math.sin(angle) * w * 0.07, w * 0.03, w * 0.03);
    }
  }
};

/** Over the river and three times round the clock, up to the lantern. */
function postRoute() {
  const [x, z] = TOWER;
  const climb = Array.from({ length: 27 }, (_, i) => {
    const share = i / 26;
    const angle = 1.9 - share * Math.PI * 2 * 2.6;
    const out = 8.2 - share * 3.1;
    return [x + Math.cos(angle) * out, 3.6 + share * 22, z + Math.sin(angle) * out, 1.15 - share * 0.2] as const;
  });
  const [bx, by, bz] = BOOTH;
  return [
    [bx, by + 3.6, bz, 0.26],
    [bx - 1.4, by + 5.4, bz - 0.8, 0.36],
    [bx - 6, by + 7.6, bz - 2.6, 0.46],
    [bx - 12.5, by + 9.2, bz - 6.4, 0.6],
    [bx - 17.5, by + 8.6, bz - 13, 0.8],
    [bx - 14.5, by + 6.2, bz - 20.5, 0.95],
    [bx - 6.5, by + 4.4, bz - 24.5, 1.05],
    ...climb,
    [x + 1.4, 28.4, z + 1, 0.6],
    [x, 28.6, z, 0.2],
  ] as const;
}

export const westminster: Restyle = {
  atlas: [512, 512],
  *add({ kit, atlas, group, london, rng, fine, onTick }) {
    cutAway(london, UNION_FLAG);
    yield;
    const sign = atlas.cell('visitors', 190, 42, visitorsSign);
    const cloth = atlas.cell('banner', 140, 380, banner);
    const ensign = atlas.cell('ensign', 140, 78, flag);
    kit.at(...BOOTH, -0.3, () => visitorsBooth(kit, sign));
    for (let i = 0; i < 7; i++) kit.at(-30.8 + i * 5.6, TERRACE, -42.1, 0, () => floo(kit, rng()));
    for (const [x, y, z, w, h] of [
      [-34, 7.2, -43.05, 2.3, 13.4],
      [-23, 4.6, -43.1, 1.5, 8.4],
      [-7.7, 4.6, -43.1, 1.5, 8.4],
    ]) {
      kit.rod('trim', 0xb98a44, [x - w * 0.62, y + h, z], [x + w * 0.62, y + h, z], 0.08);
      kit.sheet('cloth', 0xffffff, [x - w / 2, y, z + 0.1], [w, 0, 0], [0, h, -0.06], 0xffffff, cloth);
    }
    kit.at(-34, 30.6, -47.5, 0.35, () =>
      kit.sheet('cloth', 0xffffff, [0.1, 0, 0], [3.6, 0, 0], [0, 2, 0], 0xffffff, ensign)
    );
    onTick(memos(group, makeRng(1156), { way: postRoute(), count: fine ? 270 : 120, lasts: 60 }));
    onTick(politeSquid(group, [-7.5, 0.05, -23], fine));
    onTick(
      owls(
        group,
        [
          { centre: [-6, 12, -26], radius: 8, speed: 3.2 },
          { centre: [-16, 19, -34], radius: 11, speed: -3.6, from: 2 },
        ],
        fine
      )
    );
    onTick(broomRider(group, { centre: [-10, 21, -34], radius: 15, speed: 6.4, from: 2.4 }, 0x2b1d4a, 0xc79a48, fine));
  },
};
