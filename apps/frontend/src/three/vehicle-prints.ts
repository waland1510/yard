import { area, line, oval, shaded, tone } from './painted-people';
import { litPrints, type Picture, printBook } from './print-book';
import {
  enamel,
  grain,
  INK,
  letter,
  NAVY,
  PAPER,
  pane,
  paragraph,
  RED,
  SANS,
  SERIF,
  screws,
  speckle,
  strip,
} from './print-kit';
import { makeRng } from './rng';
import { block } from './stock-art';
import type { Ctx } from './street-atlas';

function busNotice(ctx: Ctx) {
  enamel(ctx, 0.34, 0.46, PAPER, NAVY);
  ctx.fillStyle = NAVY;
  ctx.fillRect(-0.15, 0.375, 0.3, 0.06);
  letter(ctx, 'NOTICE', [0, 0.405], 0.046, PAPER, { face: SANS, weight: 700, wide: 0.24 });
  paragraph(
    ctx,
    [
      'Passengers are reminded that',
      'hiding behind a newspaper',
      'is not a disguise.',
      '',
      'Persons wanted by the police',
      'must still pay their fare.',
      '',
      'Kindly do not converse with the',
      'driver. He is a detective.',
    ],
    0.345,
    0.0215,
    0.0305,
    0.3
  );
  line(ctx, NAVY, 0.002, [
    [-0.07, 0.076],
    [0.07, 0.076],
  ]);
  letter(ctx, 'BY ORDER · THE DEPOT', [0, 0.05], 0.018, NAVY, { face: SANS, weight: 700, wide: 0.26 });
  screws(ctx, 0.34, 0.46);
}

function fares(ctx: Ctx) {
  enamel(ctx, 0.28, 0.4, '#fbf6e8', RED);
  letter(ctx, 'FARES', [0, 0.365], 0.038, RED, { face: SANS, weight: 700, wide: 0.2 });
  const rows = ['Two stops', 'Four stops', 'To the river', 'Out of town', 'Dogs', 'Large hats', 'False beards'];
  for (const [i, stop] of rows.entries()) {
    const y = 0.318 - i * 0.037;
    if (i % 2) {
      ctx.fillStyle = 'rgba(163, 35, 31, 0.1)';
      ctx.fillRect(-0.125, y - 0.018, 0.25, 0.036);
    }
    letter(ctx, stop, [-0.045, y], 0.021, INK, { face: SANS, weight: 500, wide: 0.15 });
    letter(ctx, ['3d', '4d', '6d', '1/2', 'half', '2d', '9d'][i], [0.095, y], 0.023, RED, {
      face: SANS,
      weight: 700,
      wide: 0.06,
    });
  }
  letter(ctx, 'EXACT CHANGE, PLEASE', [0, 0.03], 0.016, INK, { face: SANS, weight: 700, wide: 0.23 });
}

function advert(ctx: Ctx, wide: number, tall: number, ground: string, frame = '#8a6b3c') {
  ctx.fillStyle = tone(frame, 0.6);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  block(ctx, frame, -wide / 2 + 0.004, 0.004, wide - 0.008, tall - 0.008);
  ctx.fillStyle = ground;
  ctx.fillRect(-wide / 2 + 0.014, 0.014, wide - 0.028, tall - 0.028);
}

function jamAdvert(ctx: Ctx) {
  advert(ctx, 0.46, 0.34, '#e8a02c');
  block(ctx, '#c8581c', 0.075, 0.05, 0.12, 0.15);
  block(ctx, '#f6e9c8', 0.075, 0.09, 0.12, 0.066);
  block(ctx, '#7c1f1f', 0.068, 0.2, 0.134, 0.028);
  letter(ctx, 'JAM', [0.135, 0.123], 0.042, '#7c1f1f', { face: SERIF, weight: 700, wide: 0.1 });
  letter(ctx, 'Caught', [-0.07, 0.26], 0.064, '#5b1512', { face: SERIF, weight: 700, wide: 0.24 });
  letter(ctx, 'sticky-', [-0.09, 0.19], 0.05, '#5b1512', { face: SERIF, weight: 700, wide: 0.2 });
  letter(ctx, 'handed?', [-0.075, 0.135], 0.05, '#5b1512', { face: SERIF, weight: 700, wide: 0.22 });
  letter(ctx, 'PEMBERTON’S', [-0.075, 0.062], 0.027, INK, { face: SANS, weight: 700, wide: 0.22 });
}

