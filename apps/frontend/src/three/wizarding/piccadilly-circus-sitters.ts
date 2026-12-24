import { blob, type Ctx, line, oval, ruff, shaded } from '../stagecraft/piccadilly-circus-brush';

export function ladyBody(c: Ctx) {
  blob(c, shaded(c, [40, 0, 420, 0], '#123f37', '#2b7a62', '#0f342f'), [
    [60, 470],
    [40, 250],
    [120, 130],
    [225, 96],
    [330, 130],
    [410, 250],
    [390, 470],
  ]);
  for (const side of [-1, 1])
    blob(c, '#0c2d29', [
      [225 + side * 150, 210],
      [225 + side * 134, 300],
      [225 + side * 142, 470],
      [225 + side * 126, 470],
      [225 + side * 118, 300],
    ]);
  blob(c, shaded(c, [170, 0, 280, 0], '#b48a3a', '#f0d288', '#a87c30'), [
    [176, 180],
    [276, 180],
    [262, 460],
    [190, 460],
  ]);
  for (let i = 0; i < 5; i++) oval(c, '#7d2432', 226, 226 + i * 48, 9);
  for (let i = -7; i <= 7; i++) oval(c, '#fbf4e4', 225 + i * 17, 214 + 40 * Math.cos(i * 0.21), 8);
  ruff(c, 225, 112, 122, 0.4, '#f6eddb');
}

export function ladyHead(c: Ctx) {
  const hair = shaded(c, [40, 0, 260, 0], '#8c8b94', '#dcd9dc', '#807f8a');
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) oval(c, hair, 150 + side * (84 + (i % 2) * 8), 232 + i * 38, 26, 23);
  blob(c, shaded(c, [70, 0, 235, 0], '#d9a784', '#f7d5b6', '#c98f70'), [
    [76, 210],
    [78, 300],
    [112, 384],
    [150, 410],
    [190, 384],
    [224, 300],
    [226, 210],
    [150, 180],
  ]);
  for (const side of [-1, 1]) {
    oval(c, 'rgba(214, 92, 88, 0.42)', 150 + side * 48, 316, 24, 17);
    oval(c, '#fffaf0', 150 + side * 37, 266, 23, 16);
    line(c, '#6c4536', 4, [
      [150 + side * 62, 258],
      [150 + side * 38, 250],
      [150 + side * 14, 262],
    ]);
    line(c, '#8f8c94', 6, [
      [150 + side * 66, 240],
      [150 + side * 44, 226],
      [150 + side * 12, 236],
    ]);
  }
  blob(c, '#dfa684', [
    [146, 262],
    [160, 330],
    [150, 342],
    [128, 334],
    [140, 300],
  ]);
  oval(c, '#7a4a3a', 186, 352, 5);
  line(c, '#96413c', 7, [
    [132, 374],
    [150, 368],
    [170, 374],
  ]);
  blob(c, shaded(c, [40, 0, 250, 0], '#1b2422', '#2f4a40', '#121a19'), [
    [30, 214],
    [150, 176],
    [272, 214],
    [286, 232],
    [150, 208],
    [14, 232],
  ]);
  blob(c, shaded(c, [80, 0, 230, 0], '#1b2422', '#365447', '#121a19'), [
    [82, 208],
    [112, 104],
    [150, 20],
    [214, 8],
    [184, 62],
    [198, 128],
    [220, 208],
    [150, 188],
  ]);
  blob(c, '#c39339', [
    [86, 202],
    [92, 172],
    [150, 156],
    [212, 172],
    [218, 202],
    [150, 184],
  ]);
  blob(c, '#b2323e', [
    [196, 190],
    [226, 120],
    [276, 62],
    [284, 100],
    [246, 168],
    [210, 206],
  ]);
}

export function lordBody(c: Ctx) {
  blob(c, shaded(c, [20, 0, 440, 0], '#4b1420', '#96303c', '#3c0f1a'), [
    [20, 470],
    [14, 260],
    [100, 130],
    [225, 90],
    [350, 130],
    [436, 260],
    [430, 470],
  ]);
  for (const side of [-1, 1])
    blob(c, shaded(c, [0, 110, 0, 470], '#efe4d0', '#cdb99c'), [
      [225 + side * 40, 120],
      [225 + side * 104, 150],
      [225 + side * 96, 300],
      [225 + side * 62, 470],
      [225 + side * 22, 470],
      [225 + side * 34, 280],
    ]);
  for (let i = 0; i < 22; i++) oval(c, '#3a2a2a', 150 + ((i * 61) % 152), 150 + i * 14, 4, 9, 0.3);
  for (let i = -8; i <= 8; i++) oval(c, i ? '#e3b34c' : '#c8322f', 225 + i * 14, 300 - i * i * 1.8, i ? 9 : 17);
  ruff(c, 225, 118, 108, 0.36, '#ece2cf');
}

