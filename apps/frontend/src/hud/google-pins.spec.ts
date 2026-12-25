// @vitest-environment jsdom

import { cleanup, renderHook } from '@testing-library/react';
import type { Player, SquadPin } from '@yard/shared-utils';
import { useGooglePins } from './google-pins';

const PINS: SquadPin[] = [{ role: 'detective2', node: 46 }];
const COLORS = { detective2: '#f6c945' };

const drawn: google.maps.Icon[] = [];
class Marker {
  constructor({ icon }: { icon: google.maps.Icon }) {
    drawn.push(icon);
  }
  setMap = vi.fn();
}

const lettering = ({ url }: google.maps.Icon) =>
  new DOMParser().parseFromString(decodeURIComponent(url.slice(url.indexOf(',') + 1)), 'image/svg+xml').documentElement
    .textContent;

function pinsFor(username: string) {
  const map = { current: {} as google.maps.Map };
  const players = [{ id: 2, role: 'detective2', username, position: 5 } as Player];
  renderHook(() => useGooglePins(map, true, PINS, players, COLORS));
  return drawn.map(lettering);
}

beforeEach(() => {
  drawn.length = 0;
  vi.stubGlobal('google', { maps: { Marker, Point: class {}, Size: class {} } });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('useGooglePins', () => {
  it.each([
    ['Ada', 'A'],
    ['🦊 Fox', '🦊'],
    ['<b>Ada</b>', '<'],
    ['&rew', '&'],
    ['"Ace"', '"'],
  ])('googlePins_forADetectiveNamed %s_showTheFirstCharacter %s', (username, first) => {
    expect(pinsFor(username)).toEqual([first]);
  });

  it.each([
    ['half an emoji', '\ud83e'],
    ['a control character', '\u0007'],
    ['an invisible mark', '\u200e'],
  ])('googlePins_forANameStartingWith %s_showTheNextCharacter', (_, unseen) => {
    expect(pinsFor(`${unseen}Ada`)).toEqual(['A']);
  });
});