function moonAdvert(ctx: Ctx) {
  advert(ctx, 0.34, 0.5, '#142244');
  oval(ctx, '#f3dfa0', [0.06, 0.36], 0.062, 0.062);
  oval(ctx, '#142244', [0.088, 0.374], 0.052, 0.052);
  const rng = makeRng(5);
  for (let i = 0; i < 36; i++)
    oval(ctx, 'rgba(255, 244, 210, 0.85)', [(rng() - 0.5) * 0.3, 0.24 + rng() * 0.22], 0.0022, 0.0022);
  area(ctx, '#0a1128', [
    [-0.156, 0.02],
    [-0.156, 0.2],
    [-0.11, 0.2],
    [-0.11, 0.25],
    [-0.085, 0.275],
    [-0.06, 0.25],
    [-0.06, 0.17],
    [0.02, 0.17],
    [0.02, 0.215],
    [0.09, 0.215],
    [0.09, 0.15],
    [0.156, 0.15],
    [0.156, 0.02],
  ]);
  ctx.fillStyle = '#f2c14e';
  for (const [x, y] of [
    [-0.09, 0.21],
    [-0.13, 0.15],
    [0.05, 0.18],
    [0.12, 0.125],
    [-0.02, 0.14],
  ])
    ctx.fillRect(x, y, 0.012, 0.018);
  letter(ctx, 'LONDON', [0, 0.092], 0.062, '#f3dfa0', { face: SERIF, weight: 700, wide: 0.28 });
  letter(ctx, 'by night. Mind who follows you', [0, 0.045], 0.024, '#e9e2cc', { face: SERIF, weight: 500, wide: 0.29 });
}

function umbrellaAdvert(ctx: Ctx) {
  advert(ctx, 0.46, 0.34, '#dcd2ba');
  ctx.fillStyle = '#17324a';
  ctx.beginPath();
  ctx.ellipse(-0.115, 0.155, 0.095, 0.105, 0, 0, Math.PI);
  ctx.fill();
  for (const x of [-0.18, -0.115, -0.05]) oval(ctx, '#dcd2ba', [x, 0.152], 0.032, 0.016);
  line(ctx, '#3a2414', 0.008, [
    [-0.115, 0.26],
    [-0.115, 0.07],
    [-0.105, 0.055],
    [-0.09, 0.07],
  ]);
  letter(ctx, 'LOST', [0.09, 0.245], 0.076, RED, { face: SANS, weight: 700, wide: 0.22 });
  letter(ctx, 'YOUR UMBRELLA?', [0.09, 0.185], 0.031, INK, { face: SANS, weight: 700, wide: 0.23 });
  letter(ctx, 'It has lost you too.', [0.09, 0.135], 0.026, INK, { face: SERIF, weight: 500, wide: 0.23 });
  letter(ctx, 'Brolly & Daughters', [0.09, 0.07], 0.029, '#17324a', { face: SERIF, weight: 700, wide: 0.23 });
}

function routeStrip(ctx: Ctx) {
  enamel(ctx, 1, 0.15, PAPER, INK);
  line(ctx, RED, 0.014, [
    [-0.44, 0.052],
    [0.44, 0.052],
  ]);
  const stops = ['Depot', 'Market', 'The Bank', 'Bridge', 'River', 'Theatre', 'Park', 'The End'];
  for (const [i, name] of stops.entries()) {
    const x = -0.44 + (i / (stops.length - 1)) * 0.88;
    oval(ctx, INK, [x, 0.052], 0.0135, 0.0135);
    oval(ctx, PAPER, [x, 0.052], 0.0085, 0.0085);
    letter(ctx, name, [x + (i ? (i === stops.length - 1 ? -0.012 : 0) : 0.01), 0.09], 0.021, INK, {
      face: SANS,
      weight: 600,
      wide: 0.11,
    });
  }
  letter(ctx, 'YOU ARE HERE, AND EVERYBODY KNOWS IT', [0, 0.122], 0.017, RED, { face: SANS, weight: 700, wide: 0.6 });
}

