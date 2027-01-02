import type { RoleType } from '@yard/shared-utils';
import { type CareerSide, type CaseRecord, RANK_POINTS } from './career';
import { rankFor } from './career-ranks';
import { MEDALS } from './medals';
import { missionFor } from './season-missions';
import { isSeasonal, SEASONAL_WORLDS, SEASONS } from './seasons';
import { THEME_NAMES } from './theme-registry';
import {
  isEarned,
  isWorn,
  lookFor,
  newlyEarned,
  OUTFITS,
  onlyEarned,
  outfitForSeason,
  outfitsIn,
  progressFrom,
  putOn,
  readWardrobe,
  STANDARD_WARDROBE,
  standardLook,
  VEHICLE_STYLES,
  type WardrobeItem,
} from './wardrobe';

const ITEMS: readonly WardrobeItem[] = [...OUTFITS, ...VEHICLE_STYLES];
const career = (side: CareerSide, points: number): CaseRecord => ({
  channel: side,
  side,
  won: true,
  rounds: 9,
  points,
});
const at = (side: CareerSide, rank: number) => progressFrom([career(side, RANK_POINTS[rank])], []);
const FRESH = progressFrom([], []);
const find = (id: string) => {
  const item = ITEMS.find((each) => each.id === id);
  if (!item) throw new Error(`No ${id}`);
  return item;
};
const DRESSED = ['phone-box', 'jack', 'christmas', 'steam', 'barge'].reduce(
  (wardrobe, id) => putOn(find(id), wardrobe),
  STANDARD_WARDROBE
);

describe('wardrobe unlocks', () => {
  it('isEarned_forAFreshPlayer_ownsTwoOutfitsPerWorldAndASecondTaxi', () => {
    for (const world of THEME_NAMES) {
      expect(outfitsIn(world).filter((outfit) => isEarned(outfit, FRESH))).toHaveLength(2);
    }
    const styles = VEHICLE_STYLES.filter((style) => isEarned(style, FRESH) && style.id !== 'standard');
    expect(styles.map(({ id }) => id)).toEqual(['black']);
  });

  it('isEarned_forASavedCareer_givesEverythingUpToItsRank', () => {
    const owned = (progress: typeof FRESH) =>
      ITEMS.filter(({ unlock }) => unlock.kind === 'rank')
        .filter((item) => isEarned(item, progress))
        .map(({ id }) => id);
    expect(owned(at('fugitive', 2))).toEqual(['jogger', 'sweep', 'prisoner', 'roller', 'grand-wig', 'inspector']);
    expect(owned(at('fugitive', 8))).toEqual([
      ...['jogger', 'sweep', 'pearly', 'beefeater'],
      ...['prisoner', 'seeker', 'roller', 'astronaut'],
      ...['grand-wig', 'candelabra'],
      ...['inspector', 'green-bin'],
    ]);
    expect(owned(at('detective', 3))).toEqual(['jack', 'wartime', 'steam']);
  });

  it.each([
    ['close-shave', 'gent'],
    ['ghost', 'phone-box'],
    ['team-effort', 'christmas'],
    ['river-rat', 'barge'],
    ['grand-tour', 'armour', 'stacked'],
    ['double-trouble', 'flamingo'],
    ['gone-by-morning', 'weathercock'],
  ])('isEarned_withTheMedal_%s_opens_%s', (medal, ...ids) => {
    const opened = newlyEarned(FRESH, progressFrom([], [medal]));
    expect(opened.map((item) => item.id)).toEqual(ids);
  });

  it('isEarned_withASeasonsMission_opensThatSeasonsDisguiseInThatWorldOnly', () => {
    for (const season of SEASONS) {
      for (const world of SEASONAL_WORLDS) {
        const opened = newlyEarned(FRESH, progressFrom([], [], [`${season}-${world}`]));
        expect(opened).toEqual([outfitForSeason(season, world)]);
      }
    }
  });

  it('howToEarn_onEveryLockedItem_namesTheRealMedalRankOrMission', () => {
    for (const item of ITEMS) {
      const { how, unlock } = item;
      if (unlock.kind === 'start') expect(how).toBe('');
      else if (unlock.kind === 'rank') expect(how).toContain(rankFor(unlock.side, unlock.rank).title);
      else if (unlock.kind === 'midnight') expect(how).toContain('The Midnight Conspiracy');
      else if (unlock.kind === 'season') {
        if (item.type !== 'outfit' || !isSeasonal(item.world)) throw new Error(`${item.id} has no season`);
        expect(how).toContain(missionFor(unlock.season, item.world).name);
      } else expect(how).toContain(MEDALS.find(({ id }) => id === unlock.id)?.name);
    }
  });

  it('newlyEarned_whenARankIsSkipped_givesBothRanksWorth', () => {
    const both = ['jogger', 'sweep', 'prisoner', 'roller', 'grand-wig', 'inspector'];
    expect(newlyEarned(FRESH, at('fugitive', 2)).map(({ id }) => id)).toEqual(both);
    expect(newlyEarned(at('fugitive', 2), at('fugitive', 2))).toEqual([]);
  });
});

