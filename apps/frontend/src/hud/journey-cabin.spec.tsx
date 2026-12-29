// @vitest-environment jsdom

import { render } from '@testing-library/react';
import { journeyLine } from '../core/journey-lines';
import type { TransportKind } from '../core/map-data';
import type { Journey } from '../stores/journey-store';
import { Cabin } from './journey-cabin';

function wordsInside(theme: Journey['theme'], ride: TransportKind, hushed = false) {
  const trip = { ride, theme, hushed, onFoot: false, role: 'detective1', destination: 101 } as const;
  const line = journeyLine(trip, '', []);
  const journey: Journey = { ...trip, id: 1, controller: new AbortController(), line, place: 'Toque Gardens' };
  return render(<Cabin journey={journey} built={false} />).container.textContent;
}

it('cabin_torontoBike_hasNoMeterAndNoLicence', () => {
  expect(wordsInside('classic', 'taxi')).toMatch(/163.*£/);
  expect(wordsInside('toronto', 'taxi')).toBe('');
});

it('cabin_torontoStreetcar_showsItsRouteAndWhereItGoes', () => {
  expect(wordsInside('toronto', 'bus')).toMatch(/^501Toque Gardens/);
  expect(wordsInside('toronto', 'bus', true)).not.toContain('Toque Gardens');
});

it('cabin_torontoSubway_namesTheNextStopAndSaysNothingAboutHats', () => {
  expect(wordsInside('toronto', 'underground')).toBe('Toque Gardens');
});

it('cabin_torontoFerry_carriesItsOwnName', () => {
  expect(wordsInside('toronto', 'river')).toBe('SLOW GOOSE');
});
