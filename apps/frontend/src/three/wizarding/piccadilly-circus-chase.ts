import { blob, type Ctx, line, oval, shaded } from '../stagecraft/piccadilly-circus-brush';

export function thief(c: Ctx) {
  const coat = shaded(c, [20, 0, 170, 0], '#241c18', '#4d3c2f', '#1d1613');
  for (const side of [-1, 1])
    blob(c, '#1a1411', [
      [95 + side * 14, 250],
      [95 + side * 36, 300],
      [95 + side * 58, 326],
      [95 + side * 20, 328],
      [95 + side * 4, 270],
    ]);
  blob(c, coat, [
    [40, 290],
    [44, 150],
    [60, 92],
    [95, 78],
    [130, 92],
    [146, 150],
    [156, 290],
    [95, 270],
  ]);
  oval(c, '#cdb189', 95, 78, 25, 28);
  oval(c, '#fff3cf', 86, 72, 6, 5);
  oval(c, '#fff3cf', 106, 72, 6, 5);
  oval(c, '#1a1411', 88, 72, 2.8);
  oval(c, '#1a1411', 108, 72, 2.8);
  for (const side of [-1, 1])
    blob(c, '#2f251e', [
      [95, 112],
      [95 + side * 20, 82],
      [95 + side * 46, 74],
      [95 + side * 34, 128],
    ]);
  line(c, '#140f0d', 9, [
    [60, 178],
    [130, 178],
  ]);
}

export function hat(c: Ctx) {
  blob(c, '#231b17', [
    [30, 60],
    [36, 14],
    [65, 20],
    [96, 14],
    [100, 60],
  ]);
  c.fillStyle = '#7a6a52';
  c.fillRect(33, 46, 65, 11);
  oval(c, '#1a1411', 65, 62, 60, 11);
}

export function constable(c: Ctx) {
  blob(c, shaded(c, [20, 0, 170, 0], '#3b3026', '#6a563f', '#2f261e'), [
    [22, 334],
    [48, 190],
    [66, 118],
    [98, 102],
    [130, 118],
    [150, 200],
    [178, 334],
  ]);
  oval(c, '#d6bb92', 100, 98, 27, 29);
  oval(c, '#1a1411', 110, 92, 4);
  blob(c, '#f0e2c0', [
    [82, 112],
    [124, 106],
    [134, 128],
    [104, 176],
    [84, 140],
  ]);
  blob(c, '#33291f', [
    [60, 82],
    [86, 50],
    [92, 4],
    [122, 46],
    [146, 80],
    [100, 74],
  ]);
  line(c, '#4a3b2c', 17, [
    [126, 156],
    [186, 176],
  ]);
  line(c, '#1a1411', 4, [
    [190, 172],
    [190, 200],
  ]);
  oval(c, 'rgba(255, 236, 170, 0.5)', 190, 218, 38);
  oval(c, '#fff3c4', 190, 218, 15, 19);
}

export function lamp(c: Ctx) {
  const halo = c.createRadialGradient(75, 75, 0, 75, 75, 74);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.95)');
  halo.addColorStop(1, 'rgba(255, 232, 170, 0)');
  c.fillStyle = halo;
  c.fillRect(0, 0, 150, 150);
}
