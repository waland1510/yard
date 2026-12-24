// @vitest-environment jsdom
import * as THREE from 'three';
import { installFakeCanvas } from '../test/fake-canvas';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { StreetKit } from './street-kit';
import { THEME_LOOKS } from './theme-looks';
import { createKnightBus } from './wizarding-vehicles';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

it.each(Object.keys(THEME_LOOKS))('themeStreet_%s_asksForTheSameNumbersOnBothTiers', (theme) => {
  const numbers = (fine: boolean) => {
    const rng = makeRng(9);
    const drawn: number[] = [];
    const counted = () => {
      drawn.push(rng());
      return drawn[drawn.length - 1];
    };
    const look = THEME_LOOKS[theme];
    const dressing = look?.dress(new StreetAtlas(), counted);
    const kit = new StreetKit(fine, makeRng(1));
    for (let turn = 0; turn < 4; turn++) dressing?.corner(counted, turn).face(kit, 3.8, 9.6);
    for (const spot of [1, 2]) dressing?.furniture?.(kit, counted, spot);
    dressing?.court(kit, counted);
    dressing?.overhead?.(kit, counted, 30);
    dressing?.skyline?.(kit, counted, 0);
    return drawn;
  };
  expect(numbers(true).length).toBeGreaterThan(50);
  expect(numbers(true)).toEqual(numbers(false));
});

it('wizardingLanterns_overTheRoad_hangClearOfTheKnightBus', () => {
  const { group, hitMesh } = createKnightBus(7, false);
  hitMesh.removeFromParent();
  const roof = new THREE.Box3().setFromObject(group, true).max.y;
  const dressing = THEME_LOOKS['harry-potter']?.dress(new StreetAtlas(), makeRng(9));
  for (const luck of [0, 0.999]) {
    const kit = new StreetKit(true, makeRng(1));
    dressing?.overhead?.(kit, () => luck, 15);
    const heights = [...kit.layers.values()].map((batch) => {
      const geometry = batch.geometry();
      geometry.computeBoundingBox();
      return geometry.boundingBox?.min.y ?? Number.NaN;
    });
    expect(heights.length).toBeGreaterThan(0);
    expect(Math.min(...heights)).toBeGreaterThan(roof + 0.2);
  }
});
