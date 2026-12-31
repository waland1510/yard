import { PerspectiveCamera } from 'three';
import type { Shot } from '../broadcast/coverage';
import { frameChase } from './broadcast-framing';
import { cityPosition } from './night-scale';

const shot: Shot = {
  replay: false,
  focus: { role: 'detective1', from: 1, node: 199 },
  trail: { node: 46, round: 3 },
  pins: [
    { role: 'detective1', node: 199 },
    { role: 'detective2', node: 118 },
    { role: 'detective3', node: 173 },
  ],
};

it.each([390 / 844, 1200 / 740, 844 / 390])(
  'frameChase_atAspect%s_keepsTheSquadRouteAndClueAboveCaptions',
  (aspect) => {
    const camera = new PerspectiveCamera(66, aspect, 0.05, 400);
    for (const overhead of [false, true]) {
      const frame = frameChase(shot, overhead);
      for (const progress of [0, 0.5, 1]) {
        frame(camera, progress);
        for (const stop of [1, 199, 46, 118, 173]) {
          const p = cityPosition(stop, 2).project(camera);
          expect(Math.abs(p.x)).toBeLessThan(0.81);
          expect(p.y).toBeGreaterThan(-0.21);
          expect(p.y).toBeLessThan(0.57);
          expect(Math.abs(p.z)).toBeLessThan(1);
        }
      }
    }
  }
);
