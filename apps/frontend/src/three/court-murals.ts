import type { Ctx, Painter } from './street-atlas';
import { lettering } from './street-shops';

type Spots = readonly (readonly [number, number])[];

const [ABOVE, TALL] = [115, 655];
const POSTER = 'Futura, "Trebuchet MS", sans-serif';

const onWall =
  (sky: string, draw: (ctx: Ctx) => void): Painter =>
  (ctx, _, w, h) => {
    ctx.scale(w / 500, h / TALL);
    ctx.translate(0, ABOVE);
    ctx.fillStyle = sky;
    ctx.fillRect(0, -ABOVE, 500, TALL);
    draw(ctx);
  };

function blob(ctx: Ctx, colour: string, x: number, y: number, rx: number, ry = rx) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function shape(ctx: Ctx, colour: string, points: Spots) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.fill();
}

function line(ctx: Ctx, colour: string, width: number, points: Spots) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [i, [x, y]] of points.entries()) {
    if (i) ctx.lineTo(x, y);
    else ctx.moveTo(x, y);
  }
  ctx.stroke();
}

function caption(ctx: Ctx, text: string, size: number, ink: string, band: string) {
  ctx.fillStyle = band;
  ctx.fillRect(0, 414, 500, 126);
  ctx.fillStyle = ink;
  lettering(ctx, text, 250, 463, 450, size, POSTER);
}

const snail = onWall('#f0a04b', (ctx) => {
  blob(ctx, '#f8bd6a', 390, 120, 86);
  for (const [y, from, to] of [
    [150, 18, 128],
    [206, 34, 104],
    [262, 14, 118],
  ])
    line(ctx, '#fff3dc', 13, [
      [from, y],
      [to, y],
    ]);
  shape(ctx, '#2c5a60', [
    [0, 392],
    [500, 372],
    [500, 430],
    [0, 430],
  ]);
  shape(ctx, '#7fae8e', [
    [48, 392],
    [118, 352],
    [340, 344],
    [372, 260],
    [398, 224],
    [444, 226],
    [464, 262],
    [452, 306],
    [424, 372],
    [384, 394],
  ]);
  for (const [x, tip] of [
    [404, 376],
    [438, 466],
  ]) {
    line(ctx, '#7fae8e', 13, [
      [x, 240],
      [tip, 150],
    ]);
    blob(ctx, '#fff6e2', tip, 142, 21);
    blob(ctx, '#1b1420', tip + 7, 144, 10);
  }
  line(ctx, '#2c4a44', 7, [
    [424, 292],
    [438, 299],
    [453, 292],
  ]);
  blob(ctx, '#8a3a44', 226, 232, 134, 130);
  const whorl = Array.from({ length: 56 }, (_, i) => {
    const [angle, reach] = [i * 0.29, 108 - i * 1.86];
    return [226 + Math.cos(angle) * reach, 232 + Math.sin(angle) * reach] as const;
  });
  line(ctx, '#e9c27a', 19, whorl);
  shape(ctx, '#33404a', [
    [198, 106],
    [208, 84],
    [250, 84],
    [260, 106],
  ]);
  blob(ctx, '#4f9fd8', 229, 78, 20, 26);
  caption(ctx, 'IN HOT PURSUIT', 58, '#fff3dc', '#2a2440');
});

const teapot = onWall('#2d6a70', (ctx) => {
  for (let i = 0; i < 26; i++) blob(ctx, '#38797d', (i * 137) % 500, (i * 83) % 420, 16);
  line(ctx, '#f6e7c8', 25, [
    [168, 84],
    [172, 52],
    [206, 30],
    [244, 36],
    [262, 64],
    [252, 96],
    [224, 116],
    [216, 142],
  ]);
  blob(ctx, '#f6e7c8', 214, 176, 15);
  line(ctx, '#d9553c', 31, [
    [350, 262],
    [408, 246],
    [440, 282],
    [428, 330],
    [374, 356],
  ]);
  shape(ctx, '#d9553c', [
    [150, 340],
    [74, 258],
    [52, 206],
    [90, 200],
    [110, 238],
    [174, 268],
  ]);
  blob(ctx, '#e8694a', 258, 312, 122, 96);
  blob(ctx, '#c84a34', 258, 224, 70, 17);
  blob(ctx, '#f0b83c', 258, 200, 17);
  for (const side of [-1, 1]) {
    blob(ctx, '#fff6e2', 258 + side * 42, 296, 25, 27);
    blob(ctx, '#1b1420', 258 + side * 38, 300, 12, 15);
  }
  line(ctx, '#7d2a22', 9, [
    [228, 350],
    [246, 362],
    [270, 362],
    [288, 350],
  ]);
  for (const [i, x] of [120, 190, 260, 330, 396].entries()) blob(ctx, i % 2 ? '#f6e7c8' : '#f0b83c', x, 398, 17, 9);
  caption(ctx, 'LET IT BREW', 66, '#2a2440', '#f0b83c');
});

