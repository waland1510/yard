import { TOUR_LEGS } from '../core/tour-walk';
import { selectLeg, useTourStore } from './tour-store';

const tour = () => useTourStore.getState();
const [taxi, bus, underground] = TOUR_LEGS;

beforeEach(() => tour().leave());

describe('tourStore', () => {
  it('tourStore_doneStepByStep_reachesTheEnd', () => {
    tour().start();
    tour().finish('look');
    tour().finish('walk');
    expect(tour().step).toBe('taxi');
    for (const { to } of TOUR_LEGS) tour().arrive(to);
    expect(tour().step).toBe('map');
    tour().finish('map');
    tour().finish('lamps');
    expect(tour().step).toBe('end');
  });

  it('tourStore_finishingAStepThatIsOver_changesNothing', () => {
    tour().start();
    tour().finish('look');
    tour().finish('look');
    expect(tour().step).toBe('walk');
  });

  it('tourStore_theTaxiTakenBeforeTheGuideAsks_goesOnWithTheBus', () => {
    tour().start();
    tour().arrive(taxi.to);
    expect(selectLeg(tour())).toEqual(bus);
  });

  it('tourStore_standingWhereTheRideStarts_isNoArrival', () => {
    tour().start();
    tour().arrive(taxi.from);
    expect(tour().step).toBe('look');
    tour().arrive(underground.to);
    expect(tour().step).toBe('look');
  });

  it('tourStore_onceTheVisitorHasLeftTheGuide_staysOut', () => {
    tour().start();
    tour().leave();
    tour().finish('look');
    tour().arrive(taxi.to);
    expect(tour().step).toBeNull();
    expect(selectLeg(tour())).toBeNull();
  });
});
