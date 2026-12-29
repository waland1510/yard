import * as THREE from 'three';
import { createGait } from './panem-chariot-gait';

const FRAME = 1 / 60;

function driving() {
  const body = new THREE.Object3D();
  body.rotation.y = Math.PI / 2;
  const gait = createGait(body);
  let clock = 0;
  gait(clock);
  return {
    body,
    go: (pace: number, seconds: number) => {
      for (let i = 0; i < seconds / FRAME; i++) {
        clock += FRAME;
        body.position.x += pace * FRAME;
        gait(clock);
      }
      return { ...gait(clock) };
    },
  };
}

it('createGait_whileItStands_keepsEveryHoofOnTheGround', () => {
  expect(driving().go(0, 1)).toEqual({ metres: 0, stride: 0, vigour: 0 });
});

it('createGait_onceItDrives_rollsAsFarAsItGoesAndTrots', () => {
  const { metres, stride, vigour } = driving().go(10, 2);
  expect(metres).toBeCloseTo(20, 0);
  expect(vigour).toBe(1);
  expect(stride).toBeGreaterThan(3);
  expect(stride).toBeLessThan(6);
});

it('createGait_onceItStops_standsStillAgain', () => {
  const { go } = driving();
  const before = go(10, 1);
  const after = go(0, 1.5);
  expect(after.metres).toBeCloseTo(before.metres, 5);
  expect(after.vigour).toBe(0);
});

it('createGait_putIntoAnotherStreet_countsNothing', () => {
  const { body, go } = driving();
  body.position.x += 400;
  expect(go(0, 0.5).metres).toBe(0);
});

it('createGait_backwards_rollsBack', () => {
  expect(driving().go(-2, 1).metres).toBeCloseTo(-2, 1);
});
