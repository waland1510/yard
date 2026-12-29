import * as THREE from 'three';
import { bystanders } from '../bystanders';
import { paintTexture } from '../canvas-textures';
import { cutAway } from '../stagecraft/bank-reshape';
import type { Restyle } from '../world-set';
import { arms, gateName, mapleFlag, sold } from './buckingham-palace-art';
import { castle, castleCells } from './buckingham-palace-castle';
import { raccoonGuard } from './buckingham-palace-guard';
import { DARK } from './pieces';

const PALACE = new THREE.Box3(new THREE.Vector3(-62, 0.16, -60), new THREE.Vector3(62, 21.5, -36));
const LEFT_BOX = new THREE.Box3(new THREE.Vector3(-9, 0.02, -14.4), new THREE.Vector3(-6, 5, -11.6));
const CARDBOARD = 0xb98a56;

export const buckinghamPalace: Restyle = {
  atlas: [1024, 1024],
  *add({ kit, atlas, group, london, keep, quality, fine, onTick }) {
    const cells = castleCells(atlas);
    const name = atlas.cell('name', 480, 70, gateName);
    const board = atlas.cell('sold', 256, 200, sold);
    yield;

    cutAway(london, PALACE);
    yield;
    cutAway(london, LEFT_BOX);
    const [crest, flag] = [
      keep(paintTexture(512, 512, arms)),
      keep(paintTexture(512, 256, (ctx) => mapleFlag(ctx, 512, 256))),
    ];
    london.traverse((part) => {
      if (!(part instanceof THREE.Mesh)) return;
      if (part.name === 'palace-crest') part.material.map = crest;
      if (part.name === 'palace-flag') part.material.map = flag;
    });

    castle(kit, cells);
    kit.box('solid', 0x16201c, [0, 6.05, -14.7], [8.9, 1.35, 0.12]);
    kit.pane(name, 0, 6.09, -14.6, 8.8, 1.27);
    for (const side of [-1, 1]) kit.post('solid', 0x16201c, [side * 4.35, 4.2, -14.7], 0.08, 2);

    kit.box('solid', 0xf4f2ea, [-7.5, 0.07, -12.3], [0.2, 4, 0.2]);
    kit.box('solid', 0xf4f2ea, [-7.5, 3.86, -12.3], [3.5, 0.16, 0.16]);
    kit.pane(board, -7.5, 1.2, -12.14, 3.3, 2.58);
    for (const [x, y, z, size, turn] of [
      [-5.6, 0.07, -11.3, 0.75, 0.2],
      [-4.9, 0.07, -11.7, 0.62, -0.3],
      [-5.35, 0.82, -11.4, 0.55, 0.5],
    ])
      kit.at(x, y, z, turn, () => {
        kit.box('solid', CARDBOARD, [0, 0, 0], [size, size, size]);
        kit.box('solid', 0xe8d9a8, [0, size, 0], [size * 0.2, 0.012, size]);
        if (!kit.fine) return;
        for (const side of [-1, 1]) {
          kit.slab('solid', 0xe8d9a8, [0, size * 0.86, (side * size) / 2], [size * 0.2, size * 0.28, 0.008]);
          kit.slab('solid', DARK, [(side * size) / 2, size * 0.72, 0], [0.008, size * 0.08, size * 0.24]);
        }
        kit.slab('solid', 0x7d5a34, [0, size + 0.001, 0], [size * 0.01, 0.006, size]);
      });

    raccoonGuard(kit, [7.4, 0.07, -11], 1.95, -0.35);
    yield;

    onTick(
      bystanders(group, {
        seed: 98,
        quality,
        wardrobe: 'toronto',
        ground: 0.075,
        people: [
          {
            at: [-0.36, -10.4],
            yaw: 0.35,
            woman: true,
            act: 'chat',
            wears: {
              cut: 'gown',
              coat: 0xfaf7f0,
              trim: 0xffffff,
              hairstyle: 'bun',
              shoes: 0xf2eee4,
              hat: undefined,
              bag: undefined,
              scarf: undefined,
            },
          },
          {
            at: [0.38, -10.4],
            yaw: -0.35,
            act: 'chat',
            wears: {
              cut: 'jacket',
              coat: 0x1b1f2a,
              shirt: 0xf5f3ee,
              legs: 0x1b1f2a,
              hat: undefined,
              bag: undefined,
              scarf: undefined,
            },
          },
          ...(fine
            ? ([{ at: [-3, -7.7], yaw: 2.35, act: 'wait', wears: { phone: true, bag: undefined } }] as const)
            : []),
        ],
      })
    );
  },
};
