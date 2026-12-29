import * as THREE from 'three';
import { type Bystander, bystanders } from '../bystanders';
import type { UvRect } from '../mesh-batch';
import { lit, type StreetKit } from '../street-kit';
import type { Restyle } from '../world-set';
import { sealPicture } from './emblem';
import { arenaHologram } from './holborn-hologram';
import { arenaMap, hazards, tally, vitals } from './holborn-screens';
import {
  banner,
  barrier,
  broadcastPicture,
  capitolArt,
  countdownPicture,
  GILT,
  mastScreen,
  noticePicture,
  STEEL,
  scoresPicture,
  screen,
  sentryBox,
} from './pieces';
import { hovercraft, searchlights } from './sky';

const DIAL = new THREE.CircleGeometry(1, 40);
const GROUND = 0.06;
const GATE = -19.77;
const WALL = -25.9;
const TABLE = -22.4;
const KEYS = [0x6fd8ff, 0xffb84a, 0xff4a3a];

const SCORES = [
  ['KATNISS', 11],
  ['FINNICK', 10],
  ['JOHANNA', 9],
  ['GALE', 9],
  ['PEETA', 8],
] as const;

const ROBE = { cut: 'robe', trim: GILT, hat: undefined, scarf: undefined, bag: undefined, phone: false } as const;

const GAMEMAKERS: readonly Bystander[] = [
  { at: [-1.9, WALL + 1.5], yaw: Math.PI, wears: { ...ROBE, coat: 0x4a1f5e } },
  { at: [0.3, WALL + 1.4], yaw: Math.PI, woman: true, wears: { ...ROBE, coat: 0x7d1a1a } },
  { at: [1.95, WALL + 1.55], yaw: Math.PI + 0.3, wears: { ...ROBE, coat: 0x1d1b1c } },
  { at: [-1.6, TABLE - 0.1], yaw: Math.PI / 2, act: 'chat', woman: true, wears: { ...ROBE, coat: 0x4a1f5e } },
  { at: [1.55, TABLE + 0.2], yaw: -Math.PI / 2, act: 'chat', wears: { ...ROBE, coat: 0xf0ede4 } },
];

interface Feeds {
  seal: UvRect;
  map: UvRect;
  countdown: UvRect;
  vitals: UvRect;
  tally: UvRect;
  hazards: UvRect;
  scores: UvRect;
}

function controlRoom(kit: StreetKit, feeds: Feeds) {
  kit.slab('solid', 0x121318, [0, 3.8, WALL - 0.12], [6.2, 7.6, 0.1]);
  screen(kit, feeds.tally, [-1.45, 4.78, WALL], [1.4, 0.97]);
  screen(kit, feeds.hazards, [1.45, 4.78, WALL], [1.4, 0.97]);
  screen(kit, feeds.map, [-1.45, 2.75, WALL], [2.7, 1.7]);
  screen(kit, feeds.countdown, [1.45, 2.75, WALL], [2.7, 1.7]);
  [feeds.vitals, feeds.seal, feeds.scores].forEach((feed, i) => {
    screen(kit, feed, [(i - 1) * 1.9, 1.3, WALL], [1.6, 1.1]);
  });
  kit.box('solid', 0x2a2d34, [0, GROUND, WALL + 0.75], [5.4, 0.92, 0.7], 0x3d424d);
  kit.slab('glow', lit(KEYS[0], 1.4), [0, 0.86, WALL + 1.11], [5.2, 0.04, 0.02]);
  for (let i = 0; i < 14; i++)
    kit.slab('glow', lit(KEYS[i % 3], 1.5), [-2.4 + i * 0.37, 0.55, WALL + 1.11], [0.14, 0.07, 0.02]);
  kit.post('solid', STEEL, [0, GROUND, TABLE], 1.05, 0.82);
  kit.post('solid', GILT, [0, GROUND + 0.82, TABLE], 1.1, 0.05);
  kit.post('glow', lit(KEYS[0], 1.1), [0, GROUND + 0.87, TABLE], 0.95, 0.012);
}

function barePlanes(london: THREE.Group) {
  london.traverse((part) => {
    if (!(part instanceof THREE.InstancedMesh && part.geometry instanceof THREE.CylinderGeometry)) return;
    const { openEnded, radialSegments } = part.geometry.parameters;
    if (openEnded && radialSegments === 7) part.material.color.setHex(0x4a372c);
  });
}

export const holborn: Restyle = {
  atlas: [2048, 512],
  without: ['court-name', 'court-clock', 'clock-second-hand', 'night-watchman'],
  *add({ kit, atlas, group, london, quality, fine, onTick }) {
    if (!fine) barePlanes(london);
    const { banner: cloth } = capitolArt(atlas);
    const name = atlas.cell('name', 720, 76, noticePicture("GAMEMAKERS' CONTROL ROOM", { size: 0.56 }));
    const dial = atlas.cell('dial', 256, 256, sealPicture);
    const feeds: Feeds = {
      seal: atlas.cell('feed', 256, 176, broadcastPicture('GAMES CONTROL', 'EVERY DISTRICT LIVE')),
      map: atlas.cell('arena', 288, 182, arenaMap),
      countdown: atlas.cell('countdown', 288, 182, countdownPicture('00:59:12', 'TO THE OPENING GONG')),
      vitals: atlas.cell('vitals', 256, 176, vitals),
      tally: atlas.cell('tally', 256, 176, tally),
      hazards: atlas.cell('hazards', 256, 176, hazards),
      scores: atlas.cell('scores', 256, 176, scoresPicture(SCORES)),
    };
    yield;
    kit.pane(name, 0, 8.3, GATE, 6.52, 0.74);
    kit.shape(DIAL, 'pane', 0xffffff, [0, 11.21, GATE + 0.08], [1.8, 1.8, 1], [0, 0, 0], dial);
    controlRoom(kit, feeds);
    for (const side of [-1, 1]) {
      banner(kit, cloth, [side * 4.65, 7.55, -19.2], [0.9, 3.6], 0.33);
      sentryBox(kit, [side * 4.55, GROUND, -18.5]);
      mastScreen(kit, side < 0 ? feeds.scores : feeds.tally, [side * 8.3, 0.36, -19.4], [3, 2.05], 2.5, -side * 0.25);
    }
    barrier(kit, [0, GROUND, -19.3], 5.6);
    onTick(arenaHologram(group, [0, GROUND + 1.02, TABLE]));
    onTick(bystanders(london, { seed: 1990, quality, wardrobe: 'hunger-games', ground: GROUND, people: GAMEMAKERS }));
    onTick(searchlights(group, [{ at: [-4.6, 13.7, -24.6] }, { at: [4.6, 13.7, -24.6], from: 2.1 }]));
    onTick(hovercraft(group, [{ centre: [0, 24, -24], radius: 24, speed: 7, from: 17.5 }]));
  },
};