function slats(ctx: Ctx) {
  ctx.fillStyle = '#120d0a';
  ctx.fillRect(-0.5, 0, 1, 0.94);
  const rng = makeRng(77);
  const count = 17;
  for (let i = 0; i < count; i++) {
    const x = -0.5 + (i + 0.12) / count;
    const w = 0.76 / count;
    const wood = tone('#8c643c', 0.72 + rng() * 0.34);
    ctx.fillStyle = wood;
    ctx.fillRect(x, 0, w, 0.94);
    ctx.fillStyle = 'rgba(255, 226, 176, 0.24)';
    ctx.fillRect(x, 0, w * 0.12, 0.94);
    ctx.fillStyle = 'rgba(20, 10, 4, 0.45)';
    ctx.fillRect(x + w * 0.88, 0, w * 0.12, 0.94);
    for (let k = 0; k < 5; k++) {
      const [gx, gy] = [x + w * (0.2 + rng() * 0.6), rng() * 0.9];
      line(ctx, 'rgba(50, 28, 12, 0.4)', 0.0016, [
        [gx, gy],
        [gx + (rng() - 0.5) * 0.006, gy + 0.12 + rng() * 0.2],
      ]);
    }
    for (const y of [0.1, 0.47, 0.84]) oval(ctx, '#2c2320', [x + w / 2, y], 0.0045, 0.0045);
  }
  const worn = ctx.createRadialGradient(0, 0.5, 0.05, 0, 0.5, 0.5);
  worn.addColorStop(0, 'rgba(232, 206, 164, 0.24)');
  worn.addColorStop(1, 'rgba(10, 6, 4, 0.34)');
  ctx.fillStyle = worn;
  ctx.fillRect(-0.5, 0, 1, 0.94);
}

function stairTread(ctx: Ctx) {
  ctx.fillStyle = shaded(ctx, '#5a1d22', [0, 0.21], [0, 0], 1.1, 0.8);
  ctx.fillRect(-0.31, 0, 0.62, 0.21);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(12, 6, 6, 0.6)' : 'rgba(240, 190, 170, 0.16)';
    ctx.fillRect(-0.29, 0.05 + i * 0.0125, 0.58, 0.0055);
  }
  ctx.fillStyle = shaded(ctx, '#c9a54e', [0, 0.04], [0, 0], 1.25, 0.6);
  ctx.fillRect(-0.31, 0, 0.62, 0.036);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = 'rgba(60, 40, 10, 0.7)';
    ctx.fillRect(-0.31, 0.008 + i * 0.009, 0.62, 0.0026);
  }
  for (const x of [-0.28, 0, 0.28]) oval(ctx, '#5d4718', [x, 0.018], 0.0055, 0.0055);
}

function stairRiser(ctx: Ctx) {
  ctx.fillStyle = shaded(ctx, '#e6d3a6', [0, 0.27], [0, 0], 1.02, 0.7);
  ctx.fillRect(-0.31, 0, 0.62, 0.27);
  for (const [x, w] of [
    [-0.285, 0.18],
    [-0.09, 0.18],
    [0.105, 0.18],
  ]) {
    ctx.fillStyle = 'rgba(80, 48, 20, 0.5)';
    ctx.fillRect(x, 0.05, w, 0.17);
    ctx.fillStyle = shaded(ctx, '#d9c18d', [x, 0.22], [x + w, 0.05], 1.1, 0.84);
    ctx.fillRect(x + 0.005, 0.05, w - 0.01, 0.164);
  }
  speckle(ctx, 9, 0.6, 0.12, 60, ['rgba(40, 26, 16, 0.4)', 'rgba(20, 14, 10, 0.28)']);
}

