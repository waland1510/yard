import type { Ctx } from '../street-atlas';

type Blob = readonly [x: number, y: number, w: number, h: number, turn?: number];
type Line = readonly number[];

interface Beast {
  field: string;
  /** Drawn in gold, in the field's colour, and in gold again. Strokes come before blobs. */
  layers: readonly { blobs?: readonly Blob[]; lines?: readonly Line[]; width?: number }[];
  motto: string;
  /** The left half is given and the right half is its mirror. */
  mirrored?: boolean;
}

const OWL_STAG: Beast = {
  field: '#2a1650',
  mirrored: true,
  motto: 'WHO GOES',
  layers: [
    {
      width: 9,
      lines: [
        [-18, -58, -34, -92, -62, -112, -66, -146],
        [-34, -92, -22, -126],
        [-50, -103, -88, -122],
        [-14, 88, -18, 112],
        [-18, 112, -34, 118],
        [-18, 112, -8, 120],
      ],
      blobs: [
        [0, 30, 50, 66],
        [-20, -38, 34, 34],
        [-56, 26, 20, 62, 0.22],
        [-66, 44, 14, 52, 0.4],
      ],
    },
    {
      width: 5,
      lines: [
        [-34, 6, -22, 18, -10, 6, 0, 18],
        [-34, 30, -22, 42, -10, 30, 0, 42],
        [-28, 54, -18, 64, -8, 54, 0, 64],
      ],
      blobs: [[-20, -40, 21, 21]],
    },
    {
      blobs: [
        [-20, -40, 11, 11],
        [0, -20, 6, 12],
      ],
    },
  ],
};

const MOON_HARE: Beast = {
  field: '#123a4a',
  motto: 'LEAP FIRST',
  layers: [
    {
      width: 15,
      lines: [
        [34, 34, 74, 60, 66, 98],
        [20, 44, 48, 82, 30, 112],
        [-34, 0, -70, 16, -84, -6],
        [-28, 14, -58, 42, -80, 30],
      ],
      blobs: [
        [14, 18, 50, 36, 0.35],
        [-26, -14, 30, 34, -0.5],
        [-48, -56, 27, 22, 0.25],
        [-30, -108, 10, 42, 0.3],
        [-12, -96, 9, 40, 0.65],
        [66, 26, 14, 13],
        [20, -52, 14, 50, 0.7],
        [38, -34, 13, 48, 1],
        [48, -12, 10, 40, 1.25],
      ],
    },
    {
      blobs: [[-54, -60, 5, 5]],
      width: 4,
      lines: [
        [-4, -10, 16, -34],
        [6, 0, 34, -20],
      ],
    },
  ],
};

const TOAD_MOTH: Beast = {
  field: '#3c4a1c',
  mirrored: true,
  motto: 'CROAK ON',
  layers: [
    {
      width: 8,
      lines: [
        [-30, 86, -62, 106],
        [-26, 60, -56, 82, -40, 104],
        [-14, -44, -26, -76, -44, -84],
      ],
      blobs: [
        [0, 46, 44, 44],
        [0, 2, 48, 28],
        [-28, -22, 17, 17],
        [-70, -14, 42, 34, 0.5],
        [-62, 40, 28, 24, -0.4],
        [-46, -86, 7, 7],
      ],
    },
    {
      width: 5,
      lines: [[-34, 10, -18, 17, 0, 19]],
      blobs: [
        [-28, -24, 9, 9],
        [-78, -18, 17, 15],
        [-64, 42, 10, 9],
      ],
    },
    {
      blobs: [
        [-28, -24, 4, 6],
        [-78, -18, 8, 7],
      ],
    },
  ],
};

const HORNED_SEAHORSE: Beast = {
  field: '#5a1430',
  motto: 'KEEP AFLOAT',
  layers: [
    {
      width: 30,
      lines: [
        [-4, -42, 26, -14, 22, 26, -2, 58],
        [-2, 58, -12, 78, 2, 92],
      ],
      blobs: [
        [-14, -62, 32, 24, -0.2],
        [-50, -46, 24, 9, -0.45],
        [14, 8, 32, 38],
        [56, 2, 24, 12, -0.4],
        [54, 22, 20, 10, 0.1],
      ],
    },
    {
      width: 13,
      lines: [
        [2, 88, 34, 96, 34, 116, 10, 114],
        [-20, -80, -58, -134],
        [6, -82, 26, -98],
        [18, -64, 40, -74],
      ],
    },
    {},
    {
      width: 5,
      lines: [
        [-6, 0, 14, 6, 36, 0],
        [-8, 16, 12, 24, 34, 18],
        [-10, 32, 8, 40, 26, 36],
      ],
      blobs: [[-22, -66, 6, 6]],
    },
  ],
};

export const BEASTS = [OWL_STAG, MOON_HARE, TOAD_MOTH, HORNED_SEAHORSE] as const;

export const GOLD = '#f0c566';

export function drawBeast(
  ctx: Ctx,
  { field, layers, mirrored }: Beast,
  [x, y]: readonly [number, number],
  size: number
) {
  for (const [i, { blobs = [], lines = [], width = 6 }] of layers.entries()) {
    const colour = i % 2 ? field : GOLD;
    ctx.fillStyle = colour;
    ctx.strokeStyle = colour;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    for (const side of mirrored ? [1, -1] : [1]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(side * size, size);
      for (const line of lines) {
        ctx.beginPath();
        for (let k = 0; k < line.length; k += 2) ctx.lineTo(line[k], line[k + 1]);
        ctx.stroke();
      }
      for (const [u, v, w, h, turn = 0] of blobs) {
        ctx.beginPath();
        ctx.ellipse(u, v, w, h, turn, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}
