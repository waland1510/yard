import { makeRng } from '../rng';
import { blob, type Ctx, line, oval, placed, shaded } from '../stagecraft/piccadilly-circus-brush';

export const [ROOM_W, ROOM_H] = [1192, 816];

export function room(c: Ctx) {
  const rng = makeRng(1743);
  c.beginPath();
  c.rect(0, 0, ROOM_W, ROOM_H);
  c.clip();
  c.fillStyle = shaded(c, [0, 0, 0, ROOM_H], '#3b2a2c', '#5d3a2c', '#2a1b1d');
  c.fillRect(0, 0, ROOM_W, ROOM_H);
  c.fillStyle = 'rgba(214, 160, 88, 0.11)';
  for (let row = 0; row < 11; row++)
    for (let i = 0; i < 16; i++) {
      const [x, y] = [i * 80 + (row % 2) * 40, row * 82];
      for (const side of [-1, 1]) {
        c.beginPath();
        c.ellipse(x + side * 11, y, 7, 26, side * 0.5, 0, Math.PI * 2);
        c.fill();
      }
      c.fillRect(x - 2, y - 34, 4, 62);
    }
  placed(c, ROOM_W / 2, 330, () => {
    c.fillStyle = '#c08a3e';
    c.beginPath();
    c.arc(0, -96, 162, Math.PI, 0);
    c.lineTo(162, 230);
    c.lineTo(-162, 230);
    c.fill();
    c.beginPath();
    c.arc(0, -96, 144, Math.PI, 0);
    c.lineTo(144, 214);
    c.lineTo(-144, 214);
    c.closePath();
    c.fillStyle = shaded(c, [0, -240, 0, 200], '#101a44', '#3a3f86', '#c27a72');
    c.fill();
    c.save();
    c.clip();
    oval(c, '#fff0c2', 44, -140, 46);
    oval(c, 'rgba(255, 240, 194, 0.18)', 44, -140, 84);
    for (let i = 0; i < 40; i++) oval(c, '#fbe9bd', rng() * 288 - 144, rng() * 190 - 240, 1 + rng() * 1.6);
    c.fillStyle = '#1b1838';
    for (const [x, w, h] of [
      [-112, 34, 120],
      [-70, 48, 176],
      [-20, 38, 134],
      [24, 56, 96],
      [84, 40, 150],
    ]) {
      c.fillRect(x, 200 - h, w, h);
      c.beginPath();
      c.moveTo(x - 6, 201 - h);
      c.lineTo(x + w / 2, 200 - h - w * 1.5);
      c.lineTo(x + w + 6, 201 - h);
      c.fill();
    }
    c.fillStyle = '#ffc766';
    for (const [x, y] of [
      [-100, 110],
      [-56, 60],
      [-40, 96],
      [-6, 100],
      [40, 130],
      [58, 150],
      [98, 86],
      [106, 120],
    ])
      c.fillRect(x, y, 7, 11);
    c.restore();
    line(c, '#8b5d28', 7, [
      [0, -236],
      [0, 214],
    ]);
    line(c, '#8b5d28', 7, [
      [-144, -96],
      [144, -96],
    ]);
  });
  for (const side of [-1, 1])
    placed(c, side < 0 ? 0 : ROOM_W, 0, () => {
      c.scale(-side, 1);
      for (let i = 0; i < 7; i++)
        blob(c, i % 2 ? '#a32a34' : '#7a1a26', [
          [i * 30 - 30, -20],
          [i * 40 + 20, -20],
          [i * 34 + 10, 160 + i * 8],
          [i * 16 + 6, 420],
          [i * 10 - 10, 640],
          [-30, 640],
        ]);
      blob(c, '#d0a047', [
        [-20, 404],
        [90, 380],
        [96, 408],
        [-20, 438],
      ]);
    });
  c.fillStyle = shaded(c, [0, 0, 0, 90], '#6a1420', '#8e222c', '#4e0d17');
  c.beginPath();
  c.moveTo(0, 0);
  for (let i = 0; i <= 6; i++) c.quadraticCurveTo((i - 0.5) * 200, 150, i * 200, 34);
  c.lineTo(ROOM_W + 10, 0);
  c.fill();
  const vignette = c.createRadialGradient(ROOM_W / 2, 420, 260, ROOM_W / 2, 420, 740);
  vignette.addColorStop(0, 'rgba(18, 9, 14, 0)');
  vignette.addColorStop(1, 'rgba(18, 9, 14, 0.5)');
  c.fillStyle = vignette;
  c.fillRect(0, 0, ROOM_W, ROOM_H);
}
