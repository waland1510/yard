import { FURNITURE, ON_WALLS } from './room-furniture';
import { GUESTS, type Guest } from './room-guests';
import type { Outlook } from './room-outlook';
import { BAY, COUNTERS, HANGINGS, type Opening, TABLES, THINGS, visitorOf, windowPlan } from './window-plan';

const LUCKS = Array.from({ length: 160 }, (_, i) => (i + 0.5) / 160);
const HOLE: Opening = { x: 0, back: 0, yaw: 0, w: 1.5, h: 2 };
const HOME: Outlook = { kind: 'home', room: [2.6, 3.4, 3.6, 0.9], panes: [2, 4], light: 1.6, drapes: 1 };
const OFFICE: Outlook = { kind: 'office', room: [2.8, 4.7, 6, 0.7], panes: [3, 4], light: 1.8, drapes: 0 };
const SHOP: Outlook = { kind: 'shop', room: [4.8, 3.4, 5.5, 0.6], panes: [2, 1], light: 1.3, drapes: 0 };
const EVERY = [HOME, OFFICE, SHOP, { ...HOME, room: [5.2, 3, 4, 0.9] }, { ...OFFICE, room: [5, 2.9, 6, 0.7] }] as const;

it.each(['home', 'office'] as const)('windowPlan_%s_knowsEveryPaintedPictureByItsPlace', (kind) => {
  expect(FURNITURE[kind]).toHaveLength(THINGS[kind].length);
  expect(ON_WALLS[kind]).toHaveLength(HANGINGS[kind].length);
});

it('windowPlan_shop_isFollowedByTheCountersAndTablesOfThoseThatServe', () => {
  expect([THINGS.shop.length, COUNTERS + 2, TABLES + 2]).toEqual([COUNTERS, TABLES, FURNITURE.shop.length]);
});

it('windowPlan_theSameLuck_givesTheSameRoom', () => {
  for (const luck of LUCKS) expect(windowPlan(HOME, [HOLE], luck)).toEqual(windowPlan(HOME, [HOLE], luck));
});

it.each(EVERY)('windowPlan_$kind_$room_standsEverythingInsideItsWalls', (outlook) => {
  const [across, , depth] = outlook.room;
  for (const luck of LUCKS) {
    const { stood, hung } = windowPlan(outlook, [HOLE], luck);
    for (const { x, away } of stood) {
      expect(x).toBeGreaterThan(0.4);
      expect(x).toBeLessThan(across - 0.4);
      expect(away).toBeGreaterThan(1);
      expect(away).toBeLessThan(depth);
    }
    for (const { wall, along } of hung) {
      expect(along).toBeGreaterThanOrEqual(0.86);
      expect(along).toBeLessThanOrEqual((wall === 'back' ? across : depth) - 0.86);
    }
  }
});

it('windowPlan_office_hangsNothingTwice', () => {
  for (const luck of LUCKS) {
    const hung = windowPlan(OFFICE, [HOLE], luck).hung.map(({ what }) => what);
    expect(hung.length).toBeGreaterThan(5);
    expect(new Set(hung).size).toBe(hung.length);
  }
});

it('windowPlan_overManyLucks_usesEveryPiece', () => {
  for (const outlook of [HOME, OFFICE]) {
    const plans = LUCKS.map((luck) => windowPlan(outlook, [HOLE], luck));
    expect(new Set(plans.flatMap(({ stood }) => stood.map(({ what }) => what))).size).toBe(THINGS[outlook.kind].length);
    expect(new Set(plans.flatMap(({ hung }) => hung.map(({ what }) => what))).size).toBe(HANGINGS[outlook.kind].length);
  }
});

it('windowPlan_withAGuest_neverHidesThemBehindCurtains', () => {
  const drapes = LUCKS.map((luck) => windowPlan({ ...HOME, guest: 'reader' }, [HOLE], luck).drapes);
  for (const each of drapes) {
    expect(each?.closed).toBe(false);
    expect(each?.drawn).toBeLessThanOrEqual((HOLE.w / 2) * 0.3);
    expect(each?.blind).toBeLessThan(HOLE.h * 0.22);
  }
  expect(LUCKS.some((luck) => windowPlan(HOME, [HOLE], luck).drapes?.closed)).toBe(true);
});

it('windowPlan_pub_seatsOtherPeopleAtEachTable', () => {
  const wide = { ...SHOP, room: [5.3, 3.1, 5.5, 0.6], guest: 'drinkers' } as const;
  const tables = LUCKS.map((luck) => windowPlan(wide, [HOLE], luck).stood.filter(({ what }) => what === 'customers'));
  expect(Math.max(...tables.map(({ length }) => length))).toBe(2);
  for (const each of tables) expect(new Set(each.map(({ slot }) => slot % 2)).size).toBe(each.length);
});

it.each([
  ['drinkers', 'pub'],
  ['coffee', 'cafe'],
  [undefined, undefined],
] as const)('windowPlan_shopWith_%s_isA_%s', (guest, trade) => {
  expect(windowPlan({ ...SHOP, guest }, [HOLE], 0.3).trade).toBe(trade);
});

it('windowPlan_highOffice_hasLampsOnRodsAndALowOneHasNone', () => {
  expect(windowPlan(OFFICE, [HOLE], 0.3)).toMatchObject({ high: true, pendant: 'globe' });
  const low = windowPlan({ ...OFFICE, room: [2.8, 2.9, 6, 0.7] }, [HOLE], 0.3);
  expect([low.high, low.pendant]).toEqual([false, undefined]);
});

it('visitorOf_everyGuest_takesOneOfTheirOwnPoses', () => {
  for (const guest of Object.keys(GUESTS) as Guest[]) {
    const takes = LUCKS.map((luck) => visitorOf({ ...HOME, guest }, 1.5, luck)?.take ?? -1);
    expect(Math.min(...takes)).toBe(0);
    expect(Math.max(...takes)).toBe(GUESTS[guest].length - 1);
  }
});

it.each<Guest>(['cat', 'reader'])('visitorOf_%sInABay_isAtAWindowAndNotBetweenTwo', (guest) => {
  const bay = { room: {}, x: BAY.step, back: 0, yaw: 0 };
  for (const luck of LUCKS) {
    const at = Math.abs(visitorOf({ ...HOME, guest, bay }, 0.8, luck)?.x ?? 0);
    expect(Math.abs(at - BAY.step)).toBeLessThanOrEqual(0.2);
  }
});
