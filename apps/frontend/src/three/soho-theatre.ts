import * as THREE from 'three';
import { feltHat, placard } from './court-finds';
import { bulb, clerk, darker, peg, WHOLE } from './court-kit';
import type { Rng } from './district-look';
import { beam, DISC, FINE_RING, ledge } from './front-shapes';
import { BALL, LEAF, PEA } from './goods-shapes';
import type { Profile } from './lathe';
import { coat } from './market-trades';
import type { UvRect } from './mesh-batch';
import { limb } from './stagecraft/bank-limb';
import type { Ctx, Painter, StreetAtlas } from './street-atlas';
import { bevelled, turned } from './street-furniture';
import { lit, type Point, type Shade, type StreetKit, shade } from './street-kit';
import { FRONTAGE } from './street-plan';
import { hangingSign, phoneBox } from './street-props';
import { lettering } from './street-shops';
import { CORNER } from './street-site';

const [BRASS, GILT, PAINT, PLUSH] = [0xd8b04f, 0xd3a857, 0x5e1a26, 0x8c1626];
const BULB_WARM = lit(0xffd27a, 2.3);
const STAR = '★ ★ ★ ★ ★';

const poster =
  (
    title: string,
    [back, ink]: readonly [string, string],
    [first, second]: readonly [string, string],
    draw: (ctx: Ctx, w: number, h: number) => void
  ): Painter =>
  (ctx, glow, w, h) => {
    for (const target of [ctx, glow]) {
      target.save();
      if (target === glow) target.globalAlpha = 0.5;
      const wash = target.createLinearGradient(0, 0, 0, h);
      wash.addColorStop(0, back);
      wash.addColorStop(1, '#120c14');
      target.fillStyle = back;
      target.fillRect(0, 0, w, h);
      target.globalAlpha *= 0.55;
      target.fillStyle = wash;
      target.fillRect(0, 0, w, h);
      target.globalAlpha = target === glow ? 0.5 : 1;
      target.fillStyle = ink;
      target.strokeStyle = ink;
      draw(target, w, h);
      target.fillStyle = ink;
      lettering(target, title, w / 2, h * 0.74, w * 0.88, h * 0.105);
      target.fillRect(w * 0.14, h * 0.805, w * 0.72, 2);
      lettering(target, first, w / 2, h * 0.845, w * 0.84, h * 0.04);
      lettering(target, second, w / 2, h * 0.895, w * 0.84, h * 0.034);
      lettering(target, STAR, w / 2, h * 0.948, w * 0.5, h * 0.03);
      target.lineWidth = 3;
      target.strokeStyle = ink;
      target.strokeRect(9, 9, w - 18, h - 18);
      target.restore();
    }
  };

const hat = (ctx: Ctx, w: number, h: number) => {
  const crown = () => {
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.44);
    ctx.bezierCurveTo(w * 0.29, h * 0.24, w * 0.36, h * 0.17, w * 0.44, h * 0.19);
    ctx.quadraticCurveTo(w * 0.5, h * 0.225, w * 0.56, h * 0.19);
    ctx.bezierCurveTo(w * 0.64, h * 0.17, w * 0.71, h * 0.24, w * 0.7, h * 0.44);
    ctx.fill();
  };
  crown();
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.455, w * 0.38, h * 0.036, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a0b12';
  ctx.beginPath();
  ctx.moveTo(w * 0.297, h * 0.385);
  ctx.quadraticCurveTo(w / 2, h * 0.42, w * 0.703, h * 0.385);
  ctx.lineTo(w * 0.702, h * 0.43);
  ctx.quadraticCurveTo(w / 2, h * 0.462, w * 0.298, h * 0.43);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(w * (0.5 + side * 0.085), h * 0.555, w * 0.045, h * 0.018, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe7b0';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(w * (0.5 + side * 0.085) + 5, h * 0.555, w * 0.012, 0, Math.PI * 2);
    ctx.fill();
  }
};

const cross = (ctx: Ctx, w: number, h: number) => {
  ctx.lineWidth = 3;
  ctx.globalAlpha *= 0.55;
  for (const [x0, y0, x1, y1] of [
    [0, 0.12, 1, 0.3],
    [0, 0.52, 1, 0.42],
    [0.2, 0.04, 0.34, 0.66],
    [0.78, 0.04, 0.6, 0.66],
    [0, 0.33, 0.6, 0.66],
  ]) {
    ctx.beginPath();
    ctx.moveTo(w * x0, h * y0);
    ctx.lineTo(w * x1, h * y1);
    ctx.stroke();
  }
  ctx.globalAlpha /= 0.55;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#ffcb4d';
  ctx.lineWidth = w * 0.1;
  for (const [x0, x1] of [
    [0.28, 0.72],
    [0.73, 0.27],
  ]) {
    ctx.beginPath();
    ctx.moveTo(w * x0, h * 0.17);
    ctx.lineTo(w * x1, h * 0.54);
    ctx.stroke();
  }
};

