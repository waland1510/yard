import { area, line, oval, type Spot, shaded, tone } from '../painted-people';
import { type Picture, printBook } from '../print-book';
import { letter, pane, SANS } from '../print-kit';
import type { Ctx } from '../street-atlas';

const HOT = '#ff4fa3';
const ROSE = '#f782b6';
const BLUSH = '#fcd3e3';
const PEARL = '#fff8fb';
const AQUA = '#74d3ca';
const LEMON = '#ffdf85';
const LILAC = '#c5b0f2';
const PLUM = '#7a1f52';

const BUBBLY = { face: `"Arial Rounded MT Bold", "Arial Rounded MT", ${SANS}`, weight: 800 } as const;
const SCRIPT = { face: '"Snell Roundhand", "Brush Script MT", "Segoe Script", cursive', weight: 700 } as const;

function heart(ctx: Ctx, ink: string | CanvasGradient, [x, y]: Spot, size: number, turn = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.moveTo(0, -0.5);
  ctx.bezierCurveTo(-0.25, -0.22, -0.55, -0.02, -0.55, 0.24);
  ctx.bezierCurveTo(-0.55, 0.52, -0.14, 0.56, 0, 0.28);
  ctx.bezierCurveTo(0.14, 0.56, 0.55, 0.52, 0.55, 0.24);
  ctx.bezierCurveTo(0.55, -0.02, 0.25, -0.22, 0, -0.5);
  ctx.fill();
  ctx.restore();
}

const star = (ctx: Ctx, ink: string, [x, y]: Spot, size: number) =>
  area(
    ctx,
    ink,
    Array.from({ length: 10 }, (_, i): Spot => {
      const [r, turn] = [(i % 2 ? 0.22 : 0.5) * size, (i * Math.PI) / 5 + Math.PI / 2];
      return [x + Math.cos(turn) * r, y + Math.sin(turn) * r];
    })
  );

function field(ctx: Ctx, wide: number, tall: number, colour: string, dark = 0.94) {
  ctx.fillStyle = shaded(ctx, colour, [-wide / 2, tall], [wide / 2, 0], 1.03, dark);
  ctx.fillRect(-wide / 2, 0, wide, tall);
}

const card = (wide: number, tall: number, scale: number, words: string, ground: string, ink: string) =>
  pane(wide, tall, scale, (ctx) => {
    ctx.fillStyle = ink;
    ctx.fillRect(-wide / 2, 0, wide, tall);
    const edge = Math.min(0.012, tall * 0.1);
    ctx.fillStyle = ground;
    ctx.fillRect(edge - wide / 2, edge, wide - edge * 2, tall - edge * 2);
    letter(ctx, words, [0, tall * 0.49], tall * 0.5, ink, { ...BUBBLY, wide: wide * 0.88 });
  });

function dial(ctx: Ctx, [x, y]: Spot, size: number, needle: number, words: string) {
  oval(ctx, tone(ROSE, 0.7), [x, y], size * 1.12, size * 1.12);
  oval(ctx, PEARL, [x, y], size, size);
  for (let i = 0; i <= 8; i++) {
    const turn = Math.PI * (1.2 - (i / 8) * 1.4);
    const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
    line(ctx, i > 6 ? HOT : PLUM, size * 0.05, [
      [x + dx * size * 0.76, y + dy * size * 0.76],
      [x + dx * size * 0.92, y + dy * size * 0.92],
    ]);
  }
  line(ctx, HOT, size * 0.08, [
    [x, y],
    [x + Math.cos(needle) * size * 0.7, y + Math.sin(needle) * size * 0.7],
  ]);
  heart(ctx, HOT, [x, y], size * 0.32);
  letter(ctx, words, [x, y - size * 0.55], size * 0.26, PLUM, { ...BUBBLY, wide: size * 1.2 });
}

function gleam(ctx: Ctx, [x, y]: Spot, reach: number, strength: number) {
  const shine = ctx.createLinearGradient(x - reach, y + reach, x + reach, y - reach);
  for (const [at, share] of [
    [0.2, 0],
    [0.34, 1],
    [0.48, 0.25],
    [0.54, 0.1],
    [0.6, 0.7],
    [0.7, 0],
  ])
    shine.addColorStop(at, `rgba(255, 255, 255, ${share * strength})`);
  ctx.fillStyle = shine;
  ctx.fillRect(x - reach * 2, y - reach * 2, reach * 4, reach * 4);
}

function bevel(ctx: Ctx, wide: number, tall: number, edge: number) {
  ctx.lineWidth = edge;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.strokeRect(-wide / 2 + edge / 2, edge / 2, wide - edge, tall - edge);
  ctx.lineWidth = edge * 0.16;
  ctx.strokeStyle = 'rgba(122, 60, 100, 0.34)';
  ctx.strokeRect(-wide / 2 + edge, edge, wide - edge * 2, tall - edge * 2);
}

const FAR_ROAD = { x: 0.006, y: 0.029 };

