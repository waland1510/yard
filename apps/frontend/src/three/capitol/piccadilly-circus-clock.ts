import * as THREE from 'three';
import { lit, type Point } from '../street-kit';

/** Which of the seven bars are lit for each figure: top, the two on the right, bottom, the two on the left, middle. */
const BARS = [
  '1111110',
  '0110000',
  '1101101',
  '1111001',
  '0110011',
  '1011011',
  '1011111',
  '1110000',
  '1111111',
  '1111011',
];
const [WIDE, THICK, GAP, COLON] = [0.5, 0.09, 0.16, 0.5];
const HALF_DAY = 12 * 3600;

type Bar = readonly [x: number, y: number, wide: number, tall: number];

const figure: readonly Bar[] = [
  [0, 0.5 - THICK / 2, WIDE - THICK * 1.5, THICK],
  [WIDE / 2 - THICK / 2, 0.25, THICK, 0.5 - THICK * 1.5],
  [WIDE / 2 - THICK / 2, -0.25, THICK, 0.5 - THICK * 1.5],
  [0, -0.5 + THICK / 2, WIDE - THICK * 1.5, THICK],
  [-WIDE / 2 + THICK / 2, -0.25, THICK, 0.5 - THICK * 1.5],
  [-WIDE / 2 + THICK / 2, 0.25, THICK, 0.5 - THICK * 1.5],
  [0, 0, WIDE - THICK * 1.5, THICK],
];

function layout() {
  const total = 6 * WIDE + 3 * GAP + 2 * COLON;
  const figures: number[] = [];
  const colons: number[] = [];
  let x = -total / 2;
  for (let pair = 0; pair < 3; pair++) {
    figures.push(x + WIDE / 2, x + WIDE * 1.5 + GAP);
    x += WIDE * 2 + GAP;
    if (pair < 2) colons.push(x + COLON / 2);
    x += COLON;
  }
  return { figures, colons };
}

/** Hours, minutes and seconds in lit bars, counting down. Faces +z; `height` is that of a figure. One drawing call. */
export function countdown(group: THREE.Group, [x, y, z]: Point, height: number, from = HALF_DAY - 1) {
  const { figures, colons } = layout();
  const count = figures.length * figure.length + colons.length * 2;
  const bars = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: lit(0xffb84a, 1.7), fog: false }),
    count
  );
  bars.name = 'capitol-countdown';
  bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bars.frustumCulled = false;
  bars.position.set(x, y, z);
  bars.scale.setScalar(height);
  group.add(bars);
  const bar = new THREE.Object3D();
  const put = (i: number, [bx, by, wide, tall]: Bar, shown: boolean) => {
    bar.position.set(bx, by, 0);
    bar.scale.set(shown ? wide : 0, shown ? tall : 0, 1);
    bar.updateMatrix();
    bars.setMatrixAt(i, bar.matrix);
  };
  return (t: number) => {
    const left = (((from - Math.floor(t)) % HALF_DAY) + HALF_DAY) % HALF_DAY;
    const shown = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].flatMap((part) => [
      Math.floor(part / 10),
      part % 10,
    ]);
    let i = 0;
    figures.forEach((at, place) => {
      figure.forEach(([bx, ...rest], k) => {
        put(i++, [at + bx, ...rest], BARS[shown[place]][k] === '1');
      });
    });
    const blink = t % 1 < 0.5;
    for (const at of colons) for (const up of [-0.17, 0.17]) put(i++, [at, up, THICK, THICK], blink);
    bars.instanceMatrix.needsUpdate = true;
  };
}
