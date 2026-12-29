import * as THREE from 'three';
import { paintTexture } from '../canvas-textures';
import { ICE_LEVEL } from '../ice-skaters';
import { cutAway } from '../stagecraft/bank-reshape';
import { tinted } from '../street-kit';
import { through } from '../street-limits';
import type { Restyle } from '../world-set';
import { cnTower, condo, condoPicture, crane, postedSign } from './pieces';
import { lamplit, notice, shopBoard } from './signs';
import { onItsRounds, resurfacer } from './somerset-house-machine';
import { buoy, canoeRack, hut, lake, lampPoles, quayRail, schooner } from './somerset-house-water';

const block = (x0: number, z0: number, x1: number, z1: number) =>
  new THREE.Box3(new THREE.Vector3(x0, -2, z0), new THREE.Vector3(x1, 40, z1));
const PALACE = [block(-64, -64, -21.05, -4), block(21.05, -64, 64, -4), block(-64, -64, 64, -33.2)];

const TOWERS = [
  [24.5, 24, 7, 0xffffff],
  [33, 32.5, 8, 0xd6e4ea],
  [42.5, 26, 8, 0xf1e6d8],
  [52, 36.5, 9, 0xb9cdd8],
  [62.5, 28.5, 9.5, 0xffffff],
  [-53, 30, 8.6, 0xd6e4ea],
  [-63.5, 37, 9.5, 0xffffff],
  [-74, 27, 9.5, 0xf1e6d8],
] as const;
const SHORE = -62;
/** Has to be the line of `limits` below, in the frame of the set, whose x points north. */
const RAIL = [-34.2, -16.4, -34.2, -35.6, 34.2, -35.6, 34.2, -16.4];

export const somersetHouse: Restyle = {
  without: ['rink-sign'],
  staging: { limits: [{ line: through(-16.4, 34.2, -35.6, 34.2, -35.6, -34.2, -16.4, -34.2), of: 'scenery' }] },
  atlas: [1024, 512],
  *add({ kit, atlas, group, london, keep, fine, onTick }) {
    const name = atlas.cell('name', 480, 72, shopBoard('HARBOURFRONT', '#14305a', '#ffffff', 0.85));
    const claim = atlas.cell('claim', 480, 72, shopBoard('NO DELAYS ON ICE', '#8c1f2a', '#fff3d6', 0.85));
    const cocoa = atlas.cell('cocoa', 384, 84, shopBoard('HOT CHOCOLATE', '#5a2418', '#ffe6b0', 0.9));
    const canoes = atlas.cell(
      'canoes',
      256,
      130,
      lamplit(notice({ lines: ['CANOES', 'BACK IN MAY'], field: '#f2c33c', ink: '#1d2a36' }))
    );
    const glass = atlas.cell('condo', 128, 256, condoPicture);
    yield;

    for (const box of PALACE) cutAway(london, box);
    yield;
    lampPoles(kit);
    kit.pane(name, -8.6, ICE_LEVEL + 0.06, -24.38, 7.6, 1.14);
    kit.pane(claim, 8.6, ICE_LEVEL + 0.06, -24.38, 7.6, 1.14);

    lake(kit, [
      [15.7, -52, 0xff6a5a],
      ...TOWERS.map(([x]) => [x, SHORE + 6, 0xffcf8a] as const),
      [-22, -46, 0xffcf8a],
      [-17, -46, 0xffe2b8],
    ]);
    kit.box('solid', 0x3a4048, [45, 0, SHORE - 2], [68, 1.2, 14]);
    kit.box('solid', 0x3a4048, [-68, 0, SHORE - 2], [42, 1.2, 14]);
    kit.box('solid', 0x4a5058, [15.7, 0, -56], [12, 1.2, 8]);
    for (const [x, height, wide, tone] of TOWERS)
      condo(kit, glass, [x, 1.2, SHORE - (Math.abs(x) % 4)], [wide, height, wide], tinted(tone, fine ? 1 : 0.6));
    cnTower(kit, [15.7, 1.2, -56], 43);
    if (fine) crane(kit, [38, 1.2, SHORE - 6], 39, 2.8);

    quayRail(kit, RAIL);
    schooner(kit, [-18.5, 0, -46], 0.12);
    buoy(kit, [8.5, 0, -50]);
    canoeRack(kit, [23.4, 0.11, -26.4], -0.35);
    postedSign(kit, canoes, [18.9, 0.11, -26.6], [2.6, 1.32], 1.9, -0.2);
    hut(kit, cocoa, [-23.2, 0.11, -27], 0.42);

    const picture = keep(
      paintTexture(512, 192, (ctx) => {
        ctx.fillStyle = '#f6efdc';
        ctx.fillRect(0, 0, 512, 192);
        ctx.fillStyle = '#b3262a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 88px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
        ctx.fillText('ALWAYS', 256, 54, 470);
        ctx.fillText('ON TIME', 256, 142, 470);
      })
    );
    const drive = onItsRounds(group, resurfacer(group, picture, fine), [7.3, ICE_LEVEL, -10.4]);
    drive(0);
    onTick(drive);
  },
};
