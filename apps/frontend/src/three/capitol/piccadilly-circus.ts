import { nameBoard } from '../name-board';
import { songbirds } from '../panem-air';
import { flames } from '../panem-fire';
import { seal } from '../panem-regalia';
import { roses } from '../panem-roses';
import { relit } from '../stagecraft/piccadilly-circus-plan';
import { reglazed } from '../stagecraft/piccadilly-circus-window';
import type { Restyle } from '../world-set';
import { admirers } from './piccadilly-circus-admirers';
import { archer } from './piccadilly-circus-archer';
import { gildedWall, strayArrow } from './piccadilly-circus-frame';
import { programmeSheet } from './piccadilly-circus-sheet';
import { programme } from './piccadilly-circus-wall';

export const piccadillyCircus: Restyle = {
  hour: 'night',
  without: ['piccadilly-screen', 'winged-archer', 'piccadilly-shop-names', 'piccadilly-bills'],
  atlas: [1024, 512],
  *add({ kit, atlas, group, london, fine, onTick, keep }) {
    relit(london, [0xffb26a, 0xff8a4a], 0.8);
    if (!fine)
      keep(
        reglazed(london, {
          back: ['#ffd9a0', '#c07a3a'],
          frame: '#16181d',
          shelf: '#d2a03c',
          goods: ['#9a2455', '#12807a', '#d9962a', '#5a3699', '#f7f3ea', '#d6502f'],
        })
      );
    yield;
    onTick(programme(group, keep(programmeSheet(fine ? 1 : 0.5)), fine));
    yield;
    const name = atlas.cell(
      'name',
      1000,
      130,
      nameBoard({
        text: 'PICCADILLY CIRCUS',
        field: '#14161b',
        ink: '#f0c667',
        font: '700 {} "Gill Sans", "Trebuchet MS", sans-serif',
        size: 0.86,
        glow: 0.75,
      })
    );
    const badge = atlas.cell('seal', 256, 256, (ctx, glow, w) => {
      ctx.fillStyle = '#16181d';
      ctx.fillRect(0, 0, w, w);
      for (const layer of [ctx, glow]) seal(layer, w / 2, w / 2, w * 0.46, '#f0c667');
    });
    const torches = gildedWall(kit, name, badge);
    strayArrow(kit);
    archer(group, [0, 4.38, -15.3], fine);
    onTick(flames(group, torches, fine));
    yield;
    admirers(kit, atlas);
    yield;
    for (const [x, z, size] of [
      [-2.02, -12.85, 0.5],
      [2.55, -13.38, 0.55],
      [3.16, -14.1, 0.45],
    ] as const)
      roses(kit, [x, 0.24 + size * 0.31, z], size);
    if (fine)
      onTick(
        songbirds(group, [
          { centre: [0, 20.5, -21], radius: 11, speed: 5 },
          { centre: [0, 21.6, -21], radius: 11, speed: 5, from: 0.45 },
        ])
      );
  },
};
