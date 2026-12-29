import { installFakeCanvas } from '../test/fake-canvas';
import { bakerArt } from './baker-art';
import { bookingHall } from './baker-booking-hall';
import { makeRng } from './rng';
import { StreetAtlas } from './street-atlas';
import { StreetKit } from './street-kit';

beforeEach(installFakeCanvas);
afterEach(() => vi.restoreAllMocks());

const NEXT_DOOR = -1.78;

it.each([-1, 1] as const)('bookingHall_onSide%i_staysInFrontOfTheHouseNextDoor', (side) => {
  const kit = new StreetKit(true, makeRng(13));
  bookingHall(kit, bakerArt(new StreetAtlas(), true), side, { w: 2.3, spring: 2.04 });
  const drawn = [...kit.layers.values()].filter((batch) => !batch.empty);
  expect(drawn.length).toBeGreaterThan(1);
  for (const batch of drawn) {
    const { position } = batch.geometry().attributes;
    for (let i = 0; i < position.count; i++)
      expect(position.getZ(i) - side * position.getX(i)).toBeGreaterThan(NEXT_DOOR);
  }
});
