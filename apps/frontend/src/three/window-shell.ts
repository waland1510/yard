import type { Look, RoomKit, Shade, Spot } from './window-kit';
import { BOARDED, blend, LAMP_HEIGHT, type Opening, RAIL, tradePaint } from './window-plan';
import type { Stage } from './window-stage';

type Hue = readonly [r: number, g: number, b: number];
type Profile = readonly (readonly [out: number, y: number])[];

const BEHIND_GLASS = 0.09;

export const [CREAM, PLASTER]: Hue[] = [
  [0.8, 0.77, 0.7],
  [0.74, 0.72, 0.68],
];
const BRASS: Shade = 0xb98d3e;
const COLD: Hue = [0.6, 0.62, 0.6];
const CARPET: Hue = [0.17, 0.19, 0.21];
const FLOORBOARDS: Hue = [0.3, 0.185, 0.105];

const SKIRTING: Profile = [
  [0, 0.16],
  [0.01, 0.155],
  [0.02, 0.125],
  [0.022, 0],
];
const DADO: Profile = [
  [0, 0.035],
  [0.026, 0.032],
  [0.036, 0.012],
  [0.03, -0.008],
  [0.012, -0.022],
  [0, -0.035],
];
const RAILING: Profile = [
  [0, 0.028],
  [0.026, 0.022],
  [0.022, -0.004],
  [0, -0.026],
];
const CORNICE: Profile = [
  [0.17, 0],
  [0.16, -0.022],
  [0.1, -0.04],
  [0.06, -0.085],
  [0.05, -0.12],
  [0.03, -0.128],
  [0.02, -0.165],
  [0, -0.17],
];
const COVE: Profile = [
  [0.07, 0],
  [0.064, -0.02],
  [0.03, -0.05],
  [0, -0.06],
];

const by = (hue: Hue, factor: number): Hue => [hue[0] * factor, hue[1] * factor, hue[2] * factor];

function wall(kit: RoomKit, shade: Shade, long: number, from: number, to: number, look: Look) {
  kit.sheet(shade, [0, from, 0], [long, 0, 0], [0, to - from, 0], { gloss: 0.03, shell: true, ...look }, [
    0,
    from,
    long,
    to,
  ]);
}

function panelling(
  kit: RoomKit,
  shade: Shade,
  long: number,
  [low, high]: readonly [number, number],
  each: number,
  look: Look
) {
  const count = Math.max(1, Math.round(long / each));
  const wide = long / count;
  for (let i = 0; i < count; i++)
    kit.panel(shade, [(i + 0.5) * wide, (low + high) / 2, 0], [wide - 0.12, high - low], 0.014, 0.032, look);
}

function ground({ kit, plan: { across, depth } }: Stage, shade: Shade, look: Look) {
  kit.sheet(shade, [across, 0, 0], [0, 0, -depth], [-across, 0, 0], { shell: true, ...look });
}

function overhead({ kit, plan: { across, up, depth } }: Stage, shade: Shade, look: Look) {
  kit.sheet(shade, [0, up, -depth], [across, 0, 0], [0, 0, depth], { gloss: 0, shell: true, ...look });
}

function rose(kit: RoomKit, [x, y, z]: Spot, size = 0.34) {
  const flat = { ground: 'plaster', gloss: 0.02, turn: [Math.PI, 0, 0] } as const;
  kit.lathe(
    PLASTER,
    [x, y, z],
    [
      [size, 0],
      [size * 0.97, 0.018],
      [size * 0.86, 0.022],
      [size * 0.8, 0.01],
      [size * 0.5, 0.014],
      [size * 0.42, 0.034],
      [size * 0.18, 0.05],
      [0, 0.052],
    ],
    flat,
    20
  );
  for (let i = 0; i < 10; i++) {
    const turn = (i / 10) * Math.PI * 2;
    const at: Spot = [x + Math.sin(turn) * size * 0.65, y - 0.03, z + Math.cos(turn) * size * 0.65];
    kit.soft(
      PLASTER,
      at,
      [size * 0.16, 0.03, size * 0.36],
      0.9,
      { ground: 'plaster', gloss: 0.02, turn: [0, turn, 0] },
      6,
      3
    );
  }
}

