import * as THREE from 'three';
import { underLeaves } from './foliage';
import type { Paint, Part } from './repaint';
import { capitolPaint, capitolShowPaint, dreamPaint, wizardingPaint } from './world-paints';

const STONE: Part = { name: 'set-solid', pictured: false, glows: false, ground: false };
const PAVEMENT: Part = { ...STONE, name: 'set-paving', pictured: true, ground: true };

function painted(paint: Paint, colour: number, part: Part = STONE) {
  const now = new THREE.Color(colour);
  paint(now, part);
  return now.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
}

const hueOf = (colour: number) => new THREE.Color(colour).getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace).h;

it.each([
  ['orange', 0xd9741f],
  ['lemon', 0xe2c02e],
  ['carrot', 0xd8702a],
  ['cherry', 0xc22a24],
])('capitolPaint_%s_keepsItsHueAndStaysStrong', (_, colour) => {
  const { h, s, l } = painted(capitolPaint, colour);
  expect(h).toBeCloseTo(hueOf(colour), 1);
  expect(s).toBeGreaterThan(0.5);
  expect(l).toBeLessThan(0.62);
});

it.each([
  ['the Capitol', capitolPaint, STONE],
  ['the show grounds', capitolShowPaint, { ...STONE, pictured: true }],
  ['the wizards', wizardingPaint, { ...STONE, pictured: true }],
])('paint_wineRedsOf_%s_neverTurnBlue', (_, paint, part) => {
  for (const colour of [0x8c3a52, 0x9d4a60, 0x7a3046]) {
    const { h } = painted(paint, colour, part);
    expect(h < 0.15 || h > 0.85).toBe(true);
  }
});

it.each([
  ['the Capitol', capitolPaint],
  ['the dream town', dreamPaint],
])('paint_heartsOfHedgesAndFirsIn_%s_stayInTheShade', (_, paint) => {
  for (const colour of [0x12261c, 0x1a2212]) expect(painted(paint, colour).l).toBeLessThan(0.2);
});

it.each([0x3b5a30, 0x4b6430])('dreamPaint_fillingOfAHedge_%i_staysDarkerThanItsLeaves', (leaves) => {
  const filling = painted(dreamPaint, underLeaves(leaves).getHex());
  const { l } = painted(dreamPaint, leaves, { ...STONE, name: 'set-leaf' });
  expect(filling.l).toBeLessThan(l);
  expect(filling.h).toBeCloseTo(hueOf(leaves), 1);
});

it.each([
  ['the Capitol', capitolPaint],
  ['the show grounds', capitolShowPaint],
  ['the dream town', dreamPaint],
])('paint_leavesOnThePavementOf_%s_keepTheirColour', (_, paint) => {
  expect(painted(paint, 0xb34d21, PAVEMENT).h).toBeCloseTo(hueOf(0xb34d21), 2);
  expect(painted(paint, 0xb34d21, PAVEMENT).l).toBeLessThan(0.5);
  expect(painted(paint, 0x6d6a66, PAVEMENT).l).toBeGreaterThan(0.6);
});

it('capitolPaint_goodsForSale_areLeftAlone', () => {
  const { l } = painted(capitolPaint, 0x0e0d11, { ...STONE, name: 'set-ware' });
  expect(l).toBeLessThan(0.1);
});
