import { paintTexture } from './canvas-textures';
import { makeRng, pickFloat } from './rng';

export const LETTERING = '"Gill Sans", "Gill Sans MT", "Johnston", "Helvetica Neue", Arial, sans-serif';

export const POSTER = { width: 0.98, height: 1.42 } as const;

const W = 480;
const H = 696;
const ROOM = 420;

export const PICTURE = { width: W, height: H } as const;
export type PicturePainter = (ctx: CanvasRenderingContext2D) => void;
type Paint = PicturePainter;

function type(ctx: CanvasRenderingContext2D, text: string, y: number, size: number, colour: string, face: string) {
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${face.startsWith('Georgia') ? 700 : 600} ${size}px ${face}`;
  const wide = ctx.measureText(text).width;
  if (wide > ROOM) ctx.font = `${face.startsWith('Georgia') ? 700 : 600} ${Math.floor((size * ROOM) / wide)}px ${face}`;
  ctx.fillText(text, W / 2, y);
}

function fall(ctx: CanvasRenderingContext2D, y0: number, y1: number, ...stops: readonly string[]) {
  const wash = ctx.createLinearGradient(0, y0, 0, y1);
  stops.forEach((colour, i) => {
    wash.addColorStop(i / (stops.length - 1), colour);
  });
  ctx.fillStyle = wash;
  ctx.fillRect(0, y0, W, y1 - y0);
}

export const wanted: Paint = (ctx) => {
  fall(ctx, 0, H, '#dccba0', '#d2bd8c');
  type(ctx, 'WANTED', 104, 96, '#2b1c12', 'Georgia, serif');
  ctx.fillStyle = '#2b1c12';
  ctx.fillRect(40, 126, W - 80, 4);
  ctx.fillStyle = '#a88f5e';
  ctx.fillRect(78, 150, W - 156, 356);
  const glow = ctx.createRadialGradient(240, 300, 20, 240, 320, 220);
  glow.addColorStop(0, '#c9b07a');
  glow.addColorStop(1, '#6d5833');
  ctx.fillStyle = glow;
  ctx.fillRect(84, 156, W - 168, 344);
  ctx.save();
  ctx.beginPath();
  ctx.rect(84, 156, W - 168, 344);
  ctx.clip();
  ctx.fillStyle = '#1b1410';
  ctx.beginPath();
  ctx.moveTo(70, 510);
  ctx.quadraticCurveTo(96, 408, 184, 396);
  ctx.lineTo(296, 396);
  ctx.quadraticCurveTo(384, 408, 410, 510);
  ctx.fill();
  ctx.fillStyle = '#8d6f49';
  ctx.beginPath();
  ctx.ellipse(240, 326, 57, 78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 13, 9, 0.62)';
  ctx.beginPath();
  ctx.ellipse(262, 330, 46, 76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17110d';
  ctx.beginPath();
  ctx.ellipse(240, 270, 122, 20, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(170, 268);
  ctx.quadraticCurveTo(172, 186, 214, 188);
  ctx.quadraticCurveTo(240, 200, 266, 188);
  ctx.quadraticCurveTo(308, 186, 310, 268);
  ctx.fill();
  ctx.fillRect(176, 306, 128, 25);
  ctx.beginPath();
  ctx.moveTo(150, 404);
  ctx.lineTo(214, 356);
  ctx.lineTo(240, 402);
  ctx.lineTo(268, 356);
  ctx.lineTo(332, 404);
  ctx.lineTo(240, 470);
  ctx.fill();
  ctx.restore();
  type(ctx, 'MR. X', 584, 84, '#8c2118', 'Georgia, serif');
  type(ctx, 'Seen everywhere. Caught nowhere.', 636, 27, '#2b1c12', 'Georgia, serif');
  type(ctx, 'Tell a constable', 672, 24, '#2b1c12', 'Georgia, serif');
};

const seeLondon: Paint = (ctx) => {
  fall(ctx, 0, 460, '#173a52', '#2f6d80', '#d98f4e', '#f0c27a');
  ctx.fillStyle = '#f7dfa2';
  ctx.beginPath();
  ctx.arc(330, 356, 54, 0, Math.PI * 2);
  ctx.fill();
  const rng = makeRng(0x51);
  for (const [layer, colour, base] of [
    [0, '#7a5a54', 400],
    [1, '#43404c', 430],
    [2, '#1c2530', 462],
  ] as const) {
    ctx.fillStyle = colour;
    for (let x = -10; x < W; ) {
      const wide = pickFloat(rng, 24, 58);
      const tall = pickFloat(rng, 20, 84) - layer * 4;
      ctx.fillRect(x, base - tall, wide, tall + 40);
      if (rng() < 0.45) ctx.fillRect(x + wide * 0.3, base - tall - 14, 7, 16);
      if (rng() < 0.2) {
        ctx.beginPath();
        ctx.moveTo(x, base - tall);
        ctx.lineTo(x + wide / 2, base - tall - 44);
        ctx.lineTo(x + wide, base - tall);
        ctx.fill();
      }
      x += wide + 2;
    }
  }
  ctx.fillStyle = '#1c2530';
  ctx.beginPath();
  ctx.arc(150, 404, 40, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(110, 402, 80, 30);
  ctx.fillRect(146, 340, 8, 30);
  fall(ctx, 462, H, '#1c4a5e', '#102c3b');
  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = `rgba(247, 214, 150, ${0.12 + 0.3 * rng()})`;
    ctx.fillRect(330 + (rng() - 0.5) * 130, 470 + i * 3.2, pickFloat(rng, 12, 66), 2);
  }
  type(ctx, 'SEE LONDON', 612, 74, '#fbf0d4', LETTERING);
  type(ctx, 'before it sees you', 654, 34, '#f0c27a', LETTERING);
};

export const teaFirst: Paint = (ctx) => {
  fall(ctx, 0, H, '#a03226', '#7e2119');
  ctx.save();
  ctx.translate(240, 330);
  ctx.fillStyle = 'rgba(30, 6, 4, 0.35)';
  ctx.beginPath();
  ctx.ellipse(8, 112, 170, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  const china = ctx.createLinearGradient(-120, 0, 130, 0);
  china.addColorStop(0, '#fffaf0');
  china.addColorStop(0.6, '#eadfca');
  china.addColorStop(1, '#b9a88c');
  ctx.fillStyle = china;
  ctx.beginPath();
  ctx.ellipse(0, 100, 160, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-112, -40);
  ctx.bezierCurveTo(-108, 60, -60, 98, 0, 98);
  ctx.bezierCurveTo(60, 98, 108, 60, 112, -40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e4d8c0';
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.ellipse(122, 10, 36, 38, 0, -1.7, 1.9);
  ctx.stroke();
  ctx.fillStyle = '#d8cbb0';
  ctx.beginPath();
  ctx.ellipse(0, -40, 112, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6d3a1c';
  ctx.beginPath();
  ctx.ellipse(0, -37, 100, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e3f6b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, -14, 109, 20, 0, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.lineCap = 'round';
  for (const [x, alpha] of [
    [-44, 0.24],
    [4, 0.34],
    [50, 0.2],
  ]) {
    ctx.strokeStyle = `rgba(255, 246, 230, ${alpha})`;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(x, -76);
    ctx.bezierCurveTo(x - 46, -122, x + 46, -160, x, -214);
    ctx.stroke();
  }
  ctx.restore();
  type(ctx, 'TEA FIRST', 574, 82, '#fbf0d4', LETTERING);
  type(ctx, 'then the chase', 624, 38, '#f0c9a0', LETTERING);
  type(ctx, "Pemberton's Leaf, 4d the packet", 668, 22, '#f0c9a0', 'Georgia, serif');
};

export const theatre: Paint = (ctx) => {
  fall(ctx, 0, H, '#10142a', '#262046');
  const beam = ctx.createLinearGradient(0, 60, 0, 560);
  beam.addColorStop(0, 'rgba(255, 224, 160, 0.62)');
  beam.addColorStop(1, 'rgba(255, 224, 160, 0.05)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(226, 40);
  ctx.lineTo(254, 40);
  ctx.lineTo(420, 540);
  ctx.lineTo(60, 540);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 224, 160, 0.4)';
  ctx.beginPath();
  ctx.ellipse(240, 540, 180, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#07080f';
  ctx.beginPath();
  ctx.ellipse(240, 456, 86, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(186, 458);
  ctx.bezierCurveTo(186, 378, 210, 360, 240, 360);
  ctx.bezierCurveTo(270, 360, 294, 378, 294, 458);
  ctx.fill();
  ctx.strokeStyle = '#07080f';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(330, 536);
  ctx.lineTo(352, 372);
  ctx.quadraticCurveTo(354, 344, 330, 350);
  ctx.stroke();
  type(ctx, 'THE VANISHING', 116, 54, '#f5d78f', 'Georgia, serif');
  type(ctx, 'LODGER', 178, 78, '#f5d78f', 'Georgia, serif');
  type(ctx, 'Orpheum · nightly at 8', 614, 32, '#e8dcc0', 'Georgia, serif');
  type(ctx, 'No one is admitted twice', 656, 25, '#b9a9c8', 'Georgia, serif');
};

const seaside: Paint = (ctx) => {
  fall(ctx, 0, 330, '#5fb3cf', '#bfe0de');
  fall(ctx, 330, 436, '#2d7f95', '#5fb0b4');
  fall(ctx, 436, H, '#e8c98d', '#d9b271');
  ctx.fillStyle = '#fdf6e4';
  for (const [x, y, size] of [
    [110, 110, 34],
    [150, 98, 44],
    [192, 116, 30],
    [350, 176, 26],
    [380, 168, 34],
  ]) {
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4b3a2c';
  ctx.fillRect(250, 300, 230, 12);
  for (let x = 262; x < 480; x += 26) ctx.fillRect(x, 312, 5, 62);
  ctx.fillStyle = '#e9ddc4';
  ctx.fillRect(340, 262, 74, 38);
  ctx.beginPath();
  ctx.arc(377, 262, 37, Math.PI, 0);
  ctx.fill();
  ctx.save();
  ctx.translate(150, 520);
  ctx.rotate(-0.16);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f6eeda' : '#c23b2c';
    ctx.beginPath();
    ctx.moveTo(0, -152);
    ctx.quadraticCurveTo(-128 + i * 42, -130, -120 + i * 40, -52);
    ctx.lineTo(-80 + i * 40, -52);
    ctx.quadraticCurveTo(-86 + i * 42, -130, 0, -152);
    ctx.fill();
  }
  ctx.fillStyle = '#4b3a2c';
  ctx.fillRect(-4, -152, 8, 190);
  ctx.restore();
  type(ctx, 'MARGATE', 620, 88, '#1d4657', LETTERING);
  type(ctx, 'He would never look there', 664, 32, '#1d4657', LETTERING);
};

const POSTERS: readonly Paint[] = [wanted, seeLondon, teaFirst, theatre, seaside];

export const POSTER_COUNT = POSTERS.length;

export const posterSheet = () => pictureSheet(POSTERS);

export function pictureSheet(pictures: readonly PicturePainter[]) {
  return paintTexture(W * pictures.length, H, (ctx) => {
    const rng = makeRng(0x905);
    pictures.forEach((paint, i) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * W, 0, W, H);
      ctx.clip();
      ctx.translate(i * W, 0);
      paint(ctx);
      ctx.strokeStyle = 'rgba(245, 238, 220, 0.85)';
      ctx.lineWidth = 16;
      ctx.strokeRect(0, 0, W, H);
      for (let k = 0; k < 40; k++) {
        ctx.fillStyle = `rgba(250, 240, 215, ${pickFloat(rng, 0.02, 0.07)})`;
        ctx.fillRect(rng() * W, rng() * H, pickFloat(rng, 4, 120), pickFloat(rng, 1, 3));
      }
      ctx.restore();
    });
  });
}

interface NamePaint {
  ground: string;
  ink: string;
  line?: string;
}

export function nameSheet(words: string, { ground, ink, line }: NamePaint = { ground: '#16235f', ink: '#f7f4ea' }) {
  return paintTexture(1024, 176, (ctx) => {
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, 1024, 176);
    if (line) {
      ctx.fillStyle = line;
      for (const y of [10, 160]) ctx.fillRect(14, y, 996, 6);
    }
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const text = words.toUpperCase();
    ctx.font = `600 112px ${LETTERING}`;
    const wide = ctx.measureText(text).width;
    if (wide > 940) ctx.font = `600 ${Math.floor((112 * 940) / wide)}px ${LETTERING}`;
    ctx.fillText(text, 512, 94);
  });
}

function paintDirection(ctx: CanvasRenderingContext2D, ground = '#16235f', ink = '#f7f4ea') {
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 1024, 176);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 104px ${LETTERING}`;
  ctx.fillText('TO THE TRAINS', 560, 94, 700);
  ctx.beginPath();
  ctx.moveTo(110, 150);
  ctx.lineTo(56, 88);
  ctx.lineTo(92, 88);
  ctx.lineTo(92, 26);
  ctx.lineTo(128, 26);
  ctx.lineTo(128, 88);
  ctx.lineTo(164, 88);
  ctx.fill();
}

export function directionSheet(ground?: string, ink?: string) {
  return paintTexture(1024, 176, (ctx) => paintDirection(ctx, ground, ink));
}

export function hallSheet() {
  return paintTexture(1024, 352, (ctx) => {
    paintDirection(ctx);
    ctx.fillStyle = '#efe8d4';
    ctx.fillRect(0, 176, 1024, 176);
    ctx.fillStyle = '#16235f';
    ctx.fillRect(14, 190, 996, 6);
    ctx.fillRect(14, 332, 996, 6);
    ctx.font = `600 118px ${LETTERING}`;
    ctx.fillText('T I C K E T S', 512, 270, 900);
  });
}
