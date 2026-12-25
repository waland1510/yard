import { paintTexture } from '../canvas-textures';

const SIZE = 512;
const FUR = '#8f8d8a';
const CREAM = '#f4efe2';
const MASK = '#1d1b1d';
const AMBER = '#f0a92e';

/** The low tier cuts a disc out of it, so nothing that matters is in the corners. */
export const raccoonStopSign = () =>
  paintTexture(SIZE, SIZE, (ctx) => {
    const blob = (colour: string, x: number, y: number, wide: number, high: number, tilt = 0) => {
      ctx.fillStyle = colour;
      ctx.beginPath();
      ctx.ellipse(x, y, wide, high, tilt, 0, Math.PI * 2);
      ctx.fill();
    };
    ctx.fillStyle = FUR;
    ctx.fillRect(0, 0, SIZE, SIZE);
    for (const side of [-1, 1]) {
      const eye = SIZE / 2 + side * 98;
      blob(CREAM, eye, 176, 104, 74, side * 0.3);
      blob(MASK, eye, 208, 100, 66, side * 0.45);
      blob(AMBER, eye - side * 14, 200, 26, 26);
      blob(MASK, eye - side * 14, 200, 12, 18);
    }
    blob(CREAM, SIZE / 2, 300, 92, 66);
    blob(MASK, SIZE / 2, 268, 36, 26);
    ctx.fillStyle = MASK;
    ctx.fillRect(0, 356, SIZE, 88);
    ctx.fillStyle = CREAM;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 66px "Gill Sans", "Trebuchet MS", "Helvetica Neue", sans-serif';
    ctx.fillText('CAR STOP', SIZE / 2, 402, 350);
  });