export function lordHead(c: Ctx) {
  for (const side of [-1, 1]) oval(c, '#e59a80', 160 + side * 104, 250, 20, 30);
  oval(c, shaded(c, [60, 0, 260, 0], '#e29a80', '#ffd3b6', '#d3856d'), 160, 248, 104, 116);
  for (const side of [-1, 1]) {
    oval(c, 'rgba(226, 84, 76, 0.5)', 160 + side * 62, 280, 32, 25);
    oval(c, '#fffaf0', 160 + side * 40, 222, 23, 18);
    blob(c, '#d9d4d2', [
      [160 + side * 14, 190],
      [160 + side * 44, 168],
      [160 + side * 78, 190],
      [160 + side * 44, 186],
    ]);
  }
  oval(c, '#e87a68', 160, 266, 26, 23);
  oval(c, 'rgba(255, 236, 220, 0.6)', 152, 257, 8, 6);
  blob(c, shaded(c, [60, 0, 280, 0], '#4a2a5a', '#7e4f92', '#3a2048'), [
    [56, 172],
    [84, 84],
    [150, 44],
    [240, 60],
    [296, 150],
    [306, 236],
    [280, 236],
    [262, 180],
    [264, 172],
    [160, 142],
  ]);
  oval(c, '#f2c65a', 293, 252, 19);
  c.fillStyle = '#e8dcc6';
  blob(c, '#ece0ca', [
    [48, 180],
    [60, 146],
    [160, 118],
    [260, 146],
    [272, 180],
    [160, 158],
  ]);
}

export function ladyEyes(c: Ctx) {
  for (const x of [23, 97]) {
    oval(c, '#3d5a3a', x, 16, 12);
    oval(c, '#120d10', x, 16, 6.5);
    oval(c, '#ffffff', x + 4, 12, 3);
  }
}

export function lordEyes(c: Ctx) {
  for (const x of [25, 105]) {
    oval(c, '#3c5878', x, 18, 13);
    oval(c, '#120d10', x, 18, 7);
    oval(c, '#ffffff', x + 4, 13, 3);
  }
}

export function ladyLids(c: Ctx) {
  for (const x of [29, 103]) {
    oval(c, '#e8b996', x, 20, 27, 20);
    line(c, '#5a3428', 4, [
      [x - 22, 28],
      [x, 37],
      [x + 22, 28],
    ]);
  }
}

export function lordLids(c: Ctx) {
  for (const x of [31, 111]) {
    oval(c, '#f3b597', x, 22, 28, 21);
    line(c, '#7a4334', 4, [
      [x - 22, 30],
      [x, 41],
      [x + 22, 30],
    ]);
  }
}

export function ladyMouth(c: Ctx) {
  oval(c, '#a8303a', 40, 30, 34, 26);
  oval(c, '#3a0d14', 40, 30, 25, 18);
  c.fillStyle = '#fbf3e4';
  c.fillRect(22, 14, 36, 8);
}

export function moustache(c: Ctx) {
  for (const side of [-1, 1])
    blob(c, shaded(c, [0, 0, 0, 90], '#f4eee6', '#bdb2ab'), [
      [111, 10],
      [111 + side * 44, 6],
      [111 + side * 92, 44],
      [111 + side * 106, 20],
      [111 + side * 102, 72],
      [111 + side * 52, 80],
      [111, 48],
    ]);
}

export function puffin(c: Ctx) {
  blob(c, '#17151c', [
    [16, 158],
    [8, 70],
    [44, 12],
    [86, 12],
    [112, 60],
    [110, 158],
  ]);
  oval(c, '#f6efe4', 72, 118, 30, 38);
  oval(c, '#f6efe4', 74, 46, 27, 23);
  oval(c, '#17151c', 78, 43, 6);
  blob(c, shaded(c, [96, 0, 146, 0], '#3c4a66', '#f0a23a', '#df4a26'), [
    [94, 24],
    [136, 38],
    [148, 64],
    [96, 68],
  ]);
}

export function snore(c: Ctx) {
  c.font = 'italic 700 120px Georgia, serif';
  c.fillStyle = '#ffe3a0';
  c.strokeStyle = '#4a2314';
  c.lineWidth = 10;
  c.strokeText('Z', 6, 102);
  c.fillText('Z', 6, 102);
}
