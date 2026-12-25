import * as THREE from 'three';
import { atmosphereNamed } from './atmospheres';
import { DISTRICTS } from './districts';
import { luminance, skyPalette } from './sky-palette';

const away = (colour: THREE.Color, other: number) => {
  const wanted = new THREE.Color(other);
  return Math.hypot(colour.r - wanted.r, colour.g - wanted.g, colour.b - wanted.b);
};

it.each([
  ...DISTRICTS,
  'harry-potter',
  'barbie',
  'hunger-games',
  'hunger-games-street',
  'hunger-games-day',
  'hunger-games-night',
  'hunger-games-moonless',
  'toronto',
  'trafalgar-square',
])('skyPalette_%s_keepsThePaintedZenithAndNeverLeavesARange', (name) => {
  const atmosphere = atmosphereNamed(name);
  const { ramp } = skyPalette(atmosphere);
  expect(away(ramp(1), atmosphere.zenith)).toBeLessThan(0.12);
  for (let height = 0; height <= 1; height += 0.02) {
    for (const channel of ramp(height).toArray()) {
      expect(channel).toBeGreaterThanOrEqual(0);
      expect(channel).toBeLessThanOrEqual(1);
    }
  }
});

it('skyPalette_betweenStops_changesWithoutASeam', () => {
  const { ramp } = skyPalette(atmosphereNamed('city'));
  for (let step = 1; step <= 500; step++) {
    const [here, before] = [ramp(step / 500), ramp((step - 1) / 500)];
    expect(Math.abs(luminance(here) - luminance(before))).toBeLessThan(0.06);
  }
});

it('skyPalette_warmSun_glowsUnderIt', () => {
  const { glow, key } = skyPalette(atmosphereNamed('east'));
  expect(glow.dot(new THREE.Vector2(key.x, key.z))).toBeGreaterThan(0);
});

it('skyPalette_moonlight_glowsAcrossFromTheMoon', () => {
  const { glow, key } = skyPalette(atmosphereNamed('city'));
  expect(glow.dot(new THREE.Vector2(key.x, key.z))).toBeLessThan(0);
});

it('skyPalette_dayAndNight_areToldApart', () => {
  const [noon, midnight] = ['kensington', 'westminster'].map((name) => skyPalette(atmosphereNamed(name)));
  expect(noon.day).toBeGreaterThan(0.9);
  expect(noon.stars).toBe(0);
  expect(midnight.day).toBeLessThan(0.1);
  expect(midnight.stars).toBeGreaterThan(0.5);
  expect(noon.brightness).toBeGreaterThan(midnight.brightness * 5);
});

it('skyPalette_rain_hidesTheStars', () => {
  expect(skyPalette(atmosphereNamed('soho')).stars).toBe(0);
});

it.each(['harry-potter', 'barbie', 'hunger-games', 'hunger-games-street', 'toronto', 'kensington', 'nowhere'])(
  'atmosphereNamed_%s_staysDry',
  (name) => {
    expect(atmosphereNamed(name).weather ?? 'none').toBe('none');
  }
);
