import type { Ctx, Painter } from '../street-atlas';

type Opening = readonly [x: number, sill: number, width: number, height: number, kind?: 'dark' | 'door'];

function arched(c: Ctx, x: number, foot: number, w: number, h: number) {
  const r = w / 2;
  c.beginPath();
  c.moveTo(x - r, foot);
  c.lineTo(x - r, foot - h + r);
  c.arc(x, foot - h + r, r, Math.PI, 0);
  c.lineTo(x + r, foot);
  c.fill();
}

/** Brown sandstone in rough blocks, with a darker band wherever somebody ran out of the other. */
export const sandstone =
  (wide: number, tall: number, openings: readonly Opening[]): Painter =>
  (ctx, glow, w, h) => {
    const m = w / wide;
    ctx.fillStyle = '#6f4334';
    ctx.fillRect(0, 0, w, h);
    const courses = Math.round(tall / 0.8);
    for (let row = 0; row < courses; row++)
      for (let i = -1; i < wide / 1.7; i++) {
        const luck = (row * 7 + i * 13 + ((row * i) % 5) * 3 + 40) % 9;
        const shade = [0.9, 1, 0.82, 0.96, 1.08, 0.86, 1.03, 0.78, 0.99][luck];
        const [r, g, b] = row % 7 === 5 ? [132, 74, 56] : [196, 143, 108];
        ctx.fillStyle = `rgb(${r * shade}, ${g * shade}, ${b * shade})`;
        ctx.fillRect((i + (row % 2) / 2) * 1.7 * m + 1, (row / courses) * h + 1, 1.7 * m - 1.5, h / courses - 1.5);
      }
    const flood = glow.createLinearGradient(0, h, 0, h - 30 * m);
    flood.addColorStop(0, '#a4683c');
    flood.addColorStop(0.45, '#6a4230');
    flood.addColorStop(1, '#34262c');
    glow.fillStyle = flood;
    glow.fillRect(0, 0, w, h);
    for (const [x, sill, width, height, kind] of openings) {
      const [cx, foot] = [x * m, h - sill * m];
      for (const [c, tone] of [
        [ctx, '#7c3f2e'],
        [glow, '#5a2e22'],
      ] as const) {
        c.fillStyle = tone;
        arched(c, cx, foot, (width + 0.9) * m, (height + 0.45) * m);
      }
      for (const c of [ctx, glow]) {
        c.fillStyle = kind === 'door' ? '#2c1710' : kind === 'dark' ? '#141b2a' : c === ctx ? '#ffd58a' : '#f0b058';
        arched(c, cx, foot, width * m, height * m);
        c.fillStyle = '#2a1712';
        if (width > 1.2) c.fillRect(cx - 0.09 * m, foot - height * m, 0.18 * m, height * m);
        for (let y = 1.5; y < height - 0.8; y += 1.5)
          c.fillRect(cx - (width / 2) * m, foot - y * m, width * m, 0.14 * m);
      }
    }
  };

/** A dial, and the hour the makers would have liked it to be. */
export const dial: Painter = (ctx, glow, w, h) => {
  const r = Math.min(w, h) / 2;
  for (const c of [ctx, glow]) {
    c.fillStyle = '#2a1712';
    c.fillRect(0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    for (const [size, tone] of [
      [0.98, '#d9a648'],
      [0.91, '#fff3cf'],
    ] as const) {
      c.fillStyle = tone;
      c.beginPath();
      c.arc(0, 0, r * size, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = '#1c1512';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 ${r * 0.27}px Georgia, serif`;
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((hour, i) => {
      const angle = (i / 12) * Math.PI * 2;
      c.save();
      c.rotate(angle);
      c.fillText(hour, 0, -r * 0.73);
      c.restore();
    });
    c.restore();
  }
};
