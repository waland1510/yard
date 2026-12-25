import type { ChaseStory } from '../core/chase-story';
import type { FrontPageCopy } from '../core/front-page-copy';
import { getNode, mapData } from '../core/map-data';
import { locale, wording } from '../i18n/wording';

const t = wording().frontPage;

export const FRONT_PAGE = { width: 1200, height: 1500 } as const;

const MARGIN = 64;
const INK = '#1d1915';
const PAPER = '#efe6d0';
const RED = '#b3261b';
const SERIF = 'Georgia, "Times New Roman", serif';

type Ctx = CanvasRenderingContext2D;

function wrap(ctx: Ctx, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Smaller letters for a long text: canvas would squeeze them together instead. */
function print(ctx: Ctx, text: string, x: number, y: number, style: string, largest: number, width: number) {
  let size = largest;
  ctx.font = `${style} ${size}px ${SERIF}`;
  while (size > 12 && ctx.measureText(text).width > width) {
    size -= 1;
    ctx.font = `${style} ${size}px ${SERIF}`;
  }
  ctx.fillText(text, x, y);
}

function rule(ctx: Ctx, y: number, weight: number) {
  ctx.fillStyle = INK;
  ctx.fillRect(MARGIN, y, FRONT_PAGE.width - MARGIN * 2, weight);
}

function paintHeadline(ctx: Ctx, text: string, top: number, width: number): number {
  let size = 132;
  let lines: string[] = [];
  do {
    size -= 4;
    ctx.font = `900 ${size}px ${SERIF}`;
    lines = wrap(ctx, text, width);
  } while (size > 56 && (lines.length > 2 || lines.some((l) => ctx.measureText(l).width > width)));
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    ctx.fillText(line, FRONT_PAGE.width / 2, top + size * (0.86 + i * 0.98), width);
  });
  return top + size * (0.98 * lines.length + 0.06);
}

function paintPhoto(ctx: Ctx, photo: HTMLCanvasElement, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const scale = Math.max(w / photo.width, h / photo.height);
  const [pw, ph] = [photo.width * scale, photo.height * scale];
  // `filter` is missing in Safari; the colour blend below does the same job there.
  ctx.filter = 'grayscale(1) contrast(1.25) brightness(1.35)';
  ctx.drawImage(photo, x + (w - pw) / 2, y + (h - ph) / 2, pw, ph);
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'color';
  ctx.fillStyle = '#8a7a5e';
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgba(40, 32, 20, 0.2)';
  for (let row = 0; row < h; row += 4) ctx.fillRect(x, y + row, w, 1.4);
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function paintRouteMap(ctx: Ctx, story: ChaseStory, x: number, y: number, w: number, h: number) {
  const nodes = mapData.nodes.filter((n) => n.id > 0);
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const scale = Math.min((w - 28) / (Math.max(...xs) - left), (h - 28) / (Math.max(...ys) - top));
  const originX = x + (w - (Math.max(...xs) - left) * scale) / 2;
  const originY = y + (h - (Math.max(...ys) - top) * scale) / 2;
  const at = (id: number): [number, number] => {
    const node = getNode(id);
    return node ? [originX + (node.x - left) * scale, originY + (node.y - top) * scale] : [originX, originY];
  };

  ctx.fillStyle = '#e3d8bd';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(29, 25, 21, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const node of nodes) {
    for (const next of node.taxi ?? []) {
      if (next < node.id) continue;
      ctx.moveTo(...at(node.id));
      ctx.lineTo(...at(next));
    }
  }
  ctx.stroke();

  ctx.strokeStyle = RED;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  story.legs.forEach((leg, i) => {
    if (i === 0) ctx.moveTo(...at(leg.to));
    else ctx.lineTo(...at(leg.to));
  });
  ctx.stroke();

  const [endX, endY] = at(story.finalNode);
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(endX - 11, endY - 11);
  ctx.lineTo(endX + 11, endY + 11);
  ctx.moveTo(endX + 11, endY - 11);
  ctx.lineTo(endX - 11, endY + 11);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

export function paintFrontPage(
  canvas: HTMLCanvasElement,
  copy: FrontPageCopy,
  story: ChaseStory,
  photo: HTMLCanvasElement | null,
  date: Date
) {
  const { width, height } = FRONT_PAGE;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const inner = width - MARGIN * 2;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 5200; i++) {
    ctx.fillStyle = `rgba(90, 66, 30, ${Math.random() * 0.07})`;
    ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
  }
  const age = ctx.createRadialGradient(width / 2, height / 2, 500, width / 2, height / 2, 1000);
  age.addColorStop(0, 'rgba(120, 84, 36, 0)');
  age.addColorStop(1, 'rgba(120, 84, 36, 0.3)');
  ctx.fillStyle = age;
  ctx.fillRect(0, 0, width, height);

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  print(ctx, copy.masthead, width / 2, 128, '700', 90, inner);

  rule(ctx, 152, 5);
  ctx.font = `italic 24px ${SERIF}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.fillText(t.date(date), MARGIN, 188);
  ctx.textAlign = 'right';
  ctx.fillText(copy.strapline, width - MARGIN, 188);
  rule(ctx, 204, 2);

  // "Mr. X" stays on one line.
  const headline = copy.headline.replace(/ (?=X|Ікс)/g, '\u00a0').toLocaleUpperCase(locale());
  let y = paintHeadline(ctx, headline, 222, inner);
  print(ctx, copy.standfirst, width / 2, y + 34, 'italic', 34, inner);
  y += 62;

  const photoHeight = 500;
  if (photo) paintPhoto(ctx, photo, MARGIN, y, inner, photoHeight);
  else paintRouteMap(ctx, story, MARGIN, y, inner, photoHeight);
  y += photoHeight + 28;
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  print(ctx, photo ? copy.photoCaption : t.mapCaption, MARGIN, y, 'italic', 21, inner);
  y += 20;
  rule(ctx, y, 2);
  y += 34;

  const columnWidth = 500;
  ctx.font = `25px ${SERIF}`;
  let line = y + 8;
  for (const paragraph of copy.article) {
    for (const text of wrap(ctx, paragraph, columnWidth)) {
      if (line > height - 46) break;
      ctx.fillText(text, MARGIN, line, columnWidth);
      line += 33;
    }
    line += 13;
  }

  const boxX = MARGIN + columnWidth + 40;
  const boxWidth = width - MARGIN - boxX;
  // Without a photo the map takes its place above, so the figures fill this column instead.
  const factScale = photo ? 1 : 1.75;
  const factHeight = 62 * factScale;
  const factsTop = photo ? height - 46 - factHeight * 2 : y + 10;
  if (photo) paintRouteMap(ctx, story, boxX, y - 14, boxWidth, factsTop - y - 6);
  copy.facts.forEach((fact, i) => {
    const fx = boxX + (i % 2) * (boxWidth / 2);
    const fy = factsTop + Math.floor(i / 2) * factHeight;
    ctx.fillStyle = RED;
    print(ctx, fact.value, fx, fy + 28 * factScale, '900', 31 * factScale, boxWidth / 2 - 16);
    ctx.fillStyle = INK;
    print(ctx, fact.label, fx, fy + 50 * factScale, 'italic', 18 + (factScale - 1) * 5, boxWidth / 2 - 16);
  });
}
