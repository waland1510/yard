import { wording } from '../i18n/wording';
import { allNodes, BANK, LANDMARK_NAMES, nodeDisplayName } from './map-data';
import { streetName } from './street-names';
import { isInLondon, THEME_NAMES } from './theme-registry';

const STREETS = allNodes()
  .map(({ id }) => id)
  .filter((id) => !LANDMARK_NAMES[id]);

describe('street names', () => {
  it.each(THEME_NAMES)('streetName_everyStopIn_%s_isShortAndUnique', (theme) => {
    const names = STREETS.map((id) => streetName(id, theme));
    expect(names.filter((name) => /[#\d]|undefined/.test(name))).toEqual([]);
    expect(names.filter((name) => name.length > 16)).toEqual([]);
    expect(new Set([...names, ...Object.values(LANDMARK_NAMES)]).size).toBe(
      names.length + Object.keys(LANDMARK_NAMES).length
    );
  });

  it('streetName_otherThemes_neverBorrowALondonStreet', () => {
    const london = new Set(STREETS.map((id) => streetName(id, 'classic')));
    for (const theme of THEME_NAMES.filter((name) => name !== 'classic')) {
      expect(STREETS.filter((id) => london.has(streetName(id, theme)))).toEqual([]);
    }
  });

  it('nodeDisplayName_onceAStopIsALandmark_usesThatName', () => {
    expect(nodeDisplayName(84, 'classic')).toBe('Pickpocket Lane');
    LANDMARK_NAMES[84] = 'The Lighthouse';
    try {
      for (const theme of THEME_NAMES.filter(isInLondon)) expect(nodeDisplayName(84, theme)).toBe('The Lighthouse');
      expect(nodeDisplayName(84, 'toronto')).not.toBe('The Lighthouse');
    } finally {
      delete LANDMARK_NAMES[84];
    }
  });

  it('whereIs_byTheKindOfStreet_readsNaturally', () => {
    const { whereIs } = wording().places;
    expect([84, 114, 184, 86, 197, BANK].map((node) => whereIs({ node, theme: 'classic' }))).toEqual([
      'on Pickpocket Lane',
      'on Red Tape Road',
      'at Custard Row',
      'at Moustache Mews',
      'at Invisible Wall',
      'at Bank',
    ]);
  });
});
