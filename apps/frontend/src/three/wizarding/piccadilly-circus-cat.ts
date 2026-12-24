import { blob, type Ctx, line, oval, shaded } from '../stagecraft/piccadilly-circus-brush';

export function armchair(c: Ctx) {
  const [w, h] = [640, 727];
  c.fillStyle = shaded(c, [0, 0, 0, h], '#23363a', '#3f5c58', '#1c2a2e');
  c.fillRect(0, 0, w, h);
  for (let x = 20; x < w; x += 58) {
    c.fillStyle = 'rgba(226, 200, 140, 0.1)';
    c.fillRect(x, 0, 16, 560);
  }
  c.fillStyle = '#4b2f22';
  c.fillRect(0, 560, w, 167);
  c.fillStyle = '#7b5634';
  c.fillRect(0, 548, w, 20);
  oval(c, '#7c2230', 320, 650, 290, 54);
  oval(c, '#c79a48', 320, 650, 252, 42);
  oval(c, '#8f2c38', 320, 650, 238, 37);
  for (const side of [-1, 1])
    line(c, '#2a1912', 24, [
      [320 + side * 158, 560],
      [320 + side * 172, 662],
    ]);
  blob(c, shaded(c, [130, 0, 510, 0], '#6a2140', '#b0486a', '#57192f'), [
    [150, 530],
    [126, 300],
    [176, 130],
    [320, 84],
    [464, 130],
    [514, 300],
    [490, 530],
  ]);
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 4 - (row % 2); i++) oval(c, '#e6b553', 218 + i * 68 + (row % 2) * 34, 190 + row * 56, 8);
  for (const side of [-1, 1])
    blob(c, shaded(c, [0, 340, 0, 600], '#a63f60', '#5d1c33'), [
      [320 + side * 128, 350],
      [320 + side * 214, 346],
      [320 + side * 226, 420],
      [320 + side * 196, 600],
      [320 + side * 124, 600],
    ]);
  blob(c, shaded(c, [0, 430, 0, 600], '#c65b7c', '#742640'), [
    [160, 540],
    [170, 456],
    [320, 440],
    [470, 456],
    [480, 540],
    [470, 610],
    [170, 610],
  ]);
  c.save();
  c.translate(400, 250);
  c.rotate(0.1);
  c.fillStyle = '#f4e8c8';
  c.fillRect(-96, -58, 200, 124);
  oval(c, '#b3262f', 4, -50, 9);
  c.fillStyle = '#33241c';
  c.textAlign = 'center';
  c.font = '700 32px Georgia, serif';
  for (const [i, text] of ['BACK IN', 'FIVE MINUTES.', '(1851)'].entries()) c.fillText(text, 4, -14 + i * 32, 184);
  c.restore();
}

export function cat(c: Ctx) {
  const fur = shaded(c, [0, 0, 0, 140], '#e8913a', '#a8541f');
  blob(c, fur, [
    [40, 138],
    [48, 70],
    [130, 34],
    [214, 64],
    [232, 138],
  ]);
  for (const x of [120, 152, 184])
    line(c, '#8a3f16', 9, [
      [x, 50],
      [x + 8, 92],
    ]);
  oval(c, fur, 62, 70, 50, 42);
  for (const x of [28, 92])
    blob(c, '#d47a2c', [
      [x - 18, 46],
      [x, -8],
      [x + 18, 46],
    ]);
  oval(c, '#fbe6cc', 62, 90, 26, 16);
  oval(c, '#7a2f22', 62, 80, 7, 5);
  for (const side of [-1, 1])
    line(c, '#7a3a16', 4, [
      [62 + side * 10, 62],
      [62 + side * 22, 66],
      [62 + side * 34, 60],
    ]);
}

export function catTail(c: Ctx) {
  line(c, '#b8601f', 24, [
    [14, 16],
    [60, 40],
    [104, 42],
    [132, 22],
  ]);
  line(c, '#fbe6cc', 20, [
    [130, 24],
    [134, 18],
  ]);
}

export function catEyes(c: Ctx) {
  for (const x of [13, 47]) {
    oval(c, '#ffe27a', x, 12, 12, 10);
    oval(c, '#120d10', x, 12, 3, 9);
  }
}