export function officeShell(stage: Stage) {
  const { kit, plan } = stage;
  const { up, across, depth, paint, high } = plan;
  const upper = blend(COLD, by(paint, 1.15), 0.45);
  const lower = by(upper, 0.62);
  stage.eachWall((long) => {
    wall(kit, lower, long, 0, 0.96, { ground: 'paint' });
    wall(kit, upper, long, 0.96, high ? RAIL : up, { ground: 'plaster' });
    panelling(kit, lower, long, [0.24, 0.86], 0.9, { gloss: 0.2 });
    kit.run(CREAM, [0, 0.96, 0], long, DADO, { gloss: 0.3 });
    kit.run(CREAM, [0, 0, 0], long, SKIRTING, { gloss: 0.3 });
    if (high) {
      wall(kit, blend(upper, CREAM, 0.6), long, RAIL, up, { ground: 'plaster' });
      kit.run(CREAM, [0, RAIL, 0], long, RAILING, { gloss: 0.3 });
    }
    kit.run(high ? CREAM : PLASTER, [0, up, 0], long, high ? CORNICE : COVE, { ground: 'plaster', gloss: 0.05 });
  });
  ground(stage, CARPET, { ground: 'squares', gloss: 0 });
  if (high) {
    overhead(stage, PLASTER, { ground: 'plaster' });
    return;
  }
  overhead(stage, by(PLASTER, 0.72), { ground: 'ceiling' });
  const lit = plan.light > 0;
  for (let x = 0.75; x < across - 0.2; x += 1.5)
    for (let z = 0.9; z < depth - 0.3; z += 1.8) {
      kit.box(0xd9dcdc, [x, up - 0.06, -z], [0.26, 0.06, 0.92], { edge: 0.012, gloss: 0.3 });
      kit.sheet(lit ? plan.lampHue : 0x8f9292, [x - 0.1, up - 0.063, -z - 0.42], [0.2, 0, 0], [0, 0, 0.84], {
        ground: lit ? 'glow' : 'paint',
        gloss: lit ? 2.6 : 0.4,
      });
    }
}

export function homeShell(stage: Stage) {
  const { kit, plan } = stage;
  const { up, across, depth, paint, more } = plan;
  const rail = up - 0.52;
  const boarded = by(paint, 0.72);
  stage.eachWall((long) => {
    wall(kit, boarded, long, 0, 1, { ground: 'paint' });
    wall(kit, paint, long, 1, rail, { ground: 'paper' });
    wall(kit, blend(paint, CREAM, 0.55), long, rail, up, { ground: 'plaster' });
    panelling(kit, boarded, long, [0.24, 0.9], more[3] > 0.5 ? 0.62 : 1.05, { gloss: 0.22 });
    kit.run(CREAM, [0, 1, 0], long, DADO, { gloss: 0.3 });
    kit.run(CREAM, [0, 0, 0], long, SKIRTING, { gloss: 0.3 });
    kit.run(CREAM, [0, rail, 0], long, RAILING, { gloss: 0.3 });
    kit.run(CREAM, [0, up, 0], long, CORNICE, { ground: 'plaster', gloss: 0.05 });
  });
  ground(stage, FLOORBOARDS, { ground: 'boards', gloss: 0.32 });
  overhead(stage, PLASTER, { ground: 'plaster' });
  rose(kit, [across / 2, up, -0.45 * depth]);
  if (plan.front > 0) bay(stage, boarded);
}

function bay({ kit, plan }: Stage, boarded: Hue) {
  const { across, up, front, windows, paint } = plan;
  let half = 0;
  for (const window of windows) {
    const { x, back, yaw } = window;
    if (yaw === 0) continue;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const [middle, inner] = [x - BEHIND_GLASS * sin, back + BEHIND_GLASS * cos];
    const [fore, rear] = [(inner - BEHIND_GLASS) / sin, (inner - front) / sin];
    kit.within([across / 2 + middle, 0, -inner], yaw + Math.PI, () =>
      bayWall(kit, plan, boarded, [Math.min(fore, rear), Math.max(fore, rear)], [{ ...window, x: 0 }])
    );
    half = Math.abs(middle - fore * cos);
    const end = middle - rear * cos;
    const rest = across / 2 - Math.abs(end);
    kit.within([across / 2 + end, 0, -front], Math.PI, () =>
      kit.sheet(paint, [end > 0 ? -rest : 0, 0, 0], [rest, 0, 0], [0, up, 0], { ground: 'paper', shell: true })
    );
  }
  const ahead = windows.filter(({ yaw }) => yaw === 0);
  kit.within([across / 2, 0, -BEHIND_GLASS], Math.PI, () => bayWall(kit, plan, boarded, [-half, half], ahead));
}

