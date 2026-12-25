import { cutLetters } from '../raised-word';
import { makeRng } from '../rng';
import { slate } from '../stagecraft/camden-market-signs';
import type { Painter } from '../street-atlas';
import { emblem } from './emblem';

const DAUB = '700 {} "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
const WHITEWASH = '#e9e2d0';
const SOOT = '#15120f';

const rough =
  (ground: string, seed: number, stamp = ''): Painter =>
  (ctx, glow, w, h) => {
    const rng = makeRng(seed);
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, w, h);
    const board = Math.max(20, h / 6);
    for (let y = 0; y < h; y += board) {
      ctx.fillStyle = `rgba(0, 0, 0, ${0.06 + rng() * 0.2})`;
      ctx.fillRect(0, y, w, board);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < w / 6; i++) {
      ctx.fillStyle = `rgba(0, 0, 0, ${rng() * 0.25})`;
      ctx.fillRect(rng() * w, rng() * h, 10 + rng() * 60, 1 + rng() * 3);
    }
    if (stamp) {
      ctx.fillStyle = 'rgba(233, 226, 208, 0.42)';
      ctx.font = DAUB.replace('{}', `${h * 0.075}px`);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stamp, w / 2, h * 0.075, w * 0.9);
    }
    glow.fillStyle = 'rgba(64, 44, 24, 0.45)';
    glow.fillRect(0, 0, w, h);
  };

const daubed = (text: string, face = WHITEWASH) => cutLetters({ text, face, edge: SOOT, glow: 0.4, font: DAUB });

const chalked =
  (text: string, ground: string): Painter =>
  (ctx, glow, w, h) => {
    rough(ground, text.length * 13)(ctx, glow, w, h);
    ctx.fillStyle = WHITEWASH;
    ctx.font = DAUB.replace('{}', `${h * 0.56}px`);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h * 0.54, w * 0.9);
  };

const decree =
  ([head, first, second]: readonly [string, string, string]): Painter =>
  (ctx, _, w, h) => {
    ctx.fillStyle = '#e4dfd2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#7d1a1a';
    ctx.fillRect(0, 0, w, h * 0.3);
    emblem(ctx, w / 2, h * 0.15, h * 0.11);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7d1a1a';
    ctx.font = `700 ${h * 0.15}px Georgia, serif`;
    ctx.fillText(head, w / 2, h * 0.44, w * 0.88);
    ctx.fillStyle = '#1d1b1c';
    ctx.font = `600 ${h * 0.09}px Georgia, serif`;
    ctx.fillText(first, w / 2, h * 0.66, w * 0.88);
    ctx.fillText(second, w / 2, h * 0.8, w * 0.88);
  };

export const SIGNS: Readonly<Record<string, Painter>> = {
  market: rough('#2a2623', 12, 'DISTRICT TWELVE · OLD COAL STORE · CONDEMNED'),
  camden: daubed('THE HOB'),
  'market word': daubed('ASK NO NAMES', '#d9b04a'),
  noodles: rough('#3a2a22', 5),
  'noodles word': daubed('HOT STEW'),
  jerk: rough('#27302b', 8),
  'jerk word': daubed('WILD GAME'),
  vinyl: rough('#2c2a30', 11),
  'vinyl word': daubed('LAMP OIL'),
  punk: rough('#33271f', 14),
  'punk word': daubed('MENDING'),
  'RAG & RIOT': chalked('SALT & SOAP', '#2c3238'),
  'SECOND SKIN': chalked('OLD BOOTS', '#33271f'),
  'TIN DRUM TATTOO': chalked('TIN & TALLOW', '#3a3426'),
  'LOCK & BARREL': chalked('ROPE & WIRE', '#26302a'),
  'BOOTS & BELTS': chalked('PELTS', '#3a2622'),
  CURIOS: chalked('HERBS & ROOTS', '#2a2a22'),
  'gig NOISE': decree(['CURFEW', 'ALL INDOORS', 'BY NIGHTFALL']),
  'gig LOUD': decree(['NOTICE', 'TRADE BY PERMIT', 'ONLY']),
  'gig THE LOCKS': decree(['REAPING DAY', 'ATTENDANCE', 'IS REQUIRED']),
  'gig TIN DRUM': decree(['RATIONS', 'GRAIN AND OIL', 'ONE TOKEN EACH']),
  'gig NIGHT BUS': decree(['REWARD', 'FOR THE NAMES', 'OF POACHERS']),
  'gig BRASSNECK': decree(['DANGER', 'THE FENCE', 'IS LIVE']),
  'gig RIOT CATS': decree(['TONIGHT', 'MANDATORY VIEWING', 'IN THE SQUARE']),
  'gig LIVE NW1': decree(['ORDER', 'IS PEACE', 'PEACE IS ORDER']),
  'slate 0': slate([
    ['HOT STEW', ''],
    ['SMALL BOWL', '1'],
    ['BIG BOWL', '2'],
    ['WITH MEAT', '3'],
    ['WHICH MEAT', '?'],
    ['BREAD HEEL', '1'],
  ]),
  'slate 1': slate([
    ['WILD GAME', ''],
    ['SQUIRREL', '2'],
    ['RABBIT', '4'],
    ['WILD TURKEY', '9'],
    ['GREENS', '1'],
    ['NO NAMES', '0'],
  ]),
};
