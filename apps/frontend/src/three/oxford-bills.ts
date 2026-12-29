import type { UvRect } from './mesh-batch';

type Painter = CanvasRenderingContext2D;

export const SHEET = { width: 1024, height: 704, row: 132 } as const;
const BILL = { top: 267, width: 250, height: 370 } as const;
const SIGN = { top: 642, height: 60 } as const;

const cut = (x: number, y: number, w: number, h: number): UvRect => [
  x / SHEET.width,
  1 - (y + h) / SHEET.height,
  (x + w) / SHEET.width,
  1 - y / SHEET.height,
];

const spotOf = (bill: number) => 3 + bill * 256;

export const MARQUEE = cut(0, 0, SHEET.width, SHEET.row);
export const NAMES = [cut(0, SHEET.row, 512, SHEET.row), cut(512, SHEET.row, 512, SHEET.row)] as const;
export const POSTERS = [0, 1, 2, 3].map((i) => cut(spotOf(i), BILL.top, BILL.width, BILL.height));
export const SIGNS = {
  stage: cut(0, SIGN.top, 316, SIGN.height),
  office: cut(324, SIGN.top, 316, SIGN.height),
  tonight: cut(648, SIGN.top, 374, SIGN.height),
} as const;

function disc(c: Painter, x: number, y: number, r: number, colour: string) {
  c.fillStyle = colour;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function detectives(c: Painter) {
  disc(c, 125, 176, 78, '#f3d9a0');
  for (let i = 0; i < 5; i++) {
    const [x, y] = [25 + i * 50, 246 - (i % 2) * 16];
    disc(c, x, y - 12, 14, '#120d22');
    c.fillRect(x - 16, y - 48, 32, 26);
    c.fillRect(x - 26, y - 26, 52, 6);
    c.beginPath();
    c.ellipse(x, y + 50, 31, 50, 0, Math.PI, 0);
    c.fill();
  }
  c.fillRect(0, 294, 250, 76);
}

function ticket(c: Painter) {
  c.save();
  c.translate(125, 196);
  c.rotate(-0.22);
  c.fillStyle = '#f2dcae';
  c.fillRect(-96, -50, 192, 100);
  for (const x of [-96, 96]) disc(c, x, 0, 13, '#1d5a58');
  c.fillStyle = '#8a2a2e';
  c.fillRect(-74, -38, 148, 3);
  c.fillRect(-74, 35, 148, 3);
  c.font = '900 34px Georgia, serif';
  c.fillText('ONE WAY', 0, -8, 140);
  c.font = '700 19px Georgia, serif';
  c.fillText('ADMIT NO ONE', 0, 20, 140);
  c.restore();
}

function hat(c: Painter) {
  disc(c, 125, 190, 84, '#e9c07a');
  c.fillStyle = '#1a1420';
  c.beginPath();
  c.ellipse(125, 208, 52, 58, 0, Math.PI, 0);
  c.fill();
  c.beginPath();
  c.ellipse(125, 208, 82, 13, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#b3323a';
  c.fillRect(74, 188, 102, 13);
  c.font = '900 64px Georgia, serif';
  c.fillStyle = '#7d2030';
  c.fillText('?', 125, 260);
}

function snowflake(c: Painter) {
  c.save();
  c.translate(125, 196);
  c.strokeStyle = '#eef6ff';
  c.lineWidth = 7;
  for (let arm = 0; arm < 6; arm++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -88);
    for (const [at, out] of [
      [-36, 22],
      [-62, 18],
    ])
      for (const side of [-1, 1]) {
        c.moveTo(0, at);
        c.lineTo(side * out, at - out);
      }
    c.stroke();
  }
  c.restore();
  for (let i = 0; i < 26; i++) disc(c, (i * 67) % 250, 78 + ((i * 97) % 214), 1.6 + (i % 3), '#cfe2f7');
}

const BILLS = [
  { title: ['FIVE', 'DETECTIVES'], foot: 'NIGHTLY AT 8', sky: ['#27305e', '#8a3f52'], picture: detectives },
  { title: ['ONE WAY', 'TICKET'], foot: 'A FARCE ON WHEELS', sky: ['#1d5a58', '#1d5a58'], picture: ticket },
  { title: ['THE MISSING', 'HAT'], foot: 'LAST TWO WEEKS', sky: ['#7d2030', '#3a1226'], picture: hat },
  { title: ['WINTER', 'WALTZ'], foot: 'THE CHRISTMAS SHOW', sky: ['#2d5f9c', '#16264f'], picture: snowflake },
] as const;

export function paintBills(c: Painter) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  BILLS.forEach(({ title, foot, sky, picture }, i) => {
    c.save();
    c.translate(spotOf(i), BILL.top);
    c.beginPath();
    c.rect(0, 0, BILL.width, BILL.height);
    c.clip();
    const paper = c.createLinearGradient(0, 0, 0, BILL.height);
    paper.addColorStop(0, sky[0]);
    paper.addColorStop(1, sky[1]);
    c.fillStyle = paper;
    c.fillRect(0, 0, BILL.width, BILL.height);
    picture(c);
    c.fillStyle = '#fbe7b6';
    title.forEach((line, row) => {
      c.font = `900 ${row ? 38 : 33}px Georgia, serif`;
      c.fillText(line, 125, 34 + row * 38, 222);
    });
    c.font = '700 20px Arial, sans-serif';
    c.fillText(foot, 125, 340, 222);
    c.strokeStyle = '#fbe7b6';
    c.lineWidth = 3;
    c.strokeRect(7, 7, BILL.width - 14, BILL.height - 14);
    c.restore();
  });
  for (const [x, w, field, ink, text] of [
    [0, 316, '#10231f', '#f4e6bf', 'STAGE DOOR'],
    [324, 316, '#4c1520', '#ffd98c', 'BOX OFFICE'],
    [648, 374, '#5a1a24', '#ffe3a4', 'TONIGHT AT 8'],
  ] as const) {
    c.fillStyle = field;
    c.fillRect(x, SIGN.top, w, SIGN.height);
    c.fillStyle = ink;
    c.font = '900 42px Georgia, serif';
    c.fillText(text, x + w / 2, SIGN.top + 32, w - 30);
  }
}
