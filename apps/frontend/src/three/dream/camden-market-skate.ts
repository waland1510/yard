import * as THREE from 'three';
import { HEART, STAR } from '../confections';
import { LID } from '../dream-lids';
import { DRUM, FINE_RING } from '../front-shapes';
import { flock, puppet } from '../stagecraft/camden-market-tools';
import { BULB, lit, type Point, type StreetKit } from '../street-kit';
import type { Stage } from '../world-set';
import { bow } from './ribbon-bow';

const SHELF: Point = [10.6, 4.32, -15.5];
const WHEEL = 0.6;
const AXLES = [-1.55, 1.35];
const HOT = 0xff3f94;
const WHITE = 0xfff4f8;
const GOLD = 0xf0c56a;

function boot() {
  const skin = new THREE.Shape();
  skin.moveTo(2.05, 0);
  skin.bezierCurveTo(2.2, 0.7, 1.92, 1.3, 1.98, 2.1);
  skin.lineTo(2.12, 3.55);
  skin.quadraticCurveTo(1.2, 3.78, 0.16, 3.6);
  skin.lineTo(-0.02, 2.0);
  skin.bezierCurveTo(-0.2, 1.42, -0.8, 1.22, -1.4, 1.08);
  skin.bezierCurveTo(-2.3, 0.98, -2.72, 0.66, -2.62, 0);
  skin.closePath();
  return new THREE.ExtrudeGeometry(skin, {
    depth: 0.9,
    bevelThickness: 0.26,
    bevelSize: 0.13,
    bevelOffset: -0.13,
    bevelSegments: 4,
    curveSegments: 10,
  }).translate(0, 0, -0.45);
}

const instep = (y: number) => (y > 2 ? -0.02 + (y - 2) * 0.112 : -0.02 - (2 - y) ** 1.35 * 0.95);

function skate(kit: StreetKit) {
  const upper = boot();
  const sole = 0.92;
  kit.at(0, sole + 0.2, 0, 0, () => {
    kit.shape(upper, 'solid', WHITE, [0, 0, 0], [1, 1, 1]);
    kit.slab('solid', HOT, [-0.28, -0.1, 0], [4.95, 0.2, 1.36]);
    kit.slab('solid', 0xffa9cf, [1.4, -0.22, 0], [1.4, 0.14, 1.26]);
    kit.shape(STAR, 'solid', HOT, [1.12, 1.98, 0.76], [1.5, 1.5, 0.8]);
    kit.shape(HEART, 'solid', 0xffa9cf, [-1.85, 0.12, 0.72], [0.72, 0.72, 0.7]);
    kit.slab('solid', 0xffa9cf, [1.12, 3.38, 0], [1.86, 0.46, 1.5], [0, 0, 0.02]);
    kit.slab('solid', HOT, [1.12, 3.12, 0], [1.88, 0.09, 1.52], [0, 0, 0.02]);
    const rows = 6;
    const at = (i: number) => 1.36 + (i / rows) * 1.85;
    for (let i = 0; i <= rows; i++) {
      const y = at(i);
      const x = instep(y);
      for (const side of [-1, 1]) kit.ball('solid', GOLD, [x + 0.24, y - 0.05, side * 0.72], [0.075, 0.075, 0.03]);
      kit.rod('solid', 0xff7db8, [x + 0.24, y - 0.05, 0.72], [x - 0.06, y + 0.04, 0.44], 0.05);
      if (i < rows)
        for (const side of [-1, 1])
          kit.rod(
            'solid',
            0xff7db8,
            [x - 0.08, y + 0.04, side * 0.44],
            [instep(at(i + 1)) - 0.08, at(i + 1) + 0.04, -side * 0.44],
            0.05
          );
    }
  });
  upper.dispose();
  kit.at(0.12, 4.72, 0.5, -0.5, () => bow(kit, [0, 0, 0], 1.15, HOT));
  for (const x of AXLES) {
    kit.slab('solid', GOLD, [x, 0.66, 0], [0.5, 0.52, 0.5]);
    kit.rod('solid', GOLD, [x, WHEEL, -0.86], [x, WHEEL, 0.86], 0.11);
  }
  kit.rod('solid', GOLD, [-2.3, 0.98, 0], [-2.68, 0.55, 0], 0.13);
  kit.ball('solid', HOT, [-2.78, 0.44, 0], [0.3, 0.27, 0.36]);
}

function wheel(kit: StreetKit) {
  const flat: Point = [Math.PI / 2, 0, 0];
  kit.shape(DRUM, 'solid', HOT, [0, 0, -0.2], [WHEEL, 0.4, WHEEL], flat);
  for (const side of [-1, 1]) {
    kit.shape(LID, 'solid', 0xff86bd, [0, 0, side * 0.2], [WHEEL, WHEEL, 1], [0, side < 0 ? Math.PI : 0, 0]);
    kit.shape(FINE_RING, 'solid', HOT, [0, 0, side * 0.2], [WHEEL * 0.88, WHEEL * 0.88, 0.8]);
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      kit.ball('solid', 0xfff1a8, [Math.cos(angle) * 0.32, Math.sin(angle) * 0.32, side * 0.21], [0.085, 0.085, 0.05]);
    }
    kit.ball('solid', GOLD, [0, 0, side * 0.24], [0.14, 0.14, 0.08]);
  }
}

/** It rolls along its shelf and back, as if somebody very large were tapping a foot. */
export function giantSkate({ kit, group, onTick }: Stage) {
  const [x, y, z] = SHELF;
  kit.box('solid', 0xff9ac8, [x, y - 0.34, z - 0.1], [6.6, 0.3, 1.9]);
  kit.box('trim', WHITE, [x, y - 0.06, z - 0.1], [6.7, 0.07, 2]);
  for (const dx of [-2.5, -0.5, 1.4])
    kit.rod('solid', GOLD, [x + dx, y - 0.3, z + 0.6], [x + dx, y - 1.1, -16.8], 0.07);
  for (let i = 0; i <= 26; i++)
    kit.shape(
      BULB,
      'glow',
      lit(i % 2 ? 0xffe08a : 0xff8cc8, 2),
      [x - 3.25 + i * 0.25, y - 0.2, z + 0.89],
      [0.065, 0.065, 0.065]
    );
  kit.light({ colour: 0xffd0e4, intensity: 0.8, reach: 8, size: 1.6, hooded: true }, [x, y + 4.6, z + 3.4]);

  const body = puppet(group, 'giant-skate', skate, 'gloss');
  const wheels = flock(group, 'skate-wheels', 4, wheel, 'gloss');
  onTick((t) => {
    const slide = 0.36 * Math.sin(t * 0.7);
    body.position.set(x + slide, y, z);
    wheels.pose((each, i) => {
      each.position.set(x + slide + AXLES[i % 2], y + WHEEL, z + (i < 2 ? 0.62 : -0.62));
      each.rotation.z = -slide / WHEEL;
    });
  });
}
