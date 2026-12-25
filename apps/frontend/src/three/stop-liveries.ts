import type * as THREE from 'three';
import { makeTextTexture, paintTexture } from './canvas-textures';
import { HEART, STAR } from './confections';
import { IRON_GREEN, PIER_NAMES, TAXI_BLACK } from './palette';
import { LONDON_PIER, type PierPaint } from './river-pier';
import type { Point, StreetKit } from './street-kit';

type Finial = (kit: StreetKit, at: Point) => void;

export interface StopLivery {
  taxi: {
    board: () => THREE.CanvasTexture;
    chequer: readonly [string, string];
    iron: number;
    bollard: number;
    finial?: Finial;
  };
  bus: {
    /** Inside the ring, so no more than six letters. */
    name: string;
    onRoad: string;
    ring: string;
    bar: string;
    pole: number;
    post: number;
    steel: number;
    fascia: number;
    bench: number;
    routes: (numbers: readonly number[]) => readonly (string | number)[];
    finial?: Finial;
  };
  pier: {
    names: readonly string[];
    tower: string;
    westminster: string;
    paint: PierPaint;
    /** The railings of the plain pier. */
    rails: number;
  };
}

interface TwoLines {
  title: string;
  small: string;
  field: string;
  ink: string;
  /** `{}` stands for the size, as in `700 {} Georgia`. */
  font: string;
}

const twoLines =
  ({ title, small, field, ink, font }: TwoLines) =>
  () =>
    paintTexture(512, 256, (ctx) => {
      ctx.fillStyle = field;
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 14, 484, 228);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font.replace('{}', '104px');
      ctx.fillText(title, 256, 106, 452);
      ctx.font = font.replace('{}', '42px');
      ctx.fillText(small, 256, 194, 440);
    });

const LONDON: StopLivery = {
  taxi: {
    board: () => makeTextTexture('TAXI', { width: 512, height: 256, bg: '#1a1a1c', fg: '#ffffff', fontPx: 180 }),
    chequer: ['#1a1a1c', '#f6c945'],
    iron: TAXI_BLACK,
    bollard: 0xe2b62e,
  },
  bus: {
    name: 'BUS',
    onRoad: 'BUS STOP',
    ring: '#dc241f',
    bar: '#dc241f',
    pole: 0x8f1714,
    post: 0x5d6165,
    steel: 0x3b3f44,
    fascia: 0xb3201f,
    bench: 0x9b2a26,
    routes: (numbers) => numbers,
  },
  pier: {
    names: PIER_NAMES,
    tower: 'TOWER PIER',
    westminster: 'WESTMINSTER PIER',
    paint: LONDON_PIER,
    rails: IRON_GREEN,
  },
};

const PARTS = ['½', '¾', '⅓'] as const;
const goldStar: Finial = (kit, [x, y, z]) =>
  kit.shape(STAR, 'trim', 0xd9ae4f, [x, y + 0.13, z], [0.27, 0.27, 0.27], [0, 0, 0]);

const WIZARDING: StopLivery = {
  taxi: {
    board: twoLines({
      title: 'APPARATE',
      small: 'Leave nothing behind',
      field: '#2a1b3d',
      ink: '#f0d58a',
      font: '700 {} Georgia, "Times New Roman", serif',
    }),
    chequer: ['#2a1b3d', '#d9ae4f'],
    iron: 0x2b2233,
    bollard: 0x8a6a34,
    finial: goldStar,
  },
  bus: {
    name: 'KNIGHT',
    onRoad: 'KNIGHT BUS',
    ring: '#5b2a86',
    bar: '#3a1a5c',
    pole: 0x3a1a5c,
    post: 0x4a3f56,
    steel: 0x35303f,
    fascia: 0x4b2470,
    bench: 0x6b4a2c,
    routes: (numbers) => numbers.map((number, i) => `${number % 100}${PARTS[i % PARTS.length]}`),
    finial: goldStar,
  },
  pier: {
    names: ['OLD BOOT PIER', 'ODD SOCK PIER', 'RUSTY KETTLE PIER', 'BENT SPOON PIER'],
    tower: 'TOWER PORTKEYS',
    westminster: 'MINISTRY PORTKEYS',
    paint: { iron: 0x3a2a52, plank: 0x5f5058, beam: 0x382c33, buoy: 0x5b2a86 },
    rails: 0x3a2a52,
  },
};