const beaver = onWall('#3b7fa6', (ctx) => {
  for (const [x, y, w] of [
    [96, 66, 70],
    [404, 96, 82],
    [250, 26, 60],
  ])
    blob(ctx, '#5796b8', x, y, w, 19);
  for (const [i, y] of [382, 352, 322].entries())
    line(ctx, i % 2 ? '#8a5a34' : '#a06c40', 30, [
      [18 + i * 26, y],
      [482 - i * 26, y],
    ]);
  for (const [x, y] of [
    [18, 382],
    [482, 382],
    [70, 322],
    [430, 322],
  ])
    blob(ctx, '#dcb27c', x, y, 13);
  for (const side of [-1, 1]) blob(ctx, '#4c3022', 250 + side * 108, 158, 29);
  blob(ctx, '#6d452f', 250, 236, 134, 122);
  blob(ctx, '#8d6246', 250, 288, 96, 62);
  for (const side of [-1, 1]) {
    blob(ctx, '#fff6e2', 250 + side * 52, 212, 23, 25);
    blob(ctx, '#17131f', 250 + side * 47, 216, 11, 14);
    shape(ctx, '#fdf6e4', [
      [250 + side * 3, 312],
      [250 + side * 27, 312],
      [250 + side * 25, 366],
      [250 + side * 3, 366],
    ]);
  }
  blob(ctx, '#17131f', 250, 262, 31, 21);
  line(ctx, '#3a2218', 7, [
    [196, 302],
    [222, 314],
    [278, 314],
    [304, 302],
  ]);
  blob(ctx, '#f2b632', 250, 130, 116, 78);
  shape(ctx, '#3b7fa6', [
    [120, 142],
    [380, 142],
    [380, 146],
    [120, 146],
  ]);
  line(ctx, '#d99a22', 19, [
    [122, 142],
    [378, 142],
  ]);
  line(ctx, '#d99a22', 15, [
    [250, 58],
    [250, 130],
  ]);
  caption(ctx, 'NEARLY FINISHED', 60, '#fff3dc', '#2a2730');
});

const squirrel = onWall('#8fc4a0', (ctx) => {
  blob(ctx, '#a6d3b2', 250, 210, 206);
  line(ctx, '#2a2730', 82, [
    [342, 380],
    [402, 330],
    [414, 250],
    [372, 186],
    [386, 118],
  ]);
  line(ctx, '#4a4653', 25, [
    [348, 366],
    [396, 322],
    [404, 250],
    [366, 188],
    [380, 126],
  ]);
  blob(ctx, '#2a2730', 262, 332, 92, 98);
  blob(ctx, '#4a4653', 240, 344, 54, 72);
  for (const side of [-1, 1])
    shape(ctx, '#2a2730', [
      [206 + side * 62, 150],
      [206 + side * 54, 78],
      [206 + side * 16, 118],
    ]);
  blob(ctx, '#2a2730', 206, 186, 88, 80);
  blob(ctx, '#4a4653', 172, 212, 50, 38);
  for (const x of [158, 226]) {
    blob(ctx, '#fff6e2', x, 172, 20, 22);
    blob(ctx, '#17131f', x - 5, 176, 10, 12);
  }
  blob(ctx, '#d98a7a', 150, 200, 13, 10);
  shape(ctx, '#fdf6e4', [
    [152, 226],
    [174, 226],
    [172, 248],
    [154, 248],
  ]);
  blob(ctx, '#c98a3c', 150, 320, 48, 58);
  shape(ctx, '#c98a3c', [
    [126, 366],
    [174, 366],
    [150, 396],
  ]);
  blob(ctx, '#7a4f2c', 150, 276, 55, 27);
  line(ctx, '#7a4f2c', 13, [
    [150, 256],
    [158, 234],
  ]);
  for (const [x, y] of [
    [206, 300],
    [204, 340],
  ])
    blob(ctx, '#2a2730', x, y, 32, 15);
  caption(ctx, 'FINDERS, KEEPERS', 60, '#23304a', '#f6e7c8');
});

export const EAST_COURTS: readonly Painter[] = [snail, teapot];
export const TORONTO_COURTS: readonly Painter[] = [beaver, squirrel];
