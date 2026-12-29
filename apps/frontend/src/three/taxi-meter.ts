import * as THREE from 'three';
import { CloseUp } from './close-up';

/** Keep the order: `DIGITS` names them by their index. */
const BARS = [
  [0, 1, true],
  [1, 0.5, false],
  [1, -0.5, false],
  [0, -1, true],
  [-1, -0.5, false],
  [-1, 0.5, false],
  [0, 0, true],
] as const;
const DIGITS = ['0-5', '12', '01346', '01236', '1256', '02356', '023456', '012', '0-6', '012356'].map((bars) =>
  bars.replace('0-5', '012345').replace('0-6', '0123456')
);
const PLACES = 4;
const SIZE = { wide: 0.022, tall: 0.042, thick: 0.0062, pitch: 0.041 };
const FARE = { start: 380, step: 20, every: 45 };
const LIT = new THREE.Color(0xff5a24).multiplyScalar(1.7);
const DARK = new THREE.Color(0x2a0d08);

const written = (metres: number) =>
  String(FARE.start + Math.floor(Math.max(0, metres) / FARE.every) * FARE.step).padStart(PLACES, ' ');

export interface TaxiMeter {
  inside: CloseUp;
  charge: (metres: number) => void;
}

export function taxiMeter(reach: number, [x, y, z]: readonly [number, number, number]): TaxiMeter {
  const face = new THREE.BufferGeometry();
  const position: number[] = [];
  const index: number[] = [];
  const bar = (cx: number, cy: number, w: number, h: number) => {
    const first = position.length / 3;
    position.push(
      cx - w / 2,
      cy - h / 2,
      0,
      cx + w / 2,
      cy - h / 2,
      0,
      cx + w / 2,
      cy + h / 2,
      0,
      cx - w / 2,
      cy + h / 2,
      0
    );
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  };
  const { wide, tall, thick, pitch } = SIZE;
  for (let place = 0; place < PLACES; place++) {
    const middle = (place - (PLACES - 1) / 2) * pitch;
    for (const [across, up, lies] of BARS)
      bar(
        middle + (across * wide) / 2,
        (up * tall) / 2,
        lies ? wide - thick * 0.6 : thick,
        lies ? thick : tall / 2 - thick * 0.6
      );
  }
  bar(0, -tall / 2, thick, thick);
  face.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  const colour = new THREE.Float32BufferAttribute(new Float32Array(position.length), 3);
  face.setAttribute('color', colour);
  face.setIndex(index);
  face.rotateY(Math.PI).translate(x, y, z);

  let shown = '';
  const charge = (metres: number) => {
    const text = written(metres);
    if (text === shown) return;
    shown = text;
    const paint = (which: number, { r, g, b }: THREE.Color) => {
      for (let i = which * 4; i < which * 4 + 4; i++) colour.setXYZ(i, r, g, b);
    };
    [...text].forEach((digit, place) => {
      for (let i = 0; i < BARS.length; i++) {
        const lit = digit !== ' ' && DIGITS[Number(digit)].includes(String(i));
        paint(place * BARS.length + i, lit ? LIT : DARK);
      }
    });
    paint(PLACES * BARS.length, LIT);
    colour.needsUpdate = true;
  };
  charge(0);
  const inside = new CloseUp(reach, () => {
    const figures = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    figures.name = 'taxi-meter';
    return [figures];
  });
  return { inside, charge };
}
