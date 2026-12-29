import { Flock } from './street-flock';
import { Puppets } from './street-puppets';

const CORNER = { sx: 1, sz: 1 };
const MIDDLE = 4.1;

function setOut() {
  const puppets = new Puppets();
  const flock = new Flock(puppets, () => 0.5, 3, CORNER, []);
  const heights = vi.spyOn(puppets, 'put');
  const highest = (t: number) => {
    heights.mockClear();
    flock.tick(t);
    return Math.max(...heights.mock.calls.filter(([, x, , z]) => x === 0 && z === 0).map(([, , y]) => y));
  };
  return { throng: puppets.throng, highest };
}

const beside = { x: MIDDLE + 1, z: MIDDLE, vx: 0, vz: 0 };

describe('Flock', () => {
  it('tick_nobodyNear_staysDown', () => {
    const { highest } = setOut();
    expect(highest(5)).toBeLessThan(0.1);
    expect(highest(6)).toBeLessThan(0.1);
  });

  it('tick_playerWalksUp_takesOffAndSettlesAgain', () => {
    const { throng, highest } = setOut();
    expect(highest(5)).toBeLessThan(0.1);
    throng.stranger = beside;
    highest(5.1);
    expect(highest(7)).toBeGreaterThan(1.5);
    throng.stranger = null;
    expect(highest(12.5)).toBeLessThan(0.1);
  });

  it('tick_playerStaysAmongThem_theyFlyOnInsteadOfStartingOver', () => {
    const { throng, highest } = setOut();
    throng.stranger = beside;
    const all = [];
    for (let t = 5; t < 11.4; t += 0.1) all.push(highest(t));
    for (let i = 1; i < all.length; i++) expect(Math.abs(all[i] - all[i - 1])).toBeLessThan(0.8);
  });

  it('tick_bicycleComesWhileTheyAreUp_doesNotSnapThemDown', () => {
    const { throng, highest } = setOut();
    // Their own alarm, at 20 s, has to fall into this flight.
    throng.stranger = beside;
    highest(18);
    throng.stranger = null;
    const all = [];
    for (let t = 18.1; t < 28; t += 0.1) all.push(highest(t));
    for (let i = 1; i < all.length; i++) expect(Math.abs(all[i] - all[i - 1])).toBeLessThan(0.8);
    expect(all[all.length - 1]).toBeLessThan(0.1);
  });
});