const footsteps = (ctx: Ctx, w: number, h: number) => {
  for (let i = 0; i < 7; i++) {
    const side = i % 2 ? 1 : -1;
    ctx.save();
    ctx.translate(w * (0.5 + side * 0.09 + Math.sin(i * 0.7) * 0.16), h * (0.62 - i * 0.082));
    ctx.rotate(Math.cos(i * 0.7) * 0.32 + side * 0.12);
    const size = w * (0.062 - i * 0.0052);
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.9, size * 0.62, size * 1.05, 0, 0, Math.PI * 2);
    ctx.ellipse(0, size * 0.9, size * 0.46, size * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
};

const marquee: Painter = (ctx, glow, w, h) => {
  for (const target of [ctx, glow]) {
    target.fillStyle = target === glow ? '#8d7a52' : '#fdf0cd';
    target.fillRect(0, 0, w, h);
    target.fillStyle = 'rgba(70, 40, 24, 0.4)';
    for (const y of [0.1, 0.545, 0.6, 0.93]) target.fillRect(0, h * y, w, 2);
    for (let x = 0; x < w; x += w / 6) target.fillRect(x, 0, 2, h);
    target.fillStyle = target === glow ? '#5a0a16' : '#a01529';
    lettering(target, 'WHODUNNIT?', w / 2, h * 0.33, w * 0.62, h * 0.42);
    target.fillStyle = target === glow ? '#120c10' : '#1c1418';
    lettering(target, 'LAST 24 NIGHTS · NOBODY KNOWS', w / 2, h * 0.765, w * 0.86, h * 0.24);
  }
};

const stage: Painter = (ctx, glow, w, h) => {
  for (const target of [ctx, glow]) {
    target.fillStyle = '#1a0a10';
    target.fillRect(0, 0, w, h);
    const [l, r, top, floor] = [w * 0.17, w * 0.83, h * 0.16, h * 0.62];
    for (let i = 0; i < 22; i++) {
      const x = l + ((r - l) * i) / 22;
      const fold = target.createLinearGradient(x, 0, x + (r - l) / 22, 0);
      fold.addColorStop(0, '#5a0c18');
      fold.addColorStop(0.5, '#c42a38');
      fold.addColorStop(1, '#5a0c18');
      target.fillStyle = fold;
      target.fillRect(x, top, (r - l) / 22 + 1, floor - top);
    }
    const light = target.createLinearGradient(0, floor, 0, top);
    light.addColorStop(0, 'rgba(255, 214, 130, 0.75)');
    light.addColorStop(0.7, 'rgba(255, 200, 120, 0)');
    target.fillStyle = light;
    target.fillRect(l, top, r - l, floor - top);
    target.fillStyle = '#c79a45';
    target.fillRect(l - 14, top - 16, r - l + 28, 16);
    for (const x of [l - 14, r]) target.fillRect(x, top - 16, 14, floor - top + 16);
    target.fillStyle = '#7a4a24';
    target.fillRect(l - 14, floor, r - l + 28, 9);
    target.fillStyle = '#0e070c';
    for (let row = 0; row < 4; row++) {
      const y = floor + 16 + row * h * 0.085;
      const each = w * (0.052 + row * 0.012);
      for (let i = -1; i < w / each + 1; i++) {
        const x = (i + (row % 2) * 0.5) * each;
        target.beginPath();
        target.arc(x, y, each * 0.24, 0, Math.PI * 2);
        target.fill();
        target.fillRect(x - each * 0.4, y + each * 0.2, each * 0.8, h);
      }
      target.fillStyle = ['#150a10', '#1c0c14', '#240f18', '#2c121c'][row];
    }
  }
};

const plate =
  (lines: readonly string[], [paint, letters]: readonly [string, string], bright = 0.6): Painter =>
  (ctx, glow, w, h) => {
    ctx.fillStyle = paint;
    ctx.fillRect(0, 0, w, h);
    for (const target of [ctx, glow]) {
      target.save();
      if (target === glow) target.globalAlpha = bright;
      target.strokeStyle = letters;
      target.lineWidth = 3;
      target.strokeRect(6, 6, w - 12, h - 12);
      target.fillStyle = letters;
      const each = (h - 20) / lines.length;
      for (const [i, line] of lines.entries())
        lettering(target, line, w / 2, 10 + each * (i + 0.5), w * 0.86, each * (i ? 0.52 : 0.72));
      target.restore();
    }
  };

export const theatreSigns = (atlas: StreetAtlas) => ({
  posters: [
    atlas.cell(
      'poster-a',
      270,
      400,
      poster('THE HAT', ['#c8213c', '#ffe7b0'], ['A MYSTERY IN THREE ACTS', 'and one cloakroom'], hat)
    ),
    atlas.cell(
      'poster-b',
      270,
      400,
      poster('X MARKS', ['#17346e', '#9fe6ff'], ['THE STOP', '“We were just behind him”'], cross)
    ),
    atlas.cell(
      'poster-c',
      270,
      400,
      poster('FOOTSTEPS', ['#2a2438', '#ffe07a'], ['THE MUSICAL', 'performed entirely on tiptoe'], footsteps)
    ),
  ],
  stage: atlas.cell('stage', 330, 300, stage),
  soldOut: atlas.cell(
    'sold-out',
    230,
    150,
    plate(['HOUSE FULL', 'except seat X13,', 'which is never there'], ['#1c1a26', '#ffd98a'])
  ),
  fare: atlas.cell(
    'fare-wanted',
    230,
    150,
    plate(['TRAIN FARE', 'NEEDED. QUICKLY.', 'Any line. No questions.'], ['#c9a877', '#3a2618'], 0.3)
  ),
  hats: atlas.cell(
    'cloakroom-note',
    230,
    104,
    plate(['ALL HATS LOOK', 'the same to us. Sorry.'], ['#f3e8cf', '#4a1420'], 0.2)
  ),
  marquee: atlas.cell('marquee', 900, 132, marquee),
  boxOffice: atlas.cell('box-office', 300, 62, plate(['BOX OFFICE'], ['#3a0d16', '#ffd98a'])),
  cloakroom: atlas.cell('cloakroom', 300, 62, plate(['CLOAKROOM'], ['#3a0d16', '#ffd98a'])),
});

type Signs = ReturnType<typeof theatreSigns>;

const STANCHION: Profile = [
  [0.17, 0],
  [0.176, 0.012],
  [0.16, 0.03],
  [0.06, 0.05],
  [0.032, 0.075],
  [0.023, 0.1],
  [0.022, 0.86],
  [0.034, 0.875],
  [0.034, 0.915],
  [0.024, 0.925],
  [0.03, 0.95],
  [0.022, 0.97],
  [0.001, 1.0],
];
const KNOB_TOP = new THREE.SphereGeometry(1, 20, 14);
const [POSTS, APART] = [5, 1.8];
const ROPE = limb(
  [
    [0, 0.88, 0.07, 0.024],
    [0, 0.78, 0.3, 0.027],
    [0, 0.65, APART / 2, 0.029],
    [0, 0.78, APART - 0.3, 0.027],
    [0, 0.88, APART - 0.07, 0.024],
  ],
  { sides: 8, steps: 18 }
);

function ropes(kit: StreetKit) {
  for (const x of [-1.42, 1.42])
    for (let i = 0; i < POSTS; i++) {
      const z = (i - (POSTS - 1) / 2) * APART;
      if (!kit.fine) {
        kit.post('solid', BRASS, [x, 0, z], 0.045, 1);
        if (i) {
          kit.rod('solid', PLUSH, [x, 0.9, z], [x, 0.68, z - APART / 2], 0.03);
          kit.rod('solid', PLUSH, [x, 0.68, z - APART / 2], [x, 0.9, z - APART], 0.03);
        }
        continue;
      }
      kit.shape(turned('stanchion', STANCHION, 22), 'iron', BRASS, [x, 0, z], WHOLE);
      kit.shape(KNOB_TOP, 'iron', BRASS, [x, 1.015, z], [0.057, 0.057, 0.057]);
      if (!i) continue;
      kit.shape(ROPE, 'solid', PLUSH, [x, 0, z - APART], WHOLE);
      for (const end of [z - 0.06, z - APART + 0.06])
        kit.shape(BALL, 'iron', BRASS, [x, 0.885, end], [0.032, 0.032, 0.036]);
    }
}

const RED = shade(0x6d1422);
const [FOYER_X, DEEP, CEILING] = [4.8, 5.4, 4.5];
const [STEPS, RISE, TREAD] = [7, 0.17, 0.27];
const LANDING = 0.1 + STEPS * RISE;
const STAIR_FOOT = -2.2;

function hall(kit: StreetKit) {
  const [l, r, back] = [-FOYER_X + 0.03, FOYER_X - 0.03, -DEEP];
  const tile = 0.8;
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 7; j++)
      kit.sheet(
        'ware',
        (i + j) % 2 ? 0xcdbf9f : 0x2b2024,
        [-FOYER_X + i * tile, 0.1, -j * tile],
        [tile, 0, 0],
        [0, 0, -tile]
      );
  kit.sheet('ware', 0x7d1424, [-0.8, 0.112, 0], [1.6, 0, 0], [0, 0, STAIR_FOOT]);
  for (const x of [-0.8, 0.74]) kit.sheet('ware', 0xb08a3c, [x, 0.116, 0], [0.06, 0, 0], [0, 0, STAIR_FOOT]);
  kit.sheet('ware', 0xb8a384, [l, CEILING, back], [r - l, 0, 0], [0, 0, DEEP]);

  const side = (from: Point, [dx, dz]: readonly [number, number], long: number) => {
    const run = (at: number, y: number, w: number, h: number, colour: Shade) =>
      kit.sheet('ware', colour, [from[0] + dx * at, y, from[2] + dz * at], [dx * w, 0, dz * w], [0, h, 0]);
    run(0, 0.1, long, 1, 0x3a1a16);
    const stripes = Math.round(long / 0.3);
    for (let i = 0; i < stripes; i++)
      run((i * long) / stripes, 1.1, long / stripes, CEILING - 1.1, i % 2 ? RED : darker(RED, 0.82));
  };
  side([l, 0, 0], [0, -1], DEEP);
  side([r, 0, back], [0, 1], DEEP);
  side([l, 0, back], [1, 0], r - l);
  const rail = (y: number, h: number, out: number, colour: Shade) => {
    for (const x of [l + out / 2, r - out / 2]) kit.slab('ware', colour, [x, y, back / 2], [out, h, DEEP]);
    kit.slab('ware', colour, [0, y, back + out / 2], [r - l, h, out]);
  };
  rail(1.12, 0.07, 0.06, 0xb08a3c);
  rail(0.2, 0.2, 0.04, 0x2a1210);
  rail(CEILING - 0.18, 0.1, 0.16, 0xb08a3c);
  rail(CEILING - 0.06, 0.12, 0.3, 0xcdb98e);
}

