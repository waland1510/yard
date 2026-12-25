import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { cityLook, hasCity, loadCity } from './film-cities';
import { buildNightCity } from './night-city';

function ranges(group: THREE.Group) {
  const found: number[] = [];
  group.traverse((part) => {
    const { material } = part as THREE.Mesh;
    for (const m of material ? [material].flat() : []) {
      if (!(m instanceof THREE.ShaderMaterial)) continue;
      for (const [name, uniform] of Object.entries(m.uniforms)) if (/range/i.test(name)) found.push(...uniform.value);
    }
  });
  return found;
}

beforeEach(() => installFakeCanvas());

it.each(['classic', 'harry-potter', 'barbie', 'hunger-games'])(
  'seeFurther_in%sCity_movesAllHazeAndPutsItBack',
  async (theme) => {
    await loadCity(theme);
    for (const fine of [true, false]) {
      const city = buildNightCity(cityLook(theme), fine);
      const near = ranges(city.group);
      expect(near.length).toBeGreaterThan(0);
      city.seeFurther(3);
      city.seeFurther(2.5);
      ranges(city.group).forEach((far, i) => {
        expect(far).toBeCloseTo(near[i] * 2.5);
      });
      city.seeFurther(1);
      expect(ranges(city.group)).toEqual(near);
      city.dispose();
    }
  }
);

it('cityLook_perWorld_hasItsOwnSkylineAndLondonStandsInElsewhere', async () => {
  await Promise.all(['harry-potter', 'barbie'].map(loadCity));
  const london = cityLook('classic');
  expect(hasCity('classic')).toBe(true);
  expect(london.without).toEqual([]);
  const looks = ['harry-potter', 'barbie'].map(cityLook);
  expect(new Set([london, ...looks]).size).toBe(3);
  for (const look of looks) {
    expect(look.without).toContain('stPauls');
    expect(look.raise).toBeDefined();
  }
});

it('cityLook_hungerGames_keepsLondonsSightsAndAddsItsOwn', async () => {
  await loadCity('hunger-games');
  const capitol = cityLook('hunger-games');
  expect(capitol).not.toBe(cityLook('classic'));
  expect(capitol.without).toEqual([]);
  expect(capitol.raise).toBeDefined();
});
