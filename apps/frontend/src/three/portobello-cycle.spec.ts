import * as THREE from 'three';
import { CROSSING, MARKET_LOOP } from '../core/portobello-waltz';
import { portobelloCycle } from './portobello-cycle';
import { CORDON } from './street-cordon';
import { FRONTAGE, SIDE_STREET } from './street-plan';

it('marketCyclist_allAroundTheLoop_comesAndGoesBehindTheHousesAtFullSize', () => {
  const set = new THREE.Group();
  const tick = portobelloCycle(set, 'low');
  const bikes = ['market-cycle', 'market-cycle-far'].map((name) => set.getObjectByName(name) as THREE.Group);
  const places = () => bikes.map(({ position: { x, z } }) => ({ x: -z, z: x }));
  const hidden = ({ x, z }: { x: number; z: number }) => Math.abs(z) > SIDE_STREET.from && x > FRONTAGE + 4;
  let before = places();
  tick(0);
  before = places();
  let out = 0;
  for (let t = 1 / 30; t < MARKET_LOOP * 2; t += 1 / 30) {
    tick(t);
    const now = places();
    for (const { scale } of bikes) expect(scale.x).toBe(1);
    for (const spot of now) {
      const stayed = before.some(({ x, z }) => Math.hypot(x - spot.x, z - spot.z) < 0.3);
      if (!stayed) expect(hidden(spot), `turns up at ${spot.x}, ${spot.z}`).toBe(true);
      if (Math.abs(spot.z) > CORDON) out++;
    }
    for (const spot of before) {
      const stays = now.some(({ x, z }) => Math.hypot(x - spot.x, z - spot.z) < 0.3);
      if (!stays) expect(hidden(spot), `vanishes at ${spot.x}, ${spot.z}`).toBe(true);
    }
    before = now;
  }
  expect(out).toBeGreaterThan(0);
  tick(CROSSING);
  expect(places()[0].z).toBeCloseTo(0);
});
