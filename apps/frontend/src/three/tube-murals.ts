import { PICTURE, type PicturePainter, pictureSheet } from './tube-art';

export interface MuralColours {
  dark: string;
  pale: string;
  line: string;
  metal: string;
}
type Mural = (ctx: CanvasRenderingContext2D, colours: MuralColours) => void;

const { width: W, height: H } = PICTURE;

type Area = readonly [x: number, y: number, wide: number, tall: number];

function fill(ctx: CanvasRenderingContext2D, colour: string, [x, y, wide, tall]: Area = [0, 0, W, H]) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, wide, tall);
}

function disc(ctx: CanvasRenderingContext2D, colour: string, x: number, y: number, r: number) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function path(ctx: CanvasRenderingContext2D, points: readonly (readonly [number, number])[]) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
}

const sunrise: Mural = (ctx, { dark, pale, line, metal }) => {
  const [x, y, rays] = [W / 2, 500, 22];
  fill(ctx, dark);
  for (let i = 0; i < rays; i += 2) {
    const [from, to] = [i, i + 1].map((k) => Math.PI + (k / (rays - 1)) * Math.PI);
    path(ctx, [
      [x, y],
      [x + Math.cos(from) * 900, y + Math.sin(from) * 900],
      [x + Math.cos(to) * 900, y + Math.sin(to) * 900],
    ]);
    ctx.fillStyle = i % 4 ? pale : line;
    ctx.fill();
  }
  disc(ctx, dark, x, y, 150);
  disc(ctx, metal, x, y, 132);
  disc(ctx, pale, x, y, 84);
  fill(ctx, dark, [0, y, W, H - y]);
  for (let i = 0; i < 6; i++) {
    const wide = W * (0.92 - i * 0.14);
    fill(ctx, i % 2 ? line : metal, [(W - wide) / 2, y + 22 + i * 30, wide, 9]);
  }
};

const scales: Mural = (ctx, { dark, pale, line, metal }) => {
  fill(ctx, dark);
  const r = 80;
  for (let row = -1; row < 16; row++)
    for (let k = -1; k < 5; k++) {
      const [x, y] = [k * r * 2 + (row % 2 ? r : 0), 20 + row * 48];
      for (const [share, colour] of [
        [1, dark],
        [0.92, row % 3 ? line : metal],
        [0.72, dark],
        [0.63, pale],
        [0.4, dark],
        [0.3, row % 3 ? metal : line],
      ] as const)
        disc(ctx, colour, x, y, r * share);
    }
};

const chevrons: Mural = (ctx, { dark, pale, line, metal }) => {
  fill(ctx, dark);
  ctx.lineJoin = 'miter';
  const inks = [pale, line, dark, metal, dark, line];
  for (let i = 0; i < 26; i++) {
    const y = -120 + i * 36;
    path(
      ctx,
      [0, 1, 2, 3, 4].map((k) => [(k * W) / 4, y + (k % 2 ? 90 : 0)] as const)
    );
    ctx.strokeStyle = inks[i % inks.length];
    ctx.lineWidth = 24;
    ctx.stroke();
  }
};

const towers: Mural = (ctx, { dark, pale, line, metal }) => {
  fill(ctx, line);
  disc(ctx, metal, 240, 250, 178);
  disc(ctx, pale, 240, 250, 150);
  for (const [x, wide, top] of [
    [0, 92, 380],
    [78, 86, 300],
    [172, 136, 150],
    [318, 84, 262],
    [396, 84, 360],
  ]) {
    for (let step = 0; step < 3; step++)
      fill(ctx, dark, [x + step * 9, top - step * 26, wide - step * 18, H - top + step * 26]);
    for (let y = top + 26; y < H - 40; y += 34)
      for (let at = x + 16; at < x + wide - 14; at += 22) fill(ctx, (at + y) % 5 ? pale : metal, [at, y, 8, 16]);
  }
};

const tracks: Mural = (ctx, { dark, pale, line, metal }) => {
  fill(ctx, pale);
  ctx.lineJoin = 'round';
  const ways = [
    {
      ink: dark,
      points: [
        [-20, 130],
        [150, 130],
        [330, 310],
        [330, 720],
      ],
    },
    {
      ink: line,
      points: [
        [120, -20],
        [120, 260],
        [400, 540],
        [500, 540],
      ],
    },
    {
      ink: metal,
      points: [
        [500, 150],
        [360, 150],
        [70, 440],
        [70, 720],
      ],
    },
  ] as const;
  for (const { ink, points } of ways) {
    path(ctx, points);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 34;
    ctx.stroke();
  }
  for (const [x, y] of [
    [120, 130],
    [262, 242],
    [330, 470],
    [230, 370],
    [70, 560],
    [330, 620],
  ]) {
    disc(ctx, dark, x, y, 26);
    disc(ctx, pale, x, y, 16);
  }
};

const MURALS = [sunrise, scales, chevrons, towers, tracks];

/** There must be `POSTER_COUNT` of them: the frames pick their pictures by that number. */
export const muralSheet = (colours: MuralColours) =>
  pictureSheet(
    MURALS.map(
      (mural): PicturePainter =>
        (ctx) =>
          mural(ctx, colours)
    )
  );