const pinkHeart: Finial = (kit, [x, y, z]) => kit.shape(HEART, 'trim', 0xff4f9f, [x, y - 0.02, z], [0.26, 0.26, 0.26]);
const PLACES = ['BEACH', 'BRUNCH', 'DISCO', 'POOL', 'SHOES', 'SPA', 'STABLES', 'MOON'] as const;

const DREAM: StopLivery = {
  taxi: {
    board: twoLines({
      title: 'Pink Cars',
      small: 'Roof down, please',
      field: '#ff5fa8',
      ink: '#fffafc',
      font: '700 {} "Snell Roundhand", "Brush Script MT", cursive',
    }),
    chequer: ['#fff4f8', '#ff5fa8'],
    iron: 0xf7a8cb,
    bollard: 0xffd36e,
    finial: pinkHeart,
  },
  bus: {
    name: 'CAMPER',
    onRoad: 'CAMPERS',
    ring: '#ff5fa8',
    bar: '#e0287f',
    pole: 0xe0458c,
    post: 0xf3a5c8,
    steel: 0xf6c3d8,
    fascia: 0xff5fa8,
    bench: 0x62cfc0,
    routes: (numbers) => numbers.map((number, i) => PLACES[(number + i * 3) % PLACES.length]),
    finial: pinkHeart,
  },
  pier: {
    names: ['MERMAID PIER', 'SUNDECK PIER', 'FLAMINGO PIER', 'PINK ANCHOR PIER'],
    tower: 'TOWER YACHT CLUB',
    westminster: 'BIG BEN YACHT CLUB',
    paint: { iron: 0xf08fbb, plank: 0xf3e3d8, beam: 0xd98fb0, buoy: 0xff5fa8 },
    rails: 0xf08fbb,
  },
};

const copperSun: Finial = (kit, [x, y, z]) => {
  kit.ball('trim', 0xe2b04c, [x, y + 0.13, z], [0.1, 0.1, 0.05]);
  for (let i = 0; i < 8; i++) {
    const turn = (i / 8) * Math.PI * 2;
    const reach = i % 2 ? 0.2 : 0.25;
    kit.rod(
      'trim',
      0xd98a52,
      [x + Math.cos(turn) * 0.1, y + 0.13 + Math.sin(turn) * 0.1, z],
      [x + Math.cos(turn) * reach, y + 0.13 + Math.sin(turn) * reach, z],
      0.016
    );
  }
};

const CAPITOL: StopLivery = {
  taxi: {
    board: twoLines({
      title: 'CHARIOTS',
      small: 'Please do not feed the plumes',
      field: '#0f5a54',
      ink: '#ffdf9e',
      font: '700 {} "Gill Sans", Futura, "Helvetica Neue", sans-serif',
    }),
    chequer: ['#0f5a54', '#f0a32e'],
    iron: 0x1d4a42,
    bollard: 0xd98a52,
    finial: copperSun,
  },
  bus: {
    name: 'HOVER',
    onRoad: 'HOVERCRAFT',
    ring: '#d98b2b',
    bar: '#1d5a48',
    pole: 0x1d5a48,
    post: 0xb9794a,
    steel: 0x2f4a42,
    fascia: 0x1d5a48,
    bench: 0xd9573a,
    routes: (numbers) => numbers.map((number, i) => `D${((number + i * 5) % 12) + 1}`),
    finial: copperSun,
  },
  pier: {
    names: ['MARIGOLD PIER', 'HERRING PIER', 'OLD NET PIER', 'BOLD GULL PIER'],
    tower: 'TOWER BOAT PIER',
    westminster: 'DISTRICT 4 BOATS',
    paint: { iron: 0x3f6b4c, plank: 0x9a7650, beam: 0x5b3d28, buoy: 0xd9573a },
    rails: 0x3f6b4c,
  },
};

const LIVERIES: Partial<Record<string, StopLivery>> = {
  'harry-potter': WIZARDING,
  barbie: DREAM,
  'hunger-games': CAPITOL,
};

export const liveryFor = (theme: string): StopLivery => LIVERIES[theme] ?? LONDON;