function bayWall(
  kit: RoomKit,
  { sill, up, paint }: Stage['plan'],
  boarded: Hue,
  [from, to]: readonly [number, number],
  windows: readonly Opening[]
) {
  const top = sill + windows[0].h;
  const piece = (shade: Shade, [x0, x1]: readonly [number, number], [y0, y1]: readonly [number, number], look: Look) =>
    kit.sheet(shade, [x0, y0, 0], [x1 - x0, 0, 0], [0, y1 - y0, 0], { gloss: 0.03, shell: true, ...look }, [
      x0,
      y0,
      x1,
      y1,
    ]);
  piece(boarded, [from, to], [0, sill], { ground: 'paint', gloss: 0.2 });
  piece(blend(paint, CREAM, 0.55), [from, to], [top, up], { ground: 'plaster' });
  kit.run(CREAM, [from, 0, 0], to - from, SKIRTING, { gloss: 0.3 });
  kit.run(CREAM, [from, up, 0], to - from, CORNICE, { ground: 'plaster', gloss: 0.05 });
  let x = from;
  for (const { x: at, w, h } of [...windows].sort((a, b) => a.x - b.x)) {
    piece(paint, [x, at - w / 2], [sill, top], { ground: 'paper' });
    kit.sheet(0xffffff, [at - w / 2, sill, 0.012 - BEHIND_GLASS], [w, 0, 0], [0, h, 0], { ground: 'street', gloss: 0 });
    kit.border(CREAM, [at, sill + h / 2, 0.012 - BEHIND_GLASS], [w, h], 0.05, 0.03, { gloss: 0.35 });
    kit.box(CREAM, [at, sill + h / 2 - 0.02, 0.024 - BEHIND_GLASS], [w - 0.06, 0.04, 0.034], { gloss: 0.35 });
    x = at + w / 2;
  }
  piece(paint, [x, to], [sill, top], { ground: 'paper' });
}

export function tradeShell(stage: Stage) {
  const { kit, plan } = stage;
  const { up, across, depth, paint, trade } = plan;
  const [wood, upper] = tradePaint(paint, trade);
  const grain: Look = { ground: 'wood', gloss: 0.35 };
  stage.eachWall((long) => {
    wall(kit, wood, long, 0, BOARDED, { ground: 'wood', gloss: 0.25 });
    wall(kit, upper, long, BOARDED, up, { ground: trade === 'pub' ? 'paper' : 'plaster' });
    panelling(kit, by(wood, 1.12), long, [0.24, BOARDED - 0.12], 0.62, grain);
    kit.run(by(wood, 1.3), [0, BOARDED, 0], long, DADO, grain);
    kit.run(by(wood, 0.8), [0, 0, 0], long, SKIRTING, grain);
    kit.run(trade === 'pub' ? wood : CREAM, [0, up, 0], long, CORNICE, trade === 'pub' ? grain : { gloss: 0.05 });
  });
  ground(stage, by(FLOORBOARDS, 0.8), { ground: 'boards', gloss: 0.4 });
  overhead(stage, by(PLASTER, 0.75), { ground: 'plaster' });
  if (trade !== 'pub') return;
  for (let z = 0.9; z < depth; z += 1.35)
    kit.box(by(wood, 0.7), [across / 2, up - 0.13, -z], [across, 0.13, 0.15], grain);
}

export function windowDressing({ kit, plan }: Stage) {
  for (const opening of plan.windows)
    kit.within([plan.across / 2 + opening.x, 0, -opening.back], opening.yaw, () => dressed(kit, plan, opening));
}

function dressed(kit: RoomKit, plan: Stage['plan'], { w, h }: Opening) {
  const { sill, kind, drapes } = plan;
  const [left, right, top] = [-w / 2, w / 2, sill + h];
  const deep = 0.13;
  const wood: Look = { gloss: 0.35 };
  const board: Shade = kind === 'shop' ? tradePaint(plan.paint, plan.trade)[0] : CREAM;
  kit.box(board, [0, sill - 0.035, -deep / 2 - 0.01], [w + 0.16, 0.035, deep + 0.02], wood);
  kit.sheet(board, [left - 0.004, sill, 0], [0, 0, -deep], [0, h, 0], wood);
  kit.sheet(board, [right + 0.004, sill, -deep], [0, 0, deep], [0, h, 0], wood);
  kit.sheet(board, [left, top + 0.004, -deep], [w, 0, 0], [0, 0, deep], wood);
  if (!drapes) return;
  const { drawn, closed, dye, blind } = drapes;
  const hangs: readonly [number, number] = [Math.max(0.03, sill - 0.5), top + 0.1];
  const z = -0.2;
  if (blind > 0) {
    const foot = top - blind;
    kit.sheet([0.8, 0.75, 0.64], [left - 0.03, foot, -0.075], [w + 0.06, 0, 0], [0, blind + 0.05, 0], {
      ground: 'cloth',
      gloss: 0.02,
    });
    kit.box([0.72, 0.66, 0.54], [0, foot - 0.03, -0.075], [w + 0.06, 0.03, 0.012], { edge: 0.004 });
    kit.rod(0xd8cfb8, [0, foot - 0.03, -0.068], [0, foot - 0.13, -0.068], 0.0025, {}, 4);
    kit.soft(0xd8cfb8, [0, foot - 0.16, -0.068], [0.022, 0.034, 0.022], 0.9, {}, 6, 4);
  }
  const overlap = closed ? 0.02 : 0;
  kit.drape(dye, [left - 0.09, left + Math.max(0.12, drawn) + overlap], hangs, z);
  kit.drape(dye, [right - Math.max(0.12, drawn) - overlap, right + 0.09], hangs, z - (closed ? 0.03 : 0));
  kit.rod(
    BRASS,
    [left - 0.16, top + 0.13, z],
    [right + 0.16, top + 0.13, z],
    0.013,
    { ground: 'metal', gloss: 0.7 },
    8
  );
}