function panelling(ctx: Ctx) {
  const [wide, tall, waist] = [1.3, 1.9, 0.78];
  ctx.fillStyle = shaded(ctx, '#e9d8ac', [-0.4, tall], [0.5, waist], 1.08, 0.86);
  ctx.fillRect(-wide / 2, waist, wide, tall - waist);
  ctx.fillStyle = shaded(ctx, '#6e1f26', [-0.4, waist], [0.5, 0], 1.14, 0.66);
  ctx.fillRect(-wide / 2, 0, wide, waist);
  const rng = makeRng(31);
  for (let i = 0; i < 700; i++) {
    const [x, y] = [(rng() - 0.5) * wide, rng() * waist];
    line(ctx, i % 2 ? 'rgba(255, 190, 180, 0.12)' : 'rgba(20, 4, 6, 0.26)', 0.0022, [
      [x, y],
      [x + 0.006, y + 0.005],
    ]);
  }
  const sheets = [-wide / 2 + 0.01, -0.215, 0.215, wide / 2 - 0.01];
  for (const x of sheets) {
    ctx.fillStyle = 'rgba(70, 46, 20, 0.55)';
    ctx.fillRect(x - 0.012, 0, 0.026, tall);
    ctx.fillStyle = shaded(ctx, '#cfae62', [x - 0.012, 0], [x + 0.012, 0], 1.25, 0.6);
    ctx.fillRect(x - 0.012, 0, 0.022, tall);
    for (let y = 0.05; y < tall; y += 0.135) {
      oval(ctx, '#5f4818', [x, y - 0.0015], 0.0052, 0.0052);
      oval(ctx, '#f3d998', [x - 0.001, y], 0.0036, 0.0036);
    }
  }
  for (const [y, h] of [
    [waist - 0.022, 0.044],
    [0, 0.07],
  ]) {
    ctx.fillStyle = 'rgba(30, 14, 8, 0.6)';
    ctx.fillRect(-wide / 2, y - 0.007, wide, h);
    ctx.fillStyle = shaded(ctx, y ? '#7a4a26' : '#2b2421', [0, y + h], [0, y], 1.3, 0.7);
    ctx.fillRect(-wide / 2, y, wide, h);
  }
  speckle(ctx, 12, wide, 0.4, 160, ['rgba(16, 8, 6, 0.4)', 'rgba(236, 200, 170, 0.14)']);
}

function boards(ctx: Ctx) {
  const [wide, tall] = [2.4, 1.8];
  const rng = makeRng(55);
  ctx.fillStyle = '#ddd0b2';
  ctx.fillRect(-wide / 2, 0, wide, tall);
  const count = 24;
  for (let i = 0; i < count; i++) {
    const [x, w] = [-wide / 2 + (i / count) * wide, wide / count];
    ctx.fillStyle = tone('#e6dabd', 0.9 + rng() * 0.12);
    ctx.fillRect(x, 0, w, tall);
    ctx.fillStyle = 'rgba(64, 46, 24, 0.78)';
    ctx.fillRect(x, 0, 0.0045, tall);
    ctx.fillStyle = 'rgba(255, 252, 238, 0.8)';
    ctx.fillRect(x + 0.0045, 0, 0.005, tall);
    ctx.fillStyle = 'rgba(96, 74, 44, 0.24)';
    ctx.fillRect(x + w - 0.014, 0, 0.014, tall);
    for (const y of [0.13, 0.62, 1.2, 1.7]) {
      oval(ctx, 'rgba(110, 82, 48, 0.75)', [x + w / 2, y], 0.0045, 0.0045);
      if (rng() < 0.3) {
        const run = ctx.createLinearGradient(0, y, 0, y - 0.09);
        run.addColorStop(0, 'rgba(140, 78, 34, 0.42)');
        run.addColorStop(1, 'rgba(140, 78, 34, 0)');
        ctx.fillStyle = run;
        ctx.fillRect(x + w / 2 - 0.003, y - 0.09, 0.006, 0.09);
      }
    }
    for (let k = 0; k < 3; k++) {
      const [gx, gy] = [x + w * (0.2 + rng() * 0.6), rng() * tall];
      line(ctx, 'rgba(120, 96, 60, 0.18)', 0.0018, [
        [gx, gy],
        [gx + (rng() - 0.5) * 0.008, gy + 0.2 + rng() * 0.3],
      ]);
    }
  }
  const damp = ctx.createLinearGradient(0, 0.3, 0, 0);
  damp.addColorStop(0, 'rgba(70, 72, 56, 0)');
  damp.addColorStop(1, 'rgba(48, 52, 42, 0.55)');
  ctx.fillStyle = damp;
  ctx.fillRect(-wide / 2, 0, wide, 0.3);
}