function hazyRoad(ctx: Ctx, half: number) {
  const { x, y } = FAR_ROAD;
  const sky = ctx.createLinearGradient(0, 0.05, 0, y);
  sky.addColorStop(0, '#cfe2ef');
  sky.addColorStop(1, '#f6f3f6');
  ctx.fillStyle = sky;
  ctx.fillRect(-half, 0, half * 2, 0.05);
  const road = ctx.createLinearGradient(0, y, 0, 0);
  road.addColorStop(0, '#efecf0');
  road.addColorStop(0.45, '#c9c6cd');
  road.addColorStop(1, '#a9a6af');
  ctx.fillStyle = road;
  ctx.fillRect(-half, 0, half * 2, y);
  for (const side of [-1, 1])
    for (let i = 6; i >= 0; i--) {
      const [near, far] = [i, i + 0.86].map((on) => 1 / (1 + on * 0.6));
      const front = (share: number, up: number): Spot => {
        const by = near + (far - near) * share;
        return [x + side * 0.112 * by, y + (up * 0.075 - 0.017) * by];
      };
      const tall = [0.9, 0.66, 1, 0.78, 0.86][(i + (side > 0 ? 2 : 0)) % 5];
      const pale = 1 - near * 0.86;
      const wall = [217, 213, 224].map((from) => Math.round(from + (247 - from) * pale * 0.8));
      area(ctx, `rgb(${wall.join(', ')})`, [front(0, 0), front(0, tall), front(1, tall), front(1, 0)]);
      ctx.globalAlpha = 0.24 + near * 0.62;
      for (let row = 0; row < 5; row++) {
        const up = 0.2 + row * 0.15;
        if (up + 0.09 > tall) break;
        for (const share of [0.14, 0.42, 0.7])
          area(ctx, '#8fa3bd', [
            front(share, up),
            front(share, up + 0.08),
            front(share + 0.16, up + 0.08),
            front(share + 0.16, up),
          ]);
      }
      ctx.globalAlpha = 1;
    }
  for (const near of [0.9, 0.52, 0.32]) {
    const [from, to] = [near, near * 0.74];
    area(ctx, 'rgba(255, 255, 255, 0.85)', [
      [x - 0.0045 * from, y * (1 - from)],
      [x + 0.0005 * from, y * (1 - from)],
      [x + 0.0005 * to, y * (1 - to)],
      [x - 0.0045 * to, y * (1 - to)],
    ]);
  }
  const mist = ctx.createRadialGradient(x, y, 0, x, y, 0.05);
  mist.addColorStop(0, 'rgba(250, 248, 251, 0.95)');
  mist.addColorStop(1, 'rgba(250, 248, 251, 0)');
  ctx.fillStyle = mist;
  ctx.fillRect(-half, 0, half * 2, 0.05);
}

const ROUND_WALL = { reach: 0.56, stripe: 0.115 };

function slideTower(ctx: Ctx) {
  const { reach, stripe } = ROUND_WALL;
  const edge = (i: number) => Math.sin((i - 0.35) * stripe) * reach;
  for (let i = -4; i <= 4; i++) {
    const [from, to] = [edge(i), edge(i + 1)];
    ctx.fillStyle = shaded(ctx, i % 2 ? '#ffe3ee' : ROSE, [0, 0.7], [0, 0.1], 1.02, 0.9);
    ctx.fillRect(from, 0, to - from + 0.001, 0.7);
  }
  const rail = Array.from({ length: 13 }, (_, i): Spot => {
    const x = -0.25 + i / 24;
    return [x, 0.128 - 0.42 * x * x];
  });
  area(ctx, HOT, [[-0.25, 0], ...rail, [0.25, 0]]);
  for (let i = -5; i <= 5; i++)
    line(ctx, tone(HOT, 0.72), 0.003, [
      [edge(i * 0.9), 0.12 - 0.42 * edge(i * 0.9) ** 2],
      [edge(i * 0.9) * 1.06, 0],
    ]);
  line(ctx, tone('#e8bd73', 0.76), 0.021, rail);
  line(
    ctx,
    tone('#e8bd73', 1.25),
    0.007,
    rail.map(([x, y]) => [x, y + 0.004])
  );
  for (const [x, y] of [
    [0.19, 0.372],
    [-0.05, 0.372],
    [0.19, 0.668],
    [-0.05, 0.668],
  ] as const) {
    heart(ctx, tone(HOT, 0.82), [x + 0.002, y - 0.003], 0.04);
    heart(ctx, HOT, [x, y], 0.038);
  }
  ctx.save();
  ctx.translate(0.074, 0.39);
  ctx.fillStyle = 'rgba(122, 31, 82, 0.28)';
  ctx.fillRect(-0.09, -0.006, 0.186, 0.256);
  ctx.fillStyle = PEARL;
  ctx.fillRect(-0.093, 0, 0.186, 0.256);
  ctx.fillStyle = HOT;
  ctx.fillRect(-0.093, 0.206, 0.186, 0.05);
  ctx.fillStyle = PEARL;
  ctx.fillRect(-0.066, 0.223, 0.132, 0.016);
  for (const [i, ink] of [HOT, AQUA, LILAC, LEMON].entries()) {
    heart(ctx, ink, [0.071, 0.178 - i * 0.042], 0.02);
    ctx.fillStyle = tone(PLUM, 1.2);
    ctx.fillRect([-0.036, -0.02, -0.066, -0.044][i], 0.173 - i * 0.042, [0.09, 0.074, 0.12, 0.098][i], 0.009);
  }
  ctx.restore();
  area(ctx, shaded(ctx, AQUA, [-0.25, 0.7], [-0.17, 0], 1, 0.78), [
    [-0.25, 0],
    [-0.176, 0],
    [-0.196, 0.7],
    [-0.25, 0.7],
  ]);
  line(ctx, tone(AQUA, 0.62), 0.004, [
    [-0.176, 0],
    [-0.196, 0.7],
  ]);
  for (const [i, ink] of ['#fffbe8', '#ffd9ec', '#fffbe8', '#ffd9ec'].entries())
    oval(ctx, ink, [-0.214 + i * 0.004 - i * i * 0.004, 0.33 - i * 0.05], 0.011, 0.013);
  const wire = Array.from(
    { length: 11 },
    (_, i): Spot => [-0.2 + i * 0.045, 0.668 - 0.028 * Math.sin((i / 10) * Math.PI)]
  );
  line(ctx, PEARL, 0.0035, wire);
  for (const [i, [x, y]] of wire.entries()) oval(ctx, [LEMON, BLUSH, AQUA][i % 3], [x, y - 0.009], 0.0075, 0.0085);
  for (const [x, top, ink] of [
    [-0.105, 0.15, ROSE],
    [0.062, 0.146, ROSE],
    [-0.048, 0.164, LEMON],
    [0.012, 0.158, HOT],
    [-0.076, 0.118, LEMON],
    [0.036, 0.11, LILAC],
    [-0.018, 0.122, PEARL],
  ] as const) {
    ctx.fillStyle = shaded(ctx, ink, [x - 0.026, 0], [x + 0.026, 0], 1.1, 0.74);
    ctx.fillRect(x - 0.025, 0, 0.05, top);
    oval(ctx, tone(ink, 0.8), [x, top], 0.025, 0.0095);
    oval(ctx, PEARL, [x, top + 0.001], 0.019, 0.0068);
  }
  ctx.fillStyle = 'rgba(206, 226, 242, 0.17)';
  ctx.fillRect(-0.25, 0, 0.5, 0.7);
  gleam(ctx, [0.02, 0.4], 0.24, 0.34);
  bevel(ctx, 0.5, 0.7, 0.014);
}