export function pendants(stage: Stage) {
  const { kit, plan } = stage;
  const { up, across, depth, pendant, light, lampHue, telly, kind, high } = plan;
  const burning = light > 0 && !telly;
  const [near, far] = [0.45 * depth, 0.82 * depth];
  const count = kind === 'home' ? 1 : Math.max(1, Math.floor(across / 1.6));
  const y = hangsAt(up);
  if (pendant)
    for (const z of kind === 'home' ? [near] : [near, far])
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5) / count) * across;
        kit.rod(
          high ? BRASS : 0x1f1812,
          [x, up, -z],
          [x, y + 0.13, -z],
          high ? 0.009 : 0.006,
          { ground: high ? 'metal' : 'paint', gloss: 0.5 },
          6
        );
        kit.lathe(
          BRASS,
          [x, up, -z],
          [
            [0.055, 0],
            [0.05, 0.02],
            [0.012, 0.05],
          ],
          { ground: 'metal', gloss: 0.7, turn: [Math.PI, 0, 0] },
          10
        );
        const shade: Shade = burning ? lampHue : [0.5, 0.46, 0.4];
        const look: Look = burning ? { ground: 'glow', gloss: 2.3 } : { ground: 'cloth', gloss: 0.1 };
        if (pendant === 'globe') {
          kit.soft(shade, [x, y - 0.15, -z], [0.3, 0.3, 0.3], 1, look, 16, 10);
          kit.lathe(
            BRASS,
            [x, y + 0.12, -z],
            [
              [0.075, 0],
              [0.07, 0.03],
              [0.02, 0.06],
              [0, 0.065],
            ],
            { ground: 'metal', gloss: 0.7 },
            12
          );
          continue;
        }
        const silk: Shade = [lampHue[0], lampHue[1] * 0.84, lampHue[2] * 0.64];
        const dyed: Shade = burning ? silk : [0.5, 0.46, 0.4];
        kit.lathe(
          dyed,
          [x, y - 0.14, -z],
          [
            [0.27, 0],
            [0.262, 0.03],
            [0.14, 0.25],
            [0.128, 0.26],
          ],
          burning ? { ground: 'glow', gloss: 1.35 } : look,
          18
        );
        kit.lathe(
          burning ? by(lampHue, 1.2) : by(CREAM, 0.6),
          [x, y + 0.115, -z],
          [
            [0.13, 0],
            [0.262, 0.255],
          ],
          { ...look, gloss: burning ? 2.7 : 0.1, turn: [Math.PI, 0, 0] },
          18
        );
        for (const [r, at] of [
          [0.273, -0.14],
          [0.133, 0.115],
        ])
          kit.lathe(
            burning ? by(silk, 0.5) : by(CREAM, 0.4),
            [x, y + at - 0.006, -z],
            [
              [r, 0],
              [r + 0.003, 0.008],
              [r, 0.016],
            ],
            burning ? { ground: 'glow', gloss: 0.9 } : look,
            18
          );
      }
  if (!burning) return;
  const lamps =
    kind === 'home'
      ? [[across / 2, near]]
      : [
          [across * 0.32, 0.35 * depth],
          [across * 0.68, 0.62 * depth],
        ];
  const [power, fall] = kind === 'home' ? [1.45, 0.75] : [0.72, 0.17];
  for (const [x, z] of lamps) kit.lamp([x, pendant ? y - 0.02 : up - 0.12, -z], lampHue, power, fall);
}

const hangsAt = (up: number) => Math.min(up - 0.6, LAMP_HEIGHT);
