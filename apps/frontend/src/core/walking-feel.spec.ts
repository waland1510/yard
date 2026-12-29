import { EASY_FEEL, readFeel, SENSITIVITY, VIEW } from './walking-feel';

it.each([undefined, null, 'fast', 7, {}, { sensitivity: 'x', view: Number.NaN, inverted: 1 }])(
  'readFeel_with%j_givesOurOwnChoice',
  (saved) => {
    expect(readFeel(saved)).toEqual(EASY_FEEL);
  }
);

it('readFeel_keepsWhatWasChosen_withinWhatIsPlayable', () => {
  const chosen = { sensitivity: 1.4, inverted: true, view: 80, bobbing: false };
  expect(readFeel(chosen)).toEqual(chosen);
  expect(readFeel({ ...chosen, sensitivity: 900, view: 5 })).toMatchObject({
    sensitivity: SENSITIVITY.most,
    view: VIEW.least,
  });
});
