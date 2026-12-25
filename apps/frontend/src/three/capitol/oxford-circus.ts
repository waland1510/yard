import type { UvRect } from '../mesh-batch';
import { nameBoard } from '../name-board';
import { around, curvedSign } from '../stagecraft/oxford-circus-corner';
import { paintedFront } from '../stagecraft/oxford-circus-facade';
import { relit } from '../stagecraft/piccadilly-circus-plan';
import type { Painter } from '../street-atlas';
import { lit, type Point, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { bannerPicture, emblem } from './emblem';
import { barrier, GILT, MARBLE, roseUrn, SOOT, torch } from './pieces';
import { flames, hovercraft, searchlights } from './sky';
import { ordersPicture, postedNotice } from './tower-hill-orders';

const GROUND = 0.06;
/** How far behind the kerb the route's furniture stands, measured along z. */
const KERB = 7.3;
const TORCHES = [3.3, 7.3, 11.3];
const STANDARDS = [5.3, 9.3];
const PIERS = [0.157, 0.366, 0.576];

const avenue: Painter = (ctx, glow, w, h) => {
  for (const layer of [ctx, glow]) {
    layer.fillStyle = layer === ctx ? '#8f1d1b' : '#4a0f0e';
    layer.fillRect(0, 0, w, h);
    layer.fillStyle = '#e7c15a';
    for (const y of [0.06, 0.905]) layer.fillRect(0, h * y, w, h * 0.035);
    for (const x of [0.255, 0.745]) emblem(layer, w * x, h * 0.5, h * 0.3);
    layer.textAlign = 'center';
    layer.textBaseline = 'middle';
    for (const [text, x, size, width, ink] of [
      ['AVENUE  OF  THE  TRIBUTES', 0.5, 0.46, 0.42, '#f4dc9a'],
      ['PARADE  TONIGHT', 0.125, 0.3, 0.18, '#f6efe0'],
      ['KEEP  THE  ROUTE  CLEAR', 0.875, 0.3, 0.18, '#f6efe0'],
    ] as const) {
      layer.fillStyle = ink;
      layer.font = `700 ${h * size}px Georgia, serif`;
      layer.fillText(text, w * x, h * 0.52, w * width);
    }
  }
};

/** A tall pole by the kerb whose banner hangs out over the road, above the traffic. It shows to one side only. */
function routeStandard(kit: StreetKit, cloth: UvRect, [x, y, z]: Point, yaw: number, turned: boolean) {
  const [height, reach, wide, drop] = [8.1, 1.25, 0.76, 3.04];
  kit.at(x, y, z, yaw, () => {
    kit.post('solid', MARBLE, [0, 0, 0], 0.2, 0.3);
    kit.post('solid', SOOT, [0, 0.3, 0], 0.055, height - 0.3);
    kit.ball('solid', GILT, [0, height + 0.1, 0], [0.13, 0.13, 0.13]);
    kit.rod('solid', GILT, [0, height - 0.1, 0], [reach, height - 0.1, 0], 0.035);
    const [near, across] = turned ? [0.7 + wide / 2, -wide] : [0.7 - wide / 2, wide];
    kit.sheet('pane', 0xffffff, [near, height - 0.1 - drop, 0], [across, 0, 0], [0, drop, 0], 0xffffff, cloth);
  });
}

const board = (text: string, field: string, size = 0.6): Painter =>
  nameBoard({ text, field, ink: '#f4dc9a', edge: '#e7c15a', font: '700 {} Georgia, serif', size, glow: 0.6 });

export const oxfordCircus: Restyle = {
  paint: (colour, { glows }) => {
    const pink = colour.r > colour.g * 6;
    const blue = colour.b > colour.g * 1.2 && colour.b > colour.r;
    if (glows && (pink || blue)) colour.copy(lit(0xffb04a, 2.2));
  },
  without: [
    'oxford-painted-front',
    'oxford-ribbon',
    'oxford-searchlight',
    'neon-reflection',
    'oxford-shop-name',
    'oxford-marquee',
    'cross-traffic',
    'cross-traffic-lamps',
  ],
  atlas: [1624, 660],
  add: ({ kit, atlas, group, london, fine, onTick, keep }) => {
    relit(london, [0xffb45e, 0xff9a48]);
    if (!fine)
      keep(
        paintedFront(group, {
          stone: '#e6dfd2',
          shade: '#b9ae9c',
          frame: '#6d5a2c',
          glass: ['#ffd488', '#e08a3c'],
          door: '#5a1d1a',
        })
      );
    curvedSign(kit, atlas.cell('name', 1600, 208, avenue), { out: 0.3, span: 1.5, y: 4.98, height: 2.98 });
    curvedSign(kit, atlas.cell('marquee', 720, 92, board('THE  PARADE  OF  TRIBUTES  ·  AT  DUSK', '#1b1716')), {
      out: 1.7,
      span: 0.448,
      y: 3.2,
      height: 0.95,
    });
    const names = [
      atlas.cell('left', 400, 72, board('CHARIOT  HIRE', '#7d1a1a', 0.66)),
      atlas.cell('right', 400, 72, board('PARADE  COSTUMIER', '#7d1a1a', 0.66)),
    ];
    const long = atlas.cell('pier-banner', 72, 288, bannerPicture());
    const notice = atlas.cell(
      'parade-notice',
      256,
      320,
      ordersPicture([
        { text: 'TRIBUTE PARADE', size: 0.085, y: 0.3, ink: '#8f1d1b' },
        { text: 'THIS EVENING', size: 0.075, y: 0.42 },
        { text: 'THE AVENUE IS CLOSED', size: 0.055, y: 0.56 },
        { text: 'TO ALL BUT CHARIOTS', size: 0.055, y: 0.64 },
        { text: 'STAND BEHIND THE BARRIERS', size: 0.045, y: 0.78 },
        { text: 'CHEERING IS EXPECTED', size: 0.045, y: 0.87, ink: '#8f1d1b' },
      ])
    );

    const fires = [];
    for (const [i, side] of [-1, 1].entries()) {
      curvedSign(kit, names[i], { out: 0.24, span: 0.34, at: side * 0.51, y: 3.4, height: 0.92 });
      for (const pier of PIERS)
        around(kit, side * pier, 0.5, () => {
          kit.rod('solid', GILT, [-0.46, 11.95, 0], [0.46, 11.95, 0], 0.035);
          kit.pane(long, 0, 8.9, 0, 0.76, 3.05);
        });
      for (const x of TORCHES) fires.push(torch(kit, [side * x, GROUND, -x - KERB], 3.4));
      for (const x of STANDARDS)
        routeStandard(kit, long, [side * x, GROUND, -x - KERB], side > 0 ? -Math.PI / 4 : (-3 * Math.PI) / 4, side < 0);
      barrier(kit, [side * 7.3, GROUND, -7.3 - KERB - 0.35], 10.4, side * (Math.PI / 4));
    }
    postedNotice(kit, notice, [-4.5, GROUND, -16.8], [1.3, 1.62], 0.3, 0.85);
    roseUrn(kit, [4.45, GROUND, -16.75], 1.2);
    onTick(flames(group, fires));
    onTick(
      searchlights(group, [
        { at: [-6.5, 13.3, -22.5], reach: 70, speed: 0.2 },
        { at: [6.5, 13.3, -22.5], reach: 70, speed: 0.24, from: 2.3 },
      ])
    );
    onTick(hovercraft(group, [{ centre: [0, 29, -24], radius: 25, speed: 6.5, from: 15.6 }]));
  },
};
