import * as THREE from 'three';
import { price } from './market-stall';
import { StreetKit } from './street-kit';

const inks = (kit: StreetKit) => {
  const { color } = kit.layer('solid').geometry().attributes;
  const dark = new THREE.Color(0x2a2a2e);
  let count = 0;
  for (let i = 0; i < color.count; i++) if (Math.abs(color.getX(i) - dark.r) < 1e-3) count++;
  return count;
};

it.each([
  ['close', 0],
  ['faraway', 60],
])('price_%s_showsItsDigits', (_, away) => {
  const kit = new StreetKit();
  kit.start(new THREE.Matrix4().makeTranslation(away, 0, 0));
  price(kit, [0, 1, 0]);
  expect(inks(kit)).toBeGreaterThan(40);
});
