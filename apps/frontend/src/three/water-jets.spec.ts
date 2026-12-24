import * as THREE from 'three';
import { waterJets } from './water-jets';

it('waterJets_eachThread_risesFromItsBowlAndLandsInTheBasin', () => {
  const jets = { count: 6, start: 1, end: 2, y: 2, landing: 0.5, lift: 0.3 };
  const { geometry } = waterJets([jets], { hue: new THREE.Color(1, 1, 1) });
  const { position, strand } = geometry.attributes;
  const at = new THREE.Vector3();
  let [top, ends] = [0, 0];
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i);
    top = Math.max(top, at.y);
    const out = Math.hypot(at.x, at.z);
    if (strand.getY(i) === 0) expect([at.y, out].map((v) => +v.toFixed(3))).toEqual([2, 1]);
    if (strand.getY(i) !== 1) continue;
    ends++;
    expect(at.y).toBeCloseTo(0.5);
    expect(Math.abs(out - 2)).toBeLessThan(0.11);
  }
  expect(top).toBeCloseTo(2.3, 1);
  expect(ends).toBeGreaterThan(jets.count);
});
