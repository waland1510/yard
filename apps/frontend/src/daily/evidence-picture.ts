import { at, has, smooth } from '../board/geometry';
import { RIVER_PATH } from '../core/daily-case';
import type { EvidenceCopy } from '../core/daily-share';
import { ALL_EDGES, ALL_NODE_IDS } from '../game/london-coords';
import { locale, wording } from '../i18n/wording';

export const EVIDENCE = { width: 1080, height: 1350 } as const;

const INK = '#26222b';
const PAPER = '#f1e7d0';
const STAMP = '#b3261a';
const STAMP_WIDTH = 400;
const FADED = '#6b6063';
const SERIF = 'Georgia, "Times New Roman", serif';
const LEFT = 92;
const RIGHT = EVIDENCE.width - LEFT;
const PHOTO = { x: LEFT, y: 206, width: RIGHT - LEFT, height: 664 } as const;
const BOARD = { x: 0, y: 0, width: 1200 } as const;

type Ctx = CanvasRenderingContext2D;

/** Lamps in the shape of a question mark: the same on every picture, and never on a stop. */
export const QUESTION_LAMPS: readonly (readonly [number, number])[] = [
  ...Array.from({ length: 11 }, (_, i): [number, number] => {
    const turn = ((-172 + i * 22.5) * Math.PI) / 180;
    return [600 + Math.cos(turn) * 142, 262 + Math.sin(turn) * 142];
  }),
  [612, 442],
  [600, 497],
  [600, 553],
  [600, 672],
];

function fitFont(ctx: Ctx, text: string, font: (size: number) => string, size: number, width: number) {
  let fitted = size;
  ctx.font = font(fitted);
  while (fitted > 18 && ctx.measureText(text).width > width) {
    fitted -= 2;
    ctx.font = font(fitted);
  }
}

function grain(ctx: Ctx) {
  let seed = 7;
  const next = () => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = `rgba(90, 66, 30, ${next() * 0.08})`;
    ctx.fillRect(next() * EVIDENCE.width, next() * EVIDENCE.height, 2, 2);
  }
}

function glow(ctx: Ctx, x: number, y: number, radius: number, strength: number) {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, `rgba(255, 216, 148, ${0.9 * strength})`);
  light.addColorStop(0.35, `rgba(255, 184, 92, ${0.34 * strength})`);
  light.addColorStop(1, 'rgba(255, 157, 60, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function disc(ctx: Ctx, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

const ROADS = [
  { kind: 'underground', colour: 'rgba(194, 72, 63, 0.6)', width: 5, dash: [9, 8] },
  { kind: 'bus', colour: 'rgba(63, 143, 109, 0.6)', width: 3.4, dash: [] },
  { kind: 'taxi', colour: '#6d6f9c', width: 1.6, dash: [] },
] as const;

function paintLondon(ctx: Ctx) {
  const { x, y, width, height } = PHOTO;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  const night = ctx.createRadialGradient(x + width * 0.5, y + height * 0.36, 40, x + width / 2, y + height / 2, 620);
  night.addColorStop(0, '#2d3269');
  night.addColorStop(0.6, '#1a1d42');
  night.addColorStop(1, '#0e1027');
  ctx.fillStyle = night;
  ctx.fillRect(x, y, width, height);

  const scale = width / BOARD.width;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-BOARD.x, -BOARD.y);
  ctx.lineCap = 'round';
  const thames = new Path2D(smooth(RIVER_PATH));
  ctx.strokeStyle = '#31508c';
  ctx.lineWidth = 46;
  ctx.stroke(thames);
  ctx.strokeStyle = 'rgba(74, 112, 176, 0.4)';
  ctx.lineWidth = 24;
  ctx.stroke(thames);

  for (const { kind, colour, width: weight, dash } of ROADS) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = weight;
    ctx.setLineDash([...dash]);
    ctx.beginPath();
    for (const edge of ALL_EDGES) {
      if (edge.kind !== kind) continue;
      ctx.moveTo(at(edge.a).x, at(edge.a).y);
      ctx.lineTo(at(edge.b).x, at(edge.b).y);
    }
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const node of ALL_NODE_IDS) {
    ctx.fillStyle = has(node, 'underground') ? '#c86a5c' : '#9a9cc4';
    disc(ctx, at(node).x, at(node).y, has(node, 'underground') ? 5.5 : 3.8);
  }

  ctx.globalCompositeOperation = 'lighter';
  for (const [lampX, lampY] of QUESTION_LAMPS) glow(ctx, lampX, lampY, 74, 0.85);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#fff3d6';
  for (const [lampX, lampY] of QUESTION_LAMPS) disc(ctx, lampX, lampY, 10);
  ctx.restore();
}