const BALUSTER: Profile = [
  [0.035, 0],
  [0.035, 0.05],
  [0.02, 0.09],
  [0.034, 0.24],
  [0.018, 0.42],
  [0.024, 0.62],
  [0.034, 0.68],
];

function stairs(kit: StreetKit, picture: UvRect) {
  const wide = 2.7;
  for (let i = 0; i < STEPS; i++) {
    const [top, z] = [0.1 + (i + 1) * RISE, STAIR_FOOT - i * TREAD];
    kit.slab('ware', 0xcdbf9f, [0, top - RISE / 2, z - TREAD / 2], [wide, RISE, TREAD]);
    kit.slab('ware', 0xddd0b2, [0, top - 0.014, z + 0.015], [wide + 0.04, 0.028, 0.05]);
    kit.sheet('ware', 0x7d1424, [-0.7, top + 0.004, z + 0.042], [1.4, 0, 0], [0, 0, -TREAD]);
    kit.sheet('ware', 0x65101d, [-0.7, top - RISE, z + 0.044], [1.4, 0, 0], [0, RISE + 0.004, 0]);
    kit.rod('ware', BRASS, [-0.76, top - RISE + 0.012, z + 0.05], [0.76, top - RISE + 0.012, z + 0.05], 0.009);
    for (const x of [-wide / 2 + 0.07, wide / 2 - 0.07])
      kit.shape(turned('baluster', BALUSTER, 10), 'ware', 0xb08a3c, [x, top, z - TREAD / 2], WHOLE);
  }
  const end = STAIR_FOOT - STEPS * TREAD;
  kit.slab('ware', 0xcdbf9f, [0, LANDING / 2, (end - DEEP) / 2], [wide, LANDING, DEEP + end]);
  for (const x of [-wide / 2 + 0.07, wide / 2 - 0.07]) {
    kit.shape(
      limb(
        [
          [x, 0.98, STAIR_FOOT + 0.14, 0.03],
          [x, 1.0, STAIR_FOOT + 0.02, 0.038],
          [x, 0.1 + RISE + 0.72, STAIR_FOOT - 0.2, 0.038],
          [x, LANDING + 0.72, end + 0.05, 0.038],
          [x, LANDING + 0.76, end - 0.2, 0.038],
        ],
        { sides: 8, steps: 20 }
      ),
      'ware',
      0x6b3a1c,
      [0, 0, 0],
      WHOLE
    );
    kit.shape(bevelled(0.17, 1.06, 0.17, 0.02), 'ware', 0x6b3a1c, [x, 0.63, STAIR_FOOT + 0.14], WHOLE);
    kit.shape(BALL, 'glow', lit(0xffe0a8, 1.7), [x, 1.31, STAIR_FOOT + 0.14], [0.13, 0.13, 0.13]);
    kit.shape(FINE_RING, 'ware', BRASS, [x, 1.19, STAIR_FOOT + 0.14], [0.07, 0.07, 0.2], [Math.PI / 2, 0, 0]);
  }

  const [half, head] = [1.12, LANDING + 2.45];
  const wall = -DEEP + 0.03;
  kit.pane(picture, 0, LANDING, wall, half * 2, head - LANDING);
  for (const x of [-1, 1]) {
    kit.slab('ware', 0xb08a3c, [x * (half + 0.09), (LANDING + head) / 2, wall], [0.18, head - LANDING, 0.16]);
    for (let i = 0; i < 6; i++) {
      const at = x * (half - 0.05 - i * 0.085);
      const gather = Math.max(0, i - 1) * 0.055;
      kit.shape(
        limb(
          [
            [at, head, wall + 0.1, 0.05],
            [at, LANDING + 1.5, wall + 0.11, 0.05],
            [at + x * gather, LANDING + 0.95, wall + 0.12, 0.034],
            [at + x * gather * 0.8, LANDING + 0.5, wall + 0.11, 0.046],
            [at + x * gather * 0.5, LANDING + 0.01, wall + 0.11, 0.055],
          ],
          { sides: 7, steps: 12 }
        ),
        'ware',
        i % 2 ? 0x7d1424 : 0x94192c,
        [0, 0, 0],
        WHOLE
      );
    }
    kit.slab('ware', BRASS, [x * (half - 0.02), LANDING + 0.95, wall + 0.16], [0.26, 0.035, 0.05], [0, 0, x * 0.25]);
  }
  kit.slab('ware', 0xb08a3c, [0, head + 0.08, wall], [half * 2 + 0.36, 0.2, 0.2]);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.74;
    kit.shape(
      limb(
        [
          [x - 0.37, head, wall + 0.16, 0.03],
          [x - 0.2, head - 0.16, wall + 0.2, 0.08],
          [x, head - 0.23, wall + 0.21, 0.1],
          [x + 0.2, head - 0.16, wall + 0.2, 0.08],
          [x + 0.37, head, wall + 0.16, 0.03],
        ],
        { sides: 8, steps: 12 }
      ),
      'ware',
      0x94192c,
      [0, 0, 0],
      WHOLE
    );
  }
}

