import type { Ctx, Painter } from '../street-atlas';

const SERIF = '700 {} Georgia, "Times New Roman", serif';
const SANS = '800 {} "Avenir Next", "Helvetica Neue", Arial, sans-serif';
const GOLD = '#ffe5ad';

const both =
  (draw: (c: Ctx, w: number, h: number) => void, glows: number): Painter =>
  (ctx, glow, w, h) => {
    draw(ctx, w, h);
    glow.globalAlpha = glows;
    draw(glow, w, h);
  };

function line(
  c: Ctx,
  text: string,
  [x, y]: readonly [number, number],
  size: number,
  width: number,
  ink: string,
  face = SANS
) {
  c.font = face.replace('{}', `${size}px`);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = ink;
  c.fillText(text, x, y, width);
}

export const theatreName = both((c, w, h) => {
  c.fillStyle = '#300f20';
  c.fillRect(0, 0, w, h);
  line(c, 'KING WEST', [w / 2, h * 0.54], h * 0.8, w * 0.9, '#fff3aa', SERIF);
}, 0.85);

export const marquee = both((c, w, h) => {
  c.fillStyle = '#fff0c0';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#c98a3a';
  for (const y of [0.03, 0.94]) c.fillRect(0, h * y, w, h * 0.03);
  line(c, 'NOW IN ITS 15TH YEAR', [w / 2, h * 0.24], h * 0.25, w * 0.86, '#b3121f');
  line(c, 'THE LONG DELAY', [w / 2, h * 0.66], h * 0.54, w * 0.92, '#24111a', SERIF);
}, 0.8);

function sky(c: Ctx, w: number, h: number, top: string, foot: string) {
  const wash = c.createLinearGradient(0, 0, 0, h * 0.8);
  wash.addColorStop(0, top);
  wash.addColorStop(1, foot);
  c.fillStyle = wash;
  c.fillRect(0, 0, w, h);
}

function disc(c: Ctx, x: number, y: number, r: number, tone: string) {
  c.fillStyle = tone;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

/** One man, one bench, and snow up to his knees. */
export const longDelay = both((c, w, h) => {
  sky(c, w, h, '#0b1c3c', '#3c8fb0');
  disc(c, w * 0.5, h * 0.36, w * 0.34, '#ffe2a0');
  c.fillStyle = '#101722';
  c.fillRect(w * 0.76, h * 0.2, w * 0.035, h * 0.5);
  c.fillRect(w * 0.62, h * 0.2, w * 0.3, h * 0.07);
  c.fillRect(w * 0.24, h * 0.58, w * 0.42, h * 0.025);
  c.fillRect(w * 0.36, h * 0.44, w * 0.19, h * 0.16);
  disc(c, w * 0.455, h * 0.4, w * 0.075, '#101722');
  c.fillRect(w * 0.35, h * 0.345, w * 0.21, h * 0.03);
  line(c, 'STOP', [w * 0.77, h * 0.237], h * 0.05, w * 0.26, '#ffd23f');
  c.fillStyle = '#f2f7fb';
  c.beginPath();
  c.ellipse(w * 0.5, h * 0.76, w * 0.75, h * 0.13, 0, 0, Math.PI * 2);
  c.fill();
  c.fillRect(0, h * 0.74, w, h * 0.26);
  for (let i = 0; i < 40; i++) disc(c, ((i * 37) % 97) * 0.0104 * w, ((i * 53) % 89) * 0.0078 * h, 2.2, '#ffffff');
  line(c, 'THE LONG', [w / 2, h * 0.75], h * 0.075, w * 0.84, '#12233e', SERIF);
  line(c, 'DELAY', [w / 2, h * 0.84], h * 0.125, w * 0.86, '#b3121f', SERIF);
  line(c, 'FOUR HOURS', [w / 2, h * 0.945], h * 0.05, w * 0.84, '#12233e');
}, 0.7);

export const sequel = both((c, w, h) => {
  sky(c, w, h, '#2a0815', '#d8452c');
  line(c, 'PART', [w / 2, h * 0.13], h * 0.1, w * 0.8, GOLD, SERIF);
  line(c, '2', [w / 2, h * 0.41], h * 0.5, w * 0.8, GOLD, SERIF);
  c.fillStyle = '#1a0910';
  c.fillRect(0, h * 0.7, w, h * 0.3);
  line(c, 'COMING', [w / 2, h * 0.79], h * 0.09, w * 0.84, '#ffffff');
  line(c, 'EVENTUALLY', [w / 2, h * 0.9], h * 0.09, w * 0.84, '#ffcf4a');
}, 0.7);

export const card = (top: string, foot: string, tone: string) =>
  both((c, w, h) => {
    c.fillStyle = tone;
    c.fillRect(0, 0, w, h);
    line(c, top, [w / 2, h * 0.38], h * 0.17, w * 0.88, '#fff6e0');
    line(c, foot, [w / 2, h * 0.64], h * 0.17, w * 0.88, '#ffcf4a');
  }, 0.6);
