import * as THREE from 'three';
import { firWreath, hungBasket, leafGarland, woundScarf } from './lamp-dress';
import { StreetKit } from './street-kit';

const DRESSES = {
  wreath: { draw: (kit: StreetKit) => firWreath(kit, 2.62, 0xc8202a), foot: 1.85 },
  basket: { draw: (kit: StreetKit) => hungBasket(kit, 0.42, 2.45, [0xff6a5a, 0xffffff]), foot: 1.95 },
  scarf: { draw: (kit: StreetKit) => woundScarf(kit, [0xd52b2b, 0xf7f3ea]), foot: 0.8 },
  garland: { draw: (kit: StreetKit) => leafGarland(kit, [0xd98a24, 0xb8571d]), foot: 0.7 },
};

function drawn(draw: (kit: StreetKit) => void) {
  const kit = new StreetKit(true);
  draw(kit);
  const reach = new THREE.Box3();
  for (const batch of kit.layers.values()) {
    const { position, normal } = batch.geometry().attributes;
    expect([...position.array, ...normal.array].every(Number.isFinite)).toBe(true);
    if (position instanceof THREE.BufferAttribute) reach.union(new THREE.Box3().setFromBufferAttribute(position));
  }
  return reach;
}

it.each(Object.entries(DRESSES))('%s_onALampPost_staysAboutThePostAndOffTheHeadsBelow', (_, { draw, foot }) => {
  const { min, max } = drawn(draw);
  expect(min.y).toBeGreaterThan(foot);
  expect(max.y).toBeLessThan(3.3);
  expect(Math.max(...[min.x, max.x, min.z, max.z].map(Math.abs))).toBeLessThan(0.95);
  expect(min.x * max.x).toBeLessThan(max.x > 0.5 ? 0.01 : 0);
});