function paintStamp(ctx: Ctx, caught: boolean) {
  const { stamp } = wording().daily.evidence;
  const word = (caught ? stamp.caught : stamp.escaped).toLocaleUpperCase(locale());
  const colour = caught ? STAMP : '#25305e';
  ctx.save();
  ctx.translate(RIGHT - 178, PHOTO.y + PHOTO.height - 44);
  ctx.rotate(-0.13);
  fitFont(ctx, word, (size) => `900 ${size}px ${SERIF}`, 66, STAMP_WIDTH);
  const width = ctx.measureText(word).width + 56;
  ctx.fillStyle = PAPER;
  ctx.fillRect(-width / 2, -56, width, 112);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 7;
  ctx.strokeRect(-width / 2 + 9, -47, width - 18, 94);
  ctx.lineWidth = 2;
  ctx.strokeRect(-width / 2 + 18, -38, width - 36, 76);
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, 0, 4);
  ctx.restore();
}

export function paintEvidence(canvas: HTMLCanvasElement, copy: EvidenceCopy) {
  canvas.width = EVIDENCE.width;
  canvas.height = EVIDENCE.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const inner = RIGHT - LEFT;
  const bold = (size: number) => `700 ${size}px ${SERIF}`;
  const italic = (size: number) => `italic 400 ${size}px ${SERIF}`;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, EVIDENCE.width, EVIDENCE.height);
  grain(ctx);
  const age = ctx.createRadialGradient(540, 675, 480, 540, 675, 900);
  age.addColorStop(0, 'rgba(120, 84, 36, 0)');
  age.addColorStop(1, 'rgba(120, 84, 36, 0.34)');
  ctx.fillStyle = age;
  ctx.fillRect(0, 0, EVIDENCE.width, EVIDENCE.height);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, EVIDENCE.width - 76, EVIDENCE.height - 76);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, EVIDENCE.width - 96, EVIDENCE.height - 96);

  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = FADED;
  ctx.textAlign = 'right';
  ctx.font = italic(36);
  const { name } = wording().casePage.picture;
  ctx.fillText(name, RIGHT, 156);
  const beside = ctx.measureText(name).width + 40;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  fitFont(ctx, copy.caseName, bold, 74, inner - beside);
  ctx.fillText(copy.caseName, LEFT, 158);

  ctx.save();
  ctx.shadowColor = 'rgba(38, 34, 43, 0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(PHOTO.x - 12, PHOTO.y - 12, PHOTO.width + 24, PHOTO.height + 24);
  ctx.restore();
  paintLondon(ctx);
  paintStamp(ctx, copy.caught);

  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  fitFont(ctx, copy.outcome, bold, 82, inner - 330);
  const drop = copy.streak ? 0 : 26;
  ctx.fillText(copy.outcome, LEFT, 976 + drop);
  fitFont(ctx, copy.verdict, italic, 42, inner);
  ctx.fillText(copy.verdict, LEFT, 1040 + drop);
  if (copy.streak) {
    ctx.fillStyle = STAMP;
    ctx.font = bold(38);
    ctx.fillText(copy.streak, LEFT, 1100);
  }

  ctx.fillStyle = INK;
  ctx.fillRect(LEFT, 1134, inner, 3);
  ctx.fillStyle = STAMP;
  fitFont(ctx, copy.dare, bold, 88, inner);
  ctx.fillText(copy.dare, LEFT, 1222);
  ctx.fillStyle = INK;
  fitFont(ctx, copy.address, (size) => `600 ${size}px ${SERIF}`, 34, inner);
  ctx.fillText(copy.address, LEFT, 1274);
}
