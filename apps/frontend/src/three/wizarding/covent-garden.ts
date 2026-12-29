import * as THREE from 'three';
import { clearOut, sendHome } from '../stagecraft/camden-market-tools';
import type { Restyle } from '../world-set';
import { floatingCandles } from './covent-garden-candles';
import { flyingCarpets } from './covent-garden-carpets';
import { candleConcert } from './covent-garden-cast';
import { restlessPots } from './covent-garden-pots';
import { SIGNS } from './covent-garden-signs';

/** The electric bulbs with their string and masts, whose lanterns stay up without them, and the left barrow. */
function gone(x: number, y: number, z: number) {
  const out = Math.abs(x);
  if (y > 0.075 && y < 3.4 && x > -9.6 && x < -4 && z > -12.45 && z < -10.2) return true;
  if (Math.hypot(out - 11.26, z + 8.6) < 0.2 && y > 0.075) return true;
  const u = (z + 20.1) / 11.5;
  if (u < -0.01 || u > 1.01) return false;
  const string = [3.6 + 7.66 * u, 8.76 + 0.56 * u - 8.2 * u * (1 - u)];
  return Math.abs(out - string[0]) < 0.12 && y < string[1] + 0.06 && y > string[1] - 0.24;
}

export const coventGarden: Restyle = {
  signs: SIGNS,
  *add(stage) {
    const { london } = stage;
    clearOut(london, gone);
    yield;
    sendHome(london, (part) => part instanceof THREE.Group && part.getObjectByName('juggling-orb') !== undefined);
    floatingCandles(stage);
    flyingCarpets(stage);
    yield;
    candleConcert(stage);
    yield;
    restlessPots(stage);
  },
};
