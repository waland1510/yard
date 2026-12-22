import { getActiveDirections } from '../game/connections';
import { roadTowards } from './use-manhunt-street';

describe('roadTowards', () => {
  it('roadTowards_anyDetective_isARoadThatExists', () => {
    for (const target of [1, 60, 115, 190]) {
      expect(getActiveDirections(199)).toContain(roadTowards(199, target));
    }
  });
});