function chandelier(kit: StreetKit, [x, y, z]: Point) {
  kit.rod('ware', BRASS, [x, y, z], [x, CEILING, z], 0.018);
  for (const [r, at, count] of [
    [0.62, 0, 12],
    [0.38, 0.24, 8],
  ]) {
    kit.shape(FINE_RING, 'ware', BRASS, [x, y + at, z], [r, r, r * 0.35], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const [cx, cz] = [x + Math.cos(angle) * r, z + Math.sin(angle) * r];
      kit.rod('ware', 0xf4ecd8, [cx, y + at + 0.02, cz], [cx, y + at + 0.12, cz], 0.012);
      kit.shape(PEA, 'glow', lit(0xffe2ac, 2), [cx, y + at + 0.15, cz], [0.02, 0.036, 0.02]);
      for (const [low, size] of [
        [0.07, 0.022],
        [0.13, 0.017],
      ])
        kit.shape(PEA, 'ware', 0xfdf6e4, [cx, y + at - low, cz], [size, size * 1.5, size]);
      if (i % 2 === 0) kit.rod('ware', BRASS, [cx, y + at, cz], [x, y + 0.5, z], 0.007);
    }
  }
  kit.shape(BALL, 'ware', BRASS, [x, y + 0.5, z], [0.07, 0.09, 0.07]);
  kit.shape(BALL, 'ware', 0xfdf6e4, [x, y - 0.1, z], [0.07, 0.09, 0.07]);
}

const JAR_OF_PALM: Profile = [
  [0.16, 0],
  [0.2, 0.02],
  [0.26, 0.2],
  [0.27, 0.34],
  [0.23, 0.44],
  [0.25, 0.47],
  [0.22, 0.48],
  [0.001, 0.44],
];