function ferryDoor(ctx: Ctx) {
  const [wide, tall, wood] = [0.62, 1.62, '#7a4522'];
  ctx.fillStyle = tone(wood, 0.6);
  ctx.fillRect(-wide / 2, 0, wide, tall);
  for (const side of [-1, 1]) grain(ctx, 3 + side, [side > 0 ? wide / 2 - 0.09 : -wide / 2, 0, 0.09, tall], wood);
  for (const [y, h] of [
    [0, 0.17],
    [0.74, 0.11],
    [tall - 0.11, 0.11],
  ])
    grain(ctx, 11 + y * 9, [-wide / 2 + 0.09, y, wide - 0.18, h], wood, false);
  const sunk = (y: number, h: number, seed: number) => {
    const [x, w] = [-wide / 2 + 0.09, wide - 0.18];
    ctx.fillStyle = tone(wood, 0.3);
    ctx.fillRect(x, y, w, h);
    grain(ctx, seed, [x + 0.026, y + 0.026, w - 0.052, h - 0.052], '#8a5229');
    for (const [points, ink] of [
      [
        [
          [x, y],
          [x, y + h],
          [x + w, y + h],
        ],
        tone(wood, 0.22),
      ],
      [
        [
          [x, y],
          [x + w, y],
          [x + w, y + h],
        ],
        tone(wood, 1.42),
      ],
      [
        [
          [x + 0.026, y + 0.026],
          [x + 0.026, y + h - 0.026],
          [x + w - 0.026, y + h - 0.026],
        ],
        tone(wood, 1.46),
      ],
      [
        [
          [x + 0.026, y + 0.026],
          [x + w - 0.026, y + 0.026],
          [x + w - 0.026, y + h - 0.026],
        ],
        tone(wood, 0.3),
      ],
    ] as const)
      line(ctx, ink, 0.006, points);
  };
  sunk(0.17, 0.57, 21);
  sunk(0.85, tall - 0.96, 22);
  const brass = '#c69b42';
  ctx.fillStyle = shaded(ctx, brass, [-0.2, 0.15], [0.2, 0.02], 1.35, 0.6);
  ctx.fillRect(-wide / 2 + 0.02, 0.018, wide - 0.04, 0.135);
  speckle(ctx, 8, wide * 0.9, 0.14, 40, ['rgba(70, 46, 12, 0.45)', 'rgba(255, 240, 190, 0.5)']);
  for (let i = 0; i < 7; i++)
    for (const y of [0.032, 0.139]) oval(ctx, tone(brass, 0.45), [-0.255 + i * 0.085, y], 0.0045, 0.0045);
}

function ferryNotice(ctx: Ctx) {
  enamel(ctx, 0.3, 0.4, '#f6f2e6', NAVY);
  ctx.fillStyle = RED;
  ctx.fillRect(-0.135, 0.33, 0.27, 0.05);
  letter(ctx, 'IN CASE OF EMERGENCY', [0, 0.355], 0.026, '#fffaf0', { face: SANS, weight: 700, wide: 0.25 });
  paragraph(
    ctx,
    [
      '1  Remain calm.',
      '2  Appear to remain calm.',
      '3  Life jackets are under',
      'the bench. So is Mr. Finch;',
      'please do not wake him.',
      '',
      'Passengers who jump ashore',
      'forfeit their ticket.',
    ],
    0.3,
    0.0205,
    0.0305,
    0.26
  );
  letter(ctx, 'THE HARBOUR MASTER', [0, 0.04], 0.018, NAVY, { face: SANS, weight: 700, wide: 0.22 });
  screws(ctx, 0.3, 0.4);
}

function sailings(ctx: Ctx) {
  enamel(ctx, 0.3, 0.4, NAVY, '#c9a54e');
  letter(ctx, 'SAILINGS', [0, 0.36], 0.036, '#f0dda6', { face: SERIF, weight: 700, wide: 0.24 });
  const times = ['7.40', '9.15', '11.05', '2.20', '4.50', '6.35', '9.10'];
  for (const [i, at] of times.entries()) {
    const y = 0.312 - i * 0.034;
    letter(ctx, at, [-0.085, y], 0.024, '#f6efdc', { face: SANS, weight: 600, wide: 0.08 });
    letter(
      ctx,
      ['upriver', 'downriver', 'upriver', 'if foggy', 'downriver', 'upriver', 'if asked'][i],
      [0.045, y],
      0.02,
      '#c6d2e2',
      {
        face: SERIF,
        weight: 500,
        wide: 0.14,
      }
    );
  }
  letter(ctx, 'Tides permitting', [0, 0.04], 0.02, '#f0dda6', { face: SERIF, weight: 500, wide: 0.22 });
  screws(ctx, 0.3, 0.4);
}

