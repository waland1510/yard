import { paintTexture } from './canvas-textures';
import { makeRng, pickFrom } from './rng';

type Ctx = CanvasRenderingContext2D;

function wear(ctx: Ctx, rng: () => number) {
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  const [wide, tall] = [24.6, 8.35];
  for (let row = 0; row < 77; row++) {
    const shift = row % 2 ? wide / 2 : 0;
    for (let i = -1; i < 43; i++) {
      const [x, y] = [i * wide + shift, row * tall];
      const edge = Math.min(x / 1024 + 0.012, 1 - x / 1024, (y / 640) * 0.8, (1 - y / 640) * 0.55);
      if (rng() < 0.012 + 0.7 * Math.max(0, 1 - edge * 34)) ctx.fillRect(x, y, wide * (0.5 + rng() * 0.5), tall);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
}

function mortar(ctx: Ctx, rng: () => number) {
  for (let row = 0; row < 48; row++) {
    for (let col = -1; col < 30; col++) {
      const x = (col + (row % 2) * 0.5) * 35;
      const y = row * 13.5;
      ctx.fillStyle = 'rgba(14,12,34,.27)';
      ctx.fillRect(x, y, 35, 1.4);
      ctx.fillRect(x, y, 1.4, 14);
      ctx.fillStyle = `rgba(14,12,34,${rng() * 0.13})`;
      ctx.fillRect(x, y, 35, 13);
    }
  }
}

export function towpathMural(bird: boolean, bare = false) {
  const rng = makeRng(bird ? 111 : 112);
  return paintTexture(1024, 640, (ctx) => {
    const ink = '#181331';
    const yellow = '#ffbf25';
    const pink = '#ff1569';
    const mint = '#40ffde';
    const blue = '#0564be';
    const chalk = '#fff4cb';
    const circle = (x: number, y: number, r: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };
    const piece = (color: string, x: number, y: number, ...points: number[]) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 40; i++) {
      const x = rng() * 1024;
      const y = rng() * 640;
      const color = pickFrom(rng, [blue, '#9c1482', pink, '#03bba9', ink]);
      circle(x, y, 22 + rng() * 120, color);
      piece(color, x, y, x + 200, y - 140, x + 50, y);
    }
    for (let i = 0; i < 430; i++) {
      const x = rng() * 1024;
      const y = rng() * 640;
      const color = pickFrom(rng, [yellow, mint, pink, chalk, ink]);
      circle(x, y, rng() ** 3 * 12, color);
      if (i % 10 === 0) {
        const h = rng() * 162;
        ctx.fillRect(x - 2, y, 4, h);
        circle(x, y + h, 3, color);
      }
    }
    if (bird) {
      // A kingfisher dropping towards the water, wings swept back across a sunset.
      circle(546, 310, 282, ink);
      circle(546, 310, 260, yellow);
      circle(546, 342, 216, '#ff6125');
      piece(ink, 87, 25, 505, 239, 694, 428, 580, 580, 344, 506, 88, 593, 264, 407);
      piece(mint, 115, 54, 465, 243, 575, 392, 292, 416);
      for (let i = 0; i < 6; i++) {
        piece(i % 2 ? blue : '#01c8d6', 104 + i * 10, 102 + i * 52, 445, 272 + i * 28, 336, 338 + i * 18);
      }
      piece(ink, 298, 357, 532, 292, 683, 415, 553, 565, 418, 515, 145, 545);
      piece('#ff7624', 337, 403, 634, 355, 587, 493, 531, 537, 437, 499);
      piece(yellow, 455, 461, 548, 404, 532, 525);
      piece(mint, 153, 519, 361, 345, 572, 252, 466, 419);
      piece(blue, 209, 488, 388, 365, 522, 327, 412, 408);
      circle(576, 301, 148, ink);
      piece(mint, 360, 262, 519, 154, 639, 181, 701, 240, 550, 223);
      piece(blue, 388, 280, 568, 229, 687, 242, 575, 327);
      piece(chalk, 472, 310, 608, 362, 670, 337, 597, 452);
      piece('#fa6829', 489, 309, 584, 348, 532, 387);
      piece(ink, 558, 316, 678, 259, 978, 474, 674, 366);
      piece('#8bb4cf', 685, 287, 934, 447, 698, 332);
      circle(603, 276, 52, ink);
      circle(603, 276, 34, chalk);
      circle(606, 276, 26, ink);
      circle(616, 266, 8, 'white');
    } else {
      ctx.save();
      ctx.transform(1, -0.07, -0.17, 1, 60, 44);
      ctx.textAlign = 'center';
      ctx.font = '1000 306px Impact, "Arial Black", sans-serif';
      ctx.lineJoin = 'round';
      for (const [word, y] of [
        ['MILE', 270],
        ['END', 531],
      ] as const) {
        ctx.save();
        ctx.translate(509, y);
        ctx.scale(780 / ctx.measureText(word).width, 1.05);
        for (const [stroke, width, offset] of [
          [ink, 75, 24],
          [mint, 57, 16],
          [ink, 36, 6],
          [pink, 15, 0],
        ] as const) {
          ctx.lineWidth = width;
          ctx.strokeStyle = stroke;
          ctx.strokeText(word, 0, offset);
        }
        const gradient = ctx.createLinearGradient(0, -200, 0, 0);
        gradient.addColorStop(0, chalk);
        gradient.addColorStop(0.57, yellow);
        gradient.addColorStop(1, '#ff5a2f');
        ctx.fillStyle = gradient;
        ctx.fillText(word, 0, 0);
        ctx.restore();
      }
      ctx.restore();
      piece(chalk, 120, 627, 912, 527, 814, 577);
    }
    if (bare) wear(ctx, rng);
    else mortar(ctx, rng);
  });
}
