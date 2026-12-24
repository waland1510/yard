import { makeRng } from './rng';
import { markGround } from './street-decals';
import { StreetKit } from './street-kit';
import { FRONTAGE } from './street-plan';

function marked(fine: boolean, west: 'court' | 'river' | 'scene' = 'court') {
  const kit = new StreetKit(fine, makeRng(9));
  const roads = (['north', 'east', 'south'] as const).map((dir) => ({ dir, mouth: 'road' as const, walls: [0, 24] }));
  markGround(kit, {
    name: 'north',
    arms: [...roads, { dir: 'west', mouth: west, walls: [null, null] }],
    asphalt: 0x333333,
    road: 0.02,
    paving: 0.12,
  });
  return kit;
}

const spots = (kit: StreetKit) => Array.from(kit.layers.get('mark')?.geometry().attributes.position.array ?? []);

it('markGround_lowTier_drawsNothing', () => {
  expect(marked(false).layers.size).toBe(0);
});

it('markGround_highTier_isOneLayerThatRepeatsExactly', () => {
  const kit = marked(true);
  expect([...kit.layers.keys()]).toEqual(['mark']);
  expect(spots(kit)).toEqual(spots(marked(true)));
});

it('markGround_everyMark_liesJustAboveRoadOrPaving', () => {
  const heights = spots(marked(true)).filter((_, i) => i % 3 === 1);
  for (const y of heights) expect(Math.min(Math.abs(y - 0.02), Math.abs(y - 0.12))).toBeLessThan(0.02);
  expect(heights.every((y) => y > 0.02)).toBe(true);
});

it.each(['river', 'scene'] as const)('markGround_%sArm_staysClear', (mouth) => {
  const places = spots(marked(true, mouth));
  for (let i = 0; i < places.length; i += 3) expect(places[i]).toBeGreaterThan(-9);
});

it('markGround_wear_staysOnTheStreet', () => {
  const places = spots(marked(true));
  for (let i = 0; i < places.length; i += 3) {
    const [x, z] = [Math.abs(places[i]), Math.abs(places[i + 2])];
    expect(Math.min(x, z)).toBeLessThan(FRONTAGE + 0.4);
  }
});