const GLASS = { wide: 0.44, tall: 1.86 };

function acrossFromTheWardrobe(ctx: Ctx) {
  const [half, foot] = [GLASS.wide / 2, 0.56];
  ctx.fillStyle = '#fff1f7';
  ctx.fillRect(-half, foot, half * 2, GLASS.tall - foot);
  ctx.fillStyle = tone(BLUSH, 1.05, 0.7);
  for (let i = 0; i < 7; i++) ctx.fillRect(-half + i * 0.069, foot, 0.034, GLASS.tall - foot);

  const far = 1.53;
  const floor = (across: number, near: number): Spot => {
    const by = far / (2.68 - near);
    return [across * by, far - 1.7 * by];
  };
  for (let row = 0; row < 7; row++)
    for (let i = -4; i < 4; i++)
      area(ctx, (i + row) % 2 ? '#fbe9f1' : '#f2a0c5', [
        floor(i * 0.18, row * 0.18),
        floor((i + 1) * 0.18, row * 0.18),
        floor((i + 1) * 0.18, (row + 1) * 0.18),
        floor(i * 0.18, (row + 1) * 0.18),
      ]);
  const shade = ctx.createLinearGradient(0, foot, 0, foot - 0.12);
  shade.addColorStop(0, 'rgba(110, 30, 80, 0.42)');
  shade.addColorStop(1, 'rgba(110, 30, 80, 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(-half, foot - 0.12, half * 2, 0.12);

  ctx.fillStyle = shaded(ctx, '#dcecf6', [0.1, 1.6], [0.22, 1.07], 1.06, 1);
  ctx.fillRect(0.11, 1.075, 0.12, 0.5);
  ctx.strokeStyle = HOT;
  ctx.lineWidth = 0.014;
  ctx.strokeRect(0.104, 1.075, 0.2, 0.505);
  area(ctx, '#ffd6e7', [
    [0.082, 1.075],
    [0.12, 1.085],
    [0.128, 1.27],
    [0.176, 1.59],
    [0.082, 1.59],
  ]);
  for (let i = 0; i < 9; i++)
    area(ctx, 'rgba(255, 79, 163, 0.4)', [
      [0.082, 1.1 + i * 0.056],
      [0.118 + Math.max(0, i - 3) * 0.009, 1.104 + i * 0.056],
      [0.12 + Math.max(0, i - 3) * 0.0095, 1.132 + i * 0.056],
      [0.082, 1.128 + i * 0.056],
    ]);
  for (const x of [0.092, 0.107])
    line(ctx, 'rgba(190, 40, 120, 0.3)', 0.004, [
      [x, 1.08],
      [x + 0.004, 1.27],
      [x + (x - 0.082) * 1.6, 1.585],
    ]);
  heart(ctx, HOT, [0.108, 1.262], 0.034);

  ctx.fillStyle = shaded(ctx, ROSE, [0, 1.86], [0, 1.665], 1.04, 0.92);
  ctx.fillRect(0.078, 1.665, 0.15, 0.2);
  ctx.fillStyle = PEARL;
  ctx.fillRect(0.078, 1.655, 0.15, 0.012);
  ctx.fillStyle = '#ffd6e7';
  ctx.fillRect(0.098, 1.69, 0.13, 0.17);

  ctx.fillStyle = shaded(ctx, ROSE, [0, 1.03], [0, 0.6], 1.02, 0.88);
  ctx.fillRect(0.07, 0.6, 0.16, 0.44);
  ctx.fillStyle = PLUM;
  ctx.fillRect(0.07, foot, 0.16, 0.042);
  ctx.fillStyle = shaded(ctx, AQUA, [0, 0.98], [0, 0.63], 1.04, 0.86);
  ctx.fillRect(0.098, 0.63, 0.13, 0.35);
  ctx.fillStyle = PEARL;
  ctx.fillRect(0.12, 0.655, 0.11, 0.3);
  heart(ctx, '#e8bd73', [0.142, 0.915], 0.03);
  ctx.fillStyle = shaded(ctx, PEARL, [0, 1.064], [0, 1.034], 1.05, 0.84);
  ctx.fillRect(0.066, 1.034, 0.16, 0.03);
  for (const [x, y, ink] of [
    [0.166, 1.17, LEMON],
    [0.186, 1.188, ROSE],
    [0.203, 1.166, LEMON],
  ] as const) {
    line(ctx, '#4f9a6c', 0.004, [
      [0.186, 1.115],
      [x, y],
    ]);
    oval(ctx, ink, [x, y], 0.012, 0.01);
  }
  area(ctx, shaded(ctx, LILAC, [0.17, 1.1], [0.204, 1.1], 1.06, 0.78), [
    [0.177, 1.064],
    [0.196, 1.064],
    [0.206, 1.094],
    [0.194, 1.128],
    [0.179, 1.128],
    [0.167, 1.094],
  ]);

  const top = 1.53;
  ctx.beginPath();
  ctx.moveTo(-half - 0.02, foot + 0.004);
  ctx.lineTo(0.074, foot + 0.004);
  ctx.lineTo(0.074, top - 0.04);
  ctx.quadraticCurveTo(0.074, top, 0.034, top);
  ctx.lineTo(-half - 0.02, top);
  ctx.closePath();
  const aqua = ctx.createLinearGradient(-half, 0, 0.074, 0);
  for (const [at, by] of [
    [0, 0.88],
    [0.3, 1.06],
    [0.84, 0.98],
    [0.9, 0.82],
    [1, 0.72],
  ])
    aqua.addColorStop(at, tone(AQUA, by));
  ctx.fillStyle = aqua;
  ctx.fill();
  ctx.fillStyle = '#4fa59b';
  ctx.fillRect(-half, 1.238, 0.284, 0.007);
  for (const [low, high] of [
    [1.3, 1.44],
    [0.94, 1.18],
  ]) {
    line(ctx, tone(AQUA, 0.62), 0.014, [
      [-0.176, low - 0.004],
      [-0.176, high - 0.004],
    ]);
    line(ctx, '#eef2f6', 0.011, [
      [-0.18, low],
      [-0.18, high],
    ]);
  }
  ctx.fillStyle = 'rgba(40, 90, 90, 0.3)';
  ctx.fillRect(-0.108, 1.297, 0.108, 0.074);
  ctx.fillRect(-0.056, 1.02, 0.097, 0.12);
  ctx.fillStyle = PEARL;
  ctx.fillRect(-0.111, 1.3, 0.108, 0.074);
  ctx.fillStyle = '#8fdcf0';
  ctx.fillRect(-0.106, 1.332, 0.098, 0.037);
  ctx.fillStyle = '#ffe3ad';
  ctx.fillRect(-0.106, 1.305, 0.098, 0.027);
  oval(ctx, HOT, [-0.042, 1.338], 0.012, 0.008);
  ctx.fillStyle = LEMON;
  ctx.fillRect(-0.059, 1.024, 0.097, 0.12);
  ctx.fillStyle = HOT;
  ctx.fillRect(-0.03, 1.12, 0.04, 0.009);
  for (const [i, long] of [0.05, 0.058, 0.05].entries()) {
    ctx.fillStyle = tone(PLUM, 1.15);
    ctx.fillRect(-0.05, 1.097 - i * 0.023, long, 0.006);
    heart(ctx, HOT, [0.025, 1.101 - i * 0.023], 0.009);
  }
  for (const [x, y, ink] of [
    [0.005, 1.45, HOT],
    [0.029, 1.313, '#e8bd73'],
    [-0.092, 1.174, HOT],
    [0.005, 0.944, LILAC],
  ] as const) {
    heart(ctx, tone(AQUA, 0.6), [x + 0.002, y - 0.003], 0.034);
    heart(ctx, ink, [x, y], 0.033);
  }

  ctx.fillStyle = 'rgba(206, 226, 242, 0.14)';
  ctx.fillRect(-half, 0, half * 2, GLASS.tall);
  gleam(ctx, [0, 1.16], 0.34, 0.26);
  bevel(ctx, GLASS.wide, GLASS.tall, 0.012);
}

export const FOLDS = 4;
const PATCHES = [ROSE, PEARL, AQUA, LEMON, LILAC, BLUSH] as const;

const pictures = {
  wallpaper: pane(0.48, 0.4, 420, (ctx) => {
    ctx.fillStyle = '#fff1f7';
    ctx.fillRect(-0.24, 0, 0.48, 0.4);
    ctx.fillStyle = tone(BLUSH, 1.05, 0.6);
    for (let i = 0; i < 4; i++) ctx.fillRect(-0.24 + i * 0.12, 0, 0.06, 0.4);
    for (const [x, y] of [
      [-0.12, 0.1],
      [0.12, 0.3],
    ] as const) {
      heart(ctx, ROSE, [x, y], 0.072);
      heart(ctx, tone(PEARL, 1, 0.55), [x - 0.012, y + 0.014], 0.022);
      for (const [dx, dy, ink] of [
        [0.12, 0, LEMON],
        [0, 0.1, AQUA],
        [0, -0.09, LILAC],
      ] as const)
        oval(ctx, ink, [x + dx, y + dy], 0.0075, 0.0075);
    }
  }),
  gingham: pane(0.5, 1, 240, (ctx) => {
    ctx.fillStyle = PEARL;
    ctx.fillRect(-0.25, 0, 0.5, 1);
    ctx.fillStyle = 'rgba(255, 79, 163, 0.42)';
    for (let i = 0; i < 5; i++) ctx.fillRect(-0.25 + i * 0.1, 0, 0.05, 1);
    for (let i = 0; i < 10; i++) ctx.fillRect(-0.25, i * 0.1, 0.5, 0.05);
    for (let i = 0; i < FOLDS; i++) {
      const [from, to] = [-0.25 + (i * 0.5) / FOLDS, -0.25 + ((i + 1) * 0.5) / FOLDS];
      const fold = ctx.createLinearGradient(from, 0, to, 0);
      fold.addColorStop(0, 'rgba(190, 40, 120, 0.14)');
      fold.addColorStop(0.25, 'rgba(255, 255, 255, 0.2)');
      fold.addColorStop(0.75, 'rgba(150, 20, 90, 0.42)');
      fold.addColorStop(1, 'rgba(190, 40, 120, 0.14)');
      ctx.fillStyle = fold;
      ctx.fillRect(from, 0, to - from, 1);
    }
  }),
  quilt: pane(1.08, 0.72, 340, (ctx) => {
    for (let i = 0; i < 24; i++) {
      const [column, row] = [i % 6, Math.floor(i / 6)];
      const [x, y] = [-0.54 + column * 0.18, row * 0.18];
      const [ground, motif] = [PATCHES[(column + row * 2) % 6], PATCHES[(column + row * 2 + 3) % 6]];
      ctx.fillStyle = shaded(ctx, ground, [x, y + 0.18], [x + 0.18, y], 1.04, 0.9);
      ctx.fillRect(x, y, 0.18, 0.18);
      const middle: Spot = [x + 0.09, y + 0.09];
      const kind = (column * 2 + row) % 4;
      if (kind === 0) heart(ctx, motif, middle, 0.1);
      if (kind === 1) star(ctx, motif, middle, 0.12);
      if (kind === 2)
        for (const [dx, dy] of [
          [-0.045, -0.045],
          [0.045, -0.045],
          [0, 0],
          [-0.045, 0.045],
          [0.045, 0.045],
        ])
          oval(ctx, motif, [middle[0] + dx, middle[1] + dy], 0.016, 0.016);
      if (kind === 3) {
        ctx.fillStyle = motif;
        for (let k = 0; k < 3; k++) ctx.fillRect(x + 0.02 + k * 0.06, y, 0.022, 0.18);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 0.004;
      ctx.setLineDash([0.012, 0.008]);
      ctx.strokeRect(x + 0.008, y + 0.008, 0.164, 0.164);
      ctx.setLineDash([]);
    }
  }),
  rug: pane(1, 1, 280, (ctx) => {
    ctx.fillStyle = HOT;
    ctx.fillRect(-0.5, 0, 1, 1);
    for (let i = 0; i < 20; i++) {
      const turn = (i / 20) * Math.PI * 2;
      oval(ctx, BLUSH, [Math.cos(turn) * 0.4, 0.5 + Math.sin(turn) * 0.4], 0.068, 0.068);
    }
    oval(ctx, BLUSH, [0, 0.5], 0.4, 0.4);
    oval(ctx, PEARL, [0, 0.5], 0.36, 0.36);
    for (let i = 0; i < 10; i++) {
      const turn = (i / 10) * Math.PI * 2 + 0.3;
      const ink = [AQUA, LEMON, LILAC][i % 3];
      star(ctx, ink, [Math.cos(turn) * 0.295, 0.5 + Math.sin(turn) * 0.295], 0.07);
    }
    heart(ctx, HOT, [0, 0.49], 0.36);
    heart(ctx, tone(ROSE, 1.2), [0, 0.5], 0.25);
  }),
  home: pane(0.4, 0.28, 620, (ctx) => {
    field(ctx, 0.4, 0.28, '#e8bd73', 0.8);
    ctx.fillStyle = PEARL;
    ctx.fillRect(-0.18, 0.02, 0.36, 0.24);
    letter(ctx, 'Home Sweet', [0, 0.19], 0.055, ROSE, { ...SCRIPT, wide: 0.32 });
    letter(ctx, 'DREAM', [0, 0.115], 0.075, HOT, { ...BUBBLY, wide: 0.3 });
    for (const x of [-0.13, 0, 0.13]) heart(ctx, x ? LILAC : HOT, [x, 0.052], 0.026);
  }),
  wanted: pane(0.27, 0.38, 640, (ctx) => {
    field(ctx, 0.27, 0.38, '#ffeecb', 0.9);
    letter(ctx, 'WANTED', [0, 0.342], 0.05, PLUM, { ...BUBBLY, wide: 0.22 });
    ctx.fillStyle = BLUSH;
    ctx.fillRect(-0.085, 0.14, 0.17, 0.17);
    area(ctx, PLUM, [
      [-0.07, 0.14],
      [-0.055, 0.19],
      [0.055, 0.19],
      [0.07, 0.14],
    ]);
    oval(ctx, '#f2c9ab', [0, 0.215], 0.028, 0.034);
    ctx.fillStyle = '#3b1530';
    ctx.fillRect(-0.055, 0.238, 0.11, 0.012);
    ctx.fillRect(-0.032, 0.245, 0.064, 0.038);
    line(ctx, HOT, 0.008, [
      [-0.032, 0.253],
      [0.032, 0.253],
    ]);
    for (const [i, words] of ['Mr. X', 'last seen in the', 'wrong shade of pink'].entries())
      letter(ctx, words, [0, 0.113 - i * 0.028], i ? 0.02 : 0.03, PLUM, { ...BUBBLY, wide: 0.23 });
    letter(ctx, 'REWARD: SHOES', [0, 0.022], 0.024, HOT, { ...BUBBLY, wide: 0.23 });
  }),
  todo: pane(0.17, 0.21, 760, (ctx) => {
    field(ctx, 0.17, 0.21, LEMON, 0.92);
    letter(ctx, 'To do', [0, 0.182], 0.034, HOT, { ...SCRIPT, wide: 0.14 });
    for (const [i, words] of ['Brush hair', 'Solve crime', 'Brush hair'].entries()) {
      letter(ctx, words, [0.012, 0.138 - i * 0.04], 0.021, PLUM, { ...BUBBLY, wide: 0.12 });
      heart(ctx, i === 1 ? '#d8b868' : HOT, [-0.066, 0.138 - i * 0.04], 0.016);
    }
  }),
  postcard: pane(0.19, 0.13, 760, (ctx) => {
    ctx.fillStyle = PEARL;
    ctx.fillRect(-0.095, 0, 0.19, 0.13);
    ctx.fillStyle = '#8fdcf0';
    ctx.fillRect(-0.087, 0.055, 0.174, 0.067);
    ctx.fillStyle = '#ffe3ad';
    ctx.fillRect(-0.087, 0.008, 0.174, 0.047);
    oval(ctx, '#ffd257', [0.055, 0.1], 0.014, 0.014);
    oval(ctx, HOT, [-0.03, 0.066], 0.022, 0.014);
    line(ctx, HOT, 0.006, [
      [-0.045, 0.07],
      [-0.054, 0.09],
      [-0.043, 0.1],
      [-0.036, 0.093],
    ]);
    line(ctx, ROSE, 0.003, [
      [-0.028, 0.056],
      [-0.028, 0.024],
    ]);
    letter(ctx, 'Wish you were pink', [0.018, 0.024], 0.016, PLUM, { ...SCRIPT, wide: 0.13 });
  }),
  heels: card(0.62, 0.085, 620, 'PLEASE WIPE YOUR HEELS', PEARL, HOT),
  driver: card(0.74, 0.085, 620, 'PLEASE DO NOT MELT THE DRIVER', HOT, PEARL),
  tiara: card(0.72, 0.12, 520, 'HOLD ON TO YOUR TIARA', LEMON, PLUM),
  towels: card(0.5, 0.08, 620, 'TOWELS ARE NOT EVIDENCE', AQUA, PLUM),
  spare: card(0.2, 0.045, 900, 'SPARE HEELS', PEARL, HOT),
  dials: pane(0.66, 0.17, 620, (ctx) => {
    field(ctx, 0.66, 0.17, HOT, 0.9);
    dial(ctx, [-0.215, 0.088], 0.07, 2.3, 'HEARTS/H');
    dial(ctx, [0, 0.088], 0.07, 1.2, 'GLITTER');
    dial(ctx, [0.215, 0.088], 0.07, 0.7, 'CHARM');
  }),
  radio: pane(0.26, 0.1, 760, (ctx) => {
    field(ctx, 0.26, 0.1, PEARL, 0.9);
    ctx.fillStyle = PLUM;
    ctx.fillRect(-0.075, 0.04, 0.15, 0.042);
    letter(ctx, 'PINK FM 88.8', [0, 0.061], 0.024, '#ffb3d9', { ...BUBBLY, wide: 0.13 });
    for (const x of [-0.103, 0.103]) {
      oval(ctx, HOT, [x, 0.058], 0.02, 0.02);
      oval(ctx, tone(ROSE, 1.3), [x - 0.004, 0.063], 0.008, 0.008);
    }
    for (let i = 0; i < 6; i++) oval(ctx, [AQUA, LEMON, LILAC][i % 3], [-0.0625 + i * 0.025, 0.02], 0.009, 0.009);
  }),
  behind: pane(0.196, 0.046, 1600, (ctx) => {
    hazyRoad(ctx, 0.098);
    const seat = (x: number, up: number): Spot => [x, 0.0115 + up - 0.16 * x * x];
    const along = Array.from({ length: 15 }, (_, i) => -0.098 + i * 0.014);
    area(ctx, shaded(ctx, HOT, [0, 0.0165], [0, 0.01], 1.12, 0.86), [
      [-0.07, 0.008],
      [-0.052, 0.0165],
      [0.052, 0.0165],
      [0.07, 0.008],
    ]);
    line(ctx, tone(ROSE, 1.5), 0.0009, [
      [-0.05, 0.0161],
      [0.05, 0.0161],
    ]);
    area(ctx, shaded(ctx, ROSE, [0, 0.012], [0, 0], 1.08, 0.72), [
      [-0.098, 0],
      ...along.map((x) => seat(x, 0)),
      [0.098, 0],
    ]);
    for (const x of along) oval(ctx, tone(ROSE, 0.66), [x + 0.007, 0.0042], 0.0011, 0.0011);
    line(
      ctx,
      tone(PLUM, 1.3, 0.5),
      0.0046,
      along.map((x) => seat(x, -0.001))
    );
    line(
      ctx,
      PEARL,
      0.0038,
      along.map((x) => seat(x, 0))
    );
    gleam(ctx, [-0.03, 0.024], 0.03, 0.4);
    bevel(ctx, 0.196, 0.046, 0.0022);
  }),
  wing: pane(0.094, 0.05, 1600, (ctx) => {
    hazyRoad(ctx, 0.047);
    area(ctx, shaded(ctx, HOT, [0.02, 0.034], [0.047, 0.004], 1.14, 0.7), [
      [0.047, 0.037],
      [0.021, 0.0305],
      [0.015, 0.026],
      [0.017, 0.018],
      [0.03, 0],
      [0.047, 0],
    ]);
    line(ctx, tone(ROSE, 1.55), 0.0011, [
      [0.047, 0.0362],
      [0.0215, 0.0299],
    ]);
    line(ctx, '#e6ebf2', 0.0016, [
      [0.047, 0.0185],
      [0.0175, 0.0243],
    ]);
    gleam(ctx, [-0.012, 0.026], 0.026, 0.36);
    bevel(ctx, 0.094, 0.05, 0.0024);
  }),
  tower: pane(0.5, 0.7, 420, slideTower),
  mirror: pane(GLASS.tall, GLASS.wide, 420, (ctx) => {
    ctx.translate(0, GLASS.wide / 2);
    ctx.rotate(Math.PI / 2);
    ctx.translate(0, -GLASS.tall / 2);
    acrossFromTheWardrobe(ctx);
  }),
  menu: pane(0.34, 0.46, 620, (ctx) => {
    field(ctx, 0.34, 0.46, PLUM, 0.8);
    ctx.strokeStyle = ROSE;
    ctx.lineWidth = 0.006;
    ctx.strokeRect(-0.155, 0.015, 0.31, 0.43);
    letter(ctx, 'Sundeck Bar', [0, 0.395], 0.05, '#ffb3d9', { ...SCRIPT, wide: 0.28 });
    for (const [i, words] of [
      'Pink Lemonade',
      'Alibi on the Rocks',
      'Long Island Stake-out',
      'Witness Protection Punch',
    ].entries()) {
      letter(ctx, words, [0, 0.315 - i * 0.056], 0.026, PEARL, { ...BUBBLY, wide: 0.28 });
      if (i < 3) heart(ctx, HOT, [0, 0.287 - i * 0.056], 0.012);
    }
    letter(ctx, 'All with tiny umbrellas', [0, 0.06], 0.024, LEMON, { ...SCRIPT, wide: 0.28 });
  }),
  chart: pane(0.62, 0.42, 420, (ctx) => {
    field(ctx, 0.62, 0.42, '#bfeef0', 0.9);
    area(ctx, BLUSH, [
      [-0.31, 0.42],
      [-0.31, 0.24],
      [-0.2, 0.28],
      [-0.08, 0.25],
      [0.04, 0.31],
      [0.2, 0.28],
      [0.31, 0.33],
      [0.31, 0.42],
    ]);
    area(ctx, BLUSH, [
      [-0.31, 0],
      [-0.31, 0.09],
      [-0.12, 0.12],
      [0.02, 0.08],
      [0.14, 0.13],
      [0.31, 0.1],
      [0.31, 0],
    ]);
    ctx.setLineDash([0.018, 0.014]);
    line(ctx, HOT, 0.007, [
      [-0.27, 0.16],
      [-0.12, 0.21],
      [0.03, 0.18],
      [0.18, 0.21],
    ]);
    ctx.setLineDash([]);
    heart(ctx, HOT, [0.2, 0.225], 0.05);
    letter(ctx, 'Here be glitter', [-0.03, 0.058], 0.034, PLUM, { ...SCRIPT, wide: 0.3 });
    letter(ctx, 'THAMES, MOSTLY PINK', [-0.02, 0.352], 0.026, PLUM, { ...BUBBLY, wide: 0.42 });
  }),
  ahoy: card(0.46, 0.11, 620, 'AHOY, GORGEOUS', PEARL, HOT),
  dreamboat: pane(1.1, 0.23, 480, (ctx) => {
    field(ctx, 1.1, 0.23, HOT, 0.92);
    letter(ctx, 'Dreamboat', [0, 0.118], 0.17, PEARL, { ...SCRIPT, wide: 0.72 });
    for (const x of [-0.45, 0.45]) heart(ctx, LEMON, [x, 0.112], 0.1);
  }),
  flag: pane(0.6, 0.36, 420, (ctx) => {
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? PEARL : ROSE;
      ctx.fillRect(-0.3, i * 0.06, 0.6, 0.062);
    }
    heart(ctx, PEARL, [0, 0.176], 0.27);
    heart(ctx, HOT, [0, 0.178], 0.21);
  }),
  jukebox: pane(0.34, 0.12, 620, (ctx) => {
    field(ctx, 0.34, 0.12, PEARL, 0.9);
    for (const [i, words] of ['Sleuthing Queen', 'Alibi Baby', 'I Will Surveil', 'It\u2019s Raining Clues'].entries()) {
      const at: Spot = [i % 2 ? 0.083 : -0.083, i < 2 ? 0.085 : 0.032];
      ctx.fillStyle = [BLUSH, LEMON, AQUA, LILAC][i];
      ctx.fillRect(at[0] - 0.078, at[1] - 0.02, 0.156, 0.042);
      letter(ctx, words, at, 0.02, PLUM, { ...BUBBLY, wide: 0.14 });
    }
  }),
  tada: pane(0.62, 0.3, 300, (ctx) => {
    field(ctx, 0.62, 0.3, HOT, 1);
    letter(ctx, 'TA-DA!', [0, 0.14], 0.15, PEARL, { ...BUBBLY, wide: 0.54 });
    for (const [i, x] of [-0.24, -0.12, 0, 0.12, 0.24].entries())
      star(ctx, [LEMON, PEARL, AQUA][i % 3], [x, 0.045 + 0.012 * (i % 2)], 0.034);
  }),
  again: card(2.1, 0.36, 200, 'SEE YOU SOON, DARLING', PEARL, HOT),
  shoes: card(0.62, 0.15, 420, 'SHOES OFF, SPARKLE ON', LEMON, PLUM),
  slideway: card(1.02, 0.17, 420, 'READY, SET, SPARKLE', LEMON, PLUM),
  mats: card(0.5, 0.1, 520, 'TAKE A MAT, DARLING', PEARL, HOT),
  rules: pane(0.36, 0.5, 520, (ctx) => {
    field(ctx, 0.36, 0.5, PEARL);
    ctx.fillStyle = HOT;
    ctx.fillRect(-0.18, 0.4, 0.36, 0.1);
    letter(ctx, 'SLIDE RULES', [0, 0.425], 0.046, PEARL, { ...BUBBLY, wide: 0.3 });
    for (const [i, words] of ['Crowns on tight', 'No frowning', 'Arms up in the bends', 'Squeal in pink'].entries()) {
      heart(ctx, [HOT, AQUA, LILAC, LEMON][i], [-0.14, 0.345 - i * 0.082], 0.036);
      letter(ctx, words, [0.025, 0.328 - i * 0.082], 0.032, PLUM, { ...BUBBLY, wide: 0.26 });
    }
    letter(ctx, 'love, the management', [0, 0.03], 0.028, ROSE, { ...SCRIPT, wide: 0.28 });
  }),
  fabulous: pane(0.36, 1.3, 260, (ctx) => {
    field(ctx, 0.36, 1.3, BLUSH, 0.92);
    for (let i = 1; i < 13; i++)
      line(ctx, HOT, 0.008, [
        [-0.18, i * 0.1],
        [i % 5 ? -0.12 : -0.06, i * 0.1],
      ]);
    line(ctx, HOT, 0.014, [
      [-0.18, 0.8],
      [0.18, 0.8],
    ]);
    for (const [i, words] of ['YOU MUST BE', 'THIS FABULOUS', 'TO SLIDE'].entries())
      letter(ctx, words, [0.03, 1.08 - i * 0.075], 0.05, PLUM, { ...BUBBLY, wide: 0.28 });
    heart(ctx, HOT, [0.05, 0.45], 0.17);
  }),
} satisfies Record<string, Picture>;

export type DreamPrint = keyof typeof pictures;
export const dreamPrints = printBook<DreamPrint>('dream-rooms', pictures);