function palm(kit: StreetKit, [x, y, z]: Point) {
  kit.shape(turned('foyer pot', JAR_OF_PALM, 20), 'ware', 0x2f5a66, [x, y, z], WHOLE);
  kit.shape(FINE_RING, 'ware', BRASS, [x, y + 0.34, z], [0.272, 0.272, 0.12], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 13; i++) {
    const [turn, lift] = [i * 2.4, 0.35 + (i % 4) * 0.27];
    const [dx, dz] = [Math.sin(turn), Math.cos(turn)];
    const high = y + 0.62 + lift * 0.55;
    kit.rod('ware', 0x4a6b34, [x, y + 0.42, z], [x + dx * 0.1, high, z + dz * 0.1], 0.008);
    const frond = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(0.55 - lift, turn, 0, 'YXZ'))
      .setPosition(x + dx * 0.08, high - 0.02, z + dz * 0.08);
    kit.within(frond, () =>
      kit.shape(LEAF, 'ware', i % 2 ? 0x4f7a3a : 0x3d6630, [0, 0, 0], [0.42, 0.5, 0.62 + (i % 3) * 0.12])
    );
  }
}

function boxOffice(kit: StreetKit, signs: Signs) {
  const [wood, front] = [0x6b3018, -1.75];
  const [l, r] = [2.55, FOYER_X];
  const [mid, w] = [(l + r) / 2, r - l];
  kit.slab('ware', wood, [mid, 0.62, front - 0.05], [w, 1.04, 0.1]);
  for (const x of [l + 0.42, mid, r - 0.42])
    kit.shape(bevelled(0.56, 0.7, 0.03, 0.012), 'ware', darker(wood, 0.74), [x, 0.62, front + 0.008], WHOLE);
  kit.shape(bevelled(w + 0.06, 0.06, 0.42, 0.014), 'ware', darker(wood, 1.25), [mid, 1.17, front - 0.06], WHOLE);
  kit.slab('ware', wood, [mid, 2.62, front - 0.05], [w, 0.5, 0.12]);
  for (const x of [l + 0.09, r - 0.09]) kit.slab('ware', wood, [x, 1.79, front - 0.05], [0.18, 1.2, 0.12]);
  kit.slab('ware', darker(wood, 0.5), [l + 0.04, 1.3, front - 0.75], [0.08, 2.4, 1.3]);
  kit.slab('ware', 0xc9a86a, [mid, 1.75, front - 1.3], [w, 1.4, 0.04]);
  kit.pane(signs.boxOffice, mid, 2.47, front + 0.016, 1.5, 0.31);
  for (let i = 0; i <= 14; i++) {
    const x = l + 0.18 + (i * (w - 0.36)) / 14;
    if (Math.abs(x - mid) > 0.3) kit.rod('ware', BRASS, [x, 1.2, front - 0.04], [x, 2.36, front - 0.04], 0.009);
  }
  kit.rod('ware', BRASS, [l + 0.18, 1.78, front - 0.035], [mid - 0.32, 1.78, front - 0.035], 0.009);
  kit.rod('ware', BRASS, [mid + 0.32, 1.78, front - 0.035], [r - 0.18, 1.78, front - 0.035], 0.009);
  clerk(
    kit,
    {
      skin: 0xd9a582,
      hair: 0x9a4a26,
      hairstyle: 'bob',
      cut: 'jacket',
      coat: 0x2f5a52,
      legs: 0x2a2c33,
      shoes: 0x1c1b1e,
      shirt: 0xf4efe4,
    },
    {
      hips: 0.92,
      lean: 0.12,
      glance: -0.12,
      feet: [
        [0.1, 0.08, 0.02],
        [-0.1, 0.08, -0.02],
      ],
      hands: [
        [0.2, 1.24, 0.42],
        [-0.17, 1.24, 0.4],
      ],
    },
    [mid, 0.12, front - 0.62]
  );
  for (const [i, x] of [-0.62, -0.5, 0.52].entries()) {
    kit.shape(DISC, 'ware', [0xe8b84a, 0x7fb0a4, 0xd98a78][i], [mid + x, 1.275, front + 0.041], [0.07, 0.07, 1]);
    kit.rod(
      'ware',
      [0xe8b84a, 0x7fb0a4, 0xd98a78][i],
      [mid + x, 1.275, front - 0.02],
      [mid + x, 1.275, front + 0.04],
      0.07
    );
  }
  kit.within(new THREE.Matrix4().makeRotationX(-0.16).setPosition(mid + 0.05, 1.2, front + 0.12), () =>
    kit.at(0.72, 0, 0, -0.2, () => {
      kit.slab('ware', 0x3a2618, [0, 0.13, -0.008], [0.42, 0.28, 0.014]);
      kit.pane(signs.soldOut, 0, 0, 0.001, 0.4, 0.26);
    })
  );
}

function cloakroom(kit: StreetKit, signs: Signs) {
  const [wood, front] = [0x6b3018, -1.75];
  const [l, r] = [-FOYER_X, -2.55];
  const [mid, w] = [(l + r) / 2, r - l];
  kit.slab('ware', wood, [mid, 0.56, front - 0.05], [w, 0.92, 0.1]);
  for (const x of [l + 0.42, mid, r - 0.42])
    kit.shape(bevelled(0.56, 0.62, 0.03, 0.012), 'ware', darker(wood, 0.74), [x, 0.56, front + 0.008], WHOLE);
  kit.shape(bevelled(w + 0.06, 0.06, 0.5, 0.014), 'ware', darker(wood, 1.25), [mid, 1.05, front - 0.12], WHOLE);
  kit.slab('ware', wood, [mid, 2.62, front - 0.05], [w, 0.5, 0.12]);
  kit.slab('ware', wood, [r - 0.07, 1.4, front - 0.05], [0.14, 2.6, 0.14]);
  kit.pane(signs.cloakroom, mid, 2.47, front + 0.016, 1.5, 0.31);
  kit.slab('ware', darker(wood, 0.9), [mid, 2.02, front - 1.2], [w, 0.04, 0.4]);
  kit.rod('ware', BRASS, [l, 1.86, front - 1.12], [r, 1.86, front - 1.12], 0.016);
  const cloths = [0x2c3347, 0x8a7a5c, 0x7c2329, 0x3d4a3f, 0x6b5136, 0x23222a, 0x5a4a6a, 0x9b8f7c];
  const felts = [0x24212a, 0x5b4433, 0x33445c, 0x24212a, 0x24212a];
  for (const [i, colour] of cloths.entries())
    coat(kit, [l + 0.3 + i * 0.235, 1.84, front - 1.12], 0.2 + (i % 3) * 0.14, 0.98, shade(colour), 'ware');
  for (const [i, felt] of felts.entries())
    feltHat(kit, [l + 0.36 + i * 0.4, 2.045, front - 1.2], i * 0.7, felt, i === 1 ? 0xd9a441 : 0x8c1f26, 'ware');
  kit.at(mid + 0.45, 1.082, front + 0.02, 0.16, () => {
    kit.slab('ware', 0x3a2618, [0, 0.1, -0.012], [0.42, 0.2, 0.014], [-0.16, 0, 0]);
    kit.within(new THREE.Matrix4().makeRotationX(-0.16), () => kit.pane(signs.hats, 0, 0.012, 0.001, 0.4, 0.18));
  });
  kit.shape(BALL, 'ware', BRASS, [mid - 0.3, 1.085, front + 0.02], [0.05, 0.036, 0.05]);
  kit.shape(PEA, 'ware', BRASS, [mid - 0.3, 1.125, front + 0.02], [0.009, 0.009, 0.009]);
}

