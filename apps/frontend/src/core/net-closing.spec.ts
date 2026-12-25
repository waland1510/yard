import { FULL_GAME, type Move, type RoleType } from '@yard/shared-utils';
import type { Reader } from '../i18n/facts';
import { BANK, HOLBORN, KINGS_CROSS } from './map-data';
import { type NetWatch, netLine, watchNet } from './net-closing';
import { getTheme } from './theme-registry';

const by = (...roles: RoleType[]): Move[] => roles.map((role) => ({ role, type: 'taxi', position: 1 }));
const stops = (count: number) => new Set(Array.from({ length: count }, (_, i) => i + 1));
const watching = (count: number, moves: Move[] = by('culprit')): NetWatch => ({
  lit: stops(count),
  moves,
  closing: null,
});
const HIS_MOVE = by('culprit', 'culprit');
const OUR_MOVE = by('culprit', 'detective1');

describe('watchNet', () => {
  it.each([
    ['hisTicket', HIS_MOVE],
    ['aDetective', OUR_MOVE],
  ])('watchNet_whenStopsDropAfter%s_closesTheNet', (_, moves) => {
    const { closing } = watchNet(watching(31), stops(9), moves, FULL_GAME);
    expect(closing).toMatchObject({ from: 31, to: 9, over: false });
    expect(closing?.dying.size).toBe(22);
    expect(Math.min(...(closing?.dying.values() ?? []))).toBe(0);
  });

  it.each([
    ['rises', stops(12)],
    ['staysTheSame', stops(9)],
    ['isSwitchedOff', null],
  ])('watchNet_whenTheCount%s_staysQuiet', (_, lit) => {
    expect(watchNet(watching(9), lit, HIS_MOVE, FULL_GAME).closing).toBeNull();
  });

  it('watchNet_whenTheLampsComeOn_staysQuiet', () => {
    expect(watchNet({ ...watching(9), lit: null }, stops(3), OUR_MOVE, FULL_GAME).closing).toBeNull();
  });

  it('watchNet_whenHeSurfaces_leavesItToTheReveal', () => {
    const before = watching(31, by('culprit', 'culprit'));
    expect(watchNet(before, stops(1), by('culprit', 'culprit', 'culprit'), FULL_GAME).closing).toBeNull();
  });

  it('watchNet_whenAnotherGameLoads_staysQuiet', () => {
    expect(watchNet(watching(31, OUR_MOVE), stops(9), by('culprit'), FULL_GAME).closing).toBeNull();
  });

  it('watchNet_whileACaptionIsUp_countsFromWhereTheRunBegan', () => {
    const first = watchNet(watching(31), stops(9), HIS_MOVE, FULL_GAME);
    const second = watchNet(first, stops(8), [...HIS_MOVE, ...by('detective1')], FULL_GAME);
    expect(second.closing).toMatchObject({ runId: first.closing?.runId, from: 31, to: 8 });
    expect(second.closing?.dying.size).toBe(23);
  });

  it('watchNet_onceTheCaptionIsOver_startsAfresh', () => {
    const first = watchNet(watching(31), stops(9), HIS_MOVE, FULL_GAME);
    const over = { ...first, closing: first.closing && { ...first.closing, over: true } };
    const second = watchNet(over, stops(8), [...HIS_MOVE, ...by('detective1')], FULL_GAME);
    expect(second.closing).toMatchObject({ from: 9, to: 8 });
  });
});

describe('netLine', () => {
  const lineFor = (from: number, lit: ReadonlySet<number>, reader?: Reader) => {
    const closing = watchNet(watching(from), lit, OUR_MOVE, FULL_GAME).closing;
    return closing && netLine(closing, lit, getTheme('harry-potter'), reader);
  };

  it('netLine_withManyLeft_saysHowFarTheNetClosed', () => {
    expect(lineFor(31, stops(9))).toEqual({ title: 'The net closes: 31 to 9', mood: 'closing' });
  });

  it('netLine_withFewLeft_saysHowFewHidingPlacesRemain', () => {
    expect(lineFor(9, new Set([BANK, HOLBORN, KINGS_CROSS]))).toEqual({
      title: 'Only 3 places left to hide',
      detail: 'The net closes: 9 to 3',
      mood: 'tight',
    });
  });

  it('netLine_withOneLeft_namesTheStop', () => {
    expect(lineFor(3, new Set([KINGS_CROSS]))).toEqual({
      title: 'Nowhere left to hide',
      detail: 'Bellatrix must be at King’s Cross',
      mood: 'cornered',
    });
  });

  it('netLine_withOneLeftOnTheFugitivesScreen_speaksToThem', () => {
    expect(lineFor(3, new Set([KINGS_CROSS]), 'fugitive')).toEqual({
      title: 'Nowhere left to hide',
      detail: 'They know you’re at King’s Cross',
      mood: 'cornered',
    });
  });
});