function nameBoard(ctx: Ctx) {
  const [wide, tall] = [1.3, 0.2];
  grain(ctx, 40, [-wide / 2, 0, wide, tall], '#5c2f18', false);
  ctx.strokeStyle = '#d8b158';
  ctx.lineWidth = 0.007;
  ctx.strokeRect(-wide / 2 + 0.018, 0.018, wide - 0.036, tall - 0.036);
  letter(ctx, 'THE SLIPPERY EEL', [0.004, tall / 2 - 0.004], 0.108, '#2a1208', {
    face: SERIF,
    weight: 700,
    wide: wide * 0.84,
  });
  letter(ctx, 'THE SLIPPERY EEL', [0, tall / 2], 0.108, '#eac66c', { face: SERIF, weight: 700, wide: wide * 0.84 });
}

function deckPlanks(ctx: Ctx) {
  const [wide, tall] = [2.8, 1.36];
  const rng = makeRng(63);
  const count = 26;
  for (let i = 0; i < count; i++) {
    const [x, w] = [-wide / 2 + (i / count) * wide, wide / count];
    let y = -rng() * 0.9;
    while (y < tall) {
      const long = 0.7 + rng() * 0.5;
      grain(
        ctx,
        i * 17 + Math.floor((y + 1) * 10),
        [x, y, w, long],
        ['#9a7446', '#8d683e', '#a47f50', '#866039'][Math.floor(rng() * 4)]
      );
      ctx.fillStyle = 'rgba(18, 11, 6, 0.85)';
      ctx.fillRect(x, y, w, 0.004);
      for (const dy of [0.03, long - 0.03]) oval(ctx, '#3c2a18', [x + w / 2, y + dy], 0.0065, 0.0065);
      y += long;
    }
    ctx.fillStyle = 'rgba(16, 10, 6, 0.9)';
    ctx.fillRect(x - 0.003, 0, 0.006, tall);
  }
  for (const [x, y, r] of [
    [-0.6, 0.4, 0.3],
    [0.5, 0.9, 0.36],
    [0.1, 0.2, 0.22],
  ]) {
    const wet = ctx.createRadialGradient(x, y, 0.02, x, y, r);
    wet.addColorStop(0, 'rgba(14, 14, 18, 0.34)');
    wet.addColorStop(1, 'rgba(14, 14, 18, 0)');
    ctx.fillStyle = wet;
    ctx.fillRect(-wide / 2, 0, wide, tall);
  }
}

const PRINTS = {
  busNotice: pane(0.34, 0.46, 640, busNotice),
  fares: pane(0.28, 0.4, 640, fares),
  holdTight: pane(0.52, 0.09, 640, strip('HOLD TIGHT PLEASE', 0.52, 0.09, NAVY, '#f4ead0')),
  upstairs: pane(0.4, 0.075, 640, strip('MORE ROOM UPSTAIRS', 0.4, 0.075, PAPER, RED)),
  ticketBox: pane(0.13, 0.05, 700, strip('USED TICKETS', 0.13, 0.05, PAPER, INK)),
  jam: pane(0.46, 0.34, 560, jamAdvert),
  moon: pane(0.34, 0.5, 560, moonAdvert),
  umbrella: pane(0.46, 0.34, 560, umbrellaAdvert),
  route: pane(1, 0.15, 620, routeStrip),
  slats: pane(1, 0.94, 420, slats),
  tread: pane(0.62, 0.21, 520, stairTread),
  riser: pane(0.62, 0.27, 420, stairRiser),
  panelling: pane(1.3, 1.9, 380, panelling),
  boards: pane(2.4, 1.8, 330, boards),
  door: pane(0.62, 1.62, 480, ferryDoor),
  ferryNotice: pane(0.3, 0.4, 640, ferryNotice),
  sailings: pane(0.3, 0.4, 640, sailings),
  nameBoard: pane(1.3, 0.2, 480, nameBoard),
  mindHead: pane(0.42, 0.06, 640, strip('MIND YOUR HEAD', 0.42, 0.06, PAPER, RED)),
  lifeJackets: pane(0.42, 0.08, 640, strip('LIFE JACKETS', 0.42, 0.08, '#f4ead0', RED)),
  deck: pane(2.8, 1.36, 340, deckPlanks),
} as const satisfies Record<string, Picture>;

export type Print = keyof typeof PRINTS;

const book = printBook('vehicle-prints', PRINTS);
export const { printed, printSheet } = book;

export const printsMat = (glow: { night: number; day: number }) => litPrints(book.picture(), glow);