describe('saved wardrobe', () => {
  it.each([
    null,
    'trench',
    7,
    [],
    { outfits: null, vehicles: 3 },
    { outfits: { classic: ['pearly'], barbie: 'witch' }, vehicles: { taxi: 'barge', bus: 'standard ' } },
  ])('readWardrobe_ofDamagedData_%j_dressesHimAsUsual', (saved) => {
    expect(readWardrobe(saved)).toEqual(STANDARD_WARDROBE);
  });

  it('readWardrobe_partlyDamaged_keepsWhatMakesSense', () => {
    const worn = readWardrobe({ outfits: { classic: 'pearly', barbie: 'nope' }, vehicles: { taxi: 'jack', bus: 9 } });
    expect(worn.outfits).toEqual({ ...STANDARD_WARDROBE.outfits, classic: 'pearly' });
    expect(worn.vehicles).toEqual({ ...STANDARD_WARDROBE.vehicles, taxi: 'jack' });
  });

  it('readWardrobe_ofItsOwnSave_returnsTheSameChoices', () => {
    expect(readWardrobe(JSON.parse(JSON.stringify(DRESSED)))).toEqual(DRESSED);
  });

  it('onlyEarned_forAFreshPlayer_takesOffEverythingNotYetTheirs', () => {
    expect(onlyEarned(DRESSED, FRESH)).toEqual(STANDARD_WARDROBE);
    expect(onlyEarned(putOn(find('tourist'), DRESSED), FRESH).outfits.classic).toBe('tourist');
    expect(onlyEarned(DRESSED, progressFrom([], ['ghost'])).outfits.classic).toBe('phone-box');
  });
});

describe('lookFor', () => {
  const HUNTERS: readonly (RoleType | null)[] = [
    null,
    'detective1',
    'detective2',
    'detective3',
    'detective4',
    'detective5',
  ];

  it.each(HUNTERS)('lookFor_%s_seesTheWorldsOwnMrXAndPlainVehicles', (viewer) => {
    const wearing = ['armour', 'flamingo'].reduce((worn, id) => putOn(find(id), worn), DRESSED);
    for (const theme of THEME_NAMES) expect(lookFor(viewer, wearing, theme)).toEqual(standardLook(theme));
  });

  it('standardLook_inEachWorld_isTheFirstOutfitOnItsRail', () => {
    for (const theme of THEME_NAMES) expect(standardLook(theme).outfit).toBe(outfitsIn(theme)[0].id);
    expect(THEME_NAMES.map((theme) => standardLook(theme).outfit)).toEqual(
      expect.arrayContaining(['trench', 'dark-robes', 'stage', 'president'])
    );
  });

  it('lookFor_mrX_seesWhatHePutOnInThatWorld', () => {
    expect(lookFor('culprit', DRESSED, 'classic')).toEqual({ outfit: 'phone-box', vehicles: DRESSED.vehicles });
    expect(lookFor('culprit', DRESSED, 'barbie').outfit).toBe('stage');
  });

  it('putOn_oneThing_changesNothingElse', () => {
    const worn = putOn(find('wartime'), DRESSED);
    expect(isWorn(find('wartime'), worn)).toBe(true);
    expect(isWorn(find('christmas'), worn)).toBe(false);
    expect({ ...worn, vehicles: { ...worn.vehicles, bus: 'christmas' } }).toEqual(DRESSED);
  });
});
