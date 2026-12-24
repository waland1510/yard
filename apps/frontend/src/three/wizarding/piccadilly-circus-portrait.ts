import { paintTexture } from '../canvas-textures';
import { brushwork, type Ctx, onHead, stamped } from '../stagecraft/piccadilly-circus-brush';
import type { Piece } from '../stagecraft/piccadilly-circus-living';
import { ROOM_H, ROOM_W, room } from './piccadilly-circus-room';
import * as sitters from './piccadilly-circus-sitters';

export const PORTRAIT_SHEET = [2048, 1024] as const;

const LADY = { x: -4.1, y: 4.65, neck: [150, 412] } as const;
const LORD = { x: 4.1, y: 4.5, neck: [160, 362] } as const;
const PIXELS = 80;

const CELLS = {
  room: [0, 0, ROOM_W, ROOM_H],
  ladyBody: [1200, 0, 450, 470],
  ladyHead: [1660, 0, 300, 420],
  lordBody: [1200, 480, 450, 470],
  lordHead: [1660, 430, 320, 370],
  ladyEyes: [0, 830, 120, 32],
  lordEyes: [140, 830, 130, 36],
  ladyLids: [290, 830, 132, 44],
  lordLids: [440, 830, 142, 48],
  ladyMouth: [600, 830, 80, 60],
  moustache: [700, 830, 222, 90],
  puffin: [940, 830, 150, 160],
  snore: [1100, 830, 90, 120],
} as const satisfies Record<string, Piece['cell']>;

export type PortraitPart = Exclude<keyof typeof CELLS, 'snore'> | 'snore1' | 'snore2' | 'snore3';

const PAINTERS: Record<keyof typeof CELLS, (c: Ctx) => void> = { room, ...sitters };

/** Lady Agatha, who is always right, and Lord Puffin, who has been asleep since 1743. */
export const portraitSheet = (scale = 1) =>
  paintTexture(PORTRAIT_SHEET[0] * scale, PORTRAIT_SHEET[1] * scale, (c) => {
    c.scale(scale, scale);
    for (const [name, [x, y, w, h]] of Object.entries(CELLS))
      stamped(c, [x, y, w, h], () => PAINTERS[name as keyof typeof CELLS](c));
    brushwork(c, PORTRAIT_SHEET, 1743);
  });

const metres = ([, , w, h]: Piece['cell']) => [w / PIXELS, h / PIXELS] as const;
const seated = (cell: Piece['cell'], x: number): Piece => ({ cell, at: [x, 0], size: metres(cell), pivot: [0.5, 0] });
const ladyFace = (cell: Piece['cell'], x: number, y: number) =>
  onHead(cell, [LADY.x, LADY.y], LADY.neck, [x, y], PIXELS);
const lordFace = (cell: Piece['cell'], x: number, y: number) =>
  onHead(cell, [LORD.x, LORD.y], LORD.neck, [x, y], PIXELS);
const snore = (at: number): Piece => ({ cell: CELLS.snore, at: [2.2, 7.2 + at * 0.1], size: [0.9, 1.2] });

export const PORTRAIT: readonly (readonly [PortraitPart, Piece])[] = [
  ['room', { cell: CELLS.room, at: [0, 0], size: metres(CELLS.room), pivot: [0.5, 0] }],
  ['puffin', { cell: CELLS.puffin, at: [6, 4.1], size: [1.5, 1.6], pivot: [0.5, 0] }],
  ['ladyBody', seated(CELLS.ladyBody, LADY.x)],
  ['lordBody', seated(CELLS.lordBody, LORD.x)],
  ['ladyHead', ladyFace(CELLS.ladyHead, 150, 210)],
  ['ladyEyes', ladyFace(CELLS.ladyEyes, 150, 266)],
  ['ladyLids', ladyFace(CELLS.ladyLids, 150, 264)],
  ['ladyMouth', ladyFace(CELLS.ladyMouth, 150, 372)],
  ['lordHead', lordFace(CELLS.lordHead, 160, 185)],
  ['lordEyes', lordFace(CELLS.lordEyes, 160, 223)],
  ['lordLids', lordFace(CELLS.lordLids, 160, 222)],
  ['moustache', lordFace(CELLS.moustache, 160, 312)],
  ['snore1', snore(0)],
  ['snore2', snore(1)],
  ['snore3', snore(2)],
];