function sconces(kit: StreetKit) {
  for (const side of [-1, 1])
    for (const z of [-0.8, -3.9]) {
      const x = side * (FOYER_X - 0.02);
      kit.shape(bevelled(0.03, 0.34, 0.1, 0.01), 'ware', BRASS, [x, 2.1, z], WHOLE);
      for (const dz of [-0.13, 0.13]) {
        kit.rod('ware', BRASS, [x, 2.02, z], [x - side * 0.13, 2.06, z + dz], 0.009);
        kit.rod('ware', 0xf4ecd8, [x - side * 0.13, 2.06, z + dz], [x - side * 0.13, 2.17, z + dz], 0.014);
        kit.shape(PEA, 'glow', lit(0xffe2ac, 2), [x - side * 0.13, 2.21, z + dz], [0.02, 0.036, 0.02]);
      }
    }
}

const [DOOR, HEAD, LIGHT_TOP] = [1.2, 2.3, 3.06];

function doors(kit: StreetKit) {
  const half = FOYER_X;
  kit.shape(bevelled(half * 2 + 0.3, 0.1, 0.62, 0.012), 'solid', 0xb3a68e, [0, 0.05, 0.22], WHOLE);
  for (const [y, h, out] of [
    [HEAD + 0.07, 0.14, 0.18],
    [LIGHT_TOP + 0.05, 0.14, 0.2],
  ])
    kit.shape(bevelled(half * 2 + 0.2, h, out, 0.016), 'solid', PAINT, [0, y, out / 2 - 0.03], WHOLE);
  for (const x of [-half, -3 * DOOR, -DOOR, DOOR, 3 * DOOR, half])
    kit.shape(bevelled(0.16, LIGHT_TOP, 0.18, 0.016), 'solid', PAINT, [x, LIGHT_TOP / 2, 0.06], WHOLE);
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5 - 4) * DOOR;
    const meet = i % 2 ? 1 : -1;
    const [l, r] = [x - DOOR / 2 + (meet > 0 ? 0.08 : 0.004), x + DOOR / 2 - (meet > 0 ? 0.004 : 0.08)];
    const bar = (x0: number, y0: number, x1: number, y1: number, deep = 0.055) =>
      kit.shape(
        bevelled(x1 - x0, y1 - y0, deep, 0.008),
        'solid',
        darker(PAINT, 1.25),
        [(x0 + x1) / 2, (y0 + y1) / 2, 0.03],
        WHOLE
      );
    bar(l, 0.1, l + 0.09, HEAD);
    bar(r - 0.09, 0.1, r, HEAD);
    bar(l, HEAD - 0.12, r, HEAD);
    bar(l, 0.1, r, 0.38);
    kit.shape(bevelled(r - l - 0.1, 0.2, 0.01, 0.004), 'iron', BRASS, [(l + r) / 2, 0.23, 0.062], WHOLE);
    kit.sheet('glass', 0xffffff, [l + 0.09, 0.38, 0.03], [r - l - 0.18, 0, 0], [0, HEAD - 0.5, 0]);
    kit.sheet('glass', 0xffffff, [l, HEAD + 0.14, 0.03], [r - l, 0, 0], [0, LIGHT_TOP - HEAD - 0.16, 0]);
    kit.slab('solid', darker(PAINT, 1.2), [x, (HEAD + LIGHT_TOP) / 2 + 0.06, 0.03], [0.04, 0.62, 0.04]);
    const pull = meet > 0 ? r - 0.045 : l + 0.045;
    kit.rod('iron', BRASS, [pull, 0.86, 0.12], [pull, 1.5, 0.12], 0.017);
    for (const y of [0.86, 1.5]) {
      kit.shape(BALL, 'iron', BRASS, [pull, y, 0.12], [0.025, 0.025, 0.025]);
      kit.rod('iron', BRASS, [pull, y + (y < 1 ? 0.06 : -0.06), 0.05], [pull, y + (y < 1 ? 0.06 : -0.06), 0.12], 0.012);
    }
  }
}

