import { posters } from './camden-goods';
import { makeRng } from './rng';
import { StreetKit } from './street-kit';

it.each([
  [0.3, 1],
  [0.62, 2.2],
  [1.2, 2.5],
])('posters_onAFace%fWideAnd%fHigh_neverReachBeyondIt', (wide, high) => {
  const [x, y] = [2, 0.5];
  for (let seed = 1; seed < 9; seed++) {
    const kit = new StreetKit(true, makeRng(seed));
    posters(kit, [[0, 0, 1, 1]], [x, y, 0], [wide, high]);
    const { position } = kit.layers.get('cutout')?.geometry().attributes ?? {};
    expect(position.count).toBeGreaterThan(0);
    for (let i = 0; i < position.count; i++) {
      expect(Math.abs(position.getX(i) - x)).toBeLessThan(wide / 2 + 0.001);
      expect(Math.abs(position.getY(i) - y - high / 2)).toBeLessThan(high / 2 + 0.001);
    }
  }
});
