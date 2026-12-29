import * as THREE from 'three';
import { canalBanks } from './canal-bank';
import { makeRng } from './rng';
import { turned } from './street-furniture';
import { StreetKit } from './street-kit';

it('canalBanks_bulrushes_growOnTheirStalks', () => {
  const kit = new StreetKit(true, makeRng(111));
  const [sheets, shapes] = [vi.spyOn(kit, 'sheet'), vi.spyOn(kit, 'shape')];
  canalBanks(kit, 0x8a4a36);
  const stalks = sheets.mock.calls
    .filter(([layer]) => layer === 'cloth')
    .map(([, , from, , along]) => {
      const tip = new THREE.Vector3(...from);
      return new THREE.Line3(tip, tip.clone().add(new THREE.Vector3(...along)));
    });
  const head = turned('bulrush', [], 7);
  const feet = shapes.mock.calls.filter(([shape]) => shape === head).map(([, , , at]) => new THREE.Vector3(...at));
  expect(feet.length).toBeGreaterThan(20);
  const nearest = new THREE.Vector3();
  for (const foot of feet) {
    const gaps = stalks.map((stalk) => stalk.closestPointToPoint(foot, true, nearest).distanceTo(foot));
    expect(Math.min(...gaps)).toBeLessThan(0.02);
  }
});