function canopyFront(kit: StreetKit, sign: UvRect) {
  const [w, out, low, high] = [12, 3.1, 3.3, 4.8];
  const near = kit.fine;
  kit.slab('solid', 0x4a101c, [0, (low + high) / 2 + 0.05, out / 2], [w, high - low - 0.1, out]);
  kit.pane(sign, 0, low + 0.18, out + 0.012, w - 0.5, high - low - 0.36);
  if (!near) {
    kit.slab('glow', lit(0xffdc9c, 1.1), [0, low - 0.01, out / 2], [w - 0.4, 0.03, out - 0.3]);
    kit.slab('solid', GILT, [0, high, out / 2], [w + 0.16, 0.1, out + 0.16]);
    return;
  }
  for (const y of [low + 0.05, high - 0.03]) {
    kit.shape(bevelled(w + 0.2, 0.13, 0.13, 0.03), 'solid', GILT, [0, y, out + 0.04], WHOLE);
    for (const side of [-1, 1])
      kit.shape(bevelled(0.13, 0.13, out, 0.03), 'solid', GILT, [side * (w / 2 + 0.04), y, out / 2], WHOLE);
  }
  for (const side of [-1, 1])
    kit.shape(
      bevelled(0.16, high - low, 0.16, 0.03),
      'solid',
      GILT,
      [side * (w / 2 + 0.03), (low + high) / 2, out + 0.03],
      WHOLE
    );
  const [across, deep] = [8, 2];
  const [cw, cd] = [w / across, out / deep];
  for (let i = 0; i < across; i++)
    for (let j = 0; j < deep; j++) {
      const [x, z] = [(i + 0.5 - across / 2) * cw, (j + 0.5) * cd];
      kit.sheet(
        'glow',
        lit(0xffce8a, 0.62),
        [x - cw / 2 + 0.09, low + 0.06, z - cd / 2 + 0.09],
        [cw - 0.18, 0, 0],
        [0, 0, cd - 0.18]
      );
      bulb(kit, (i + j) % 2 ? 'beat' : 'offbeat', BULB_WARM, [x, low - 0.03, z], 0.055, 0.12);
    }
  for (let i = 0; i <= across; i++)
    kit.shape(bevelled(0.18, 0.12, out, 0.02), 'solid', 0xb98f4a, [(i - across / 2) * cw, low + 0.01, out / 2], WHOLE);
  for (let j = 0; j <= deep; j++)
    kit.shape(bevelled(w, 0.12, 0.18, 0.02), 'solid', 0xb98f4a, [0, low + 0.008, j * cd], WHOLE);
}

export function bulbs(kit: StreetKit, half: number, bottom: number, top: number, z: number) {
  const [across, up] = [Math.round((half * 2) / 0.3), Math.round((top - bottom) / 0.3)];
  const spots: [number, number][] = [];
  for (let i = 0; i < across; i++) spots.push([half * ((2 * i) / across - 1), top]);
  for (let i = 0; i < up; i++) spots.push([half, top - (i / up) * (top - bottom)]);
  for (let i = 0; i < across; i++) spots.push([half * (1 - (2 * i) / across), bottom]);
  for (let i = 0; i < up; i++) spots.push([-half, bottom + (i / up) * (top - bottom)]);
  spots.forEach(([x, y], i) => bulb(kit, i % 2 ? 'beat' : 'offbeat', BULB_WARM, [x, y, z], 0.05));
}

function upperWindows(kit: StreetKit) {
  const stone = 0xb39a78;
  for (const x of [-3.6, 0, 3.6]) {
    const [l, r, y, t] = [x - 0.85, x + 0.85, 5.9, 10.4];
    beam(kit, 'solid', stone, [l - 0.25, y - 0.1, l, t + 0.25], 0, 0.22);
    beam(kit, 'solid', stone, [r, y - 0.1, r + 0.25, t + 0.25], 0, 0.22);
    ledge(kit, stone, [x, t, 0], [2.3, 0.3, 0.32]);
    ledge(kit, stone, [x, y - 0.3, 0], [2.4, 0.22, 0.34]);
    kit.room({ kind: 'home', room: [3.4, 5.4, 5, 0.3], panes: [3, 4], light: 1, drapes: 1 }, [x, y, 0.03], [1.7, 4.5]);
    for (const at of [l + 0.57, r - 0.57]) beam(kit, 'solid', PAINT, [at - 0.03, y, at + 0.03, t], 0.03, 0.05);
    for (const at of [7.02, 8.15, 9.28]) beam(kit, 'solid', PAINT, [l, at - 0.03, r, at + 0.03], 0.03, 0.045);
  }
}

function showcase(kit: StreetKit, picture: UvRect, x: number) {
  const [w, h, y] = [1.36, 2.02, 0.76];
  if (!kit.fine) {
    kit.box('solid', GILT, [x, y - 0.08, 0.06], [w + 0.16, h + 0.16, 0.08]);
    kit.pane(picture, x, y, 0.104, w, h);
    return;
  }
  kit.slab('solid', 0x1c1216, [x, y + h / 2, 0.03], [w + 0.04, h + 0.04, 0.06]);
  kit.pane(picture, x, y, 0.064, w, h);
  for (const side of [-1, 1]) {
    kit.shape(bevelled(0.1, h + 0.2, 0.13, 0.022), 'iron', GILT, [x + side * (w / 2 + 0.05), y + h / 2, 0.07], WHOLE);
    kit.shape(bevelled(w + 0.2, 0.1, 0.13, 0.022), 'iron', GILT, [x, y + h / 2 + side * (h / 2 + 0.05), 0.07], WHOLE);
  }
  const top = y + h + 0.24;
  kit.rod('iron', BRASS, [x, top - 0.12, 0.06], [x, top + 0.02, 0.3], 0.012);
  peg(kit, 'iron', BRASS, [x - 0.4, top, 0.32], [x + 0.4, top, 0.32], 0.034);
  kit.slab('glow', lit(0xffe0a8, 1.6), [x, top - 0.028, 0.31], [0.74, 0.018, 0.03]);
}

function pitch(kit: StreetKit, sign: UvRect) {
  kit.at(0, 0, 0, 0.25, () => placard(kit, sign, 0.62, 0.4, 0.3));
  if (!kit.fine) return;
  kit.slab('solid', 0x7c5a38, [0, 0.015, 0.02], [0.4, 0.03, 0.3], [0, 0.25, 0]);
  kit.within(new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0.62, 0.17, 0.3), () =>
    feltHat(kit, [0, 0, 0], 0.4, 0x4a5262, 0x241c1c, 'ware')
  );
  for (let i = 0; i < 9; i++) {
    const angle = i * 2.4;
    const reach = i < 6 ? 0.05 : 0.24 + (i % 3) * 0.05;
    kit.shape(
      DISC,
      'ware',
      i % 3 ? 0xc79a45 : 0xb0b4b6,
      [0.62 + Math.cos(angle) * reach, i < 6 ? 0.1 + i * 0.003 : 0.012, 0.3 + Math.sin(angle) * reach],
      [0.016, 0.016, 1],
      [-Math.PI / 2, 0, 0]
    );
  }
}

export function theatre(kit: StreetKit, rng: Rng, signs: Signs, blade: UvRect) {
  const [foot, head] = [shade(0x8a3a48), shade(0x3a2450)];
  kit.at(0, 0, FRONTAGE + CORNER, Math.PI, () => {
    if (kit.fine) {
      const [open, tall] = [3.12, 15.4];
      const seam = foot.clone().lerp(head, open / tall);
      for (const side of [-1, 1])
        kit.box('wall', foot, [side * (14 + FOYER_X) * 0.5, 0, -4], [14 - FOYER_X, open, 8], seam);
      kit.box('wall', seam, [0, open, -4], [28, tall - open, 8], head);
      upperWindows(kit);
    } else kit.box('wall', foot, [0, 0, -4], [28, 15.4, 8], head);
    ledge(kit, 0x8a6f8e, [0, 13.9, 0], [28, 0.5, 0.7]);
    for (const x of [-5.7, 5.7]) {
      kit.box('solid', 0xd8b98c, [x, 4.6, 0.12], [1, 7.6, 0.4], 0x8a6f8e);
      kit.ball('solid', 0xe8c98a, [x, 12.6, 0.2], [0.6, 0.6, 0.4]);
    }
    for (const x of kit.fine ? [] : [-3.6, 0, 3.6]) {
      kit.box('solid', 0xd8b98c, [x, 5.6, 0.05], [2.2, 5.3, 0.16], 0x9a7f98);
      kit.box('glow', lit(0xffbd6a, 1.15), [x, 5.9, 0.12], [1.7, 4.5, 0.06], lit(0xd9563f, 0.9));
      for (const dx of [-0.3, 0.3]) kit.box('solid', 0x4a1f2c, [x + dx, 5.9, 0.2], [0.07, 4.5, 0.05]);
      for (const y of [7.4, 8.9]) kit.box('solid', 0x4a1f2c, [x, y, 0.2], [1.7, 0.07, 0.05]);
    }
    if (!kit.fine) {
      kit.box('glow', lit(0xffc888, 0.8), [0, 0.2, 0.05], [9.6, 2.9, 0.04], lit(0xc4553c, 0.7));
      for (let i = 0; i <= 8; i++)
        kit.box('solid', PAINT, [(i / 8 - 0.5) * 9.6, 0, 0.1], [i % 2 ? 0.1 : 0.18, 3.1, 0.12]);
      for (const y of [0, 2.3, 3]) kit.box('solid', PAINT, [0, y, 0.1], [9.7, y ? 0.13 : 0.36, 0.13]);
      canopyFront(kit, signs.marquee);
    } else {
      kit.stall((near) => {
        doors(near);
        canopyFront(near, signs.marquee);
      });
      kit.stall((near) => {
        hall(near);
        stairs(near, signs.stage);
        cloakroom(near, signs);
      });
      kit.stall((near) => {
        boxOffice(near, signs);
        chandelier(near, [0, 3.05, -1.35]);
        sconces(near);
        for (const x of [-1.78, 1.78]) palm(near, [x, 0.1, -2.35]);
      });
    }
    const { posters } = signs;
    for (const [i, x] of [-7.35, -5.65, 5.65, 7.35].entries()) showcase(kit, posters[i % 3], x);
    for (const x of [-3.4, 3.4]) kit.light({ colour: 0xffc47e, intensity: 0.45, reach: 10, size: 2 }, [x, 3.1, 1.8]);
    if (kit.fine) kit.light({ colour: 0xffc890, intensity: 0.3, reach: 6 }, [0, 2.6, -1.4]);
    kit.stall((near) => {
      bulbs(near, 5.95, 3.4, 4.74, 3.2);
      for (const side of [-1, 1])
        near.at(side * 6.12, 0, 1.55, (side * Math.PI) / 2, () => bulbs(near, 1.45, 3.4, 4.74, 0.04));
    });
    for (const side of [-1, 1]) {
      kit.rod('iron', GILT, [side * 5, 4.8, 2.6], [side * 5, 7.6, 0.02], 0.035);
      if (kit.fine) kit.shape(BALL, 'iron', GILT, [side * 5, 7.6, 0.02], [0.17, 0.17, 0.07]);
    }
    kit.at(7.2, 0, 0, 0, () => hangingSign(kit, blade, 0, 5.2, 1.4, 6.2, 0x0d0b14));

    kit.floor('ware', 0x5c0f1b, -1.24, 0.5, 1.24, 10.1, 0.066);
    for (const x of [-1.24, 1.16]) kit.floor('ware', 0x8a6826, x, 0.5, x + 0.08, 10.1, 0.069);
    kit.at(0, 0.05, 6, 0, () => kit.stall((near) => ropes(near), { plain: true }));
    kit.at(-4.9, 0.05, 3.9, 0, () => kit.stall((near) => pitch(near, signs.fare), { plain: true }));
  });
  if (rng() < 0.5) kit.at(6.6, 0, 10.4, Math.PI + 0.5, () => phoneBox(kit, 0, 0, 1.5));
}
